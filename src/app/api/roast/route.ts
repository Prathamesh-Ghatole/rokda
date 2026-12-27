import { NextResponse } from "next/server";
import {
  classifySpendWithPrism,
  generateMemeRoast,
  generateOneLinerRoast,
  translateWithMayura,
  type AgeGroup,
  type SlangStyle,
} from "@/lib/sarvam";
import { getAppCategory, getCurrentTimeWindow, getIstClock, readDb, writeDb } from "@/lib/db";
import { CURATED_CONTENT_BANK, pickUnseenContentLine } from "@/lib/content-bank";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput, sanitizeStringArray } from "@/lib/sanitize";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    await checkBudget("reasoning_105b");
    const body = await req.json();
    const ageGroup: AgeGroup = body.ageGroup || "18-22";
    const profession = sanitizePromptInput(body.profession, 40);
    const slang: SlangStyle = body.slang || "bambaiya";
    const recentRoasts = sanitizeStringArray(body.recentRoasts, 20, 120);
    const appName = sanitizePromptInput(body.appName || body.merchant, 40) || "Google Pay";
    const merchant = sanitizePromptInput(body.merchant, 40);
    const note = sanitizePromptInput(body.note, 120);
    const appCategory = getAppCategory(appName);
    const timeWindow = getCurrentTimeWindow();
    const istClock = getIstClock();
    const langCode = sanitizePromptInput(body.langCode, 10) || "en-IN";

    const db = readDb();

    // Signal 2: track how many times user opened this app today (zero fake amount).
    if (!db.appOpensToday[userId]) db.appOpensToday[userId] = {};
    db.appOpensToday[userId][appName] = (db.appOpensToday[userId][appName] || 0) + 1;
    const opensToday = db.appOpensToday[userId][appName];
    const seenIds = db.seenByUser[userId] ?? [];

    let line = "";
    let source: "content_bank" | "meme_scraper" | "sarvam_live" = "content_bank";

    // Layer 1: serve instant unseen line from backend content bank (curated + live-scraped memes).
    const allLines = [...db.contentBank, ...CURATED_CONTENT_BANK];
    const picked =
      body.mode === "app_open" || body.mode === "gpay" || body.mode === "swiggy" || body.mode === "amazon"
        ? pickUnseenContentLine({ allLines, seenIds, appCategory, timeWindow })
        : null;

    // Prefer live Sarvam 105B for non-Hinglish regional accents, custom profession, meme/tapri, or exhausted bank.
    const isHinglishBankCompatible = slang === "bambaiya" || slang === "delhi" || slang === "desi_storytime";
    const shouldCallLiveSarvam =
      !isHinglishBankCompatible ||
      !picked ||
      body.mode === "meme" ||
      body.mode === "tapri" ||
      (profession.length > 2 && opensToday % 2 === 0);

    if (picked && !shouldCallLiveSarvam) {
      line = picked.text;
      source = picked.source === "meme_scraper" ? "meme_scraper" : "content_bank";
      db.seenByUser[userId] = [picked.id, ...seenIds].slice(0, 300);
      writeDb(db);
    } else if (body.mode === "meme") {
      const res = await generateMemeRoast({
        amountInr: Number(body.amountInr ?? 250),
        merchant: appName,
        slang,
        ageGroup,
        recentRoasts,
      });
      await chargeBudget("reasoning_105b");
      line = res.line;
      source = "sarvam_live";
    } else {
      const verdict = await classifySpendWithPrism({
        triggerType: body.triggerType || "app_open",
        appName,
        merchant: merchant || undefined,
        amountInr: body.triggerType === "app_open" ? undefined : Number(body.amountInr ?? 18),
        note: `App category: ${appCategory}, opens today: ${opensToday}, time: ${timeWindow}. ${note}`.trim(),
        repeatCount: opensToday,
        monthlyViceInr: Number(body.monthlyViceInr ?? 500),
        ageGroup,
      });

      line = await generateOneLinerRoast({
        triggerType: body.triggerType || "app_open",
        appName,
        merchant: merchant || undefined,
        amountInr: body.triggerType === "app_open" ? undefined : Number(body.amountInr ?? 18),
        note: `Current local time in India is ${istClock.label} (${timeWindow}). Match the real time of day. Never mention a wrong hour.`,
        verdict,
        ageGroup,
        profession,
        slang,
        repeatCount: opensToday,
        monthlyViceInr: Number(body.monthlyViceInr ?? 500),
        recentRoasts,
      });
      await chargeBudget("reasoning_105b");
      source = "sarvam_live";
      writeDb(db);
    }

    if (langCode !== "en-IN" && langCode !== "en" && langCode !== "hinglish") {
      // Translation is another Sarvam call: check + charge.
      try {
        await checkBudget("reasoning_105b");
        line = await translateWithMayura({ input: line, targetLanguageCode: langCode });
        await chargeBudget("reasoning_105b");
      } catch (e) {
        if (e instanceof BudgetExhaustedError) {
          // Skip translation if budget is out — keep the untranslated line rather than 429 the user.
          console.warn("roast translate skipped: budget exhausted");
        } else {
          throw e;
        }
      }
    }

    return NextResponse.json({
      line,
      source,
      signals: { appName, appCategory, timeWindow, opensToday },
    });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    console.error("roast error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
