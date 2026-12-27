import { NextResponse } from "next/server";
import {
  generateOneLinerRoast,
  type AgeGroup,
  type SlangStyle,
  type ViceCategory,
} from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput, sanitizeStringArray } from "@/lib/sanitize";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

interface InboundTx {
  label?: string;
  merchant?: string;
  amountInr?: number;
  createdAt?: string;
}

interface InboundHabit {
  label?: string;
  amountInr?: number;
  count?: number;
  upiId?: string;
}

interface Leak {
  label: string;
  merchant: string;
  total: number;
  count: number;
}

function inferCategory(label: string, merchant: string): ViceCategory {
  const s = `${label} ${merchant}`.toLowerCase();
  if (/zepto|blinkit|instamart|dunzo|bigbasket/.test(s)) return "quick_commerce";
  if (/liquor|wine|bar|club|cocktail|beer|party|drinks/.test(s)) return "drinks_party";
  if (/tapri|chai|cigarette|smoke|\bpan\b|paan/.test(s)) return "cigarette_pan";
  if (/netflix|spotify|prime|apple|hotstar|disney|subscription/.test(s)) return "subscription_trap";
  if (/swiggy|zomato|dominos|mcd|kfc|pizza|burger|biryani|late.?night|midnight|food|snack/.test(s))
    return "late_night_food";
  return "late_night_food";
}

function computeRoastLevel(spent: number, budget: number): number {
  if (!budget) return 2;
  const ratio = spent / budget;
  if (ratio >= 1.5) return 4;
  if (ratio >= 1.2) return 3;
  if (ratio >= 1.0) return 2;
  if (ratio >= 0.8) return 1;
  return 0;
}

const LATE_NIGHT_KEYWORDS = /late.?night|midnight|\bnight\b|12.?baj|zepto|swiggy|zomato|blinkit/i;

export async function POST(req: Request) {
  try {
    await requireUser();
    await checkBudget("reasoning_105b");
    const body = await req.json();

    const transactions: InboundTx[] = Array.isArray(body.transactions) ? body.transactions : [];
    const habits: InboundHabit[] = Array.isArray(body.habits) ? body.habits : [];
    const totalSpent = Number(body.totalSpent ?? transactions.reduce((s, t) => s + (t.amountInr || 0), 0));
    const weeklyBudget = Number(body.weeklyBudgetInr ?? 1500);
    const recentVerdicts = sanitizeStringArray(body.recentVerdicts, 20, 120);
    const profession = sanitizePromptInput(body.profession, 40);

    const byLabel = new Map<string, Leak>();
    for (const tx of transactions) {
      const label = sanitizePromptInput(tx.label || tx.merchant || "", 40);
      const merchant = sanitizePromptInput(tx.merchant || tx.label || "", 40);
      if (!label || !tx.amountInr) continue;
      const key = label.toLowerCase();
      const existing = byLabel.get(key);
      if (existing) {
        existing.total += tx.amountInr;
        existing.count += 1;
      } else {
        byLabel.set(key, { label, merchant, total: tx.amountInr, count: 1 });
      }
    }
    if (byLabel.size === 0) {
      for (const h of habits) {
        const label = sanitizePromptInput(h.label || "", 40);
        if (!label || !h.amountInr) continue;
        const key = label.toLowerCase();
        byLabel.set(key, {
          label,
          merchant: sanitizePromptInput(h.upiId?.split("@")[0] || label, 40),
          total: h.amountInr * (h.count || 1),
          count: h.count || 1,
        });
      }
    }
    const topLeaks = [...byLabel.values()].sort((a, b) => b.total - a.total).slice(0, 3);
    const top = topLeaks[0];

    const lateNightCount = transactions.filter((tx) =>
      LATE_NIGHT_KEYWORDS.test(`${tx.label || ""} ${tx.merchant || ""}`)
    ).length;

    const category: ViceCategory = top ? inferCategory(top.label, top.merchant) : "late_night_food";
    const roastLevel = computeRoastLevel(totalSpent, weeklyBudget);

    const noteLines: string[] = [];
    noteLines.push(`Weekly budget ₹${weeklyBudget}, spent ₹${totalSpent}.`);
    if (totalSpent > weeklyBudget) {
      noteLines.push(`Over budget by ₹${totalSpent - weeklyBudget}.`);
    } else if (totalSpent >= weeklyBudget * 0.8) {
      noteLines.push(`Only ₹${weeklyBudget - totalSpent} left this week.`);
    }
    if (topLeaks.length) {
      noteLines.push(
        `Top leaks: ${topLeaks
          .map((l, i) => `${i + 1}) ${l.label} x${l.count} = ₹${l.total}`)
          .join("; ")}.`
      );
    }
    if (lateNightCount >= 2) {
      noteLines.push(`${lateNightCount} late-night/midnight orders in the week.`);
    }
    noteLines.push(
      `Call out the #1 leak (${top?.label || "small daily spends"}) by name. Mention the amount if punchy. One sharp Hinglish line, no advice tone.`
    );

    const verdictText = await generateOneLinerRoast({
      triggerType: "confession",
      merchant: top?.merchant || top?.label || "micro-spends",
      amountInr: top?.total ?? totalSpent,
      note: noteLines.join(" "),
      verdict: {
        isVice: true,
        isViceProb: 0.95,
        category,
        categoryProb: 0.9,
        roastLevel,
        inputTokens: 0,
      },
      ageGroup: (body.ageGroup as AgeGroup) || "18-22",
      profession,
      slang: (body.slang as SlangStyle) || "bambaiya",
      repeatCount: top?.count ?? 3,
      monthlyViceInr: top?.total ?? totalSpent,
      recentRoasts: recentVerdicts,
    });
    await chargeBudget("reasoning_105b");

    return NextResponse.json({
      verdict: verdictText,
      topLeak: top ?? null,
      topLeaks,
      roastLevel,
      category,
      budgetBreachInr: Math.max(0, totalSpent - weeklyBudget),
    });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("why-broke error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
