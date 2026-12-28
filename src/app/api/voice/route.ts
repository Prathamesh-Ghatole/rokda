import { NextResponse } from "next/server";
import { extractExpenses } from "@/lib/expense-extract";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getSarvamKey, stripSensitiveOtps, transcribeConfession } from "@/lib/sarvam";
import { BudgetExhaustedError, budgetExhaustedBody, chargeBudget, checkBudget } from "@/lib/sarvamBudget";

export const maxDuration = 60;

const EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/mpeg": "mp3",
};
const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects bodies over 4.5 MB.
const MAX_PARTS = 8;

/** Takes one ramble as "audio" parts of up to 30 seconds each, Saaras's limit per request. */
export async function POST(req: Request) {
  try {
    await requireUser();
    await checkBudget("saaras_stt");
    const form = await req.formData();
    const parts = form.getAll("audio");
    if (!parts.length || parts.length > MAX_PARTS || !parts.every((p) => p instanceof Blob)) {
      return NextResponse.json({ error: "invalid_audio" }, { status: 400 });
    }
    const files = parts as Blob[];
    if (files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) {
      return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    }
    // Browsers send "audio/webm;codecs=opus", so compare only the base type.
    const types = files.map((f) => f.type.split(";")[0].trim());
    if (!types.every((t) => t in EXTENSIONS)) {
      return NextResponse.json({ error: "invalid_audio_type" }, { status: 400 });
    }

    const heard = await Promise.all(
      files.map((f, i) => transcribeConfession(new Blob([f], { type: types[i] }), `ramble-${i}.${EXTENSIONS[types[i]]}`)),
    );
    await chargeBudget("saaras_stt");
    const transcript = stripSensitiveOtps(heard.map((h) => h.transcript).filter(Boolean).join(" "));
    if (!transcript) return NextResponse.json({ transcript: "", expenses: [] });
    // Vasooli and answers to questions do their own reading of the words.
    if (form.get("only") === "transcript") return NextResponse.json({ transcript, languageCode: heard[0].languageCode, expenses: [] });

    await checkBudget("reasoning_105b");
    const expenses = await extractExpenses(transcript, getSarvamKey());
    await chargeBudget("reasoning_105b");
    return NextResponse.json({ transcript, languageCode: heard[0].languageCode, expenses });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (e instanceof BudgetExhaustedError) return NextResponse.json(budgetExhaustedBody(e), { status: 429 });
    console.error("voice error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
