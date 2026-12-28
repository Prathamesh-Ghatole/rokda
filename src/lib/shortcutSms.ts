export type IgnoreReason =
  | "otp" | "failed" | "requested" | "promo" | "credit" | "not_debit" | "no_amount";

export type ParsedSms =
  | { kind: "debit"; amountInr: number; merchant: string | null; upiId: string | null }
  | { kind: "ignored"; reason: IgnoreReason };

// The lookahead keeps email addresses (care@hdfcbank.com) out.
const UPI_ID =
  /(?<![\w.-])[a-z0-9][a-z0-9._-]{1,100}@[a-z][a-z0-9]{1,30}(?![a-z0-9]|\.(?:com|co|in|net|org|bank|npci)\b)/i;

/** Masks OTPs and card, account and Aadhaar numbers. UPI IDs survive unless they are just a long number. */
export function maskSensitive(text: string): string {
  const upi = new RegExp(UPI_ID.source, "gi");
  const maskRest = (s: string) =>
    s
      .replace(/(?<!\d)\d(?:[ -]?\d){11,18}(?!\d)/g, "[NUMBER]")
      .replace(/\b((?:a\/?c|acct|account|card)(?:\s*(?:no\.?|number|ending(?:\s+(?:with|in))?))?[\s:.]*)[x*.\d]*\d{3,}/gi, "$1[NUMBER]")
      .replace(/(?:\b[x]+|\*+)\d{3,}/gi, "[NUMBER]")
      .replace(/\b((?:otp|one[- ]time pass\w*|passcode|pin|code)\b\D{0,20})\d{4,8}\b/gi, "$1[OTP]")
      .replace(/\b\d{4,8}(?=\s+(?:is|as)\b[^.\n]{0,30}\b(?:otp|one[- ]time|passcode|code)\b)/gi, "[OTP]");
  let out = "";
  let last = 0;
  for (const m of text.matchAll(upi)) {
    out += maskRest(text.slice(last, m.index));
    out += /^\d{12,}@/.test(m[0]) ? "[NUMBER]" : m[0];
    last = m.index + m[0].length;
  }
  return out + maskRest(text.slice(last));
}

const OTP = /\b(?:otp|one[- ]time pass\w*|verification code|passcode)\b/i;
const FAILED =
  /\b(?:failed|failure|declined|unsuccessful|rejected|cancelled|reversed|pending|insufficient|could not|not (?:been )?(?:processed|completed|debited|successful))\b/i;
const REQUESTED =
  /\b(?:has requested|requested (?:money|payment|rs|inr|₹)|requesting|(?:collect|payment|money) request|(?:will|to) be (?:auto-?)?(?:debited|deducted|charged|paid)|is due|due (?:on|date|by))|\brequested ₹/i;
const PROMO =
  /\b(?:offers?|up ?to|pre-?approved|apply now|shop now|chance to win|vouchers?|coupons?|hurry|cashback (?:on|of|when)|(?:get|earn|win) (?:flat|up|rs|inr|\d))\b|% off|\b(?:get|earn|win) ₹|\bt&c/i;
const CREDIT = /\b(?:credited|received|deposited|refund(?:ed)?|cashback|(?:paid|sent) you)\b/i;
const DEBIT =
  /\b(?:debited|spent|paid|sent|withdrawn|deducted|transferred|charged)\b|\b(?:txn|transaction|payment|purchase) of\b[\s\S]{0,80}?\b(?:done|made|successful|completed)\b/i;

const NAME_END =
  /\s+(?:on|via|ref|refno|upi|using|from|dated?|for|thru|through|avl|bal|info)\b|\.(?:\s|$)|[;,\n(]|\s-\s/i;
const NOT_A_NAME =
  /^(?:your|a\/?c|acct|account|date|\[)|\b(?:card|bank a\/?c)\b|^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d/i;

function findMerchant(text: string, upiId: string | null): string | null {
  const candidates = [
    text.match(/;\s*([^;\n]+?)\s+credited\b/i)?.[1], // ICICI: "...; ZEPTO credited"
    text.match(/\bUPI\/(?:P2[AM]\/)?(?:\d+|\[NUMBER\])\/([^/\n]+)/i)?.[1], // Axis
    ...[...text.matchAll(/\b(?:to|at|towards)[\s:]+(?=(\S[^\n]{0,80}))/gi)].map((m) => m[1]),
    ...[...text.matchAll(/\bon\s+(?=([a-z][^\n]{0,80}))/gi)].map((m) => m[1]), // ICICI card
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    let name = raw.split(NAME_END)[0];
    if (upiId && name.toLowerCase().includes(upiId)) {
      const rest = name.toLowerCase().indexOf(upiId) + upiId.length;
      name = name.slice(rest).replace(/^\.\S*/, "");
      if (!name.trim()) return upiId;
    }
    name = name.replace(/^\s*vpa\s+/i, "").replace(/[<>`{}]/g, "").replace(/[\s.:-]+$/, "").trim();
    if (/[a-z]/i.test(name) && !NOT_A_NAME.test(name)) return name.slice(0, 40);
  }
  return upiId ?? (/\batm\b|\bwithdrawn\b/i.test(text) ? "ATM cash" : null);
}

// ponytail: keyword rules tuned to common Indian bank formats. Unknown formats are
// ignored rather than guessed; send those to Sarvam if real messages get missed.
export function parseBankSms(raw: string): ParsedSms {
  const ignored = (reason: IgnoreReason): ParsedSms => ({ kind: "ignored", reason });
  // Genuine debit alerts often end with "never share your OTP", so drop that first.
  const text = maskSensitive(raw).replace(
    /\b(?:never|not|don['’]?t)\s+(?:share|disclose|reveal|ask)[^.!\n]*/gi, "");

  if (OTP.test(text)) return ignored("otp");
  if (FAILED.test(text)) return ignored("failed");
  if (REQUESTED.test(text)) return ignored("requested");
  if (PROMO.test(text)) return ignored("promo");
  // "A/c debited; ZEPTO credited" is a debit, so whichever word comes first wins.
  const debitAt = text.search(DEBIT);
  const creditAt = text.search(CREDIT);
  if (creditAt >= 0 && (debitAt < 0 || creditAt <= debitAt)) return ignored("credit");
  if (debitAt < 0) return ignored("not_debit");

  const body = text
    .split(/\b(?:not you|not u\b|if not|not done by|to report|to block|for dispute|call\s+\d|sms\s+block)/i)[0]
    .replace(/\b(?:bal(?:ance)?|limit|lmt|outstanding)\b[^\d\n]{0,20}\d[\d,]*(?:\.\d+)?/gi, "");
  const amount =
    body.match(/(?<![a-z])(?:rs\.?|inr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)/i) ??
    body.match(/\bdebited (?:by|for|with) (\d[\d,]*(?:\.\d{1,2})?)/i); // SBI omits "Rs"
  const amountInr = amount ? Number(amount[1].replace(/,/g, "")) : 0;
  if (!(amountInr > 0 && amountInr <= 1e7)) return ignored("no_amount");

  const upiId = body.match(UPI_ID)?.[0].toLowerCase() ?? null;
  return { kind: "debit", amountInr, merchant: findMerchant(body, upiId), upiId };
}
