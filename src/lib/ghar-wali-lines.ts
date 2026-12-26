export type GharWaliCaller = "mummy" | "papa";
export type GharWaliMood = "concerned" | "angry";

export interface GharWaliLine {
  voice: GharWaliCaller;
  lineId: string;
  mood: GharWaliMood;
  viceCategory: "late_night_food" | "micro_vice" | "electronics" | "weekend_overbudget" | "big_spend" | "general";
  text: string;
}

/** Hard beta sunset: Dec 30 2026 23:59 IST — source of truth, no overrides. */
export const GHAR_WALI_AWAZ_ENDS_AT = new Date("2026-12-30T23:59:00+05:30");

export function isGharWaliAwazWindowOpen(now: Date = new Date()): boolean {
  return now.getTime() < GHAR_WALI_AWAZ_ENDS_AT.getTime();
}

export function getGharWaliDaysLeft(now: Date = new Date()): number {
  const diffMs = GHAR_WALI_AWAZ_ENDS_AT.getTime() - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export const GHAR_WALI_TEST_LINE: GharWaliLine = {
  voice: "papa",
  lineId: "test-call",
  mood: "angry",
  viceCategory: "general",
  text: "Beta, yeh Rokda ka test call hai. Jab real mein tune galti ki, main sach mein shout karunga.",
};

export const GHAR_WALI_FAREWELL_LINES: Record<GharWaliCaller, string> = {
  mummy: "Beta, beta khatam ho gaya. Ab khud hi paisa bachaana seekh le, theek hai?",
  papa: "Beta khatam. Ab bina phone kiye hi samajhdari dikhaana. Shabash.",
};

export const GHAR_WALI_LINES: GharWaliLine[] = [
  // 5 Mummy lines (concerned tone)
  {
    voice: "mummy",
    lineId: "m1",
    mood: "concerned",
    viceCategory: "late_night_food",
    text: "Itni raat ko Swiggy? Phir pet kharaab hoga beta.",
  },
  {
    voice: "mummy",
    lineId: "m2",
    mood: "concerned",
    viceCategory: "late_night_food",
    text: "Zomato pe itna kyun? Ghar ka khaana nahi pasand aa raha?",
  },
  {
    voice: "mummy",
    lineId: "m3",
    mood: "concerned",
    viceCategory: "general",
    text: "Beta Goa jaane ke paise nahi bachenge iss haalat mein.",
  },
  {
    voice: "mummy",
    lineId: "m4",
    mood: "concerned",
    viceCategory: "late_night_food",
    text: "Phir se Zepto? Fridge khaali hai kya?",
  },
  {
    voice: "mummy",
    lineId: "m5",
    mood: "concerned",
    viceCategory: "micro_vice",
    text: "Mera doodh ka account khaali hai, teri tapri ki chai kaise aati hai?",
  },
  // 5 Papa lines (controlled-rage tone)
  {
    voice: "papa",
    lineId: "p1",
    mood: "angry",
    viceCategory: "weekend_overbudget",
    text: "Tune phir se Zomato pe paise phenk diye? Dimaag ka istemal kar.",
  },
  {
    voice: "papa",
    lineId: "p2",
    mood: "angry",
    viceCategory: "electronics",
    text: "Paise ped pe lage hain? Amazon pe itna kharcha?",
  },
  {
    voice: "papa",
    lineId: "p3",
    mood: "angry",
    viceCategory: "big_spend",
    text: "Beta, salary se zyada kharcha? Ghar aake baat karte hain.",
  },
  {
    voice: "papa",
    lineId: "p4",
    mood: "angry",
    viceCategory: "electronics",
    text: "Flipkart pe fir se? Jo cheez chahiye zarurat ki thi?",
  },
  {
    voice: "papa",
    lineId: "p5",
    mood: "angry",
    viceCategory: "general",
    text: "Rukh, main maa ko bulata hu ab.",
  },
];

export interface PickCallerInput {
  appName?: string;
  amountInr: number;
  repeatCountToday: number;
  weeklySpentInr: number;
  weeklyBudgetInr: number;
  now?: Date;
}

export interface PickCallerResult {
  caller: GharWaliCaller;
  mood: GharWaliMood;
  line: GharWaliLine;
  matchedEscalation: boolean;
  reason: string;
}

/**
 * Pure vice-based caller router (users don't pick who calls, Rokda picks):
 * - Late-night food (Swiggy/Zomato/Zepto/Blinkit after 22:00) -> Mummy concerned
 * - Repeat micro-vice (>= 3 today) -> Mummy concerned
 * - Impulse electronics (Amazon/Flipkart > ₹500) -> Papa angry
 * - Weekend over-budget breach (Sat/Sun crossing weekly cap) -> Papa angry
 * - Catastrophic single spend (> ₹1000) -> Papa angry
 * - Default fallback -> Mummy concerned
 */
export function pickCaller(input: PickCallerInput): PickCallerResult {
  const now = input.now ?? new Date();
  const hour = now.getHours();
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const app = (input.appName || "").toLowerCase();
  const isFoodApp = /swiggy|zomato|zepto|blinkit|instamart/.test(app);
  const isShoppingApp = /amazon|flipkart|myntra/.test(app);
  const isWeekend = day === 0 || day === 6;
  const overBudget = input.weeklyBudgetInr > 0 && input.weeklySpentInr >= input.weeklyBudgetInr;

  if (input.amountInr > 1000) {
    return {
      caller: "papa",
      mood: "angry",
      line: GHAR_WALI_LINES.find((l) => l.lineId === "p3")!,
      matchedEscalation: true,
      reason: "catastrophic_single_spend",
    };
  }

  if (isShoppingApp && (input.amountInr > 500 || input.amountInr === 0)) {
    const lineId = app.includes("flipkart") ? "p4" : "p2";
    return {
      caller: "papa",
      mood: "angry",
      line: GHAR_WALI_LINES.find((l) => l.lineId === lineId)!,
      matchedEscalation: true,
      reason: "impulse_electronics",
    };
  }

  if (isWeekend && overBudget) {
    return {
      caller: "papa",
      mood: "angry",
      line: GHAR_WALI_LINES.find((l) => l.lineId === "p1")!,
      matchedEscalation: true,
      reason: "weekend_overbudget",
    };
  }

  if (isFoodApp && (hour >= 22 || hour < 4)) {
    const lineId = app.includes("zepto") ? "m4" : app.includes("zomato") ? "m2" : "m1";
    return {
      caller: "mummy",
      mood: "concerned",
      line: GHAR_WALI_LINES.find((l) => l.lineId === lineId)!,
      matchedEscalation: true,
      reason: "late_night_food",
    };
  }

  if (input.repeatCountToday >= 3) {
    return {
      caller: "mummy",
      mood: "concerned",
      line: GHAR_WALI_LINES.find((l) => l.lineId === "m5")!,
      matchedEscalation: true,
      reason: "repeat_micro_vice",
    };
  }

  // Fallback for active food/UPI escalation when weekly budget is already > 75%
  if (input.weeklyBudgetInr > 0 && input.weeklySpentInr / input.weeklyBudgetInr >= 0.75) {
    return {
      caller: "mummy",
      mood: "concerned",
      line: GHAR_WALI_LINES.find((l) => l.lineId === "m3")!,
      matchedEscalation: true,
      reason: "high_weekly_spend",
    };
  }

  return {
    caller: "mummy",
    mood: "concerned",
    line: GHAR_WALI_LINES.find((l) => l.lineId === "m3")!,
    matchedEscalation: false,
    reason: "default_fallback",
  };
}

export function getPrebakedAudioPath(caller: GharWaliCaller, lineId: string, mood: GharWaliMood): string {
  return `/audio/incoming-call/${caller}/${lineId}-${mood}.mp3`;
}
