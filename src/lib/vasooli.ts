import { PRIMARY_TAGS, type PrimaryTag } from "./expense.ts";
import type { AppLang } from "./i18n.ts";
import { isSpend, type LedgerTx } from "./ledger-sync.ts";
import { sanitizePromptInput } from "./sanitize.ts";

/** All money in Vasooli is whole paise. Rupees only appear when showing or reading text. */
export interface VasooliPerson {
  id: string;
  name: string;
  at?: number; // place in the stored event, when a friend's phone lists it with themselves first
}

export type VasooliSplitRule =
  | { type: "equal" } // everyone in the event, including people added later
  | { type: "some"; personIds: string[] }
  | { type: "custom"; shares: VasooliShare[] };

export interface VasooliShare {
  personId: string;
  paise: number;
}

export interface VasooliExpense {
  id: string;
  name: string;
  amountPaise: number;
  paidBy: string; // person id
  split: VasooliSplitRule;
  tag?: PrimaryTag; // only once chosen or known; otherwise the screen guesses it from the name
}

export interface VasooliEvent {
  id: string;
  title: string;
  people: VasooliPerson[]; // the signed-in user is always first, with id YOU
  expenses: VasooliExpense[];
  payments?: VasooliTransfer[]; // debts paid back so far
  createdAt: string;
  updatedAt: string;
  // Only for the screens, filled in by the server:
  link?: boolean; // friends can join with a link
  joined?: string[]; // people who opened it on their own account
  guest?: boolean; // someone else made this event
}

export interface VasooliBalance {
  personId: string;
  paidPaise: number;
  sharePaise: number;
  netPaise: number; // above zero: gets money back. Below zero: owes.
}

export interface VasooliTransfer {
  from: string;
  to: string;
  paise: number;
}

export const YOU = "you";
export const MAX_PEOPLE = 30;
export const MAX_EXPENSES = 100;
/** Same ceiling as bills and voice: anything longer is a phone or ID number. */
export const MAX_PAISE = 500_000 * 100;

export type VasooliErrorCode =
  | "bad_event" | "bad_title" | "bad_person" | "duplicate_person" | "too_many_people"
  | "bad_expense" | "bad_amount" | "unknown_person" | "empty_split" | "custom_mismatch" | "too_many_expenses";

export class VasooliError extends Error {
  code: VasooliErrorCode;
  constructor(code: VasooliErrorCode, message: string) {
    super(message);
    this.name = "VasooliError";
    this.code = code;
  }
}

/** Not secret, only unique within one user's data. crypto.randomUUID is missing on plain http pages. */
export const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

export const sameName = (a: string, b: string) =>
  a.normalize("NFKC").trim().toLowerCase() === b.normalize("NFKC").trim().toLowerCase();

export const cleanText = (v: unknown, max: number) =>
  typeof v === "string" ? sanitizePromptInput(v.replace(/[<>]/g, ""), max) : "";

export const validPaise = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= MAX_PAISE;

