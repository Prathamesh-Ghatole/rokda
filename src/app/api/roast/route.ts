import { NextResponse } from "next/server";
import {
  classifySpendWithPrism,
  generateMemeRoast,
  generateOneLinerRoast,
  translateWithMayura,
  type AgeGroup,
  type SlangStyle,
} from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ageGroup: AgeGroup = body.ageGroup || "18-22";
    const profession: string = String(body.profession || "").slice(0, 60);
    const slang: SlangStyle = body.slang || "bambaiya";
    const recentRoasts: string[] = Array.isArray(body.recentRoasts) ? body.recentRoasts : [];
    const amountInr = Number(body.amountInr ?? 18);
    const merchant = String(body.merchant || body.appName || "Google Pay");
    const langCode = String(body.langCode || "en-IN");

    let line = "";
    let verdict = null;

    if (body.mode === "meme") {
      const res = await generateMemeRoast({
        amountInr,
        merchant,
        slang,
        ageGroup,
        recentRoasts,
      });
      line = res.line;
    } else {
      verdict = await classifySpendWithPrism({
        triggerType: body.triggerType || "app_open",
        appName: body.appName,
        merchant,
        amountInr,
        repeatCount: Number(body.repeatCount ?? 1),
        monthlyViceInr: Number(body.monthlyViceInr ?? amountInr),
        ageGroup,
      });

      line = await generateOneLinerRoast({
        triggerType: body.triggerType || "app_open",
        appName: body.appName,
        merchant,
        amountInr,
        verdict,
        ageGroup,
        profession,
        slang,
        repeatCount: Number(body.repeatCount ?? 1),
        monthlyViceInr: Number(body.monthlyViceInr ?? amountInr),
        recentRoasts,
      });
    }

    if (langCode !== "en-IN") {
      line = await translateWithMayura({ input: line, targetLanguageCode: langCode });
    }

    return NextResponse.json({ line, verdict });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate roast" },
      { status: 500 }
    );
  }
}
