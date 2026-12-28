import { NextResponse } from "next/server";
import { generateGharWaliCallLine, sayInLanguage, synthesizeRoastWithBulbul, synthesizeWithClonedVoice } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import { normalizeVoiceCaller, type VoiceCallerKey } from "@/lib/expense";
import { getUserClonedVoice } from "@/lib/firestoreStore";
import { BudgetExhaustedError, budgetExhaustedBody, chargeBudget, checkBudget } from "@/lib/sarvamBudget";

/** Sarvam's own voices, for callers who have not recorded theirs. */
const STOCK_VOICE: Record<VoiceCallerKey, string> = { mummy: "priya", papa: "aditya", dadi: "priya", partner: "priya", friend: "aditya" };
const rupees = (v: unknown) => Math.min(Math.max(Math.round(Number(v) || 0), 0), 10_000_000);

/** What the caller says about this spend, spoken in their own voice if they recorded one. */
export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    await checkBudget("reasoning_105b", userId);
    await checkBudget("bulbul_tts", userId);

    const body = await req.json();
    const caller = normalizeVoiceCaller(body.caller);
    const appLang = sanitizePromptInput(body.appLang, 10);
    const langCode = /^[a-z]{2}-IN$/.test(appLang) && appLang !== "en-IN" ? appLang : "hi-IN";

    // The signed-in user's own voices only. The client never sends a voice id.
    const voice = getUserClonedVoice(userId, caller);
    let line: string;
    try {
      line = await generateGharWaliCallLine({
        caller,
        nickname: sanitizePromptInput(body.nickname, 40),
        catchphrase: sanitizePromptInput(body.catchphrase, 40),
        appName: sanitizePromptInput(body.appName, 40),
        amountInr: rupees(body.amountInr),
        weeklySpentInr: rupees(body.weeklySpentInr),
        weeklyBudgetInr: rupees(body.weeklyBudgetInr),
        goalName: sanitizePromptInput(body.goalName, 40),
      });
      await chargeBudget("reasoning_105b");
    } catch (err) {
      if (err instanceof BudgetExhaustedError) throw err;
      console.warn("call line fallback:", err);
      line = sanitizePromptInput(body.fallbackText, 200) || "Beta, paise bachao. Ye baad mein bhi le sakte ho.";
    }

    // Both voices need the language's own script; Hinglish readers still see English letters.
    const spoken = await sayInLanguage(line, langCode);
    const voiceId = await voice;
    let audio: { audioBase64: string; mimeType: string } | null = null;
    try {
      audio = voiceId
        ? await synthesizeWithClonedVoice({ voiceId, text: spoken, langCode })
        : await synthesizeRoastWithBulbul({ text: spoken, langCode, speaker: STOCK_VOICE[caller] });
      await chargeBudget("bulbul_tts");
    } catch (err) {
      if (err instanceof BudgetExhaustedError) throw err;
      console.warn("call audio failed:", err);
    }

    return NextResponse.json({
      line: appLang === langCode ? spoken : line,
      caller,
      audioBase64: audio?.audioBase64 ?? null,
      mimeType: audio?.mimeType,
      source: !audio ? "subtitle_only" : voiceId ? "cloned_voice" : "stock_voice",
    });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError) return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("ghar-wali-call error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
