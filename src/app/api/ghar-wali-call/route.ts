import { NextResponse } from "next/server";
import { generateGharWaliCallLine, synthesizeWithClonedVoice } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import { normalizeVoiceCaller } from "@/lib/expense";
import { getUserClonedVoice } from "@/lib/firestoreStore";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    await checkBudget("reasoning_105b", userId);
    await checkBudget("bulbul_tts", userId);

    const body = await req.json();
    const callerKey = normalizeVoiceCaller(body.caller);
    const promptCaller: "mummy" | "papa" = callerKey === "papa" ? "papa" : "mummy";
    const mood = body.mood === "angry" ? "angry" : "concerned";
    const fallbackText = sanitizePromptInput(body.fallbackText, 400);
    const nickname = sanitizePromptInput(body.nickname, 40);
    const catchphrase = sanitizePromptInput(body.catchphrase, 40);
    const appName = sanitizePromptInput(body.appName, 40);
    const goalName = sanitizePromptInput(body.goalName, 40);
    const reason = sanitizePromptInput(body.reason, 40) || "impulse_spend";
    const langCode = sanitizePromptInput(body.langCode, 10) || "hi-IN";

    // IDOR-safe: look up the signed-in user's saved voice_id for this caller from Firestore
    const voiceId = (await getUserClonedVoice(userId, callerKey)) || "";

    let line = fallbackText;
    if (!body.useExactText) {
      try {
        line = await generateGharWaliCallLine({
          caller: promptCaller,
          mood,
          nickname: nickname || undefined,
          catchphrase: catchphrase || undefined,
          appName: appName || undefined,
          amountInr: Number(body.amountInr || 0),
          weeklySpentInr: Number(body.weeklySpentInr || 0),
          weeklyBudgetInr: Number(body.weeklyBudgetInr || 1500),
          goalName: goalName || undefined,
          goalTargetInr: Number(body.goalTargetInr || 0),
          savedInr: Number(body.savedInr || 0),
          reason,
        });
        await chargeBudget("reasoning_105b");
      } catch (err) {
        if (err instanceof BudgetExhaustedError) throw err;
        console.warn("ghar-wali-call line fallback:", err);
        line = fallbackText || "Paisa bachaooo beta, rukh abhi ghar pe batati hu!";
      }
    }

    let audioBase64: string | null = null;
    let mimeType = "audio/wav";
    if (voiceId) {
      try {
        const audio = await synthesizeWithClonedVoice({
          voiceId,
          text: line,
          langCode,
        });
        audioBase64 = audio.audioBase64;
        mimeType = audio.mimeType;
        await chargeBudget("bulbul_tts");
      } catch (err) {
        if (err instanceof BudgetExhaustedError) throw err;
        console.warn("ghar-wali-call tts fallback:", err);
        audioBase64 = null;
      }
    }

    return NextResponse.json({
      line,
      caller: callerKey,
      audioBase64,
      mimeType,
      source: audioBase64 ? "live_cloned_voice" : "subtitle_only",
    });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("ghar-wali-call error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
