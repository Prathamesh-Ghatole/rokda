// node scripts/check-gmail.ts
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Next.js resolves extensionless relative TS imports; plain Node needs `.ts` appended.
registerHooks({
  resolve(specifier, ctx, next) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      ctx.parentURL?.startsWith("file:")
    ) {
      const candidate = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), `${specifier}.ts`);
      if (fs.existsSync(candidate)) return next(`${specifier}.ts`, ctx);
    }
    return next(specifier, ctx);
  },
});

const { extractGmailMessageText } = await import("../src/lib/gmailExtract.ts");
const {
  amountAppearsInText,
  filterAndParseMessage,
  isDuplicatePayment,
  maskSensitiveKeepUpi,
  tagMerchant,
} = await import("../src/lib/messagePipeline.ts");
import type { Expense } from "../src/lib/expense.ts";

const b64url = (s: string) => Buffer.from(s, "utf8").toString("base64url");

// 1. MIME extraction: HTML-only HDFC InstaAlert email (where snippet would have been boilerplate)
const hdfcHtml = `<html><head><style>.hdr{color:red}</style></head><body>
<div>Dear Customer,</div>
<p>Rs. 245.50 has been debited from account **1234 to VPA swiggyupi@axisbank SWIGGY on 28-12-26.</p>
<p>Your UPI transaction reference number is 636212345678.</p>
<p>If you did not authorize this transaction, please report immediately.</p>
</body></html>`;

const extractedHtml = extractGmailMessageText({
  id: "msg_hdfc_1",
  snippet: "Dear Customer, Greetings from HDFC Bank...",
  internalDate: String(Date.parse("2026-12-28T14:30:00.000Z")),
  payload: {
    headers: [
      { name: "From", value: "alerts@hdfcbank.net" },
      { name: "Subject", value: "You have done a UPI txn. Check details!" },
    ],
    parts: [{ mimeType: "text/html", body: { data: b64url(hdfcHtml) } }],
  },
});

assert.equal(extractedHtml.sender, "alerts@hdfcbank.net");
assert.ok(!extractedHtml.text.includes(".hdr{color:red}"), "CSS must be stripped");
assert.ok(extractedHtml.text.includes("swiggyupi@axisbank"), "Body VPA must be extracted even when snippet misses it");

const parsedHdfc = filterAndParseMessage(extractedHtml.text);
assert.equal(parsedHdfc.action, "parsed");
if (parsedHdfc.action === "parsed") {
  assert.equal(parsedHdfc.kind, "expense");
  assert.equal(parsedHdfc.amountInr, 245.5);
  assert.equal(parsedHdfc.upiId, "swiggyupi@axisbank");
  assert.equal(parsedHdfc.merchant, "SWIGGY");
  assert.equal(parsedHdfc.paymentMethod, "upi");
}

// 2. HTML entity &#8377; (₹) decoding in Zomato/Zepto HTML email
const zeptoHtml = `<p>Payment of &#8377;189.00 debited from A/c XX9876 to VPA zepto.pay@icici ZEPTO on 28-Dec-26.</p>`;
const extractedZepto = extractGmailMessageText({
  id: "msg_zepto_1",
  payload: {
    headers: [{ name: "Subject", value: "Transaction Alert" }],
    parts: [{ mimeType: "text/html", body: { data: b64url(zeptoHtml) } }],
  },
});
const parsedZepto = filterAndParseMessage(extractedZepto.text);
assert.equal(parsedZepto.action, "parsed");
if (parsedZepto.action === "parsed") {
  assert.equal(parsedZepto.amountInr, 189);
  assert.equal(parsedZepto.upiId, "zepto.pay@icici");
  assert.equal(parsedZepto.merchant, "ZEPTO");
}

// 3. Multipart prefers text/plain over text/html
const extractedPlain = extractGmailMessageText({
  id: "msg_plain_1",
  payload: {
    mimeType: "multipart/alternative",
    headers: [{ name: "Subject", value: "ICICI Bank Transaction Alert" }],
    parts: [
      {
        mimeType: "text/plain",
        body: {
          data: b64url("ICICI Bank Acct XX123 debited for Rs 125.00 on 28-Dec-26; RAMESH KIRANA credited. UPI:636212345678."),
        },
      },
      { mimeType: "text/html", body: { data: b64url("<p>HTML fallback</p>") } },
    ],
  },
});
const parsedIcici = filterAndParseMessage(extractedPlain.text);
assert.equal(parsedIcici.action, "parsed");
if (parsedIcici.action === "parsed") {
  assert.equal(parsedIcici.amountInr, 125);
  assert.equal(parsedIcici.merchant, "RAMESH KIRANA");
}

