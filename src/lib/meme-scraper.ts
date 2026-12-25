import { readDb, writeDb, type AppCategory, type ContentLine } from "./db";
import { stripSensitiveOtps } from "./sarvam";

const SARVAM_BASE = "https://api.sarvam.ai";

function getSarvamKey(): string {
  const key = process.env.SARVAM_API_KEY || process.env.Sarvam_key;
  if (!key) throw new Error("Missing Sarvam API key");
  return key.trim().replace(/^["']|["']$/g, "");
}

export interface RawMemeCandidate {
  title: string;
  source: string;
}

/**
 * Fetches live trending Indian pop-culture / meme hooks from free public feeds:
 * 1) Google Trends India RSS
 * 2) Reddit public JSON feeds (r/indiamemes, r/bollywoodmemes)
 */
export async function fetchTrendingIndianMemes(limit = 10): Promise<RawMemeCandidate[]> {
  const results: RawMemeCandidate[] = [];

  // 1) Google Trends India RSS
  try {
    const res = await fetch("https://trends.google.com/trending/rss?geo=IN", {
      headers: { "User-Agent": "RokdaMemeEngine/1.0" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const xml = await res.text();
      const matches = [...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([^<\]]+)(?:\]\]>)?<\/title>/gi)];
      for (const m of matches.slice(0, 5)) {
        const title = m[1]?.trim();
        if (title && title.length > 2) {
          results.push({ title, source: "google_trends_in" });
        }
      }
    }
  } catch {
    // Graceful fallback if network is restricted
  }

  // 2) Reddit Indian meme subreddits (public .json)
  for (const sub of ["indiamemes", "bollywoodmemes"]) {
    try {
      const res = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=6`, {
        headers: { "User-Agent": "RokdaMemeEngine/1.0 (by /u/rokda_app)" },
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = await res.json();
        const posts = json?.data?.children ?? [];
        for (const p of posts) {
          const d = p?.data;
          if (!d || d.over_18 || d.stickied) continue;
          const title = String(d.title || "").trim();
          if (title.length >= 6 && title.length <= 120) {
            results.push({ title, source: `reddit_r_${sub}` });
          }
        }
      }
    } catch {
      // Continue with other sources
    }
  }

  // Always append evergreen Indian meme formats after live feeds so Prism safety filtering never leaves a run empty
  const evergreen: RawMemeCandidate[] = [
    { title: "Dekh raha hai Binod", source: "evergreen_in" },
    { title: "Hera Pheri 21 din mein paisa double", source: "evergreen_in" },
    { title: "Shark Tank Ashneer yeh sab doglapan hai", source: "evergreen_in" },
    { title: "Panchayat Banrakas gazab beizzati hai", source: "evergreen_in" },
    { title: "TMKOC Jethalal pagal aurat / chai piyo biscuit khao", source: "evergreen_in" },
  ];
  results.push(...evergreen);

  return results.slice(0, limit);
}

/**
 * Sarvam Prism brand-safety + app-category gate:
 * Drops politics, religion, NSFW, and hate speech; maps safe memes to upi | food | quick_commerce | shopping.
 */
async function gateMemeWithPrism(candidate: RawMemeCandidate): Promise<{
  safe: boolean;
  appCategory: AppCategory;
}> {
  try {
    const res = await fetch(`${SARVAM_BASE}/v2/systemone`, {
      method: "POST",
      headers: {
        "api-subscription-key": getSarvamKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sarvam-prism",
        state: { meme_title: stripSensitiveOtps(candidate.title), source: candidate.source },
        questions: {
          brand_safe: {
            type: "noul",
            instructions: "Is this meme topic safe, lighthearted, and free of politics, religion, violence, hate, or NSFW?",
            criteria: {
              true: "Fun pop-culture, Bollywood, cricket, everyday Indian life, or harmless meme",
              false: "Politics, religion, tragedy, NSFW, slurs, or sensitive news",
            },
          },
          best_app: {
            type: "choice",
            instructions: "Which Indian spending app category fits this joke best?",
            criteria: {
              upi: "General UPI impulse spends on GPay/PhonePe/Paytm",
              food: "Food cravings on Swiggy/Zomato",
              quick_commerce: "10-minute impulse carts on Zepto/Blinkit",
              shopping: "Online shopping splurges on Amazon/Flipkart/Myntra",
            },
          },
        },
      }),
    });
    if (!res.ok) return { safe: false, appCategory: "upi" };
    const data = await res.json();
    const safeProb = Number(data?.answers?.brand_safe?.noul ?? 0);
    const appCategory = (data?.answers?.best_app?.choice ?? "upi") as AppCategory;
    return { safe: safeProb >= 0.55, appCategory };
  } catch {
    return { safe: false, appCategory: "upi" };
  }
}

/**
 * Mints a crisp 6-10 word / <=74 char Indian Hinglish roast from a brand-safe viral meme hook via Sarvam 105B.
 */
async function mintMemeOneLiner(hook: string, appCategory: AppCategory, existingTexts: Set<string>): Promise<string | null> {
  try {
    const res = await fetch(`${SARVAM_BASE}/v2/chat/completions`, {
      method: "POST",
      headers: {
        "api-subscription-key": getSarvamKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sarvam-105b",
        reasoning_effort: "none",
        messages: [
          {
            role: "system",
            content: [
              "Turn this Indian trending meme/topic into ONE ultra-short, sharp push notification to stop someone from spending money.",
              "HARD LIMIT: 6 to 10 words, MAX 70 characters. Natural spoken Indian Hinglish. No quotes, no hashtags, no emojis.",
              "Grammar must make 100% real-world sense. Sound like a witty Mumbai friend, never preachy.",
            ].join("\n"),
          },
          {
            role: "user",
            content: JSON.stringify({ trending_meme: hook, app_category: appCategory }),
          },
        ],
        temperature: 0.72,
        max_tokens: 90,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = String(data?.choices?.[0]?.message?.content ?? "");
    const line = raw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)[0]
      ?.replace(/^["'“]|["'”]$/g, "")
      .trim();

    if (!line) return null;
    const words = line.split(/\s+/).length;
    if (line.length > 74 || words < 4 || words > 12) return null;
    if (/#|budgeting|financial|chill raha|kisko dega/i.test(line)) return null;
    if (existingTexts.has(line.toLowerCase())) return null;
    return line;
  } catch {
    return null;
  }
}

/**
 * Full Automated Viral Meme Scraper Engine:
 * Fetch live Indian trends -> Prism safety/category gate -> Sarvam 105B roast minting -> Persist to contentBank.
 */
export async function runViralMemeScraper(maxNewLines = 4): Promise<{
  scrapedCount: number;
  minted: ContentLine[];
  totalBankSize: number;
}> {
  const db = readDb();
  const existingTexts = new Set(db.contentBank.map((c) => c.text.toLowerCase()));
  const candidates = await fetchTrendingIndianMemes(12);
  const minted: ContentLine[] = [];

  for (const cand of candidates) {
    if (minted.length >= maxNewLines) break;
    const gate = await gateMemeWithPrism(cand);
    if (!gate.safe) continue;

    const text = await mintMemeOneLiner(cand.title, gate.appCategory, existingTexts);
    if (!text) continue;

    existingTexts.add(text.toLowerCase());
    const entry: ContentLine = {
      id: `meme_${Date.now()}_${minted.length}`,
      text,
      appCategory: gate.appCategory,
      timeWindow: "any",
      source: "meme_scraper",
      memeHook: cand.title.slice(0, 80),
      createdAt: new Date().toISOString(),
    };
    minted.push(entry);
    db.contentBank.unshift(entry);
  }

  db.contentBank = db.contentBank.slice(0, 300);
  db.lastMemeScrapeAt = new Date().toISOString();
  writeDb(db);

  return {
    scrapedCount: candidates.length,
    minted,
    totalBankSize: db.contentBank.length,
  };
}
