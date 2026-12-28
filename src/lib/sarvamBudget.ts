// Sarvam credit usage tracker persisted in Firestore at appMeta/sarvamSpend/days/{YYYY-MM-DD}.
// Per Dec 28 team decision: keep recording usage for visibility, but do NOT block on a global cap
// so judges and demos are never shut off. Includes a lightweight per-user rate guard.

import { getAdminFirestore } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const SARVAM_COSTS_INR = {
  saaras_stt: 2,
  bulbul_tts: 1,
  reasoning_105b: 3,
  document_ai: 5,
  voice_clone: 20,
} as const;

export type SarvamCostKey = keyof typeof SARVAM_COSTS_INR;

export const DAILY_BUDGET_INR = 100;

function todayKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export class BudgetExhaustedError extends Error {
  status = 429;
  budget = DAILY_BUDGET_INR;
  spent: number;
  constructor(spent: number) {
    super("sarvam_budget_exhausted");
    this.name = "BudgetExhaustedError";
    this.spent = spent;
  }
}

// mytail: in-memory per-user sliding window (200 AI calls / 10 min per instance, far above real use).
// Fine for hackathon traffic; move to Redis/Upstash if multi-instance abuse appears.
const USER_WINDOW_MS = 10 * 60 * 1000;
const USER_MAX_CALLS = 200;
const userCallLog = new Map<string, number[]>();

export function checkUserAiRateLimit(userId: string): boolean {
  const now = Date.now();
  const prev = (userCallLog.get(userId) ?? []).filter((t) => now - t < USER_WINDOW_MS);
  if (prev.length >= USER_MAX_CALLS) {
    userCallLog.set(userId, prev);
    return false;
  }
  prev.push(now);
  userCallLog.set(userId, prev);
  return true;
}

function budgetDocRef(key: string) {
  const fs = getAdminFirestore();
  return fs.collection("appMeta").doc("sarvamSpend").collection("days").doc(key);
}

async function readSpent(key: string): Promise<number> {
  try {
    const snap = await budgetDocRef(key).get();
    const data = snap.data();
    const total = data?.totalInr;
    return typeof total === "number" ? total : 0;
  } catch (err) {
    console.warn("sarvamBudget readSpent failed, treating as 0:", err);
    return 0;
  }
}

/**
 * Records visibility without blocking on the global cap (Dec 28 decision).
 * Optionally enforces per-user rate limiting when userId is provided.
 */
export async function checkBudget(
  _op: SarvamCostKey,
  userId?: string
): Promise<{ remaining: number }> {
  if (userId && !checkUserAiRateLimit(userId)) {
    throw new BudgetExhaustedError(DAILY_BUDGET_INR);
  }
  return { remaining: Number.POSITIVE_INFINITY };
}

export async function chargeBudget(
  op: SarvamCostKey
): Promise<{ spent: number; remaining: number }> {
  const key = todayKey();
  const cost = SARVAM_COSTS_INR[op];
  const ref = budgetDocRef(key);
  try {
    await ref.set(
      {
        totalInr: FieldValue.increment(cost),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn("sarvamBudget chargeBudget write failed:", err);
  }
  const spent = await readSpent(key);
  return {
    spent,
    remaining: Math.max(0, DAILY_BUDGET_INR - spent),
  };
}

export async function getBudgetStatus(): Promise<{
  dailyBudgetInr: number;
  spentInr: number;
  remainingInr: number;
  date: string;
  capEnforced: boolean;
}> {
  const key = todayKey();
  const spent = await readSpent(key);
  return {
    dailyBudgetInr: DAILY_BUDGET_INR,
    spentInr: spent,
    remainingInr: Math.max(0, DAILY_BUDGET_INR - spent),
    date: key,
    capEnforced: false,
  };
}

export function budgetExhaustedBody(e: BudgetExhaustedError) {
  return {
    error: "budget_exhausted",
    dailyBudgetInr: e.budget,
    spentInr: e.spent,
    message: "Thoda slow kar bhai, 2 minute baad fir try kar.",
  };
}
