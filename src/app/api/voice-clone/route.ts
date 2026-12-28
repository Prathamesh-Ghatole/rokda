import { NextResponse } from "next/server";
import { createClonedVoice, deleteClonedVoice, transcribeConfession } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import { normalizeVoiceCaller } from "@/lib/expense";
import { getUserClonedVoice, removeUserClonedVoice, saveUserClonedVoice } from "@/lib/firestoreStore";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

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

const MAX_CLONE_BYTES = 2 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    await checkBudget("voice_clone", userId);
    await checkBudget("saaras_stt", userId);

    const form = await req.formData();
    const file = form.get("file");
    const consent = String(form.get("consent") || "");
    const caller = normalizeVoiceCaller(form.get("caller"));
    const name = sanitizePromptInput(form.get("name"), 80) || `rokda-${caller}`;
    const language = sanitizePromptInput(form.get("language"), 10) || "hi-IN";
    const expectedText = sanitizePromptInput(form.get("expectedText"), 400);

    if (consent !== "true") {
      return NextResponse.json(
        { error: "consent_required", message: "Voice clone consent is required." },
        { status: 400 }
      );
    }

    if (!(file instanceof Blob) || file.size < 8000) {
      return NextResponse.json(
        {
          error: "recording_too_short",
          message: "Recording is too short. Please read the full script for 8-10 seconds and try again.",
        },
        { status: 400 }
      );
    }
    if (file.size > MAX_CLONE_BYTES) {
      return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    }

    const filename = file instanceof File && file.name ? file.name : `${caller}-sample.webm`;

    let transcript = "";
    try {
      const stt = await transcribeConfession(file, filename);
      transcript = stt.transcript;
      await chargeBudget("saaras_stt");
    } catch {
      return NextResponse.json(
        {
          error: "audio_unclear",
          message: "Could not hear the recording clearly. Please re-record in a quiet spot for 8-10 seconds.",
        },
        { status: 422 }
      );
    }

    const words = transcript.split(/\s+/).filter(Boolean);
    const lowerTranscript = transcript.toLowerCase();
    const expectedWords = expectedText
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);

    const matchedKnown = SCRIPT_KEYWORDS.filter((kw) => lowerTranscript.includes(kw)).length;
    const matchedExpected = expectedWords.filter((w) => lowerTranscript.includes(w)).length;

    if (words.length < 4 || (matchedKnown < 2 && matchedExpected < 2)) {
      return NextResponse.json(
        {
          error: "script_mismatch",
          message:
            "Voice was not clear or did not match the script. Please read the script aloud clearly for 8-10 seconds and re-record.",
          transcript,
        },
        { status: 422 }
      );
    }

    const result = await createClonedVoice({
      audioBlob: file,
      filename,
      name,
      language,
      gender: caller === "papa" ? "male" : caller === "mummy" || caller === "dadi" ? "female" : undefined,
    });
    await chargeBudget("voice_clone");

    const previous = await getUserClonedVoice(userId, caller);
    // Persist one voice per caller (mummy, papa, dadi, partner, friend) in Firestore
    const clonedVoices = await saveUserClonedVoice(userId, caller, result.voiceId);
    if (previous) await deleteClonedVoice(previous).catch((e) => console.warn("old voice not deleted:", e));

    return NextResponse.json({
      ok: true,
      caller,
      voiceId: result.voiceId,
      clonedVoices,
      referenceText: result.referenceText || transcript,
    });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("voice-clone error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

/** Forget one caller's voice, here and at Sarvam. */
export async function DELETE(req: Request) {
  try {
    const userId = await requireUser();
    const caller = normalizeVoiceCaller(new URL(req.url).searchParams.get("caller"));
    const voiceId = await getUserClonedVoice(userId, caller);
    if (voiceId) await deleteClonedVoice(voiceId);
    await removeUserClonedVoice(userId, caller);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("voice delete error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
