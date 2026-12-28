// node scripts/check-ledger-view.ts
import assert from "node:assert/strict";
import { getCopy } from "../src/lib/copy.ts";
import type { LedgerTx } from "../src/lib/ledger-sync.ts";
import { homeLine, lineParts, parts } from "../src/lib/ledger-view.ts";

const now = new Date(2026, 11, 28, 20);
const tx = (amountInr: number, o: Partial<LedgerTx> = {}): LedgerTx => ({ id: String(amountInr), upiId: "", merchant: "", label: "Chai", amountInr, source: "voice", createdAt: now.toISOString(), ...o });

const p = parts([tx(100, { mark: "vasool" }), tx(50.5), tx(900, { kind: "income" }), tx(30, { kind: "refund" })]);
assert.deepEqual(p, { all: 150.5, vasool: 100, barbaad: 0, none: 50.5 });

for (const width of [312, 342]) {
  const line = lineParts({ all: 124705, vasool: 124500, barbaad: 125, none: 80 }, width);
  assert.ok(line.every((s) => s.w >= 67.9), "small parts stay tappable");
  assert.ok(Math.abs(line[2].x + line[2].w - width) < 0.01, "the line fills its width");
}
assert.deepEqual(lineParts({ all: 5, vasool: 5, barbaad: 0, none: 0 }, 300), [{ cut: "vasool", x: 0, w: 300 }]);
assert.deepEqual(lineParts({ all: 0, vasool: 0, barbaad: 0, none: 0 }, 300), []);

const t = getCopy("hinglish");
assert.equal(homeLine([], t, now), null);
assert.equal(homeLine([tx(500, { kind: "income" })], t, now), null);
assert.equal(homeLine([tx(20, { mark: "barbaad" }), tx(40)], t, now)?.amount, 20);
assert.equal(homeLine([tx(40)], t, now)?.line, t.judge);
assert.equal(homeLine([tx(40, { mark: "vasool" })], t, now)?.line, t.rkZero);
console.log("ledger view ok");
