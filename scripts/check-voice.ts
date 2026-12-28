// node --env-file=.env scripts/check-voice.ts [--live]
import assert from "node:assert/strict";
import { cleanDrafts, extractExpenses } from "../src/lib/expense-extract.ts";

const e = (o: object) => ({ item: "Chai", amount_inr: 20, store: null, payment_method: "cash", primary_tag: "Food & drinks", secondary_tags: [], ...o });
assert.deepEqual(cleanDrafts(null), []);
assert.equal(cleanDrafts({ expenses: [e({})] })[0].status, "confirmed");
for (const bad of [null, 0, -5, NaN, "20", 9876543210]) {
  const [d] = cleanDrafts({ expenses: [e({ amount_inr: bad })] });
  assert.equal(d.amountInr, null);
  assert.equal(d.status, "needs_review");
}
assert.equal(cleanDrafts({ expenses: [e({ primary_tag: "Crypto", payment_method: "barter" })] })[0].primaryTag, "Other");
assert.equal(cleanDrafts({ expenses: [e({ item: "", store: null }), "junk"] }).length, 0);
console.log("cleanDrafts OK");

if (process.argv.includes("--live")) {
  const cases: [string, (number | null)[]][] = [
    ["Ramesh kirana store se white monster liya 125 ka GPay se, phir tapri pe cutting chai bees rupaye cash, aur metro recharge 200", [125, 20, 200]],
    ["रमेश किराना store से White Monster लिया, 125 का GPay से, फिर टपरी पे cutting चाय, ₹20 cash, और metro recharge, 200 का।", [125, 20, 200]],
    ["do chai bees bees ki aur ek samosa pandrah ka", [40, 15]],
    ["Swiggy se biryani mangwayi 420, nahi nahi 380 ki thi", [380]],
    ["ऑटो को अस्सी रुपये दिए और दूध ले लिया", [80, null]],
    ["நேத்து ஆட்டோவுக்கு 150 ரூபாய், அப்புறம் saravana bhavan la dosa 90 rupees", [150, 90]],
    ["আজ মাছ কিনলাম আড়াইশো টাকা দিয়ে", [250]],
    ["Rahul ne mujhe 500 diye, kal movie dekhenge", []],
  ];
  const key = process.env.SARVAM_API_KEY!.trim().replace(/^["']|["']$/g, "");
  const results = await Promise.allSettled(cases.map(async ([t, want]) => {
    const t0 = Date.now();
    const got = await extractExpenses(t, key);
    return { t, want, got, ms: Date.now() - t0 };
  }));
  let failed = 0;
  for (const r of results) {
    if (r.status === "rejected") { failed++; console.log("ERROR", String(r.reason)); continue; }
    const { t, want, got, ms } = r.value;
    const ok = JSON.stringify(got.map((g) => g.amountInr)) === JSON.stringify(want);
    if (!ok) failed++;
    console.log(ok ? "PASS" : "FAIL", `${ms}ms`, t.slice(0, 60), "\n    ", got.map((g) => `${g.item}|${g.amountInr}|${g.storeName ?? "-"}|${g.paymentMethod ?? "-"}|${g.primaryTag}`).join("\n     "));
  }
  console.log(`${cases.length - failed}/${cases.length} live cases passed`);
  if (failed) process.exitCode = 1;
}
