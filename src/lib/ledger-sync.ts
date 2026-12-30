import type { RefType } from "./reference.ts";
import type { Expense, ExpenseKind, Mark, PaymentMethod, PrimaryTag } from "./expense.ts";

/** One ledger entry as the app keeps it. */
export interface LedgerTx {
  id: string;
  upiId: string;
  merchant: string;
  label: string;
  amountInr: number;
  source: string;
  createdAt: string; // when the money was spent
  kind?: ExpenseKind; // unset means expense
  storeName?: string;
  paymentMethod?: PaymentMethod;
  primaryTag?: PrimaryTag;
  secondaryTags?: string[];
  mark?: Mark;
  status?: "confirmed" | "needs_review";
  question?: string;
  payee?: string; // as the bank or receipt wrote it
  refType?: RefType;
  refId?: string;
  eventId?: string;
  synced?: boolean; // the server has it
}

export const isSpend = (tx: { kind?: ExpenseKind }) => (tx.kind ?? "expense") === "expense";

/** Spending in the week that starts on Monday. Old demo rows hold display text, so they always count. */
export function weekSpendInr(txs: LedgerTx[], now: Date = new Date()): number {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return txs
    .filter((tx) => isSpend(tx) && !(new Date(tx.createdAt) < monday))
    .reduce((sum, tx) => sum + tx.amountInr, 0);
}

export function fromServer(e: Expense): LedgerTx {
  const label = e.item || e.storeName || "Payment";
  return {
    id: e.id,
    upiId: e.upiId ?? "",
    merchant: e.storeName || label,
    label,
    amountInr: e.amountInr,
    source: e.source,
    createdAt: e.occurredAt || e.createdAt,
    kind: e.kind,
    storeName: e.storeName || undefined,
    paymentMethod: e.paymentMethod || undefined,
    primaryTag: e.primaryTag as PrimaryTag,
    secondaryTags: e.secondaryTags ?? [],
    mark: e.mark ?? undefined,
    status: e.status,
    question: e.question || undefined,
    payee: e.payee,
    refType: e.refType,
    refId: e.refId,
    eventId: e.eventId || undefined,
    synced: true,
  };
}

/** null clears a field on the server; undefined would be dropped by JSON and leave the old value. */
export function toServer(tx: LedgerTx) {
  return {
    id: tx.id,
    kind: tx.kind ?? "expense",
    item: tx.label,
    amountInr: tx.amountInr,
    storeName: tx.storeName ?? "",
    upiId: tx.upiId,
    paymentMethod: tx.paymentMethod ?? null,
    primaryTag: tx.primaryTag,
    secondaryTags: tx.secondaryTags ?? [],
    mark: tx.mark ?? null,
    status: tx.status ?? "confirmed",
    question: tx.question ?? "",
    source: tx.source,
    payee: tx.payee,
    refType: tx.refType,
    refId: tx.refId,
    eventId: tx.eventId ?? null,
    occurredAt: tx.createdAt,
  };
}

/** Sample rows belong to the demo and never leave the device. */
export const isSample = (tx: { source: string }) => tx.source === "sample";

/**
 * The server is the truth, except for rows with changes it has not received yet: those are kept and uploaded.
 * A row that was synced but is now missing was deleted on another device.
 */
export function mergeLedger(local: LedgerTx[], server: LedgerTx[], serverIsComplete: boolean) {
  const have = new Set(server.map((tx) => tx.id));
  const kept = local.filter((tx) => isSample(tx) || !tx.synced || (!have.has(tx.id) && !serverIsComplete));
  const keptIds = new Set(kept.map((tx) => tx.id));
  return {
    merged: [...server.filter((tx) => !keptIds.has(tx.id)), ...kept].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)),
    toUpload: kept.filter((tx) => !tx.synced && !isSample(tx)),
  };
}

type SampleRow = (
  id: string, daysAgo: number, h: number, m: number, label: string, storeName: string | undefined, amountInr: number,
  paymentMethod: PaymentMethod, primaryTag: PrimaryTag, secondaryTags: string[], mark?: Mark
) => LedgerTx;

