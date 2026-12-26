import { NextResponse } from "next/server";
import { generateGharWaliCallLine, synthesizeWithClonedVoice } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const voiceId = String(body.voiceId || "").trim();
    const caller = body.caller === "papa" ? "papa" : "mummy";
    const mood = body.mood === "angry" ? "angry" : "concerned";
    const fallbackText = String(body.fallbackText || "").trim();

    // 1. Generate live reasoning-aware line via Sarvam 105B (unless a fixed test line was passed)
    let line = fallbackText;
    if (!body.useExactText) {
      try {
        line = await generateGharWaliCallLine({
          caller,
          mood,
          nickname: body.nickname ? String(body.nickname) : undefined,
          catchphrase: body.catchphrase ? String(body.catchphrase) : undefined,
          appName: body.appName ? String(body.appName) : undefined,
          amountInr: Number(body.amountInr || 0),
          weeklySpentInr: Number(body.weeklySpentInr || 0),
          weeklyBudgetInr: Number(body.weeklyBudgetInr || 1500),
          goalName: body.goalName ? String(body.goalName) : undefined,
          goalTargetInr: Number(body.goalTargetInr || 0),
          savedInr: Number(body.savedInr || 0),
          reason: String(body.reason || "impulse_spend"),
        });
      } catch {
        line = fallbackText || "Paisa bachaooo beta, rukh abhi ghar pe batati hu!";
      }
    }

    // 2. If user has a trained Sarvam voice_id, synthesize live cloned audio (never degrade to synthetic TTS!)
    let audioBase64: string | null = null;
    let mimeType = "audio/wav";
    if (voiceId) {
      try {
        const audio = await synthesizeWithClonedVoice({
          voiceId,
          text: line,
          langCode: body.langCode ? String(body.langCode) : "hi-IN",
        });
        audioBase64 = audio.audioBase64;
        mimeType = audio.mimeType;
      } catch {
        audioBase64 = null;
      }
    }

    return NextResponse.json({
      line,
      audioBase64,
      mimeType,
      source: audioBase64 ? "live_cloned_voice" : "subtitle_only",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ghar Wali Awaz call generation failed" },
      { status: 500 }
    );
  }
}
