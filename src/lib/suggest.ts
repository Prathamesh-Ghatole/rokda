import { isSpend, type LedgerTx } from "./ledger-sync.ts";
import { dayKey } from "./ledger-view.ts";

const FROM_MESSAGE = new Set(["email", "sms"]);
const DAY = 864e5;

/**
 * One payment written down twice: once by the user, once by a bank message on the same day.
 * Two bank messages are already matched by their reference numbers when they arrive.
 */
export function twins(txs: LedgerTx[], notTwins: string[] = []): { said: LedgerTx; message: LedgerTx; key: string } | null {
  const spends = txs.filter((tx) => isSpend(tx) && tx.amountInr > 0);
  for (const message of spends) {
    if (!FROM_MESSAGE.has(message.source)) continue;
    for (const said of spends) {
      if (FROM_MESSAGE.has(said.source) || said.source === "sample" || said.amountInr !== message.amountInr || dayKey(said.createdAt) !== dayKey(message.createdAt)) continue;
      if (said.paymentMethod && message.paymentMethod && said.paymentMethod !== message.paymentMethod) continue; // "paid cash" is another payment
      const key = `${said.id}+${message.id}`;
      if (!notTwins.includes(key)) return { said, message, key };
    }
  }
  return null;
}

/** The message knows the reference and the time, the user knows what it was. */
export const merged = (said: LedgerTx, message: LedgerTx): Partial<LedgerTx> => ({
  label: said.label,
  storeName: said.storeName ?? message.storeName,
  merchant: said.storeName ?? message.merchant,
  primaryTag: said.primaryTag,
  secondaryTags: said.secondaryTags?.length ? said.secondaryTags : message.secondaryTags,
  mark: said.mark ?? message.mark,
  eventId: said.eventId ?? message.eventId,
  status: "confirmed",
  question: undefined,
});

export interface Regular {
  name: string;
  inr: number;
  next: Date;
}
/** Subscriptions, rent, recharges: about the same amount, about a month apart, every time. Soonest first. */
export function regulars(txs: LedgerTx[], now = new Date()): Regular[] {
  const groups = new Map<string, LedgerTx[]>();
  for (const tx of txs) {
    if (!isSpend(tx) || tx.status === "needs_review") continue;
    const name = (tx.storeName || tx.label).trim().toLowerCase();
    groups.set(name, [...(groups.get(name) ?? []), tx]);
  }
  return [...groups.values()]
    .flatMap((g) => {
      const list = g.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
      const last = list.at(-1)!;
      const steady = list.length >= 2 && list.every((tx, i) => {
        if (Math.abs(tx.amountInr - last.amountInr) > last.amountInr * 0.1) return false;
        if (!i) return true;
        const gap = (Date.parse(tx.createdAt) - Date.parse(list[i - 1].createdAt)) / DAY;
        return gap >= 26 && gap <= 35;
      });
      const next = new Date(last.createdAt);
      const day = next.getDate();
      next.setMonth(next.getMonth() + 1);
      if (next.getDate() !== day) next.setDate(0); // the 31st in a shorter month
      // Well overdue means it was cancelled.
      return steady && next.getTime() > now.getTime() - 7 * DAY ? [{ name: last.storeName || last.label, inr: last.amountInr, next }] : [];
    })
    .sort((a, b) => a.next.getTime() - b.next.getTime());
}
