import crypto from "node:crypto";
import type {
  Expense,
  ExpenseKind,
  ExpenseSource,
  PaymentMethod,
  PrimaryTag,
  Store,
} from "./expense";
import { listDeletedMessages, listExpenses, listStores, saveExpenses, upsertStore } from "./firestoreStore";
import { chargeBudget, checkBudget } from "./sarvamBudget";

// Lookahead keeps email addresses (care@hdfcbank.com) out while preserving real UPI handles (raju.tapri@okaxis).
const UPI_ID_RE =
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

const OTP_RE = /\b(?:otp|one[- ]time pass\w*|verification code|passcode)\b/i;
const FAILED_RE =
  /\b(?:failed|failure|declined|unsuccessful|rejected|cancelled|reversed|pending|insufficient|could not|not (?:been )?(?:processed|completed|debited|successful))\b/i;
const REQUESTED_RE =
  /\b(?:has requested|requested (?:money|payment|rs|inr|₹)|requesting|(?:collect|payment|money) request|(?:will|to) be (?:auto-?)?(?:debited|deducted|charged|paid)|is due|due (?:on|date|by))|\brequested ₹/i;
const PROMO_RE =
  /\b(?:offers?|up ?to|pre-?approved|apply now|shop now|chance to win|vouchers?|coupons?|hurry|cashback (?:on|of|when)|(?:get|earn|win) (?:flat|up|rs|inr|\d))\b|% off|\b(?:get|earn|win) ₹|\bt&c/i;
const REFUND_RE = /\b(?:refund(?:ed)?|reversal|reversed back|cashback credited)\b/i;
const INCOME_RE = /\b(?:credited|received|deposited|salary|(?:paid|sent) you)\b/i;
const DEBIT_RE =
  /\b(?:debited|spent|paid|sent|withdrawn|deducted|transferred|charged|used (?:for|at))\b|\b(?:txn|transaction|payment|purchase|order) of\b[\s\S]{0,80}?\b(?:done|made|successful|completed|confirmed)\b/i;

