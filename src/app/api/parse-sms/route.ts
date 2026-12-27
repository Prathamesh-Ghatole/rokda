import { NextResponse } from "next/server";
import {
  classifySpendWithPrism,
  generateOneLinerRoast,
  parseIndianPaymentText,
  type AgeGroup,
  type SlangStyle,
} from "@/lib/sarvam";
import { sanitizePromptInput, sanitizeStringArray } from "@/lib/sanitize";
import { AuthError, requireUser } from "@/lib/requireUser";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

export async function POST(req: Request) {
  try {
    await requireUser();
    await checkBudget("reasoning_105b");
    const body = await req.json();
    const rawText = sanitizePromptInput(body.rawText, 400);
    const source = body.source === "gmail" ? "gmail" : "sms";
    const recentRoasts = sanitizeStringArray(body.recentRoasts, 20, 120);
    const parsed = parseIndianPaymentText(rawText, source);

    let roast: string | undefined;
    try {
      const verdict = await classifySpendWithPrism({
        triggerType: "payment",
        merchant: parsed.merchant,
        amountInr: parsed.amountInr,
        note: parsed.rawText,
        repeatCount: 2,
        monthlyViceInr: parsed.amountInr * 4,
        ageGroup: (body.ageGroup as AgeGroup) || "18-22",
      });
      roast = await generateOneLinerRoast({
        triggerType: "payment",
        merchant: parsed.merchant,
        amountInr: parsed.amountInr,
        verdict,
        ageGroup: (body.ageGroup as AgeGroup) || "18-22",
        slang: (body.slang as SlangStyle) || "bambaiya",
        repeatCount: 2,
        monthlyViceInr: parsed.amountInr * 4,
        recentRoasts,
      });
      await chargeBudget("reasoning_105b");
    } catch (err) {
      console.warn("parse-sms roast fallback:", err);
    }

    return NextResponse.json({ parsed, roast });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("parse-sms error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