// 4. Anonymized bank email matrix (debits, cards, refunds, income)
const bankCases: Array<{
  name: string;
  text: string;
  kind: "expense" | "refund" | "income";
  amountInr: number;
  merchant: string | null;
  upiId: string | null;
}> = [
  {
    name: "HDFC UPI tapri",
    text: "HDFC Bank: Rs. 18.00 debited from account **1234 to VPA raju.tapri@okaxis RAJU TAPRI on 28-12-26.",
    kind: "expense",
    amountInr: 18,
    merchant: "RAJU TAPRI",
    upiId: "raju.tapri@okaxis",
  },
  {
    name: "Axis UPI P2M",
    text: "INR 340.00 debited from A/c no. XX1234 on 28-12-26. Info: UPI/P2M/636212345678/ZOMATO MEDIA",
    kind: "expense",
    amountInr: 340,
    merchant: "ZOMATO MEDIA",
    upiId: null,
  },
  {
    name: "SBI Credit Card spend",
    text: "Rs.1,499.00 spent on your SBI Credit Card ending 4321 at AMAZON SELLER on 28/12/26. Avl Limit Rs. 45,000.00.",
    kind: "expense",
    amountInr: 1499,
    merchant: "AMAZON SELLER",
    upiId: null,
  },
  {
    name: "Kotak UPI to phone VPA",
    text: "Sent Rs.75.00 from Kotak Bank AC X1234 to 9876543210@ybl on 28-12-26. UPI Ref 636212345678.",
    kind: "expense",
    amountInr: 75,
    merchant: "9876543210@ybl",
    upiId: "9876543210@ybl",
  },
  {
    name: "Refund email",
    text: "Refund of Rs. 299.00 from SWIGGY has been credited to your account XX1234 on 28-12-26.",
    kind: "refund",
    amountInr: 299,
    merchant: null,
    upiId: null,
  },
  {
    name: "Income email",
    text: "Rs. 500.00 credited to your A/c XX1234 via UPI from friend@okhdfcbank on 28-12-26.",
    kind: "income",
    amountInr: 500,
    merchant: null,
    upiId: "friend@okhdfcbank",
  },
];

for (const tc of bankCases) {
  const res = filterAndParseMessage(tc.text);
  assert.equal(res.action, "parsed", `${tc.name}: expected parsed, got ${JSON.stringify(res)}`);
  if (res.action === "parsed") {
    assert.equal(res.kind, tc.kind, `${tc.name}: kind`);
    assert.equal(res.amountInr, tc.amountInr, `${tc.name}: amountInr`);
    if (tc.merchant !== null) assert.equal(res.merchant, tc.merchant, `${tc.name}: merchant`);
    assert.equal(res.upiId, tc.upiId, `${tc.name}: upiId`);
    assert.ok(amountAppearsInText(tc.text, res.amountInr), `${tc.name}: amountAppearsInText`);
  }
}

// 5. Ignored emails: OTPs, promos, failed/declined, payment requests
const ignoredCases: Array<[string, string]> = [
  ["otp", "482913 is your OTP for transaction of Rs. 500.00 at AMAZON. Never share this OTP."],
  ["otp", "Your One Time Password (OTP) is 991204 for debit of INR 1200 on HDFC Bank Card XX1234."],
  ["promo", "Flash Offer! Get up to Rs. 500 cashback on Swiggy orders above Rs. 999. T&C apply."],
  ["promo", "Pre-approved personal loan up to Rs. 5,00,000. Apply now and earn vouchers!"],
  ["failed", "Your UPI payment of Rs. 250.00 to shop@okaxis failed due to insufficient balance."],
  ["failed", "Transaction of INR 899.00 at MYNTRA was declined on your card XX1234."],
  ["requested", "friend@okaxis has requested Rs. 350.00 on UPI. Approve to pay."],
  ["requested", "Reminder: Rs. 199.00 will be auto-debited on 30-12-26 for Spotify."],
];

for (const [reason, text] of ignoredCases) {
  const res = filterAndParseMessage(text);
  assert.equal(res.action, "drop", `Expected drop(${reason}) for: ${text}`);
  if (res.action === "drop") {
    assert.equal(res.reason, reason, `Expected reason ${reason}, got ${res.reason}`);
  }
}

// 6. Sensitive data masking keeps UPI ID intact
const masked = maskSensitiveKeepUpi(
  "Card 4111 2222 3333 4444, A/c 50100123456789, Aadhaar 1234 5678 9012, OTP is 482913, paid to raju.tapri@okaxis"
);
for (const secret of ["4111", "50100123456789", "5678", "482913"]) {
  assert.ok(!masked.includes(secret), `Secret ${secret} leaked in: ${masked}`);
}
assert.ok(masked.includes("raju.tapri@okaxis"), "UPI ID must survive masking");

// 7. Dedupe: syncing same Gmail message twice + cross-channel email & SMS merge
const baseExp: Expense = {
  id: "exp_1",
  kind: "expense",
  amountInr: 245.5,
  storeName: "SWIGGY",
  upiId: "swiggyupi@axisbank",
  primaryTag: "Food & drinks",
  secondaryTags: [],
  source: "email",
  status: "confirmed",
  occurredAt: "2026-12-28T14:30:00.000Z",
  createdAt: "2026-12-28T14:31:00.000Z",
  sourceMessageId: "gmail_abc123",
};