const NAME_END_RE =
  /\s+(?:on|via|ref|refno|upi|using|from|dated?|for|thru|through|avl|bal|info)\b|\.(?:\s|$)|[;,\n(]|\s-\s/i;
const NOT_A_NAME_RE =
  /^(?:your|a\/?c|acct|account|date|\[)|\b(?:card|bank a\/?c)\b|^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d/i;

export type FilterResult =
  | { action: "drop"; reason: string; maskedText: string }
  | {
      action: "parsed";
      kind: ExpenseKind;
      amountInr: number;
      merchant: string | null;
      upiId: string | null;
      paymentMethod?: PaymentMethod;
      confidence: "high" | "low";
      maskedText: string;
    }
  | { action: "needs_llm"; maskedText: string };

function detectPaymentMethod(text: string, upiId: string | null): PaymentMethod | undefined {
  if (upiId || /\b(?:upi|vpa|gpay|phonepe|paytm)\b/i.test(text)) return "upi";
  if (/\b(?:credit card|debit card|card ending|card \[number\]|pos)\b/i.test(text)) return "card";
  if (/\b(?:atm|cash|withdrawn)\b/i.test(text)) return "cash";
  if (/\b(?:neft|imps|rtgs|netbanking)\b/i.test(text)) return "netbanking";
  if (/\b(?:wallet|amazon pay|paytm wallet)\b/i.test(text)) return "wallet";
  return undefined;
}

function extractMerchant(text: string, upiId: string | null): string | null {
  const candidates = [
    text.match(/;\s*([^;\n]+?)\s+credited\b/i)?.[1],
    text.match(/\bUPI\/(?:P2[AM]\/)?(?:\d+|\[NUMBER\])\/([^/\n]+)/i)?.[1],
    ...[...text.matchAll(/\b(?:to|at|towards)[\s:]+(?=(\S[^\n]{0,80}))/gi)].map((m) => m[1]),
    ...[...text.matchAll(/\bon\s+(?=([a-z][^\n]{0,80}))/gi)].map((m) => m[1]),
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    let name = raw.split(NAME_END_RE)[0];
    if (upiId && name.toLowerCase().includes(upiId)) {
      const rest = name.toLowerCase().indexOf(upiId) + upiId.length;
      name = name.slice(rest).replace(/^\.\S*/, "");
      if (!name.trim()) return upiId;
    }
    name = name.replace(/^\s*vpa\s+/i, "").replace(/[<>`{}]/g, "").replace(/[\s.:-]+$/, "").trim();
    if (/[a-z]/i.test(name) && !NOT_A_NAME_RE.test(name)) return name.slice(0, 48);
  }
  return upiId ?? (/\batm\b|\bwithdrawn\b/i.test(text) ? "ATM cash" : null);
}

/** Verifies that an extracted amount literally appears in the original message text. */
export function amountAppearsInText(rawText: string, amountInr: number): boolean {
  if (!(amountInr > 0)) return false;
  const fixed2 = amountInr.toFixed(2);
  const intStr = String(Math.round(amountInr));
  const compact = rawText.replace(/,/g, "");
  return (
    compact.includes(fixed2) ||
    compact.includes(String(amountInr)) ||
    (Number.isInteger(amountInr) && new RegExp(`(?<!\\d)${intStr}(?!\\d)`).test(compact))
  );
}

/**
 * STAGE 1 (Filtering & Parsing — separate from Tagging):
 * Drops obvious non-transactions (OTPs, failed, requests, promos), masks sensitive numbers while
 * keeping UPI IDs, and parses known Indian bank formats deterministically.
 */
export function filterAndParseMessage(raw: string): FilterResult {
  const maskedText = maskSensitiveKeepUpi(raw || "");
  const cleaned = maskedText.replace(
    /\b(?:never|not|don['’]?t)\s+(?:share|disclose|reveal|ask)[^.!\n]*/gi,
    ""
  );

  // Drop obvious non-transactions — an OTP is NEVER an expense
  if (OTP_RE.test(cleaned)) return { action: "drop", reason: "otp", maskedText };
  if (FAILED_RE.test(cleaned)) return { action: "drop", reason: "failed", maskedText };
  if (REQUESTED_RE.test(cleaned)) return { action: "drop", reason: "requested", maskedText };
  if (PROMO_RE.test(cleaned)) return { action: "drop", reason: "promo", maskedText };

  const body = cleaned
    .split(/\b(?:not you|not u\b|if not|not done by|to report|to block|for dispute|call\s+\d|sms\s+block)/i)[0]
    .replace(/\b(?:bal(?:ance)?|limit|lmt|outstanding)\b[^\d\n]{0,20}\d[\d,]*(?:\.\d+)?/gi, "");

  const amountMatch =
    body.match(/(?<![a-z])(?:rs\.?|inr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)/i) ??
    body.match(/\b(?:debited|credited|refunded)\s+(?:by|for|with)\s+(\d[\d,]*(?:\.\d{1,2})?)/i);

  const amountInr = amountMatch ? Number(amountMatch[1].replace(/,/g, "")) : 0;

  const debitAt = cleaned.search(DEBIT_RE);
  const refundAt = cleaned.search(REFUND_RE);
  const incomeAt = cleaned.search(INCOME_RE);

  // No payment signal and no amount at all -> drop
  if (debitAt < 0 && refundAt < 0 && incomeAt < 0) {
    if (amountInr > 0 && /\b(?:order|invoice|receipt|bill|swiggy|zomato|zepto|blinkit|amazon|flipkart)\b/i.test(cleaned)) {
      return { action: "needs_llm", maskedText };
    }
    return { action: "drop", reason: "not_transaction", maskedText };
  }

  if (!(amountInr > 0 && amountInr <= 1e7)) {
    return { action: "needs_llm", maskedText };
  }

  let kind: ExpenseKind = "expense";
  if (refundAt >= 0 && (debitAt < 0 || refundAt <= debitAt)) {
    kind = "refund";
  } else if (incomeAt >= 0 && (debitAt < 0 || incomeAt <= debitAt)) {
    kind = "income";
  }

  const upiId = body.match(UPI_ID_RE)?.[0].toLowerCase() ?? null;
  const merchant = extractMerchant(body, upiId);
  const paymentMethod = detectPaymentMethod(body, upiId);

  return {
    action: "parsed",
    kind,
    amountInr: Math.round(amountInr * 100) / 100,
    merchant,
    upiId,
    paymentMethod,
    confidence: merchant ? "high" : "low",
    maskedText,
  };
}

/**
 * Fallback parser via Sarvam 105B for unknown bank/receipt formats.
 * Always verifies the returned amount literally appears in the original message.
 */
async function parseUnknownWithSarvam(
  maskedText: string,
  userId: string
): Promise<FilterResult> {
  const apiKey = (process.env.SARVAM_API_KEY || process.env.Sarvam_key || "").trim().replace(/^["']|["']$/g, "");
  if (!apiKey) return { action: "drop", reason: "unparsed_no_key", maskedText };

  try {
    await checkBudget("reasoning_105b", userId);
    const res = await fetch("https://api.sarvam.ai/v2/chat/completions", {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sarvam-105b",
        messages: [
          {
            role: "system",
            content:
              "Extract a completed Indian payment from a masked SMS/email. Return ONLY valid JSON with keys: is_transaction (boolean), kind ('expense'|'refund'|'income'), amount_inr (number), merchant (string|null), upi_id (string|null). Never invent amounts.",
          },
          { role: "user", content: maskedText.slice(0, 600) },
        ],
        temperature: 0,
        max_tokens: 400,
        // Without this the model spends its tokens thinking and never reaches the JSON.
        reasoning_effort: "none",
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "payment",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["is_transaction", "kind", "amount_inr", "merchant", "upi_id"],
              properties: {
                is_transaction: { type: "boolean" },
                kind: { type: "string", enum: ["expense", "refund", "income"] },
                amount_inr: { type: ["number", "null"] },
                merchant: { type: ["string", "null"] },
                upi_id: { type: ["string", "null"] },
              },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { action: "drop", reason: "llm_failed", maskedText };
    const data = await res.json();
    await chargeBudget("reasoning_105b");

    const raw = String(data?.choices?.[0]?.message?.content || "");
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { action: "drop", reason: "llm_invalid_json", maskedText };
    const parsed = JSON.parse(jsonMatch[0]);
    if (!parsed.is_transaction) return { action: "drop", reason: "llm_not_tx", maskedText };

    const amountInr = Number(parsed.amount_inr || 0);
    if (!amountAppearsInText(maskedText, amountInr)) {
      return { action: "drop", reason: "amount_not_in_source", maskedText };
    }

    const kind: ExpenseKind =
      parsed.kind === "refund" || parsed.kind === "income" ? parsed.kind : "expense";
    return {
      action: "parsed",
      kind,
      amountInr: Math.round(amountInr * 100) / 100,
      merchant: typeof parsed.merchant === "string" ? parsed.merchant.slice(0, 48) : null,
      upiId: typeof parsed.upi_id === "string" ? parsed.upi_id.toLowerCase().slice(0, 120) : null,
      confidence: "low",
      maskedText,
    };
  } catch {
    return { action: "drop", reason: "llm_error", maskedText };
  }
}

/**
 * STAGE 2 (Tagging — shared across ALL sources: voice, email, SMS, manual, bill):
 * Checks saved stores first (user's correction always wins), then keyword heuristics.
 */
export function tagMerchant(params: {
  storeName?: string | null;
  item?: string | null;
  upiId?: string | null;
  stores: Store[];
  explicitPrimaryTag?: string;
}): {
  storeId?: string;
  storeName?: string;
  primaryTag: PrimaryTag | string;
  secondaryTags: string[];
  known?: boolean;
} {
  const normUpi = params.upiId?.trim().toLowerCase();
  const normName = params.storeName?.trim().toLowerCase();

  // 1. Saved store memory always checked first
  const matchedStore = params.stores.find((s) => {
    if (normUpi && s.identities.some((id) => id.value.toLowerCase() === normUpi)) return true;
    if (normName && s.name.toLowerCase() === normName) return true;
    return false;
  });

  if (matchedStore) {
    return {
      storeId: matchedStore.id,
      storeName: matchedStore.name,
      primaryTag: params.explicitPrimaryTag || matchedStore.primaryTag || "Other",
      secondaryTags: [],
      known: matchedStore.confirmed,
    };
  }

  if (params.explicitPrimaryTag) {
    return {
      storeName: params.storeName || undefined,
      primaryTag: params.explicitPrimaryTag,
      secondaryTags: [],
    };
  }

  const hay = `${params.storeName || ""} ${params.item || ""} ${params.upiId || ""}`.toLowerCase();
  if (/swiggy|zomato|biryani|chai|coffee|cafe|starbucks|dominos|pizza|burger|kfc|mcd|restaurant|hotel|bakery|tapri|monster|redbull/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Food & drinks", secondaryTags: [] };
  }
  if (/zepto|blinkit|instamart|bigbasket|dmart|kirana|supermarket|grocery|milk|dairy|sabzi/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Groceries", secondaryTags: [] };
  }
  if (/uber|ola|rapido|metro|irctc|indigo|petrol|fuel|hpcl|bpcl|fastag|auto/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Travel", secondaryTags: [] };
  }
  if (/amazon|flipkart|myntra|ajio|nykaa|zara|h&m|decathlon|croma/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Shopping", secondaryTags: [] };
  }
  if (/airtel|jio|vi\b|bescom|electricity|broadband|wifi|netflix|spotify|hotstar|recharge|rent|bill/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Bills", secondaryTags: [] };
  }
  if (/pharmacy|apollo|1mg|pharmeasy|clinic|hospital|doctor|gym|cult/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Health", secondaryTags: [] };
  }
  if (/bookmyshow|pvr|inox|cinema|bowling|club|pub/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Fun", secondaryTags: [] };
  }
  if (/pan\b|panthela|cigarette|sutta|tobacco|wine|liquor|bar\b|beer/.test(hay)) {
    return { storeName: params.storeName || undefined, primaryTag: "Smoking & alcohol", secondaryTags: [] };
  }

  return {
    storeName: params.storeName || undefined,
    primaryTag: "Other",
    secondaryTags: [],
  };
}

/**
 * Dedupe check: merges the same payment arriving via both email and SMS
 * (same kind + same amount within ±10 minutes).
 */
export function isDuplicatePayment(candidate: Expense, existing: Expense[]): boolean {
  const candTs = Date.parse(candidate.occurredAt);
  return existing.some((e) => {
    if (candidate.sourceMessageId && e.sourceMessageId && candidate.sourceMessageId === e.sourceMessageId) {
      return true;
    }
    if (e.kind !== candidate.kind) return false;
    if (Math.abs(e.amountInr - candidate.amountInr) > 0.01) return false;
    const eTs = Date.parse(e.occurredAt);
    if (Number.isNaN(candTs) || Number.isNaN(eTs)) return false;
    const diffMs = Math.abs(candTs - eTs);
    if (diffMs > 10 * 60 * 1000) return false;

    // Within 10 min with identical amount & kind: match on UPI ID, store name, or cross-channel (email <-> sms)
    if (candidate.upiId && e.upiId && candidate.upiId === e.upiId) return true;
    if (
      candidate.storeName &&
      e.storeName &&
      candidate.storeName.toLowerCase() === e.storeName.toLowerCase()
    ) {
      return true;
    }
    if (
      (candidate.source === "email" && e.source === "sms") ||
      (candidate.source === "sms" && e.source === "email")
    ) {
      return true;
    }
    return false;
  });
}

export interface IngestMessageInput {
  id?: string;
  sender?: string;
  text: string;
  receivedAt?: string;
  /** Already read by a stricter parser. Set by our own routes only, never from a request. */
  parsed?: FilterResult;
}

export async function runMessagePipeline(params: {
  userId: string;
  source: "email" | "sms";
  messages: IngestMessageInput[];
}): Promise<{
  saved: Expense[];
  merged: number;
  ignored: { id?: string; reason: string }[];
}> {
  const [existingExpenses, stores, deleted] = await Promise.all([
    listExpenses(params.userId, { limit: 100 }),
    listStores(params.userId),
    listDeletedMessages(params.userId),
  ]);

  const saved: Expense[] = [];
  const ignored: { id?: string; reason: string }[] = [];
  let merged = 0;
  const seenPool = [...existingExpenses];
  const now = new Date().toISOString();

  for (const msg of params.messages.slice(0, 40)) {
    const rawText = String(msg.text || "").trim();
    if (msg.id && deleted.has(msg.id)) {
      ignored.push({ id: msg.id, reason: "deleted" });
      continue;
    }
    if (!rawText) {
      ignored.push({ id: msg.id, reason: "empty" });
      continue;
    }

    let parsed = msg.parsed ?? filterAndParseMessage(rawText);
    if (parsed.action === "needs_llm") {
      parsed = await parseUnknownWithSarvam(parsed.maskedText, params.userId);
    }
    if (parsed.action !== "parsed") {
      ignored.push({ id: msg.id, reason: parsed.action === "drop" ? parsed.reason : "unparsed" });
      continue;
    }

    const tagged = tagMerchant({
      storeName: parsed.merchant,
      upiId: parsed.upiId,
      stores,
    });

    let storeId = tagged.storeId;
    if (!storeId && (parsed.merchant || parsed.upiId)) {
      const st = await upsertStore(params.userId, {
        name: parsed.merchant || parsed.upiId || "Merchant",
        identity: parsed.upiId ? { type: "upi", value: parsed.upiId } : undefined,
        primaryTag: tagged.primaryTag,
      });
      storeId = st.id;
      stores.push(st);
    }

    const occurredAt =
      msg.receivedAt && !Number.isNaN(Date.parse(msg.receivedAt)) ? msg.receivedAt : now;
    // Only spending is worth a question: ask when we don't know the shop or can't tell what it sells.
    const needsReview =
      parsed.kind === "expense" &&
      !tagged.known &&
      (parsed.confidence === "low" || !parsed.merchant || tagged.primaryTag === "Other");

    const candidate: Expense = {
      id: `exp_${crypto.randomBytes(6).toString("hex")}`,
      kind: parsed.kind,
      amountInr: parsed.amountInr,
      item: tagged.storeName || parsed.merchant || undefined,
      storeId,
      storeName: tagged.storeName || parsed.merchant || undefined,
      paymentMethod: parsed.paymentMethod,
      upiId: parsed.upiId || undefined,
      primaryTag: tagged.primaryTag,
      secondaryTags: tagged.secondaryTags,
      source: params.source as ExpenseSource,
      status: needsReview ? "needs_review" : "confirmed",
      question: needsReview ? `Bhai yeh ₹${parsed.amountInr} kis cheez ka tha?` : undefined,
      occurredAt,
      createdAt: now,
      sourceMessageId: msg.id ? String(msg.id).slice(0, 120) : undefined,
    };

    if (isDuplicatePayment(candidate, seenPool)) {
      merged += 1;
      continue;
    }

    seenPool.unshift(candidate);
    saved.push(candidate);
  }

  if (saved.length > 0) {
    await saveExpenses(params.userId, saved);
  }

  return { saved, merged, ignored };
}
