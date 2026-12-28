import type { PrimaryTag } from "./expense.ts";
import { isSpend, type LedgerTx } from "./ledger-sync.ts";

/** Budgets, the savings jar and what the ledger says about habits. Pure functions: no screen decides a number by itself. */

export const GOALS = ["trip", "phone", "ride", "home", "wedding", "safety", "other"] as const;
export type GoalKind = (typeof GOALS)[number];

/** Money that really stayed: a purchase skipped, what was left of a week, or put in by hand. */
export interface JarEntry {
  at: string;
  inr: number;
  why: "skip" | "week" | "own";
  week?: string; // for "week": the Monday it is about, so a week is banked once
}

const DAY = 86_400_000;
const round = (n: number) => Math.round(n);
/** Dates move by calendar days, so a change of clocks cannot shift them. */
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const weekStart = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);

export const savedIn = (jar: JarEntry[]) => jar.reduce((n, e) => n + e.inr, 0);
export const weeklyOf = (monthly: number) => Math.round((monthly * 12) / 52 / 10) * 10;

export const spendsBetween = (txs: LedgerTx[], from: Date, to: Date) =>
  txs.filter((tx) => isSpend(tx) && Date.parse(tx.createdAt) >= from.getTime() && Date.parse(tx.createdAt) < to.getTime());
const sum = (txs: LedgerTx[]) => txs.reduce((n, tx) => n + tx.amountInr, 0);

export interface Pot {
  budget: number;
  spent: number;
  saved: number; // moved from this budget to the jar, so it cannot be spent as well
  left: number; // below zero once overspent
  gone: number; // share of the budget spent or saved, 0 to 1
  passed: number; // share of the time passed, counting today
  perDay: number; // what is left for each remaining day, today included
}
function pot(txs: LedgerTx[], budget: number, jar: JarEntry[], from: Date, to: Date, now: Date): Pot {
  const spent = sum(spendsBetween(txs, from, to));
  const days = daysBetween(from, to);
  const day = daysBetween(from, addDays(now, 0)) + 1;
  const saved = savedIn(jar.filter((e) => Date.parse(e.at) >= from.getTime() && Date.parse(e.at) < to.getTime()));
  const left = budget - spent - saved;
  return { budget, spent: round(spent), saved, left: round(left), gone: budget ? Math.min(1, (spent + saved) / budget) : 0, passed: day / days, perDay: Math.max(0, Math.floor(left / (days - day + 1))) };
}
// Skipped purchases come out of this week. Last week's leftovers come out of the month only; money added by hand came from elsewhere.
export const weekPot = (txs: LedgerTx[], budget: number, jar: JarEntry[], now = new Date()) => pot(txs, budget, jar.filter((e) => e.why === "skip"), weekStart(now), addDays(weekStart(now), 7), now);
export const monthPot = (txs: LedgerTx[], budget: number, jar: JarEntry[], now = new Date()) => pot(txs, budget, jar.filter((e) => e.why !== "own"), monthStart(now), new Date(now.getFullYear(), now.getMonth() + 1, 1), now);

export interface Bar {
  at: Date;
  all: number;
  barbaad: number;
  today: boolean;
  future: boolean;
}
/** Spending per day from `from` up to, not including, `to`. */
export function bars(txs: LedgerTx[], from: Date, to: Date, now = new Date()): Bar[] {
  return Array.from({ length: daysBetween(from, to) }, (_, i) => {
    const at = addDays(from, i);
    const day = spendsBetween(txs, at, addDays(at, 1));
    return { at, all: round(sum(day)), barbaad: round(sum(day.filter((tx) => tx.mark === "barbaad"))), today: key(at) === key(now), future: at > now };
  });
}

/**
 * What was left of last week and is not in the jar yet. Purchases skipped that week are taken off, because
 * they were put in the jar when they were skipped. Null when fewer than three days have expenses: a week that was
 * hardly logged proves nothing.
 */
export function leftover(txs: LedgerTx[], jar: JarEntry[], weekly: number, now = new Date()): { week: string; inr: number } | null {
  const to = weekStart(now), from = addDays(to, -7), week = key(from);
  const spent = spendsBetween(txs, from, to);
  if (new Set(spent.map((tx) => key(new Date(tx.createdAt)))).size < 3 || jar.some((e) => e.week === week)) return null;
  const skipped = jar.filter((e) => e.why === "skip" && Date.parse(e.at) >= from.getTime() && Date.parse(e.at) < to.getTime()).reduce((n, e) => n + e.inr, 0);
  const inr = Math.floor(weekly - sum(spent) - skipped);
  return inr >= 10 ? { week, inr } : null;
}

/** Rupees saved per day, over the last four weeks at most. 0 until there is something to go by. Today's savings do not speed it up: one good day is not a trend. */
export function savingPace(jar: JarEntry[], now = new Date()): number {
  const month = jar.filter((e) => now.getTime() - Date.parse(e.at) < 28 * DAY);
  const before = month.filter((e) => Date.parse(e.at) < addDays(now, 0).getTime());
  const recent = before.length ? before : month;
  if (!recent.length) return 0;
  const first = Math.min(...jar.map((e) => Date.parse(e.at)));
  const days = Math.min(28, Math.max(7, (now.getTime() - first) / DAY));
  return recent.reduce((n, e) => n + e.inr, 0) / days;
}
/** The day the goal is reached at this pace. Null when it cannot be told, or is over five years away. */
export function goalDate(saved: number, target: number, jar: JarEntry[], now = new Date()): Date | null {
  const pace = savingPace(jar, now);
  const days = Math.ceil((target - saved) / pace);
  return pace && target > saved && days < 1826 ? addDays(now, days) : null;
}
/** How many days earlier the goal is reached if this much more is saved today. 0 when it cannot be told. */
export function daysSooner(inr: number, target: number, jar: JarEntry[], now = new Date()): number {
  const pace = savingPace(jar, now), left = target - savedIn(jar);
  return pace && left > 0 ? Math.ceil(left / pace) - Math.ceil(Math.max(0, left - inr) / pace) : 0;
}

