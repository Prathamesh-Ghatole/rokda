// Two phones, one event: what each person sees, and what survives when both change it. Run: node scripts/check-vasooli-share.ts
import assert from "node:assert/strict";
import { balances, dues, parseEvent, YOU, type VasooliEvent, type VasooliExpense } from "../src/lib/vasooli.ts";
import { merge, OWNER, seenBy, storedBy } from "../src/lib/vasooli-share.ts";

const x = (id: string, amountPaise: number, paidBy: string, split: VasooliExpense["split"] = { type: "equal" }): VasooliExpense => ({ id, name: id, amountPaise, paidBy, split });
const base: VasooliEvent = parseEvent({
  id: "v1", title: "Diveagar", createdAt: "2026-12-28T00:00:00Z", updatedAt: "2026-12-28T00:00:00Z",
  people: [{ id: YOU, name: "Asha" }, { id: "ra", name: "Ravi" }, { id: "mo", name: "Mona" }],
  expenses: [x("stay", 100001, YOU), x("fish", 70000, "ra", { type: "some", personIds: [YOU, "ra"] }), x("ferry", 50000, "mo", { type: "custom", shares: [{ personId: "ra", paise: 20000 }, { personId: YOU, paise: 30000 }] })],
  payments: [],
});
const plain = (e: object) => JSON.parse(JSON.stringify(e));

// Each person is YOU on their own phone, and the money is the same to the paisa.
for (const me of ["ra", "mo"]) {
  const seen = parseEvent(seenBy(base, me));
  assert.equal(seen.people[0].id, YOU);
  assert.equal(seen.people[0].name, base.people.find((p) => p.id === me)!.name);
  const back = (id: string) => (id === YOU ? me : id === OWNER ? YOU : id);
  assert.deepEqual(balances(seen).map((b) => [back(b.personId), b.netPaise]), balances(base).map((b) => [b.personId, b.netPaise]));
  assert.deepEqual(dues(seen).map((d) => [back(d.from), back(d.to), d.paise]), dues(base).map((d) => [d.from, d.to, d.paise]));
  assert.deepEqual(plain(storedBy(seen, me)), plain(parseEvent(base)));
}
// A payment ticked by a friend is the same payment on the owner's phone.
const seen = parseEvent(seenBy(base, "ra"));
const [first] = dues(seen);
const paid = parseEvent(storedBy({ ...seen, payments: [{ from: first.from, to: first.to, paise: first.paise }] }, "ra"));
assert.equal(dues(paid)[0].paid, true);
assert.equal(dues(paid).length, dues(base).length);
// Someone a friend adds goes last in the stored list.
assert.deepEqual(storedBy({ ...seen, people: [...seen.people, { id: "ne", name: "Neha" }] }, "ra").people.map((p) => p.id), [YOU, "ra", "mo", "ne"]);

// Merging.
const w = (e: VasooliEvent, o: Partial<VasooliEvent>) => ({ ...e, ...o });
const ids = (e: { expenses: VasooliExpense[] }) => e.expenses.map((y) => y.id).join();
const theirs = w(base, { expenses: [...base.expenses, x("chai", 5000, "ra")] });
assert.equal(ids(merge(base, w(base, { expenses: [...base.expenses, x("auto", 9000, YOU)] }), theirs)), "stay,fish,ferry,chai,auto"); // both added
assert.equal(ids(merge(base, w(base, { expenses: base.expenses.slice(1) }), theirs)), "fish,ferry,chai"); // I deleted, they added
const cheaper = base.expenses.map((e) => (e.id === "fish" ? { ...e, amountPaise: 60000 } : e));
assert.equal(merge(base, w(base, { title: "Beach" }), w(base, { expenses: cheaper })).expenses[1].amountPaise, 60000); // different things changed
assert.equal(merge(base, w(base, { title: "Beach" }), w(base, { expenses: cheaper })).title, "Beach");
assert.equal(ids(merge(base, w(base, { expenses: cheaper }), w(base, { expenses: base.expenses.filter((e) => e.id !== "fish") }))), "stay,ferry,fish"); // they deleted what I changed: kept
// Undoing my own change leaves theirs alone.
const mine = w(base, { expenses: [...base.expenses, x("auto", 9000, YOU)] });
assert.equal(ids(merge(mine, base, merge(base, mine, theirs))), "stay,fish,ferry,chai");
// The same thing in another key order is not a change.
const shuffled = base.expenses.map((e) => Object.fromEntries(Object.entries(e).reverse()) as unknown as VasooliExpense);
assert.equal(merge(base, w(base, { expenses: shuffled }), w(base, { expenses: cheaper })).expenses[1].amountPaise, 60000);
// Both add Neha at once: one Neha, and my expense points at her.
const neha = (id: string) => [...base.people, { id, name: id === "n1" ? "Neha" : "neha " }];
const twins = merge(base, w(base, { people: neha("n2"), expenses: [...base.expenses, x("cab", 9000, "n2")] }), w(base, { people: neha("n1") }));
assert.deepEqual([twins.people.length, twins.expenses.at(-1)!.paidBy], [4, "n1"]);
// They removed Mona while I put her in an expense: she stays, and the event is still valid.
const slim = w(base, { expenses: [base.expenses[0]] });
const kept = merge(slim, w(slim, { expenses: [...slim.expenses, x("cab", 9000, "mo")] }), w(slim, { people: slim.people.slice(0, 2) }));
assert.ok(parseEvent(kept).people.some((p) => p.id === "mo"));
// Both tick the same payment: ticked once.
const tick = { payments: [{ from: "ra", to: YOU, paise: 100 }] };
assert.equal(merge(base, w(base, tick), w(base, tick)).payments!.length, 1);
// The same debt twice is two payments, and ticking the second one counts.
const owed = { from: "ra", to: YOU, paise: 100 };
const once = w(base, { payments: [owed] }), twice = w(base, { payments: [owed, owed] });
assert.equal(merge(once, twice, once).payments!.length, 2);
assert.equal(merge(once, twice, twice).payments!.length, 2);
assert.equal(merge(twice, once, twice).payments!.length, 1);
// One expense changed on two phones keeps both changes.
const edit = (o: Partial<VasooliExpense>) => w(base, { expenses: base.expenses.map((e) => (e.id === "fish" ? { ...e, ...o } : e)) });
const fishOf = (e: { expenses: VasooliExpense[] }) => e.expenses.find((y) => y.id === "fish")!;
const two = fishOf(merge(base, edit({ name: "Pomfret" }), edit({ amountPaise: 120000 })));
assert.deepEqual([two.name, two.amountPaise], ["Pomfret", 120000]);
const custom = { type: "custom" as const, shares: [{ personId: YOU, paise: fishOf(base).amountPaise }] };
const fitted = fishOf(merge(base, edit({ split: custom }), edit({ amountPaise: 120000 })));
assert.deepEqual([fitted.split, fitted.amountPaise], [custom, fishOf(base).amountPaise]);
console.log("shared events checks OK");
