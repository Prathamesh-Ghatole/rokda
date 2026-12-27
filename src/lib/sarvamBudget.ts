// Global Rs.100/day Sarvam credit tracker. One knob (DAILY_BUDGET_INR), one
// counter per UTC day persisted in Firestore at appMeta/sarvamSpend/{YYYY-MM-DD}.
// Every Sarvam-calling route does checkBudget(op) at the top and chargeBudget(op)
// after a successful call. Firestore FieldValue.increment() makes this race-free
// across concurrent Vercel serverless invocations.

import { getAdminFirestore } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// Rough per-call cost in INR. Hackathon demo values — adjust to real Sarvam
// pricing when known. These exist so one expensive op burns more budget than
// a cheap one, not for accounting precision.
export const SARVAM_COSTS_INR = {
  saaras_stt: 2, // per voice transcription
  bulbul_tts: 1, // per TTS synthesis
  reasoning_105b: 3, // per LLM call (roast, why-broke, parse-sms, ghar-wali-call, scan-bill)
  document_ai: 5, // per bill OCR
  voice_clone: 20, // per clone
} as const;

export type SarvamCostKey = keyof typeof SARVAM_COSTS_INR;

export const DAILY_BUDGET_INR = 100; // single knob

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

function budgetDocRef(key: string) {
  // appMeta/sarvamSpend is a doc; per-day entries live under its "days" subcollection.
  // Using a subcollection keeps the model clean and matches COORD spec
  // (appMeta/sarvamSpend/{YYYY-MM-DD}).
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

export async function checkBudget(op: SarvamCostKey): Promise<{ remaining: number }> {
  const key = todayKey();
  const spent = await readSpent(key);
  const cost = SARVAM_COSTS_INR[op];
  if (spent + cost > DAILY_BUDGET_INR) {
    throw new BudgetExhaustedError(spent);
  }
  return { remaining: DAILY_BUDGET_INR - spent };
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
}> {
  const key = todayKey();
  const spent = await readSpent(key);
  return {
    dailyBudgetInr: DAILY_BUDGET_INR,
    spentInr: spent,
    remainingInr: Math.max(0, DAILY_BUDGET_INR - spent),
    date: key,
  };
}

// Helper so route handlers can return a consistent 429 body without importing
// NextResponse here.
export function budgetExhaustedBody(e: BudgetExhaustedError) {
  return {
    error: "budget_exhausted",
    dailyBudgetInr: e.budget,
    spentInr: e.spent,
    message: "Aaj ke free credits khatam. Kal fir try kar.",
  };
}
