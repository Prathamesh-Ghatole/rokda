import { NextResponse } from "next/server";
import { getAppCategory, readDb, writeDb } from "@/lib/db";
import { parseIndianPaymentText } from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";

const ALLOWED_SOURCES = new Set([
  "manual",
  "voice",
  "sms",
  "android_notification",
  "upi_push",
  "bank_push",
  "gmail_sync",
  "popup",
]);

function stripTags(s: string): string {
  return s.replace(/[<>]/g, "");
}

export async function GET() {
  try {
    const userId = await requireUser();
    const db = readDb();
    return NextResponse.json({
      transactions: db.transactions.filter((t) => t.userId === userId).slice(0, 40),
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("transactions GET error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const rawSource = String(body.source || "android_notification");
    if (!ALLOWED_SOURCES.has(rawSource)) {
      return NextResponse.json({ error: "invalid_source" }, { status: 400 });
    }
    const source = rawSource as
      | "android_notification"
      | "gmail_sync"
      | "voice"
      | "popup";

    let amountInr = Number(body.amountInr ?? 0);
    let merchant = stripTags(String(body.merchant || "").trim());
    let upiId = String(body.upiId || "").trim();

    if (body.rawNotificationText) {
      const parsed = parseIndianPaymentText(String(body.rawNotificationText), source === "gmail_sync" ? "gmail" : "sms");
      amountInr = amountInr || parsed.amountInr;
      merchant = merchant || stripTags(parsed.merchant);
      upiId = upiId || parsed.upiId || `${parsed.merchant.toLowerCase().replace(/[^a-z0-9]/g, "")}@upi`;
    }

    const db = readDb();
    const tx = {
      id: `tx_${Date.now()}`,
      userId,
      upiId: upiId || "merchant@upi",
      merchant: merchant || "UPI Payment",
      label: stripTags(String(body.label || merchant || "Spend")).slice(0, 28),
      amountInr: Math.max(0, Math.round(amountInr)),
      appCategory: getAppCategory(merchant || upiId),
      source,
      createdAt: new Date().toISOString(),
    };

    db.transactions.unshift(tx);
    db.transactions = db.transactions.slice(0, 200);
    writeDb(db);

    return NextResponse.json({ transaction: tx });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("transactions POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
