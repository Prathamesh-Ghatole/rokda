import type { Mark, PrimaryTag } from "./expense.ts";
import { isSpend, type LedgerTx } from "./ledger-sync.ts";
import type { Copy } from "./copy.ts";

/** How an expense was judged. "none" means the user has not decided yet. */
export type Cut = Mark | "none";
export const CUTS: Cut[] = ["vasool", "barbaad", "none"];
export type Parts = Record<Cut | "all", number>;

export const inr = (n: number) =>
  `₹${n.toLocaleString("en-IN", n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})}`;

export const dayKey = (d: Date | string) => {
  const at = new Date(d);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
};
export const monthKey = (d: Date | string) => dayKey(d).slice(0, 7);

/** Adds up spending only: refunds and income never count. */
export function parts(txs: LedgerTx[]): Parts {
  const out: Parts = { all: 0, vasool: 0, barbaad: 0, none: 0 };
  for (const tx of txs) {
    if (!isSpend(tx)) continue;
    out.all += tx.amountInr;
    out[tx.mark ?? "none"] += tx.amountInr;
  }
  for (const k in out) out[k as Cut] = Math.round(out[k as Cut] * 100) / 100;
  return out;
}

/** Divides the big line. Every non-zero part stays long enough to read and tap; the rest share what is left. */
export function lineParts(p: Parts, width: number, gap = 10, min = 68) {
  const cuts = CUTS.filter((k) => p[k] > 0);
  const total = width - gap * (cuts.length - 1);
  const floor = Math.min(min, total / 3);
  const small = new Set<Cut>();
  const share = (k: Cut) => {
    const rest = cuts.filter((c) => !small.has(c)).reduce((n, c) => n + p[c], 0);
    return small.has(k) ? floor : ((total - small.size * floor) * p[k]) / rest;
  };
  for (let next; (next = cuts.find((k) => !small.has(k) && share(k) < floor)); ) small.add(next);
  let x = 0;
  return cuts.map((cut) => {
    const part = { cut, x, w: share(cut) };
    x += part.w + gap;
    return part;
  });
}

const GUESSES: [PrimaryTag, RegExp][] = [
  ["Food & drinks", /swiggy|zomato|momo|chai|tea|coffee|kaapi|dosa|biryani|khana|lunch|dinner|snack|pizza|burger|breakfast|nashta|drinks|monster|मोमो|चाय|खाना|ಮೊಮೊ|ಚಹಾ|ಕಾಫಿ|ಊಟ/i],
  ["Groceries", /sabzi|kirana|milk|doodh|सब्ज़ी|दूध|ತರಕಾರಿ|ಹಾಲು/i],
  ["Travel", /\bauto|cab|metro|petrol|uber|\bola\b|flight|train|hotel|airbnb|\bbus|ऑटो|बस|ಆಟೋ|ಬಸ್/i],
  ["Fun", /movie|cinema|bowling|party|concert|game|netflix|फ़िल्म|मूवी|ಸಿನಿಮಾ/i],
  ["Smoking & alcohol", /daaru|beer|whisky|wine|cigarette|sutta|दारू|सिगरेट/i],
  ["Health", /dawa|medic|doctor|दवा|ಔಷಧಿ/i],
  ["People", /dost|friend|दोस्त|ಫ್ರೆಂಡ್/i],
];
/** Tag for a name typed as an answer. The user can change it from the edit sheet. */
export const guessTag = (text: string): PrimaryTag => GUESSES.find(([, re]) => re.test(text))?.[0] ?? "Other";

/** What Home shows: today's number, how it is drawn, and Bhai's one line about it. Null until the first expense. */
export function homeLine(txs: LedgerTx[], t: Copy, now = new Date()) {
  const spends = txs.filter(isSpend);
  if (!spends.length) return null;
  const today = spends.filter((tx) => dayKey(tx.createdAt) === dayKey(now));
  const p = parts(today);
  if (p.barbaad) {
    const worst = today.filter((tx) => tx.mark === "barbaad").sort((a, b) => b.amountInr - a.amountInr)[0];
    const said = /monster|red ?bull/i.test(worst.label)
      ? t.rkMonster
      : /swiggy|zomato/i.test(`${worst.label} ${worst.storeName}`)
        ? t.food
        : worst.primaryTag === "Shopping"
          ? t.shopping
          : t.rk(worst.label);
    return { amount: p.barbaad, cut: "barbaad" as Cut, line: said };
  }
  if (p.none) return { amount: p.all, cut: "none" as Cut, line: t.judge };
  return { amount: 0, cut: "vasool" as Cut, line: t.rkZero };
}