export function rupees(paise: number): string {
  const digits = paise % 100 ? 2 : 0;
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Splits evenly. Leftover paise go one each to the first ids, so the parts always add up. */
export function splitEvenly(paise: number, ids: string[]): VasooliShare[] {
  const base = Math.floor(paise / ids.length);
  const left = paise % ids.length;
  return ids.map((personId, i) => ({ personId, paise: base + (i < left ? 1 : 0) }));
}

/** Splits in the same proportions as `rows`. The parts always add up. */
export function shareOut(paise: number, rows: VasooliShare[]): VasooliShare[] {
  const whole = rows.reduce((n, r) => n + r.paise, 0);
  if (!whole) return [];
  const out = rows.map((r) => ({ personId: r.personId, paise: Math.floor((paise * r.paise) / whole) }));
  let left = paise - out.reduce((n, r) => n + r.paise, 0);
  for (let i = 0; left > 0; i = (i + 1) % out.length) if (rows[i].paise) (out[i].paise++, left--);
  return out;
}

/** The same expense for another amount. Custom shares keep their proportions. */
export const withAmount = (x: VasooliExpense, amountPaise: number): VasooliExpense => ({
  ...x,
  amountPaise,
  split: x.split.type === "custom" && amountPaise ? { type: "custom", shares: shareOut(amountPaise, x.split.shares) } : x.split,
});

/** The same order on every phone, whoever is listed first there. */
const inOrder = (people: VasooliPerson[]) => [...people].sort((a, b) => (a.at ?? MAX_PEOPLE) - (b.at ?? MAX_PEOPLE));

export function sharesOf(expense: VasooliExpense, people: VasooliPerson[]): VasooliShare[] {
  const { split } = expense;
  if (split.type === "custom") return split.shares;
  // Event order, not the order people were tapped in, decides who gets the leftover paise.
  const ids = inOrder(people).map((p) => p.id).filter((id) => split.type === "equal" || split.personIds.includes(id));
  return splitEvenly(expense.amountPaise, ids);
}

export const totalPaise = (event: Pick<VasooliEvent, "expenses">) =>
  event.expenses.reduce((sum, e) => sum + e.amountPaise, 0);

type Money = Pick<VasooliEvent, "people" | "expenses" | "payments">;
/** What everyone paid, their share, and what is still open after the debts already paid back. */
export function balances(event: Money): VasooliBalance[] {
  const rows = new Map(inOrder(event.people).map((p) => [p.id, { personId: p.id, paidPaise: 0, sharePaise: 0, netPaise: 0 }]));
  for (const e of event.expenses) {
    rows.get(e.paidBy)!.paidPaise += e.amountPaise;
    for (const s of sharesOf(e, event.people)) rows.get(s.personId)!.sharePaise += s.paise;
  }
  for (const r of rows.values()) r.netPaise = r.paidPaise - r.sharePaise;
  for (const p of event.payments ?? []) {
    rows.get(p.from)!.netPaise += p.paise;
    rows.get(p.to)!.netPaise -= p.paise;
  }
  return [...rows.values()];
}

/**
 * Who pays whom: the biggest debtor pays the biggest creditor until everyone is even.
 * ponytail: at most people - 1 payments, but not always the fewest possible (that is NP-hard).
 */
export function settle(rows: VasooliBalance[]): VasooliTransfer[] {
  const open = rows.map((r) => ({ id: r.personId, net: r.netPaise }));
  const out: VasooliTransfer[] = [];
  for (;;) {
    // reduce keeps the earlier person on a tie, so the result is the same every time.
    const debtor = open.reduce((a, b) => (b.net < a.net ? b : a));
    const creditor = open.reduce((a, b) => (b.net > a.net ? b : a));
    const paise = Math.min(-debtor.net, creditor.net);
    if (paise <= 0) return out;
    out.push({ from: debtor.id, to: creditor.id, paise });
    debtor.net += paise;
    creditor.net -= paise;
  }
}

export const sameTransfer = (a: VasooliTransfer, b: VasooliTransfer) => a.from === b.from && a.to === b.to && a.paise === b.paise;
/**
 * Every payment that settles the event, ticked off or still open. Ticking one never changes the others.
 * Only when expenses changed after a payment are the open ones worked out again.
 */
export function dues(event: Money): (VasooliTransfer & { paid: boolean })[] {
  const done = event.payments ?? [];
  const all = settle(balances({ ...event, payments: [] }));
  if (done.every((p) => all.some((m) => sameTransfer(m, p)))) return all.map((m) => ({ ...m, paid: done.some((p) => sameTransfer(m, p)) }));
  return [...settle(balances(event)).map((m) => ({ ...m, paid: false })), ...done.map((p) => ({ ...p, paid: true }))];
}
export const isSettled = (event: Money) => event.expenses.length > 0 && dues(event).every((d) => d.paid);

const isId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][\w-]{0,79}$/i.test(v);
const asObject = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

function parsePeople(raw: unknown): VasooliPerson[] {
  if (raw !== undefined && !Array.isArray(raw)) throw new VasooliError("bad_person", "People should be a list.");
  const list = raw ?? [];
  if (list.length > MAX_PEOPLE) throw new VasooliError("too_many_people", `An event can have up to ${MAX_PEOPLE} people.`);
  const people = list.map((p: unknown) => {
    const o = typeof p === "string" ? { name: p } : asObject(p);
    const name = cleanText(o.name, 40);
    if (!name) throw new VasooliError("bad_person", "Everyone needs a name.");
    if (o.id !== undefined && !isId(o.id)) throw new VasooliError("bad_person", `${name} has an invalid id.`);
    const at = Number.isInteger(o.at) && (o.at as number) >= 0 && (o.at as number) < MAX_PEOPLE ? { at: o.at as number } : {};
    return { id: isId(o.id) ? o.id : newId("p"), name, ...at };
  });
  const you = people.find((p) => p.id === YOU) ?? { id: YOU, name: "You" };
  const all = [you, ...people.filter((p) => p !== you)];
  if (all.length > MAX_PEOPLE) throw new VasooliError("too_many_people", `An event can have up to ${MAX_PEOPLE} people.`);
  all.forEach((p, i) => {
    if (all.slice(0, i).some((q) => q.id === p.id || sameName(q.name, p.name))) {
      throw new VasooliError("duplicate_person", `${p.name} is in this event twice. Give them different names.`);
    }
  });
  return all;
}

