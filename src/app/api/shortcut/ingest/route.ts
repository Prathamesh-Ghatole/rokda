import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { Expense } from "@/lib/expense";
import { isApproved, isOpen } from "@/lib/access";
import { getUserProfile } from "@/lib/firestoreStore";
import { runMessagePipeline } from "@/lib/messagePipeline";
import { parseBankSms, type IgnoreReason, type ParsedSms } from "@/lib/shortcutSms";
import { verifyShortcutToken } from "@/lib/shortcutToken";

const MAX_TEXT = 2000;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

const IGNORED_MESSAGE: Record<IgnoreReason, string> = {
  otp: "That's an OTP. Haath nahi lagaya.",
  failed: "That payment failed, so nothing was added.",
  requested: "Not paid yet. I'll add it once it goes through.",
  promo: "That's just an offer. Ignore maara.",
  credit: "That's money coming in, not an expense. Mast!",
  not_debit: "No expense in this message.",
  no_amount: "I couldn't read the amount. Add it in the app.",
};

let saveQueue: Promise<unknown> = Promise.resolve();

/**
 * Saves through the same pipeline as email and Android SMS, so stores, tags and duplicates work alike.
 * Two automations ("debited" and "UPI") can fire for one SMS at the same moment, so saves run one at a
 * time. ponytail: the queue is per server instance; use a Firestore transaction if doubles show up.
 */
function saveShortcutExpense(userId: string, text: string, parsed: Extract<ParsedSms, { kind: "debit" }>, at: Date) {
  const hash = crypto.createHash("sha256").update(text).digest("hex").slice(0, 24);
  const run = () =>
    runMessagePipeline({
      userId,
      source: "sms",
      messages: [
        {
          id: `ios_${hash}_${Math.floor(at.getTime() / DUPLICATE_WINDOW_MS)}`,
          text,
          receivedAt: at.toISOString(),
          parsed: {
            action: "parsed",
            kind: "expense",
            amountInr: parsed.amountInr,
            merchant: parsed.merchant === parsed.upiId ? null : parsed.merchant,
            upiId: parsed.upiId,
            paymentMethod: parsed.upiId || /\bUPI\b/i.test(text) ? "upi" : /\bcard\b/i.test(text) ? "card" : undefined,
            confidence: "high",
            maskedText: "",
          },
        },
      ],
    });
  const result = saveQueue.then(run, run);
  saveQueue = result.catch(() => undefined);
  return result;
}

function reply(status: number, ok: boolean, message: string, expense: Expense | null = null) {
  return NextResponse.json({ ok, expense, message }, { status });
}

export async function POST(req: Request) {
  try {
    const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const userId = bearer ? verifyShortcutToken(bearer) : null;
    const allowed = userId && (isOpen() || isApproved((await getUserProfile(userId))?.email));
    if (!userId || !allowed) return reply(401, false, "This token is wrong or expired. Get a new one from Rokda.");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return reply(400, false, "The message didn't arrive properly.");
    const { text, sender, receivedAt } = body as Record<string, unknown>;
    if (typeof text !== "string" || !text.trim()) return reply(400, false, "The message is empty.");
    if (text.length > MAX_TEXT) return reply(400, false, "The message is too long.");
    // sender is accepted for later use but not needed for parsing.
    if (sender != null && (typeof sender !== "string" || sender.length > 100))
      return reply(400, false, "The sender isn't valid.");
    let createdAt = new Date();
    if (receivedAt != null && receivedAt !== "") {
      const t = typeof receivedAt === "string" ? Date.parse(receivedAt) : NaN;
      if (Number.isNaN(t)) return reply(400, false, "The date isn't valid.");
      createdAt = new Date(Math.min(t, Date.now()));
    }

    const parsed = parseBankSms(text);
    if (parsed.kind === "ignored") return reply(200, true, IGNORED_MESSAGE[parsed.reason]);

    const { saved } = await saveShortcutExpense(userId, text.trim(), parsed, createdAt);
    const amount = `₹${parsed.amountInr.toLocaleString("en-IN")}`;
    const expense = saved[0];
    if (!expense) return reply(200, true, `${amount} pehle se likha hai, tension mat le.`);
    return reply(
      200,
      true,
      expense.status === "needs_review"
        ? `${amount} likh diya. Kahan udaya, app mein bata de.`
        : `${amount} likh diya: ${expense.storeName}. Bhai sab dekh raha hai.`,
      expense
    );
  } catch (e) {
    // Name only: the error text could contain message content.
    console.error("shortcut ingest error:", e instanceof Error ? e.name : "unknown");
    return reply(500, false, "Kuch gadbad ho gayi. Thodi der mein try kar.");
  }
}
