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
  const at = new Date(createdAt);
  return !Number.isNaN(at.getTime()) && at.toDateString() === now.toDateString();
}

/** "10:42 pm", "Yesterday" or "26 Dec". Old demo rows already hold display text. */
export function formatWhen(createdAt: string, now: Date = new Date()): string {
  const at = new Date(createdAt);
  if (!/^\d{4}-/.test(createdAt) || Number.isNaN(at.getTime())) return createdAt;
  if (at.toDateString() === now.toDateString())
    return at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (at.toDateString() === yesterday.toDateString()) return "Yesterday";
  return at.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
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