function parseExpense(raw: unknown, known: Set<string>): VasooliExpense {
  const o = asObject(raw);
  const name = cleanText(o.name, 60);
  if (!name) throw new VasooliError("bad_expense", "Every expense needs a name.");
  if (o.id !== undefined && !isId(o.id)) throw new VasooliError("bad_expense", `${name} has an invalid id.`);
  if (!validPaise(o.amountPaise)) {
    throw new VasooliError("bad_amount", `${name} needs an amount in whole paise, up to ${rupees(MAX_PAISE)}.`);
  }
  const amountPaise = o.amountPaise;
  const person = (id: unknown): string => {
    if (typeof id !== "string" || !known.has(id)) throw new VasooliError("unknown_person", `${name} mentions someone who is not in this event.`);
    return id;
  };
  const people = (ids: unknown[]) => {
    if (!ids.length) throw new VasooliError("empty_split", `Choose who shares ${name}.`);
    if (ids.length > known.size || new Set(ids).size !== ids.length) throw new VasooliError("duplicate_person", `${name} lists someone twice.`);
    return ids.map(person);
  };

  const s = asObject(o.split);
  let split: VasooliSplitRule;
  if (s.type === "equal") split = { type: "equal" };
  else if (s.type === "some" && Array.isArray(s.personIds)) split = { type: "some", personIds: people(s.personIds) };
  else if (s.type === "custom" && Array.isArray(s.shares)) {
    const rows = s.shares.map(asObject);
    if (!rows.every((r) => Number.isInteger(r.paise) && (r.paise as number) >= 0 && (r.paise as number) <= MAX_PAISE)) {
      throw new VasooliError("bad_amount", `${name} has a share that is not a whole number of paise.`);
    }
    const ids = people(rows.map((r) => r.personId));
    const shares = ids.map((personId, i) => ({ personId, paise: rows[i].paise as number }));
    const gap = amountPaise - shares.reduce((sum, r) => sum + r.paise, 0);
    if (gap) {
      throw new VasooliError(
        "custom_mismatch",
        `${name} is ${rupees(amountPaise)}, but the shares are ${rupees(Math.abs(gap))} ${gap > 0 ? "short" : "too much"}.`
      );
    }
    split = { type: "custom", shares: shares.filter((r) => r.paise > 0) };
  } else throw new VasooliError("bad_expense", `Choose how to split ${name}.`);

  const tag = PRIMARY_TAGS.find((t) => t === o.tag);
  return { id: isId(o.id) ? o.id : newId("e"), name, amountPaise, paidBy: person(o.paidBy), split, ...(tag && { tag }) };
}

function parsePayments(raw: unknown, known: Set<string>): VasooliTransfer[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_EXPENSES) throw new VasooliError("bad_event", "Payments could not be read.");
  return raw.map((p) => {
    const { from, to, paise } = asObject(p);
    if (typeof from !== "string" || typeof to !== "string" || !known.has(from) || !known.has(to) || from === to) throw new VasooliError("unknown_person", "A payment mentions someone who is not in this event.");
    // One person can owe for many expenses, so a payment can be larger than any single one.
    if (!Number.isSafeInteger(paise) || (paise as number) <= 0 || (paise as number) > MAX_PAISE * MAX_EXPENSES) throw new VasooliError("bad_amount", "A payment needs an amount in whole paise.");
    return { from, to, paise: paise as number };
  });
}

