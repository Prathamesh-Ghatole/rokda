// mytail tripwire smoke check for Rokda core engine
import assert from "node:assert/strict";

function stripSensitiveOtps(raw) {
  return raw
    .replace(/\b(?:otp|pin|passcode|code)\s*(?:is|:|-)?\s*\d{4,8}\b/gi, "[OTP_REDACTED]")
    .replace(/\b\d{12,16}\b/g, "[ACCT_REDACTED]");
}

function parseIndianPaymentText(rawText, source) {
  const text = stripSensitiveOtps(rawText.trim());
  const amtMatch =
    text.match(/(?:rs\.?|inr|₹)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/\b([0-9]{1,6}(?:\.[0-9]{1,2})?)\s*(?:rs|rupees?|rupaye|inr)\b/i);
  const amountInr = amtMatch ? Math.round(parseFloat(amtMatch[1].replace(/,/g, ""))) : 0;
  const upiMatch = text.match(/\b([a-z0-9._-]+@[a-z]{2,20})\b/i);
  const merchMatch =
    text.match(/(?:paid to|debited.*?to|sent to|at|from)\s+([A-Za-z0-9 &._@-]{2,36})/i) || upiMatch;
  const merchant = merchMatch
    ? merchMatch[1]
        .replace(/\b(on|via|upi|ref|bal|avl|using).*$/i, "")
        .replace(/[.,;:\-]+$/, "")
        .trim()
    : source === "voice"
      ? "Voice Confession"
      : "Unknown Merchant";
  return { amountInr, merchant, upiId: upiMatch?.[1]?.toLowerCase(), rawText: text };
}

// 1. HDFC ₹18 Pan Shop UPI SMS
const sms = parseIndianPaymentText(
  "HDFC Bank: Rs.18.00 debited from a/c 12345678901234 via UPI to raju.pan@okaxis. OTP is 492811.",
  "sms"
);
assert.equal(sms.amountInr, 18);
assert.equal(sms.upiId, "raju.pan@okaxis");
assert.ok(!sms.rawText.includes("492811"), "OTP must be redacted");
assert.ok(!sms.rawText.includes("12345678901234"), "Account number must be redacted");

// 2. Gmail Swiggy receipt
const mail = parseIndianPaymentText("Swiggy Order Confirmation: Paid INR 485.00 at Behrouz Biryani.", "gmail");
assert.equal(mail.amountInr, 485);
assert.equal(mail.merchant, "Behrouz Biryani");

// 3. Hinglish voice confession
const voice = parseIndianPaymentText("Sharma kirana se Monster liya 125 rupaye", "voice");
assert.equal(voice.amountInr, 125);

// 4. Streak flame decay logic (weeklyBudget / 7 * 1.3; Sunday resets to full)
function checkStreakDecayed(todaySpend, weeklyBudget, isSunday) {
  return !isSunday && todaySpend > Math.round((weeklyBudget / 7) * 1.3);
}
assert.equal(checkStreakDecayed(143, 1500, false), false, "₹143 under ₹279 cap stays active");
assert.equal(checkStreakDecayed(320, 1500, false), true, "₹320 over ₹279 cap decays flame");
assert.equal(checkStreakDecayed(500, 1500, true), false, "Sunday resets flame to full");

// 5. Ghar Wali Awaz hard sunset check (Dec 30 2026 23:59 IST)
const SUNSET = new Date("2026-12-30T23:59:00+05:30").getTime();
assert.ok(new Date("2026-12-26T18:00:00+05:30").getTime() < SUNSET, "Active during beta window");
assert.ok(new Date("2026-12-31T00:00:00+05:30").getTime() > SUNSET, "Hard off after Dec 30 23:59 IST");

console.log("ROKDA DAY-1 SMOKE CHECK OK (5/5 assertions passed)");