// Same Gmail message ID synced twice -> duplicate
assert.equal(isDuplicatePayment({ ...baseExp, id: "exp_2" }, [baseExp]), true);

// Same payment arriving via SMS 2 minutes later -> duplicate
assert.equal(
  isDuplicatePayment(
    {
      ...baseExp,
      id: "exp_3",
      source: "sms",
      sourceMessageId: "sms_xyz789",
      occurredAt: "2026-12-28T14:32:00.000Z",
    },
    [baseExp]
  ),
  true
);

// Different payment 25 minutes later -> NOT duplicate
assert.equal(
  isDuplicatePayment(
    {
      ...baseExp,
      id: "exp_4",
      sourceMessageId: "gmail_def456",
      occurredAt: "2026-12-28T14:55:00.000Z",
    },
    [baseExp]
  ),
  false
);

// 8. Saved store memory overrides default keyword tagging
const tagged = tagMerchant({
  storeName: "RAJU TAPRI",
  upiId: "raju.tapri@okaxis",
  stores: [
    {
      id: "st_1",
      name: "Raju Tapri",
      identities: [{ type: "upi", value: "raju.tapri@okaxis" }],
      primaryTag: "Smoking & alcohol",
      confirmed: true,
      updatedAt: "2026-12-28T00:00:00.000Z",
    },
  ],
});
assert.equal(tagged.primaryTag, "Smoking & alcohol");
assert.equal(tagged.known, true);

// 9. The gate: what code settles by itself, so it never reaches a model
const { gateByRule } = await import("../src/lib/mailGate.ts");
const gate = (from: string, subject: string, preview: string) => gateByRule({ id: "x", from, subject, preview });
assert.equal(gate("HDFC <alerts@hdfcbank.net>", "You have done a UPI txn", "Rs.125.00 has been debited from account **4821"), "alert");
assert.equal(gate("Mom <mom@gmail.com>", "Rent money", "I paid Rs 12,000 for the rent"), "other");
assert.equal(gate("Amazon Pay <no-reply@amazonpay.in>", "OTP for your transaction", "492811 is your OTP for Rs.1,500"), "code");
assert.equal(gate("News <hi@news.com>", "Good morning", "Ten things to read today"), "other");
assert.equal(gate("Swiggy <noreply@swiggy.in>", "Your order was delivered", "Order total ₹412"), null);

// 10. Reference numbers, read before masking hides them
const { findReference } = await import("../src/lib/reference.ts");
for (const [text, want] of [
  ["Your UPI transaction reference number is 636219481201.", "upi:636219481201"],
  ["Info: UPI/P2M/636212345678/ZOMATO", "upi:636212345678"],
  ["RAMESH KIRANA credited. UPI:636212345678.", "upi:636212345678"],
  ["Order # 402-1234567-7654321. boAt", "order:402-1234567-7654321"],
  ["Booking ID WZ3K8821. Avatar", "booking:WZ3K8821"],
  ["Payment Id pay_Nx8Kq2LmP0aBcD", "payment:pay_Nx8Kq2LmP0aBcD"],
  ["Sent Rs.75.00 to 9876543210@ybl on 28-12-26 via UPI", null],
  ["Your order on 28-12-2026 was delivered", null],
] as const) {
  const ref = findReference(text);
  assert.equal(ref && `${ref.refType}:${ref.refId}`, want, text);
}

// 11. A bank alert and the shop's receipt are one payment; two different shops are not
const { fillBlanks } = await import("../src/lib/messagePipeline.ts");
const alert: Expense = { ...baseExp, item: "SWIGGY", payee: "SWIGGY", refType: "upi", refId: "636219481201" };
const receipt: Expense = { ...baseExp, id: "exp_r", sourceMessageId: "gmail_r", upiId: undefined, storeName: "Meghana Foods", item: "Chicken Biryani", payee: "swiggy", receipt: true, refType: "order", refId: "2039", occurredAt: "2026-12-28T15:10:00.000Z" };
assert.equal(isDuplicatePayment(receipt, [alert]), true);
assert.equal(isDuplicatePayment(alert, [receipt]), true);
assert.equal(isDuplicatePayment({ ...receipt, storeName: "Uber", payee: "uber" }, [alert]), false);
assert.equal(isDuplicatePayment({ ...alert, id: "e", sourceMessageId: "g2", refId: "636219480000" }, [alert]), false); // same shop, same amount, another payment
assert.equal(fillBlanks(alert, receipt).item, "Chicken Biryani");
assert.equal(fillBlanks({ ...alert, item: "Dinner with Ravi" }, receipt).item, undefined); // the user's words stay

console.log("gmail pipeline checks passed");
