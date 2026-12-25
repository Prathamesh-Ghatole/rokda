import { NextResponse } from "next/server";
import {
  classifySpendWithPrism,
  generateOneLinerRoast,
  parseIndianPaymentText,
  type AgeGroup,
  type SlangStyle,
} from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawText = String(body.rawText || "");
    const source = body.source === "gmail" ? "gmail" : "sms";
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
        recentRoasts: Array.isArray(body.recentRoasts) ? body.recentRoasts : [],
      });
    } catch {
      // Keep parsed deterministic result even if API key is missing in local preview
    }

    return NextResponse.json({ parsed, roast });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse receipt" },
      { status: 400 }
    );
  }
}
