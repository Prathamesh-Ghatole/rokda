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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || "u_default");
    const ageGroup: AgeGroup = body.ageGroup || "18-22";
    const profession: string = String(body.profession || "").slice(0, 60);
    const slang: SlangStyle = body.slang || "bambaiya";
    const recentRoasts: string[] = Array.isArray(body.recentRoasts) ? body.recentRoasts : [];
    const appName = String(body.appName || body.merchant || "Google Pay");
    const appCategory = getAppCategory(appName);
    const timeWindow = getCurrentTimeWindow();
    const istClock = getIstClock();
    const langCode = String(body.langCode || "en-IN");

    const db = readDb();

    // Signal 2: Track how many times user opened this app today (realistic 2-signal context, zero fake amount!)
    if (!db.appOpensToday[userId]) db.appOpensToday[userId] = {};
    db.appOpensToday[userId][appName] = (db.appOpensToday[userId][appName] || 0) + 1;
    const opensToday = db.appOpensToday[userId][appName];
    const seenIds = db.seenByUser[userId] ?? [];

    let line = "";
    let source: "content_bank" | "meme_scraper" | "sarvam_live" = "content_bank";

    // Layer 1: Serve instant unseen line from Backend Content Bank (Curated + Live Scraped Memes)
    const allLines = [...db.contentBank, ...CURATED_CONTENT_BANK];
    const picked =
      body.mode === "app_open" || body.mode === "gpay" || body.mode === "swiggy" || body.mode === "amazon"
        ? pickUnseenContentLine({ allLines, seenIds, appCategory, timeWindow })
        : null;

    // Prefer live Sarvam 105B for non-Hinglish regional accents, custom profession, meme/tapri, or exhausted bank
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
      line = res.line;
      source = "sarvam_live";
    } else {
      const verdict = await classifySpendWithPrism({
        triggerType: body.triggerType || "app_open",
        appName,
        merchant: body.merchant,
        amountInr: body.triggerType === "app_open" ? undefined : Number(body.amountInr ?? 18),
        note: `App category: ${appCategory}, opens today: ${opensToday}, time: ${timeWindow}`,
        repeatCount: opensToday,
        monthlyViceInr: Number(body.monthlyViceInr ?? 500),
        ageGroup,
      });

      line = await generateOneLinerRoast({
        triggerType: body.triggerType || "app_open",
        appName,
        merchant: body.merchant,
        amountInr: body.triggerType === "app_open" ? undefined : Number(body.amountInr ?? 18),
        note: `Current local time in India is ${istClock.label} (${timeWindow}). Match the real time of day — never mention a wrong hour.`,
        verdict,
        ageGroup,
        profession,
        slang,
        repeatCount: opensToday,
        monthlyViceInr: Number(body.monthlyViceInr ?? 500),
        recentRoasts,
      });
      source = "sarvam_live";
      writeDb(db);
    }

    if (langCode !== "en-IN" && langCode !== "en" && langCode !== "hinglish") {
      line = await translateWithMayura({ input: line, targetLanguageCode: langCode });
    }

    return NextResponse.json({
      line,
      source,
      signals: { appName, appCategory, timeWindow, opensToday },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate roast" },
      { status: 500 }
    );
  }
}
