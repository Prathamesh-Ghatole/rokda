// node --env-file=.env scripts/check-voice.ts [--live]
import assert from "node:assert/strict";
import { cleanDrafts, extractExpenses } from "../src/lib/expense-extract.ts";

const e = (o: object) => ({ item: "Chai", amount_inr: 20, store: null, payment_method: "cash", primary_tag: "Food & drinks", secondary_tags: [], mark: null, ...o });
assert.deepEqual(cleanDrafts(null), []);
assert.equal(cleanDrafts({ expenses: [e({})] })[0].status, "confirmed");
for (const bad of [null, 0, -5, NaN, "20", 9876543210]) {
  const [d] = cleanDrafts({ expenses: [e({ amount_inr: bad })] });
  assert.equal(d.amountInr, null);
  assert.equal(d.status, "needs_review");
}
assert.equal(cleanDrafts({ expenses: [e({ primary_tag: "Crypto", payment_method: "barter" })] })[0].primaryTag, "Other");
assert.deepEqual(["vasool", "barbaad", null, "maybe"].map((mark) => cleanDrafts({ expenses: [e({ mark })] })[0].mark), ["vasool", "barbaad", undefined, undefined]);
assert.equal(cleanDrafts({ expenses: [e({ item: "", store: null }), "junk"] }).length, 0);
console.log("cleanDrafts OK");

if (process.argv.includes("--live")) {
  // [transcript, "amount|tag|mark" per expected entry]
  const cases: [string, string[]][] = [
    ["Ramesh kirana store se white monster liya 125 ka GPay se, phir tapri pe cutting chai bees rupaye cash, aur metro recharge 200", ["125|Food & drinks|-", "20|Food & drinks|-", "200|Travel|-"]],
    ["रमेश किराना store से White Monster लिया, 125 का GPay से, फिर टपरी पे cutting चाय, ₹20 cash, और metro recharge, 200 का।", ["125|Food & drinks|-", "20|Food & drinks|-", "200|Travel|-"]],
    ["do chai bees bees ki aur ek samosa pandrah ka", ["40|Food & drinks|-", "15|Food & drinks|-"]],
    ["panch vada pav pachees pachees ke liye cash mein", ["125|Food & drinks|-"]],
    ["Swiggy se biryani mangwayi 420, nahi nahi 380 ki thi", ["380|Food & drinks|-"]],
    ["ऑटो को अस्सी रुपये दिए और दूध ले लिया", ["80|Travel|-", "null|Groceries|-"]],
    ["நேத்து ஆட்டோவுக்கு 150 ரூபாய், அப்புறம் saravana bhavan la dosa 90 rupees", ["150|Travel|-", "90|Food & drinks|-"]],
    ["আজ মাছ কিনলাম আড়াইশো টাকা দিয়ে", ["250|Groceries|-"]],
    ["Ramesh kirana se energy drink liya 125 ka, bilkul faltu kharcha, aur mummy ki dawai 300 ki, woh zaroori thi", ["125|Food & drinks|barbaad", "300|Health|vasool"]],
    ["ಆಟೋಗೆ ಎಂಬತ್ತು ರೂಪಾಯಿ ಕೊಟ್ಟೆ, ಆಮೇಲೆ ಉಡುಪಿ ಹೋಟೆಲ್ ಅಲ್ಲಿ ಮಸಾಲೆ ದೋಸೆ ನೂರ ನಲವತ್ತು", ["80|Travel|-", "140|Food & drinks|-"]],
    ["Myntra inda t-shirt thagonde 799, waste aaythu", ["799|Shopping|barbaad"]],
    ["ಬೆಸ್ಕಾಂ ಬಿಲ್ ಸಾವಿರದ ನೂರ ಇಪ್ಪತ್ತು ಕಟ್ಟಿದೆ, ಮತ್ತೆ ತರಕಾರಿ ಇನ್ನೂರ ಹತ್ತು", ["1120|Bills|-", "210|Groceries|-"]],
    ["दोस्त को दो सौ उधार दिए, फिर पीवीआर में मूवी देखी छह सौ चालीस की", ["200|People|-", "640|Fun|-"]],
    ["Ramesh kirana se ek white monster liya sava sau ka, phir auto mein assi rupaye, aur dost ko do sau diye", ["125|Food & drinks|-", "80|Travel|-", "200|People|-"]],
    ["petrol dhai sau ka, chappal dedh sau ki, aur sabzi paune do sau ki", ["250|Travel|-", "150|Shopping|-", "175|Groceries|-"]],
    ["Rahul ne mujhe 500 diye, kal movie dekhenge", []],
  ];
  const key = process.env.SARVAM_API_KEY!.trim().replace(/^["']|["']$/g, "");
  const results = await Promise.allSettled(cases.map(async ([t, want], i) => {
    await new Promise((done) => setTimeout(done, i * 1200)); // stay under the per-minute limit
    const t0 = Date.now();
    const got = await extractExpenses(t, key);
    return { t, want, got, ms: Date.now() - t0 };
  }));
  let failed = 0;
  for (const r of results) {
    if (r.status === "rejected") { failed++; console.log("ERROR", String(r.reason)); continue; }
    const { t, want, got, ms } = r.value;
    const ok = JSON.stringify(got.map((g) => `${g.amountInr}|${g.primaryTag}|${g.mark ?? "-"}`).sort()) === JSON.stringify([...want].sort());
    if (!ok) failed++;
    console.log(ok ? "PASS" : "FAIL", `${ms}ms`, t.slice(0, 60), "\n    ", got.map((g) => `${g.item}|${g.amountInr}|${g.storeName ?? "-"}|${g.paymentMethod ?? "-"}|${g.primaryTag}|${g.mark ?? "-"}`).join("\n     "));
  }
  console.log(`${cases.length - failed}/${cases.length} live cases passed`);
  if (failed) process.exitCode = 1;
}
