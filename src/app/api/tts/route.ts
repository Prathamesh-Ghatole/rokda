import { NextResponse } from "next/server";
import { synthesizeRoastWithBulbul } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = String(body.text || "").trim();
    const langCode = String(body.langCode || "hi-IN");
    const speaker = body.speaker ? String(body.speaker) : "aditya";

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const result = await synthesizeRoastWithBulbul({ text, langCode, speaker });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TTS synthesis failed" },
      { status: 500 }
    );
  }
}
