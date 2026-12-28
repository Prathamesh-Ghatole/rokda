/** Budgets, the jar and habits. Run: node scripts/check-plan.ts */
import assert from "node:assert/strict";
import { addDays, bars, buyCheck, byTag, daysSooner, goalDate, habits, leftover, monthPot, period, savingPace, weekPot, weekStart, weeklyOf, type JarEntry } from "../src/lib/plan.ts";
import { sampleLedger, type LedgerTx } from "../src/lib/ledger-sync.ts";

const now = new Date(2026, 11, 30, 15); // a Wednesday
const tx = (daysAgo: number, amountInr: number, more: Partial<LedgerTx> = {}, h = 12): LedgerTx => {
  const d = addDays(now, -daysAgo);
  d.setHours(h);
  return { id: `${daysAgo}-${amountInr}-${h}`, upiId: "", merchant: "x", label: "x", amountInr, source: "manual", createdAt: d.toISOString(), ...more };
};
assert.equal(weekStart(now).getDate(), 28);
assert.equal(weekStart(new Date(2027, 0, 3, 23)).getDate(), 28); // Sunday still belongs to it
assert.equal(weeklyOf(26_000), 6000);

const list = [tx(0, 200), tx(2, 300), tx(3, 999), tx(1, 500, { kind: "refund" })];
const week = weekPot(list, 1500, [], now);
assert.deepEqual([week.spent, week.left, week.perDay], [500, 1000, 200]); // Wed to Sun is five days
assert.ok(Math.abs(week.passed - 3 / 7) < 1e-9);
assert.equal(weekPot([tx(0, 2000)], 1500, [], now).left, -500);
assert.equal(weekPot([tx(0, 2000)], 1500, [], now).perDay, 0);
assert.equal(monthPot(list, 6000, [], now).spent, 1499);

const days = bars([tx(0, 200, { mark: "barbaad" }), tx(0, 50, {}, 9)], weekStart(now), addDays(weekStart(now), 7), now);
assert.deepEqual(days.map((d) => [d.all, d.barbaad]), [[0, 0], [0, 0], [250, 200], [0, 0], [0, 0], [0, 0], [0, 0]]);
assert.deepEqual([days[2].today, days[3].future, days[2].future], [true, true, false]);

const skip = (daysAgo: number, inr: number): JarEntry => ({ at: addDays(now, -daysAgo).toISOString(), inr, why: "skip" });
const lastWeek = [tx(3, 200), tx(5, 500), tx(6, 300)];
assert.equal(leftover(lastWeek, [], 1500, now)?.inr, 500);
assert.equal(leftover([tx(5, 1000)], [], 1500, now), null); // one logged day says nothing about the week
assert.equal(leftover(lastWeek, [skip(4, 400)], 1500, now)?.inr, 100); // the skipped 400 is already in the jar
assert.equal(leftover(lastWeek, [skip(12, 400)], 1500, now)?.inr, 500); // another week's skip
assert.equal(leftover([], [], 1500, now), null);
assert.equal(leftover([...lastWeek, tx(4, 600)], [], 1500, now), null);
const banked = leftover(lastWeek, [], 1500, now)!;
assert.equal(leftover(lastWeek, [{ at: now.toISOString(), inr: 500, why: "week", week: banked.week }], 1500, now), null);

// Money in the jar cannot be spent too: skips come out of the week and month, last week's leftovers out of the month.
const put: JarEntry[] = [skip(0, 100), { at: addDays(now, -1).toISOString(), inr: 50, why: "week" }, { at: now.toISOString(), inr: 999, why: "own" }];
assert.equal(weekPot(list, 1500, put, now).left, 900);
assert.equal(monthPot(list, 6000, put, now).left, 6000 - 1499 - 150);

assert.equal(savingPace([], now), 0);
assert.equal(savingPace([skip(0, 5000), skip(7, 700)], now), savingPace([skip(7, 700)], now)); // today's big one does not change the pace
assert.equal(savingPace([skip(0, 700)], now), 100); // spread over a week, not one day
assert.equal(goalDate(700, 1400, [skip(0, 700)], now)!.getDate(), 6);
assert.equal(goalDate(1500, 1400, [skip(0, 700)], now), null);
assert.equal(goalDate(0, 1400, [], now), null);
assert.equal(daysSooner(700, 2100, [skip(0, 700)], now), 7); // a week of saving at 100 a day
assert.equal(daysSooner(1400, 2100, [skip(0, 700)], now), 14); // reached today
assert.equal(daysSooner(700, 2100, [], now), 0);

const p = period("month", new Date(2026, 2, 31));
assert.ok(p.before[1] <= p.from); // 31 March compares with all of February, not with March
assert.deepEqual(byTag([tx(0, 100, { primaryTag: "Fun" }), tx(31, 40, { primaryTag: "Fun" }), tx(1, 300, { primaryTag: "Travel" })], period("month", now)), [
  { tag: "Travel", inr: 300, was: 0 },
  { tag: "Fun", inr: 100, was: 40 },
]);

const swiggy = [1, 4, 8, 12].map((d) => tx(d, 300, { storeName: "Swiggy", primaryTag: "Food & drinks" }, 23));
const found = habits([...swiggy, tx(20, 900, { primaryTag: "Bills" })], now);
assert.deepEqual(found.filter((h) => h.kind === "repeat").map((h) => h.kind === "repeat" && [h.name, h.times, h.inr]), [["Swiggy", 4, 1200]]);
assert.ok(found.some((h) => h.kind === "late" && h.times === 4));
assert.deepEqual(habits(swiggy, now), []); // too little to say anything

const roomy = monthPot([], 20_000, [], now);
assert.equal(buyCheck(200, week, roomy).answer, "yes");
assert.equal(buyCheck(600, week, roomy).answer, "tight");
assert.equal(buyCheck(1001, week, roomy).answer, "no");
assert.equal(buyCheck(200, week, monthPot([tx(0, 19_900)], 20_000, [], now)).answer, "no");

// The demo looks healthy on any day of the week.
for (let i = 0; i < 7; i++) {
  const day = addDays(new Date(2026, 11, 28), i);
  day.setHours(20);
  const demo = sampleLedger(day);
  const w = weekPot(demo, 5770, [], day);
  assert.ok(w.left > 0, `demo week over budget on day ${i}: ${w.left}`);
  assert.ok((leftover(demo, [], 5770, day)?.inr ?? 0) > 0, `nothing to bank on day ${i}`);
  assert.ok(habits(demo, day).length >= 3);
}
console.log("plan checks OK");
