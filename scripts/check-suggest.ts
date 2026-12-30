// node scripts/check-suggest.ts
import assert from "node:assert/strict";
import type { LedgerTx } from "../src/lib/ledger-sync.ts";
import { merged, regulars, twins } from "../src/lib/suggest.ts";

const tx = (id: string, amountInr: number, createdAt: string, o: Partial<LedgerTx> = {}): LedgerTx => ({ id, upiId: "", merchant: "", label: id, amountInr, source: "voice", createdAt, primaryTag: "Other", ...o });
const said = tx("White Monster", 125, "2026-12-30T12:00:00", { primaryTag: "Food & drinks", mark: "barbaad" });
const bank = tx("3946579679@gpay", 125, "2026-12-30T12:02:00", { source: "email", paymentMethod: "upi", upiId: "3946579679@gpay" });

const pair = twins([bank, said])!;
assert.deepEqual([pair.said.id, pair.message.id], [said.id, bank.id]);
assert.equal(twins([bank, said], [pair.key]), null); // answered once, never asked again
assert.equal(twins([bank, { ...said, paymentMethod: "cash" }]), null);
assert.equal(twins([bank, { ...said, createdAt: "2026-12-29T12:00:00" }]), null);
assert.equal(twins([bank, { ...bank, id: "b2" }]), null); // two bank messages are two payments
const one = { ...bank, ...merged(said, bank) };
assert.deepEqual([one.label, one.mark, one.upiId], ["White Monster", "barbaad", "3946579679@gpay"]);

const now = new Date("2026-12-30T12:00:00");
const gym = ["2026-10-20", "2026-11-20", "2026-12-20"].map((d, i) => tx(`g${i}`, 999, `${d}T10:00:00`, { storeName: "Cult" }));
const chai = Array.from({ length: 20 }, (_, i) => tx(`c${i}`, 40, new Date(now.getTime() - i * 2 * 864e5).toISOString(), { storeName: "Raju Tapri" }));
const gone = ["2026-08-01", "2026-09-01"].map((d, i) => tx(`n${i}`, 499, `${d}T10:00:00`, { storeName: "Netflix" }));
const found = regulars([...gym, ...chai, ...gone], now);
assert.deepEqual(found.map((r) => [r.name, r.inr, r.next.getMonth(), r.next.getDate()]), [["Cult", 999, 0, 20]]);
assert.equal(regulars([tx("a", 500, "2026-11-30T10:00:00", { storeName: "X" }), tx("b", 900, "2026-12-29T10:00:00", { storeName: "X" })], now).length, 0); // very different amounts
console.log("suggestion checks OK");
