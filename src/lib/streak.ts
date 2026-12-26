export interface StreakTx {
  amountInr: number;
  createdAt: string;
}

export interface StreakFlameState {
  todaySpendInr: number;
  decayThresholdInr: number;
  decayed: boolean;
  isSundayReset: boolean;
}

// mytail: parses human relative strings ("35m ago", "5h ago", "Just now", "Today") + ISO dates.
// Upgrade to epoch ms timestamps if transactions ever need timezone-exact midnight rollovers.
export function isTodayTimestamp(createdAt: string, now: Date = new Date()): boolean {
  const s = (createdAt || "").trim().toLowerCase();
  if (!s) return false;
  if (s === "just now" || s.startsWith("today")) return true;
  const rel = s.match(/^(\d+)\s*([smh])\s*ago$/);
  if (rel) {
    const val = Number(rel[1]);
    const unit = rel[2];
    if (unit === "h") return val < 24;
    return true;
  }
  const isoDay = now.toISOString().slice(0, 10);
  return s.startsWith(isoDay);
}

/**
 * Computes whether the streak flame on /app has decayed (greyed out & tilted).
 * Decays when today's spend crosses weeklyBudget / 7 * 1.3; resets to full on Sunday.
 */
export function getStreakFlameState(
  transactions: StreakTx[],
  weeklyBudgetInr: number,
  now: Date = new Date()
): StreakFlameState {
  const isSundayReset = now.getDay() === 0;
  const budget = weeklyBudgetInr > 0 ? weeklyBudgetInr : 1500;
  const decayThresholdInr = Math.round((budget / 7) * 1.3);
  const todaySpendInr = transactions
    .filter((tx) => isTodayTimestamp(tx.createdAt, now))
    .reduce((sum, tx) => sum + tx.amountInr, 0);

  return {
    todaySpendInr,
    decayThresholdInr,
    decayed: !isSundayReset && todaySpendInr > decayThresholdInr,
    isSundayReset,
  };
}
