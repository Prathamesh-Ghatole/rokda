import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAppCategory } from "@/lib/db";
import { AuthError, requireUser } from "@/lib/requireUser";
import { listExpenses, listStores, saveExpenses, upsertStore } from "@/lib/firestoreStore";
import { filterAndParseMessage, tagMerchant } from "@/lib/messagePipeline";
import type { Expense, ExpenseSource } from "@/lib/expense";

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

function mapSource(raw: string): ExpenseSource {
  if (raw === "voice") return "voice";
  if (raw === "gmail_sync") return "email";
  if (raw === "sms" || raw === "android_notification" || raw === "upi_push" || raw === "bank_push") return "sms";
  return "manual";
}

export async function GET() {
  try {
    const userId = await requireUser();
    const expenses = await listExpenses(userId, { limit: 40 });
    const transactions = expenses.map((e) => ({
      id: e.id,
      userId,
      upiId: e.upiId || "merchant@upi",
      merchant: e.storeName || e.item || "UPI Payment",
      label: e.item || e.primaryTag || "Spend",
      amountInr: e.amountInr,
      appCategory: getAppCategory(e.storeName || e.upiId || ""),
      source: e.source,
      createdAt: e.occurredAt || e.createdAt,
    }));
    return NextResponse.json({ transactions, expenses });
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

    let amountInr = Number(body.amountInr ?? 0);
    let merchant = stripTags(String(body.merchant || "").trim());
    let upiId = String(body.upiId || "").trim().toLowerCase();
    let kind: Expense["kind"] = "expense";
    let status: Expense["status"] = "confirmed";

    if (body.rawNotificationText) {
      const parsed = filterAndParseMessage(String(body.rawNotificationText));
      if (parsed.action === "drop") {
        return NextResponse.json({ ignored: true, reason: parsed.reason });
      }
      if (parsed.action === "parsed") {
        amountInr = amountInr || parsed.amountInr;
        merchant = merchant || stripTags(parsed.merchant || "");
        upiId = upiId || parsed.upiId || "";
        kind = parsed.kind;
        status = parsed.confidence === "low" ? "needs_review" : "confirmed";
      } else {
        status = "needs_review";
      }
    }

    const stores = await listStores(userId);
    const tagged = tagMerchant({
      storeName: merchant || undefined,
      item: stripTags(String(body.label || "").trim()) || undefined,
      upiId: upiId || undefined,
      stores,
    });

    let storeId = tagged.storeId;
    if (!storeId && (merchant || upiId)) {
      const st = await upsertStore(userId, {
        name: merchant || upiId || "Merchant",
        identity: upiId ? { type: "upi", value: upiId } : undefined,
        primaryTag: tagged.primaryTag,
      });
      storeId = st.id;
    }

    const now = new Date().toISOString();
    const expense: Expense = {
      id: `tx_${crypto.randomBytes(6).toString("hex")}`,
      kind,
      amountInr: Math.max(0, Math.round(amountInr * 100) / 100),
      item: stripTags(String(body.label || merchant || "Spend")).slice(0, 48),
      storeId,
      storeName: tagged.storeName || merchant || "UPI Payment",
      paymentMethod: upiId ? "upi" : undefined,
      upiId: upiId || undefined,
      primaryTag: tagged.primaryTag,
      secondaryTags: tagged.secondaryTags,
      source: mapSource(rawSource),
      status,
      occurredAt: now,
      createdAt: now,
    };

    await saveExpenses(userId, [expense]);

    const tx = {
      id: expense.id,
      userId,
      upiId: expense.upiId || "merchant@upi",
      merchant: expense.storeName || "UPI Payment",
      label: expense.item || "Spend",
      amountInr: expense.amountInr,
      appCategory: getAppCategory(expense.storeName || expense.upiId || ""),
      source: rawSource,
      createdAt: expense.createdAt,
    };

    return NextResponse.json({ transaction: tx, expense });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("transactions POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
