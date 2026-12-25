export type AgeGroup = "18-22" | "23-28" | "29+";

export type SlangStyle =
  | "desi_storytime"
  | "bambaiya"
  | "hyderabadi"
  | "bihari"
  | "delhi"
  | "marathi"
  | "punjabi"
  | "bengali"
  | "south_eng";

export type ViceCategory =
  | "cigarette_pan"
  | "late_night_food"
  | "quick_commerce"
  | "drinks_party"
  | "subscription_trap"
  | "essential_need";

export interface PrismVerdict {
  isVice: boolean;
  isViceProb: number;
  category: ViceCategory;
  categoryProb: number;
  roastLevel: number; // 0..4
  inputTokens: number;
}

export interface ParsedReceipt {
  amountInr: number;
  merchant: string;
  upiId?: string;
  source: "sms" | "gmail" | "voice" | "app_open";
  rawText: string;
}

const SARVAM_BASE = "https://api.sarvam.ai";

function getSarvamKey(): string {
  const key = process.env.SARVAM_API_KEY || process.env.Sarvam_key;
  if (!key) {
    throw new Error("Missing Sarvam API key in environment (SARVAM_API_KEY or Sarvam_key).");
  }
  return key.trim().replace(/^["']|["']$/g, "");
}

/**
 * DPDP Privacy Scrubber: strips 4-8 digit OTPs/PINs and 12-16 digit card/account numbers
 * locally before any text reaches Sarvam APIs or persistence.
 */
export function stripSensitiveOtps(raw: string): string {
  return raw
    .replace(/\b(?:otp|pin|passcode|code)\s*(?:is|:|-)?\s*\d{4,8}\b/gi, "[OTP_REDACTED]")
    .replace(/\b\d{12,16}\b/g, "[ACCT_REDACTED]");
}

/**
 * Deterministic Indian UPI SMS / Gmail receipt parser (zero extra latency).
 */
export function parseIndianPaymentText(rawText: string, source: "sms" | "gmail" | "voice"): ParsedReceipt {
  const text = stripSensitiveOtps(rawText.trim());
  const amtMatch =
    text.match(/(?:rs\.?|inr|₹)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/\b([0-9]{1,6}(?:\.[0-9]{1,2})?)\s*(?:rs|rupees?|rupaye|inr)\b/i);
  const amountInr = amtMatch ? Math.round(parseFloat(amtMatch[1].replace(/,/g, ""))) : 0;

  const upiMatch = text.match(/\b([a-z0-9._-]+@[a-z]{2,20})\b/i);
  const merchMatch =
    text.match(/(?:paid to|debited.*?to|sent to|at|from)\s+([A-Za-z0-9 &._@-]{2,36})/i) ||
    upiMatch;

  const merchant = merchMatch
    ? merchMatch[1]
        .replace(/\b(on|via|upi|ref|bal|avl|using).*$/i, "")
        .replace(/[.,;:\-]+$/, "")
        .trim()
    : source === "voice"
      ? "Voice Confession"
      : "Unknown Merchant";

  return {
    amountInr: Number.isFinite(amountInr) ? amountInr : 0,
    merchant: merchant || "Unknown Merchant",
    upiId: upiMatch?.[1]?.toLowerCase(),
    source,
    rawText: text,
  };
}

/**
 * 1) Sarvam Prism (POST /v2/systemone) — 50ms calibrated System-1 vice & pattern triage.
 */
export async function classifySpendWithPrism(input: {
  triggerType: "app_open" | "payment" | "confession";
  appName?: string;
  merchant?: string;
  amountInr?: number;
  note?: string;
  repeatCount: number;
  monthlyViceInr: number;
  ageGroup: AgeGroup;
}): Promise<PrismVerdict> {
  const res = await fetch(`${SARVAM_BASE}/v2/systemone`, {
    method: "POST",
    headers: {
      "api-subscription-key": getSarvamKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sarvam-prism",
      state: { ...input, note: input.note ? stripSensitiveOtps(input.note) : undefined },
      questions: {
        is_vice: {
          type: "noul",
          instructions:
            "Is this spend or payment-app open likely an avoidable impulse, repeat micro-vice (₹18-₹30 tapri/cigarette, ₹125 Monster, late-night Swiggy/Zepto), or splurge?",
          criteria: {
            true: "Avoidable habit spend, tapri/smoke, impulse food/quick-commerce, or repeat leak",
            false: "Essential bill, groceries, rent, commute, or medical need",
          },
        },
        vice_category: {
          type: "choice",
          instructions: "Classify into the closest Indian spending category.",
          criteria: {
            cigarette_pan: "Cigarette, sutta, pan shop, tapri, ₹18-₹35 smoke/chai repeat",
            late_night_food: "Swiggy, Zomato, cafe, restaurant, midnight craving",
            quick_commerce: "Zepto, Blinkit, Instamart, Monster can, impulse order",
            drinks_party: "Alcohol, bar, clubbing, weekend party splurge",
            subscription_trap: "OTT, auto-debit, unused subscription, gaming top-up",
            essential_need: "Rent, electricity, medicine, train/metro, groceries",
          },
        },
        roast_level: {
          type: "score",
          instructions: "How sharp should the silent 1-liner Indian roast notification be?",
          criteria: ["Chill", "Mild", "Sarcastic", "Savage", "Nuclear"],
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Sarvam Prism failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }

  const data = await res.json();
  const isViceProb = Number(data?.answers?.is_vice?.noul ?? 0.5);
  const category = (data?.answers?.vice_category?.choice ?? "quick_commerce") as ViceCategory;
  const categoryProb = Number(data?.answers?.vice_category?.probabilities?.[category] ?? 0.5);
  const roastLevel = Math.round(Number(data?.answers?.roast_level?.score ?? 2));

  return {
    isVice: isViceProb >= 0.5,
    isViceProb,
    category,
    categoryProb,
    roastLevel: Math.max(0, Math.min(4, roastLevel)),
    inputTokens: Number(data?.usage?.input_tokens ?? 0),
  };
}

const AGE_PERSONA: Record<AgeGroup, string> = {
  "18-22": "College student (18-22). Tease about pocket money, hostel broke life, or calling their dad.",
  "23-28": "Early-career Indian (23-28). Tease about salary vanishing by the 10th, skipped SIPs, or Goa trip cancelling.",
  "29+": "Adulting Indian (29+). Dry sarcasm about EMIs and pretending ₹400 orders don't add up.",
};

const SLANG_PERSONA: Record<SlangStyle, string> = {
  desi_storytime: "Deadpan Indian middle-class animated-storytime sarcasm ('bhai dekh...', 'matlab hadh hoti hai').",
  bambaiya: "Mumbai Tapori street Hinglish ('kya bolti public', 'kya re mamu', 'bhidu', 'dhuein me uda diya').",
  hyderabadi: "Hyderabadi Deccani Hinglish ('kya miya', 'baigan ke baatan nakko karo', 'haule ho gaye kya').",
  bihari: "Bihari / Bhojpuri-tinted Hinglish ('ka ho babua', 'paisa ped pe phalta hai ka', 'tanik control karo').",
  delhi: "Delhi NCR bro Hinglish ('bhai sahab', 'kothi bangle wale', 'zyaada Ambani ban raha hai').",
  marathi: "Pune/Mumbai Marathi-Hinglish ('kay re bhau', 'lai paise aale ka', 'bapala sangto thamb').",
  punjabi: "Punjabi / Chandigarh Hinglish ('oye paaji', 'ki haal aa', 'roz roz uda ke kithhe jaana hai').",
  bengali: "Kolkata Bong-Hinglish ('ki dada', 'abar kharcha?!', 'pocket faka hoye jabe').",
  south_eng: "Bangalore / Chennai Macha-style Indian English ('ayyo macha', 'again da?!', 'rent due in 5 days bro').",
};

/**
 * 2) Sarvam 105B (POST /v2/chat/completions) — Strictly non-repeating 1-liner roast generator.
 * Uses reasoning_effort: "none" for sub-second response & pre-warmed <50ms popup caching.
 */
export async function generateOneLinerRoast(params: {
  triggerType: "app_open" | "payment" | "confession";
  appName?: string;
  merchant?: string;
  amountInr?: number;
  note?: string;
  verdict: PrismVerdict;
  ageGroup: AgeGroup;
  slang: SlangStyle;
  repeatCount: number;
  monthlyViceInr: number;
  recentRoasts: string[];
}): Promise<string> {
  // mytail: keeping last 15 roasts in prompt handles session uniqueness; above ~500 lines use semantic dedupe.
  const avoidList = params.recentRoasts.slice(0, 15);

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
            "You write ultra-short, funny, sarcastic Indian push notifications for Rokda to stop impulse spending.",
            "Output ONLY ONE punchy sentence (max 15 words, max 115 chars). No quotes, no hashtags, no explanation.",
            "Never repeat or closely paraphrase any line in RECENT_ROASTS_TO_AVOID.",
          ].join("\n"),
        },
        {
          role: "user",
          content: JSON.stringify({
            trigger: params.triggerType,
            app: params.appName || null,
            merchant: params.merchant || null,
            amount_inr: params.amountInr ?? null,
            note: params.note ? stripSensitiveOtps(params.note) : null,
            vice: params.verdict.category,
            repeat_count: params.repeatCount,
            monthly_burn_inr: params.monthlyViceInr,
            roast_level: params.verdict.roastLevel,
            age_persona: AGE_PERSONA[params.ageGroup],
            slang_style: SLANG_PERSONA[params.slang],
            RECENT_ROASTS_TO_AVOID: avoidList,
          }),
        },
      ],
      temperature: 0.92,
      max_tokens: 120,
    }),
  });

  if (!res.ok) {
    throw new Error(`Sarvam 105B failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }

  const data = await res.json();
  const raw: string = data?.choices?.[0]?.message?.content || "";
  const line = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)[0]
    ?.replace(/^["']|["']$/g, "")
    .trim();

  if (line && !avoidList.includes(line)) return line;

  const fallbacks = [
    "Kya re mamu, zyada paisa aa gaya kya tere paas?",
    `Phir se ₹${params.amountInr ?? 18}? Tere baap ko call karu kya?`,
    "UPI PIN daalne se pehle apna bank balance dekh le ek baar.",
  ];
  return fallbacks.find((f) => !avoidList.includes(f)) || fallbacks[0];
}

/**
 * 3) Saaras v4 (POST /speech-to-text) — 2-second Hinglish/Hindi/Marathi voice confession.
 * Audio bytes are processed in memory and never persisted (DPDP compliant).
 */
export async function transcribeConfession(audioBlob: Blob, filename = "confession.webm"): Promise<{
  transcript: string;
  languageCode: string;
  languageProbability: number;
}> {
  const form = new FormData();
  form.append("file", audioBlob, filename);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");

  const res = await fetch(`${SARVAM_BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": getSarvamKey() },
    body: form,
  });

  if (!res.ok) {
    throw new Error(`Saaras v4 failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }

  const data = await res.json();
  return {
    transcript: String(data?.transcript ?? "").trim(),
    languageCode: String(data?.language_code ?? "hi-IN"),
    languageProbability: Number(data?.language_probability ?? 0),
  };
}
