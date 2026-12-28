import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAppCategory, readDb, writeDb, type DbTransaction } from "@/lib/db";
import { parseBankSms, type IgnoreReason, type ParsedSms } from "@/lib/shortcutSms";
import { verifyShortcutToken } from "@/lib/shortcutToken";

const MAX_TEXT = 2000;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

const IGNORED_MESSAGE: Record<IgnoreReason, string> = {
  otp: "OTP tha, isko haath nahi lagaya.",
  failed: "Payment hua hi nahi, toh likha bhi nahi.",
  requested: "Abhi paisa gaya nahi hai. Jab jayega, tab likhenge.",
  promo: "Bas promo hai, ignore maara.",
  credit: "Paisa aaya hai, kharcha nahi. Mast!",
  not_debit: "Isme koi kharcha nahi mila.",
  no_amount: "Amount samajh nahi aaya. App mein khud daal de.",
};

let saveQueue: Promise<unknown> = Promise.resolve();

/**
 * The only place this feature touches storage: swap the body for the new DB.
 * Two automations ("debited" and "UPI") can fire for one SMS at the same moment, so
 * saves run one at a time and the same text within 10 minutes is saved once.
 */
function saveShortcutExpense(
  userId: string,
  text: string,
  parsed: Extract<ParsedSms, { kind: "debit" }>,
  createdAt: Date
): Promise<{ expense: DbTransaction; duplicate: boolean }> {
  const run = async () => {
    const hash = crypto.createHash("sha256").update(`${userId}\n${text}`).digest("hex").slice(0, 24);
    const idPrefix = `tx_sc_${hash}_`;
    const db = readDb();
    const existing = db.transactions.find(
      (t) =>
        t.userId === userId &&
        t.id.startsWith(idPrefix) &&
        Math.abs(Date.parse(t.createdAt) - createdAt.getTime()) < DUPLICATE_WINDOW_MS
    );
    if (existing) return { expense: existing, duplicate: true };

    const merchant = parsed.merchant ?? "Bank payment";
    const expense: DbTransaction = {
      id: `${idPrefix}${Date.now()}`,
      userId,
      upiId: parsed.upiId ?? "",
      merchant,
      label: merchant.slice(0, 28),
      amountInr: Math.max(1, Math.round(parsed.amountInr)), // whole rupees, like /api/transactions
      appCategory: getAppCategory(`${merchant} ${parsed.upiId ?? ""}`),
      // ponytail: DbTransaction has no iOS source yet; add "ios_shortcut" with the new DB.
      source: "android_notification",
      createdAt: createdAt.toISOString(),
    };
    db.transactions.unshift(expense);
    db.transactions = db.transactions.slice(0, 200); // same cap as /api/transactions
    await writeDb(db);
    return { expense, duplicate: false };
  };
  const result = saveQueue.then(run, run);
  saveQueue = result.catch(() => undefined);
  return result;
}

function reply(status: number, ok: boolean, message: string, expense: DbTransaction | null = null) {
  return NextResponse.json({ ok, expense, message }, { status });
}

export async function POST(req: Request) {
  try {
    const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const userId = bearer ? verifyShortcutToken(bearer) : null;
    if (!userId) return reply(401, false, "Token galat ya purana hai. Rokda se naya token le.");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return reply(400, false, "Message theek se nahi aaya.");
    const { text, sender, receivedAt } = body as Record<string, unknown>;
    if (typeof text !== "string" || !text.trim()) return reply(400, false, "Message khaali hai, boss.");
    if (text.length > MAX_TEXT) return reply(400, false, "Message bohot lamba hai.");
    // sender is accepted for later use but not needed for parsing.
    if (sender != null && (typeof sender !== "string" || sender.length > 100))
      return reply(400, false, "Sender theek nahi hai.");
    let createdAt = new Date();
    if (receivedAt != null && receivedAt !== "") {
      const t = typeof receivedAt === "string" ? Date.parse(receivedAt) : NaN;
      if (Number.isNaN(t)) return reply(400, false, "Date theek nahi hai.");
      createdAt = new Date(Math.min(t, Date.now()));
    }

    const parsed = parseBankSms(text);
    if (parsed.kind === "ignored") return reply(200, true, IGNORED_MESSAGE[parsed.reason]);

    const { expense, duplicate } = await saveShortcutExpense(userId, text.trim(), parsed, createdAt);
    const amount = `₹${expense.amountInr.toLocaleString("en-IN")}`;
    if (duplicate) return reply(200, true, `${amount} pehle se likha hai, tension mat le.`, expense);
    return reply(
      200,
      true,
      parsed.merchant
        ? `${amount} likh diya: ${parsed.merchant}. Bhai sab dekh raha hai.`
        : `${amount} likh diya. Kahan udaya, app mein bata de.`,
      expense
    );
  } catch (e) {
    // Name only: the error text could contain message content.
    console.error("shortcut ingest error:", e instanceof Error ? e.name : "unknown");
    return reply(500, false, "Kuch gadbad ho gayi. Thodi der mein try kar.");
  }
}
