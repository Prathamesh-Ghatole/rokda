import { sameName, sameTransfer, YOU, type VasooliEvent, type VasooliExpense, type VasooliPerson, type VasooliTransfer } from "./vasooli.ts";

/** What friends of the person who made the event call them. On that person's own phone they are YOU. */
export const OWNER = "owner";

type Content = Pick<VasooliEvent, "title" | "people" | "expenses" | "payments">;

function rename<T extends Pick<VasooliEvent, "expenses" | "payments">>(event: T, id: (id: string) => string): T {
  return {
    ...event,
    expenses: event.expenses.map((e) => ({
      ...e,
      paidBy: id(e.paidBy),
      split:
        e.split.type === "some" ? { ...e.split, personIds: e.split.personIds.map(id) }
        : e.split.type === "custom" ? { ...e.split, shares: e.split.shares.map((s) => ({ ...s, personId: id(s.personId) })) }
        : e.split,
    })),
    ...(event.payments && { payments: event.payments.map((p) => ({ ...p, from: id(p.from), to: id(p.to) })) }),
  };
}

/** The stored event as `me` sees it. `at` keeps everyone's place, so both phones share out odd paise the same way. */
export function seenBy<T extends Content>(event: T, me: string): T {
  if (me === YOU) return event;
  const id = (x: string) => (x === YOU ? OWNER : x === me ? YOU : x);
  const people = event.people.map((p, at) => ({ id: id(p.id), name: p.name, at }));
  return { ...rename(event, id), people: [...people.filter((p) => p.id === YOU), ...people.filter((p) => p.id !== YOU)] };
}

/** The other way round: what `me` sent, as it is stored. */
export function storedBy<T extends Content>(event: T, me: string): T {
  const id = (x: string) => (me === YOU ? x : x === YOU ? me : x === OWNER ? YOU : x);
  const place = (p: VasooliPerson) => p.at ?? 1e9; // people just added go last
  const people = me === YOU ? event.people : [...event.people].sort((a, b) => place(a) - place(b));
  return { ...rename(event, id), people: people.map((p) => ({ id: id(p.id), name: p.name })) };
}

const text = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** The same expense changed on two phones: each field keeps its change, and mine wins where both changed it. */
function mergeItem<T extends object>(from: T, mine: T, theirs: T): T {
  const pick = (keys: string[]) => Object.fromEntries(Object.entries(mine).filter(([k]) => keys.includes(k)));
  const keys = Object.keys({ ...from, ...mine }).filter((k) => text(from[k as keyof T]) !== text(mine[k as keyof T]));
  const cleared = keys.filter((k) => !(k in mine));
  const both = { ...Object.fromEntries(Object.entries(theirs).filter(([k]) => !cleared.includes(k))), ...pick(keys) } as T;
  // Custom shares only fit the amount they were made for.
  const { split, amountPaise } = both as Partial<VasooliExpense>;
  const fits = split?.type !== "custom" || split.shares.reduce((n, s) => n + s.paise, 0) === amountPaise;
  return fits ? both : { ...both, ...pick(["split", "amountPaise"]) };
}

/** `theirs` with everything that changed from `from` to `mine`. */
function mergeList<T extends object>(from: T[], mine: T[], theirs: T[], key: (x: T) => string): T[] {
  const was = new Map(from.map((x) => [key(x), x])), is = new Map(mine.map((x) => [key(x), x]));
  const changed = (x: T) => !was.has(key(x)) || text(was.get(key(x))) !== text(x);
  const have = new Set(theirs.map(key));
  return [
    ...theirs.flatMap((x) => {
      const m = is.get(key(x));
      if (!m) return was.has(key(x)) ? [] : [x]; // I removed it, or it is new from them
      return [changed(m) ? (was.has(key(x)) ? mergeItem(was.get(key(x))!, m, x) : m) : x];
    }),
    ...mine.filter((x) => !have.has(key(x)) && changed(x)), // new from me, or removed by them while I was changing it
  ];
}

/** The same two people can owe the same amount twice, so the second such payment is a different one from the first. */
const counted = (payments: VasooliTransfer[] = []) =>
  payments.map((p, i) => ({ ...p, key: `${p.from}>${p.to}:${p.paise}#${payments.slice(0, i).filter((q) => sameTransfer(p, q)).length}` }));

const mentioned = (e: Pick<VasooliEvent, "expenses" | "payments">) =>
  new Set([
    ...e.expenses.flatMap(({ paidBy, split }: VasooliExpense) => [paidBy, ...(split.type === "some" ? split.personIds : split.type === "custom" ? split.shares.map((s) => s.personId) : [])]),
    ...(e.payments ?? []).flatMap((p) => [p.from, p.to]),
  ]);

/** Puts my change (`from` → `mine`) on top of an event that others may have changed meanwhile. Nobody's work is lost. */
export function merge<T extends Content>(from: Content, mine: Content, theirs: T): T {
  // Two phones can add the same friend at the same time. Mine then becomes theirs.
  const twin = new Map<string, string>();
  for (const p of mine.people) {
    const same = !from.people.some((x) => x.id === p.id) && theirs.people.find((x) => x.id !== p.id && sameName(x.name, p.name));
    if (same) twin.set(p.id, same.id);
  }
  const m = twin.size ? { ...rename(mine, (id) => twin.get(id) ?? id), people: mine.people.filter((p) => !twin.has(p.id)) } : mine;
  const expenses = mergeList(from.expenses, m.expenses, theirs.expenses, (e) => e.id);
  const payments = mergeList(counted(from.payments), counted(m.payments), counted(theirs.payments), (p) => p.key).map(({ from, to, paise }) => ({ from, to, paise }));
  const people = mergeList(from.people, m.people, theirs.people, (p) => p.id);
  // Someone removed on one phone while the other put them in an expense stays.
  const needed = mentioned({ expenses, payments });
  for (const p of [...theirs.people, ...m.people]) if (needed.has(p.id) && !people.some((x) => x.id === p.id)) people.push(p);
  return { ...theirs, title: m.title === from.title ? theirs.title : m.title, people, expenses, payments };
}