/** Days 3 to 62: two months of an ordinary life, so budgets, trends and habits have something to show. */
function earlier(row: SampleRow): LedgerTx[] {
  const out: LedgerTx[] = [];
  for (let d = 3; d < 63; d++) {
    const add = (h: number, label: string, store: string | undefined, inr: number, pay: PaymentMethod, tag: PrimaryTag, mark?: Mark) =>
      out.push(row(`d${d}-${h}`, d, h, (d * 7) % 60, label, store, inr, pay, tag, [], mark));
    // Latest in the day first, like the ledger itself.
    if (d % 7 === 5) add(23, d % 2 ? "Late-night biryani" : "Rolls and fries", "Swiggy", 310 + ((d * 13) % 90), "card", "Food & drinks", "barbaad");
    if (d % 7 === 1) add(22, "Drinks with friends", "Toit", 640 + ((d * 17) % 200), "upi", "Smoking & alcohol");
    if (d % 6 === 4) add(18, "White Monster", "Ramesh Kirana Store", 125, "upi", "Food & drinks", "barbaad");
    if (d % 14 === 9) add(17, d % 4 ? "Sneakers" : "Headphones", d % 4 ? "Myntra" : "Amazon", 1150 + ((d * 29) % 300), "card", "Shopping");
    if (d % 7 === 0) add(11, "Vegetables", "Sabziwala", 180 + ((d * 11) % 80), "cash", "Groceries", "vasool");
    if (d % 30 === 20) add(12, "Mobile recharge", "Jio", 349, "upi", "Bills", "vasool");
    if (d % 30 === 10) add(12, "Gym", "Cult", 999, "upi", "Health", "vasool");
    if (d % 3 !== 2) add(9, "Metro to office", "Namma Metro", 45, "upi", "Travel", "vasool");
    if (d % 2) add(8, "Chai and bun", "Raju Tapri", 40, "cash", "Food & drinks");
  }
  return out;
}

/** The demo ledger, dated relative to today so it always looks lived-in. */
/** Two demo phones can add the same sample to one shared event, so their ids must differ. */
const device = Math.random().toString(36).slice(2, 8);
export function sampleLedger(now: Date = new Date()): LedgerTx[] {
  let latest = now.getTime();
  const at = (daysAgo: number, h: number, m: number) => {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo).getTime();
    // Never in the future, and always in order, even if someone opens the demo at 1 am.
    latest = Math.max(midnight, Math.min(midnight + (h * 60 + m) * 60_000, latest - 60_000));
    return new Date(latest).toISOString();
  };
  const row = (
    id: string, daysAgo: number, h: number, m: number, label: string, storeName: string | undefined, amountInr: number,
    paymentMethod: PaymentMethod, primaryTag: PrimaryTag, secondaryTags: string[], mark?: Mark
  ): LedgerTx => ({
    id: `${id}-${device}`, upiId: "", label, merchant: storeName ?? label, storeName, amountInr, paymentMethod, primaryTag, secondaryTags, mark,
    createdAt: at(daysAgo, h, m), kind: "expense", source: "sample", status: "confirmed",
  });
  return [
    row("s1", 0, 18, 42, "White Monster", "Ramesh Kirana Store", 125, "upi", "Food & drinks", ["energy drink"], "barbaad"),
    {
      ...row("s2", 0, 14, 10, "3946579679@gpay", undefined, 349, "upi", "Other", []),
      upiId: "3946579679@gpay", status: "needs_review", question: "What was this?",
    },
    row("s3", 0, 9, 50, "Masala dosa and filter coffee", "Udupi Upahar", 140, "upi", "Food & drinks", ["breakfast"]),
    row("s4", 0, 9, 15, "Auto to office", undefined, 80, "cash", "Travel", ["auto"], "vasool"),
    row("s5", 1, 23, 20, "Late-night biryani", "Swiggy", 389, "card", "Food & drinks", ["delivery", "late night"], "barbaad"),
    row("s6", 1, 18, 5, "Movie tickets", "PVR", 640, "upi", "Fun", ["friends"]),
    row("s7", 1, 10, 30, "Vegetables", "Sabziwala", 210, "cash", "Groceries", ["weekly"], "vasool"),
    row("s8", 2, 20, 15, "T-shirt", "Myntra", 799, "card", "Shopping", ["clothes", "sale"], "barbaad"),
    row("s9", 2, 11, 0, "Electricity bill", "BESCOM", 1120, "upi", "Bills", ["monthly"], "vasool"),
    ...earlier(row),
  ];
}