export interface Period {
  from: Date;
  to: Date;
  /** The same stretch one week or month earlier, up to the same point. */
  before: [Date, Date];
}
export function period(kind: "week" | "month", now = new Date()): Period {
  const day = addDays(now, 1);
  if (kind === "week") return { from: weekStart(now), to: addDays(weekStart(now), 7), before: [addDays(weekStart(now), -7), addDays(day, -7)] };
  const from = monthStart(now), last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const upTo = addDays(last, now.getDate());
  return { from, to: new Date(now.getFullYear(), now.getMonth() + 1, 1), before: [last, upTo > from ? from : upTo] };
}

export interface TagRow {
  tag: PrimaryTag;
  inr: number;
  was: number;
}
export function byTag(txs: LedgerTx[], { from, to, before }: Period): TagRow[] {
  const total = (list: LedgerTx[], tag: string) => round(sum(list.filter((tx) => (tx.primaryTag ?? "Other") === tag)));
  const now = spendsBetween(txs, from, to), then = spendsBetween(txs, ...before);
  return [...new Set(now.map((tx) => tx.primaryTag ?? "Other"))]
    .map((tag) => ({ tag: tag as PrimaryTag, inr: total(now, tag), was: total(then, tag) }))
    .sort((a, b) => b.inr - a.inr);
}

export type Habit =
  | { kind: "repeat"; name: string; times: number; inr: number; yearly: number }
  | { kind: "late"; times: number; inr: number }
  | { kind: "weekend"; ratio: number }
  | { kind: "waste"; inr: number };

/** Patterns of the last 30 days that are big enough to act on. */
export function habits(txs: LedgerTx[], now = new Date()): Habit[] {
  const from = addDays(now, -29), to = addDays(now, 1);
  const list = spendsBetween(txs, from, to);
  const total = sum(list);
  if (list.length < 5) return [];
  const out: Habit[] = [];

  const groups = new Map<string, LedgerTx[]>();
  for (const tx of list) {
    // Bills, groceries and rides to work are not habits to break.
    if (["Bills", "Groceries", "Health", "Education", "Home"].includes(tx.primaryTag ?? "") || tx.mark === "vasool" || tx.status === "needs_review") continue;
    const name = tx.storeName || tx.label;
    groups.set(name, [...(groups.get(name) ?? []), tx]);
  }
  const first = Math.min(...txs.filter(isSpend).map((tx) => Date.parse(tx.createdAt)));
  const known = Math.min(30, Math.max(14, (now.getTime() - first) / DAY)); // two weeks at least before talking about a year
  [...groups]
    .filter(([, g]) => g.length >= 3)
    .map(([name, g]) => ({ kind: "repeat" as const, name, times: g.length, inr: round(sum(g)), yearly: Math.round(((sum(g) / known) * 365) / 100) * 100 }))
    .sort((a, b) => b.inr - a.inr)
    .slice(0, 2)
    .forEach((h) => out.push(h));

  const late = list.filter((tx) => {
    const h = new Date(tx.createdAt).getHours();
    return h >= 22 || h < 4;
  });
  if (late.length >= 3 && sum(late) >= total * 0.08) out.push({ kind: "late", times: late.length, inr: round(sum(late)) });

  const waste = round(sum(list.filter((tx) => tx.mark === "barbaad")));
  if (waste) out.push({ kind: "waste", inr: waste });

  const flat = list.filter((tx) => tx.primaryTag !== "Bills"); // one electricity bill would decide it
  const weekend = (d: Date) => d.getDay() % 6 === 0;
  const days = Array.from({ length: 30 }, (_, i) => addDays(from, i));
  const mean = (yes: boolean) => sum(flat.filter((tx) => weekend(new Date(tx.createdAt)) === yes)) / days.filter((d) => weekend(d) === yes).length;
  const ratio = mean(true) / mean(false);
  if (known >= 21 && ratio >= 1.4 && Number.isFinite(ratio)) out.push({ kind: "weekend", ratio: Math.round(ratio * 10) / 10 });
  return out;
}

/** Can I buy this? "tight" costs more than a day's money, or leaves under half of the usual daily money for the rest of the week. */
export function buyCheck(inr: number, week: Pot, month: Pot): { answer: "yes" | "tight" | "no"; left: number; perDay: number } {
  const left = week.left - inr;
  const daysLeft = Math.round((1 - week.passed) * 7) + 1;
  const perDay = Math.max(0, Math.floor(left / daysLeft));
  const answer = left < 0 || month.left - inr < 0 ? "no" : inr > week.perDay || perDay < week.budget / 14 ? "tight" : "yes";
  return { answer, left, perDay };
}
