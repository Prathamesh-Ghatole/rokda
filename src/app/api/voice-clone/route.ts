import { NextResponse } from "next/server";
import { createClonedVoice, transcribeConfession } from "@/lib/sarvam";

const SCRIPT_KEYWORDS = [
  "swiggy", "स्विगी",
  "zepto", "जेप्टो", "ज़ेप्टो",
  "paisa", "paise", "पैसा", "पैसे",
  "dal", "दाल",
  "chawal", "चावल",
  "app", "ऐप",
  "band", "बंद",
  "ghar", "घर",
  "papa", "पापा",
  "amazon", "अमेज़न", "अमेजन",
  "kharcha", "खर्चा",
  "hisaab", "हिसाब",
  "ped", "पेड़",
  "beta", "बेटा",
  "bahar", "बाहर",
  "uda", "उड़ा",
  "batati", "बताती",
];

function extractHumanError(rawMessage: string): string {
  // Try parsing embedded Sarvam JSON error payload so users never see raw JSON/request_id
  const jsonStart = rawMessage.indexOf("{");
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart));
      const reasons: unknown = parsed?.error?.failure_reasons;
      if (Array.isArray(reasons) && reasons.length > 0) {
        const first = String(reasons[0]);
        if (/too short/i.test(first)) {
          return "Recording is too short. Please read the full script for 8-10 seconds and try again.";
        }
        if (/noise|noisy|silent|quiet/i.test(first)) {
          return "Background noise was too high or voice was too quiet. Move to a quieter spot and re-record.";
        }
        return `${first}. Please re-record clearly for 8-10 seconds.`;
      }
      if (parsed?.error?.message) {
        return "Audio validation failed. Please record clearly for 8-10 seconds in a quiet spot.";
      }
    } catch {
      // Fall through to generic friendly copy
    }
  }
  if (/too short/i.test(rawMessage)) {
    return "Recording is too short. Please read the full script for 8-10 seconds and try again.";
  }
  return "Could not train voice right now. Please record clearly for 8-10 seconds and try again.";
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const caller = String(form.get("caller") || "mummy") === "papa" ? "papa" : "mummy";
    const name = String(form.get("name") || `rokda-${caller}`).trim();
    const language = String(form.get("language") || "hi-IN");
    const expectedText = String(form.get("expectedText") || "").trim();

    if (!(file instanceof Blob) || file.size < 8000) {
      return NextResponse.json(
        { error: "Recording is too short. Please read the full script for 8-10 seconds and try again." },
        { status: 400 }
      );
    }

    const filename = file instanceof File && file.name ? file.name : `${caller}-sample.webm`;

    // Step 1: Verify spoken audio with Saaras v4 STT before spending a voice-clone call
    let transcript = "";
    try {
      const stt = await transcribeConfession(file, filename);
      transcript = stt.transcript;
    } catch {
      return NextResponse.json(
        { error: "Could not hear the recording clearly. Please re-record in a quiet spot for 8-10 seconds." },
        { status: 422 }
      );
    }

    const words = transcript.split(/\s+/).filter(Boolean);
    const lowerTranscript = transcript.toLowerCase();
    const expectedWords = expectedText
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);

    const matchedKnown = SCRIPT_KEYWORDS.filter((kw) => lowerTranscript.includes(kw)).length;
    const matchedExpected = expectedWords.filter((w) => lowerTranscript.includes(w)).length;

    if (words.length < 4 || (matchedKnown < 2 && matchedExpected < 2)) {
      return NextResponse.json(
        {
          error:
            "Voice was not clear or did not match the script. Please read the script aloud clearly for 8-10 seconds and re-record.",
          transcript,
        },
        { status: 422 }
      );
    }

    // Step 2: Verified! Create cloned voice on Sarvam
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
      referenceText: result.referenceText || transcript,
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Voice cloning failed";
    return NextResponse.json({ error: extractHumanError(raw) }, { status: 422 });
  }
}
