import { NextResponse } from "next/server";
import { synthesizeRoastWithBulbul } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

export async function POST(req: Request) {
  try {
    await requireUser();
    await checkBudget("bulbul_tts");
    const body = await req.json();
    const text = sanitizePromptInput(body.text, 400);
    const langCode = sanitizePromptInput(body.langCode, 10) || "hi-IN";
    const speaker = sanitizePromptInput(body.speaker, 40) || "aditya";

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const result = await synthesizeRoastWithBulbul({ text, langCode, speaker });
    await chargeBudget("bulbul_tts");
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (e instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(e), { status: 429 });
    console.error("tts error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
