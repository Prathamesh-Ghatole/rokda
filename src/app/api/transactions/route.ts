import { NextResponse } from "next/server";
import { getAppCategory, readDb, writeDb } from "@/lib/db";
import { parseIndianPaymentText } from "@/lib/sarvam";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || "u_default";
  const db = readDb();
  return NextResponse.json({
    transactions: db.transactions.filter((t) => t.userId === userId).slice(0, 40),
  });
}

/**
 * Automated transaction ingest endpoint (used by Android NotificationListenerService, Gmail sync, and voice).
 * Scrubs OTPs/card numbers via parseIndianPaymentText before storing.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || "u_default");
    const source = (body.source || "android_notification") as
      | "android_notification"
      | "gmail_sync"
      | "voice"
      | "popup";

    let amountInr = Number(body.amountInr ?? 0);
    let merchant = String(body.merchant || "").trim();
    let upiId = String(body.upiId || "").trim();

    if (body.rawNotificationText) {
      const parsed = parseIndianPaymentText(String(body.rawNotificationText), source === "gmail_sync" ? "gmail" : "sms");
      amountInr = amountInr || parsed.amountInr;
      merchant = merchant || parsed.merchant;
      upiId = upiId || parsed.upiId || `${parsed.merchant.toLowerCase().replace(/[^a-z0-9]/g, "")}@upi`;
    }

    const db = readDb();
    const tx = {
      id: `tx_${Date.now()}`,
      userId,
      upiId: upiId || "merchant@upi",
      merchant: merchant || "UPI Payment",
      label: String(body.label || merchant || "Spend").slice(0, 28),
      amountInr: Math.max(0, Math.round(amountInr)),
      appCategory: getAppCategory(merchant || upiId),
      source,
      createdAt: new Date().toISOString(),
    };

    db.transactions.unshift(tx);
    db.transactions = db.transactions.slice(0, 200);
    writeDb(db);

    return NextResponse.json({ transaction: tx });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save transaction" },
      { status: 500 }
    );
  }
}
