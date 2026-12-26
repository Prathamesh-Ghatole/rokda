import { NextResponse } from "next/server";
import { createClonedVoice } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const caller = String(form.get("caller") || "mummy") === "papa" ? "papa" : "mummy";
    const name = String(form.get("name") || `rokda-${caller}`).trim();
    const language = String(form.get("language") || "hi-IN");

    if (!(file instanceof Blob) || file.size < 1000) {
      return NextResponse.json(
        { error: "Please record or upload a 5-15 second audio clip." },
        { status: 400 }
      );
    }

    const filename = file instanceof File && file.name ? file.name : `${caller}-sample.webm`;
    const result = await createClonedVoice({
      audioBlob: file,
      filename,
      name,
      language,
      gender: caller === "papa" ? "male" : "female",
    });

    return NextResponse.json({
      ok: true,
      caller,
      voiceId: result.voiceId,
      referenceText: result.referenceText,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice cloning failed" },
      { status: 500 }
    );
  }
}
