// Lookahead keeps email addresses (care@hdfcbank.com) out while preserving real UPI handles (raju.tapri@okaxis).
export const UPI_ID_RE =
  /(?<![\w.-])[a-z0-9][a-z0-9._-]{1,100}@[a-z][a-z0-9]{1,30}(?![a-z0-9]|\.(?:com|co|in|net|org|bank|npci)\b)/i;

/**
 * Masks OTPs and card, bank account, and Aadhaar numbers while KEEPING UPI IDs intact
 * so store/merchant memory works reliably.
 */
export function maskSensitiveKeepUpi(text: string): string {
  const upi = new RegExp(UPI_ID_RE.source, "gi");
  const maskRest = (s: string) =>
    s
      // 12-19 digit card / account / Aadhaar numbers (spaced or dashed)
      .replace(/(?<!\d)\d(?:[ -]?\d){11,18}(?!\d)/g, "[NUMBER]")
      // Account / card references like "A/c XX1234", "card ending 9876"
      .replace(
        /\b((?:a\/?c|acct|account|card)(?:\s*(?:no\.?|number|ending(?:\s+(?:with|in))?))?[\s:.]*)[x*.\d]*\d{3,}/gi,
        "$1[NUMBER]"
      )
      .replace(/(?:\b[x]+|\*+)\d{3,}/gi, "[NUMBER]")
      // OTPs / PINs / verification codes
      .replace(/\b((?:otp|one[- ]time pass\w*|passcode|pin|verification code|code)\b\D{0,20})\d{4,8}\b/gi, "$1[OTP]")
      .replace(/\b\d{4,8}(?=\s+(?:is|as)\b[^.\n]{0,30}\b(?:otp|one[- ]time|passcode|code)\b)/gi, "[OTP]");

  let out = "";
  let last = 0;
  for (const m of text.matchAll(upi)) {
    const idx = m.index ?? 0;
    out += maskRest(text.slice(last, idx));
    // Drop numeric-only 12+ digit handles that look like account numbers, keep real UPI handles
    out += /^\d{12,}@/.test(m[0]) ? "[NUMBER]" : m[0];
    last = idx + m[0].length;
  }
  return out + maskRest(text.slice(last));
}
