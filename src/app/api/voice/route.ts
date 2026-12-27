import { NextResponse } from "next/server";
import { parseIndianPaymentText, transcribeConfession } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    await requireUser();
    await checkBudget("saaras_stt");
    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "Missing audio file" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    }
    const type = file.type || "";
    if (!ALLOWED_AUDIO_TYPES.has(type)) {
      return NextResponse.json({ error: "invalid_audio_type" }, { status: 400 });
    }
    const result = await transcribeConfession(file, "confession.webm");
    await chargeBudget("saaras_stt");
    const parsed = parseIndianPaymentText(result.transcript, "voice");
    return NextResponse.json({
      transcript: result.transcript,
      languageCode: result.languageCode,
      amountInr: parsed.amountInr,
      merchant: parsed.merchant,
    });
  } catch (e) {
    if (e instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (e instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(e), { status: 429 });
    console.error("voice error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
