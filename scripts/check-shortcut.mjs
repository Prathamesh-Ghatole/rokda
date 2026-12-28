// Run with: node scripts/check-shortcut.mjs (Node 23.6+, which imports .ts directly)
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Next resolves "next/headers" without an extension; plain Node needs it spelled out.
registerHooks({
  resolve: (s, ctx, next) => next(s === "next/headers" ? "next/headers.js" : s, ctx),
});
process.env.SESSION_SECRET = "check-only-secret-0123456789abcdef";

const { parseBankSms, maskSensitive } = await import("../src/lib/shortcutSms.ts");
const { createShortcutToken, verifyShortcutToken } = await import("../src/lib/shortcutToken.ts");
const { signSessionToken, verifySessionToken } = await import("../src/lib/session.ts");

const debits = [
  ["Sent Rs.125.00 from Kotak Bank AC X1234 to 3946579679@gpay on 28-12-26.UPI Ref 636212345678. Not you, kotak.com/fraud", 125, "3946579679@gpay", "3946579679@gpay"],
  ["Sent Rs.1,250.50\nFrom HDFC Bank A/C *1234\nTo RAMESH KIRANA STORE\nOn 28/12/26\nRef 636212345678\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808", 1250.5, "RAMESH KIRANA STORE", null],
  ["Rs.18.00 debited from a/c **1234 to VPA raju.pan@okaxis RAJU PAN on 28-12-26 (UPI Ref No 636212345678)", 18, "RAJU PAN", "raju.pan@okaxis"],
  ["Dear UPI user A/C X1234 debited by 125.0 on date 28Dec26 trf to RAMESH KIRANA Refno 636212345678. If not u? call 1800111109. -SBI", 125, "RAMESH KIRANA", null],
  ["ICICI Bank Acct XX123 debited for Rs 240.00 on 28-Dec-26; ZEPTO credited. UPI:636212345678. Call 18002662 for dispute.", 240, "ZEPTO", null],
  ["INR 125.00 debited\nA/c no. XX1234\n28-12-26, 10:00:00\nUPI/P2M/636212345678/SWIGGY\nNot you? SMS BLOCKUPI", 125, "SWIGGY", null],
  ["INR 500.00 spent using ICICI Bank Card XX1234 on 28-Dec-26 on AMAZON. Avl Limit: INR 1,00,000.00. If not you, call 1800 2662", 500, "AMAZON", null],
  ["Spent Rs.499 On HDFC Bank Card 1234 At NETFLIX On 2026-12-28:10:00:00. Never share your OTP with anyone.", 499, "NETFLIX", null],
  ["Avl Bal Rs 9,000.00. Rs 200 debited from A/c XX1234 to bharatpe90012345678@yesbank", 200, "bharatpe90012345678@yesbank", "bharatpe90012345678@yesbank"],
  ["Rs 2000 withdrawn from A/c XX1234 on 28-12-26. Avl Bal Rs 500", 2000, "ATM cash", null],
];
for (const [text, amountInr, merchant, upiId] of debits)
  assert.deepEqual(parseBankSms(text), { kind: "debit", amountInr, merchant, upiId }, text);

const ignored = {
  otp: ["123456 is your OTP for txn of Rs 500 at AMAZON. Do not share it.", "OTP is 4321 for UPI payment of INR 99. Rs 99 will be debited"],
  credit: ["Rs.500 credited to a/c XX1234 on 28-12-26 by UPI from rahul@ybl", "Rahul paid you Rs 500 via UPI", "Refund of Rs 200 for amount debited on 20-12-26 processed"],
  promo: ["Get Rs 500 cashback on Rs 2000 spent on your card. T&C apply", "Pre-approved loan up to Rs 5,00,000. Apply now"],
  failed: ["Your UPI payment of Rs 125 to raju@ybl failed. Amount debited will be returned", "Txn of INR 900 at MYNTRA declined"],
  requested: ["Rahul has requested Rs 300 on UPI", "Rs 199 will be debited on 30-12-26 for NETFLIX autopay"],
  no_amount: ["USD 20.00 spent on HDFC Bank Card 1234 at OPENAI"],
  not_debit: ["Your UPI PIN was changed on 28-12-26"],
};
for (const [reason, texts] of Object.entries(ignored))
  for (const t of texts) assert.deepEqual(parseBankSms(t), { kind: "ignored", reason }, t);

const masked = maskSensitive("Card 4111 1111 1111 1111, A/c 50100123456, Aadhaar 1234 5678 9012, OTP 482913, 482914 is your OTP, 123456789012@ybl, pay 3946579679@gpay");
for (const secret of ["4111", "50100123456", "5678", "482913", "482914", "123456789012"])
  assert.ok(!masked.includes(secret), `${secret} leaked: ${masked}`);
assert.ok(masked.includes("3946579679@gpay"), "UPI ID must survive masking");

const token = createShortcutToken("u_1");
const session = signSessionToken("u_1");
assert.equal(verifyShortcutToken(token), "u_1");
assert.equal(verifySessionToken(session)?.userId, "u_1");
const bare = token.replace("rokda_sc_", "");
for (const t of [token, bare]) assert.equal(verifySessionToken(t), null, "shortcut token must not be a session");
for (const t of [session, `rokda_sc_${session}`]) assert.equal(verifyShortcutToken(t), null, "session must not be a shortcut token");
assert.equal(verifyShortcutToken(token.slice(0, -4) + "AAAA"), null, "tampered token");
const realNow = Date.now;
Date.now = () => realNow() + 366 * 86400_000;
assert.equal(verifyShortcutToken(token), null, "expired token");
Date.now = realNow;

console.log("shortcut checks passed");
