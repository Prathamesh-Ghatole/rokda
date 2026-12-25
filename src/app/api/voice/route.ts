import { NextResponse } from "next/server";
import { parseIndianPaymentText, transcribeConfession } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "Missing audio file" }, { status: 400 });
    }
    const result = await transcribeConfession(file, "confession.webm");
    const parsed = parseIndianPaymentText(result.transcript, "voice");
    return NextResponse.json({
      transcript: result.transcript,
      languageCode: result.languageCode,
      amountInr: parsed.amountInr,
      merchant: parsed.merchant,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice transcription failed" },
      { status: 500 }
    );
  }
}
