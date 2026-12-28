// node scripts/check-ledger.ts
import assert from "node:assert/strict";
import { fromServer, isSpend, mergeLedger, sampleLedger, toServer, weekSpendInr, type LedgerTx } from "../src/lib/ledger-sync.ts";

const now = new Date(2026, 11, 28, 20, 0); // a Monday
const tx = (id: string, o: Partial<LedgerTx> = {}): LedgerTx => ({ id, upiId: "", merchant: "M", label: id, amountInr: 100, source: "voice", createdAt: now.toISOString(), ...o });

const server = [tx("a", { synced: true, amountInr: 150 })];
const { merged, toUpload } = mergeLedger(
  [tx("a", { amountInr: 100, synced: true }), tx("offline"), tx("deletedElsewhere", { synced: true }), tx("s1", { source: "sample" })], server, true);
assert.deepEqual(merged.map((t) => t.id).sort(), ["a", "offline", "s1"]);
assert.equal(merged.find((t) => t.id === "a")!.amountInr, 150);
assert.deepEqual(toUpload.map((t) => t.id), ["offline"]);
// An edit the server never received wins over the server's old copy, and is sent again.
const edited = mergeLedger([tx("a", { amountInr: 175, synced: false })], server, true);
assert.deepEqual([edited.merged.length, edited.merged[0].amountInr, edited.toUpload.length], [1, 175, 1]);
for (const h of [0, 1, 20]) {
  const at = new Date(2026, 11, 28, h, 5);
  const times = sampleLedger(at).map((t) => Date.parse(t.createdAt));
  assert.ok(times.every((t, i) => t <= at.getTime() && (i === 0 || t <= times[i - 1])), `sample times at ${h}:05`);
}
// A cut-off server list must not delete older rows.
assert.ok(mergeLedger([tx("old", { synced: true })], server, false).merged.some((t) => t.id === "old"));

const cleared = toServer(tx("a"));
assert.equal(JSON.parse(JSON.stringify(cleared)).mark, null);
const back = fromServer({ ...cleared, mark: "barbaad", createdAt: now.toISOString(), paymentMethod: "upi", primaryTag: "Travel", source: "voice" } as never);
assert.equal(back.mark, "barbaad");
assert.equal(back.synced, true);

assert.equal(weekSpendInr([tx("x"), tx("refund", { kind: "refund" }), tx("lastWeek", { createdAt: new Date(2026, 11, 27).toISOString() })], now), 100);
assert.equal(sampleLedger(now).filter((t) => isSpend(t) && t.id.startsWith("s")).reduce((s, t) => s + t.amountInr, 0), 3852);
console.log("ledger checks passed");
