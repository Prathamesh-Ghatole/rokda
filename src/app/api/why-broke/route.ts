import { NextResponse } from "next/server";
import { generateOneLinerRoast, type AgeGroup, type SlangStyle } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const habits: { label: string; amountInr: number; count: number }[] = Array.isArray(body.habits) ? body.habits : [];
    const totalSpent = Number(body.totalSpent ?? 0);
    const top = [...habits].sort((a, b) => b.amountInr * b.count - a.amountInr * a.count)[0];

    const verdictText = await generateOneLinerRoast({
      triggerType: "confession",
      merchant: top?.label || "micro-spends",
      amountInr: top ? top.amountInr * top.count : totalSpent,
      note: `User clicked 'Why am I broke?'. Total spent this week: ₹${totalSpent}. Biggest repeat leak: ${top ? `${top.label} (${top.count} times, total ₹${top.amountInr * top.count})` : "small impulse orders"}. Tell them bluntly in ONE short Indian Hinglish sentence (max 12 words) why they are broke.`,
      verdict: {
        isVice: true,
        isViceProb: 0.95,
        category: "late_night_food",
        categoryProb: 0.9,
        roastLevel: 3,
        inputTokens: 0,
      },
      ageGroup: (body.ageGroup as AgeGroup) || "18-22",
      profession: String(body.profession || ""),
      slang: (body.slang as SlangStyle) || "bambaiya",
      repeatCount: top?.count ?? 3,
      monthlyViceInr: top ? top.amountInr * top.count : totalSpent,
      recentRoasts: [],
    });

    return NextResponse.json({ verdict: verdictText, topLeak: top ?? null });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not analyze ledger" },
      { status: 500 }
    );
  }
}