/** Checks everything from outside and rebuilds it field by field. Throws VasooliError with a reason people can read. */
export function parseEvent(raw: unknown): VasooliEvent {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new VasooliError("bad_event", "This event could not be read.");
  const o = raw as Record<string, unknown>;
  const title = cleanText(o.title, 60);
  if (!title) throw new VasooliError("bad_title", "Give the event a name.");
  const people = parsePeople(o.people);
  const list = o.expenses ?? [];
  if (!Array.isArray(list)) throw new VasooliError("bad_expense", "Expenses should be a list.");
  if (list.length > MAX_EXPENSES) throw new VasooliError("too_many_expenses", `An event can have up to ${MAX_EXPENSES} expenses.`);
  const known = new Set(people.map((p) => p.id));
  const expenses = list.map((e) => parseExpense(e, known));
  if (new Set(expenses.map((e) => e.id)).size !== expenses.length) throw new VasooliError("bad_expense", "The same expense is in this event twice.");
  const payments = parsePayments(o.payments, known);
  const time = (v: unknown) => {
    const t = typeof v === "string" ? Date.parse(v) : NaN;
    return new Date(Number.isNaN(t) ? Date.now() : t).toISOString();
  };
  return { id: isId(o.id) ? o.id : newId("v"), title, people, expenses, ...(payments.length > 0 && { payments }), createdAt: time(o.createdAt), updatedAt: time(o.updatedAt) };
}

/**
 * Your spending between two times (both included), oldest first, paid by you and split equally.
 * Ids come from the ledger entry, so pass the event's expenses to skip what was already added.
 */
export function fromLedger(txs: LedgerTx[], from: string | Date, to: string | Date, already: VasooliExpense[] = []): VasooliExpense[] {
  const start = new Date(from).getTime();
  const end = new Date(to).getTime();
  const have = new Set(already.map((e) => e.id));
  return txs
    .map((tx) => ({ tx, at: Date.parse(tx.createdAt), id: `l_${tx.id}`, amountPaise: Math.round(tx.amountInr * 100) }))
    .filter((r) => isSpend(r.tx) && r.at >= start && r.at <= end && validPaise(r.amountPaise) && !have.has(r.id))
    .sort((a, b) => a.at - b.at)
    .map(({ tx, id, amountPaise }) => ({
      id, amountPaise, tag: PRIMARY_TAGS.find((t) => t === tx.primaryTag), name: cleanText(tx.label, 60) || "Payment", paidBy: YOU, split: { type: "equal" as const },
    }));
}

/** Vasooli speaks three languages. Every other app language falls back to English, like the rest of the copy. */
export type VasooliLang = "hinglish" | "hi-IN" | "kn-IN";
export const vasooliLang = (lang: AppLang | string | undefined): VasooliLang =>
  lang === "hi-IN" || lang === "kn-IN" ? lang : "hinglish";

const SUMMARY = {
  hinglish: { of: (t: string) => `*${t}* on Rokda`, total: "Total", pay: "Who pays whom", even: "All settled! Nobody owes anything.", by: "Made with Rokda", me: "Me" },
  "hi-IN": { of: (t: string) => `*${t}* का हिसाब`, total: "कुल खर्चा", pay: "कौन किसको देगा", even: "सब बराबर! किसी को कुछ नहीं देना।", by: "Rokda से बनाया", me: "मैं" },
  "kn-IN": { of: (t: string) => `*${t}* ಲೆಕ್ಕ`, total: "ಒಟ್ಟು ಖರ್ಚು", pay: "ಯಾರು ಯಾರಿಗೆ ಕೊಡಬೇಕು", even: "ಎಲ್ಲಾ ಸಮ! ಯಾರೂ ಏನೂ ಕೊಡಬೇಕಿಲ್ಲ.", by: "Rokda ಇಂದ ಮಾಡಿದ್ದು", me: "ನಾನು" },
};

/** A name as friends should read it. On this phone's own screens the user is just "You". */
export function sharedName(event: Pick<VasooliEvent, "people">, id: string, lang?: AppLang | string): string {
  const n = event.people.find((p) => p.id === id)!.name;
  return id === YOU && n === "You" ? SUMMARY[vasooliLang(lang)].me : n;
}

/** Plain text for WhatsApp: what is still to be paid. */
export function settleUpText(event: VasooliEvent, lang?: AppLang | string): string {
  const t = SUMMARY[vasooliLang(lang)];
  // *, _, ~ and ` are WhatsApp formatting marks.
  const plain = (s: string) => s.replace(/[*_~`]/g, "");
  const name = (id: string) => plain(sharedName(event, id, lang));
  const moves = dues(event).filter((d) => !d.paid);
  return [
    t.of(plain(event.title)),
    `${t.total}: ${rupees(totalPaise(event))}`,
    "",
    ...(moves.length ? [`${t.pay}:`, ...moves.map((m) => `${name(m.from)} → ${name(m.to)}: *${rupees(m.paise)}*`)] : [t.even]),
    "",
    t.by,
  ].join("\n");
}
