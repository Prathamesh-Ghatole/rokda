import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { listExpenses, listStores, saveExpenses, upsertStore } from "@/lib/firestoreStore";
import { tagMerchant } from "@/lib/messagePipeline";
import type { Expense, ExpenseKind, ExpenseSource, ExpenseStatus, PaymentMethod } from "@/lib/expense";
import { REF_TYPES, type RefType } from "@/lib/reference";
import { validEventId } from "@/lib/vasooliStore";
import { sanitizePromptInput } from "@/lib/sanitize";

const ALLOWED_KINDS = new Set<ExpenseKind>(["expense", "refund", "income"]);
const ALLOWED_SOURCES = new Set<ExpenseSource>(["voice", "email", "sms", "manual", "bill", "demo"]);
const ALLOWED_METHODS = new Set<PaymentMethod>(["upi", "card", "cash", "netbanking", "wallet"]);
const ALLOWED_STATUS = new Set<ExpenseStatus>(["confirmed", "needs_review"]);

export async function GET(req: Request) {
  try {
    const userId = await requireUser();
    const url = new URL(req.url);
    const from = url.searchParams.get("from") || undefined;
    const to = url.searchParams.get("to") || undefined;
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") || 100)));

    const expenses = await listExpenses(userId, { from, to, limit });
    return NextResponse.json({ expenses });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("expenses GET error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const rawList: unknown[] = Array.isArray(body.expenses)
      ? body.expenses.slice(0, 50)
      : body && typeof body === "object" && "amountInr" in body
        ? [body]
        : [];

    if (rawList.length === 0) {
      return NextResponse.json({ error: "expenses array is required" }, { status: 400 });
    }

    const stores = await listStores(userId);
    const now = new Date().toISOString();
    const toSave: Expense[] = [];

    for (const raw of rawList) {
      if (!raw || typeof raw !== "object") continue;
      const r = raw as Record<string, unknown>;
      const amountNum = Number(r.amountInr ?? 0);
      if (!Number.isFinite(amountNum) || amountNum < 0 || amountNum > 1e7) continue;

      const kind: ExpenseKind = ALLOWED_KINDS.has(r.kind as ExpenseKind)
        ? (r.kind as ExpenseKind)
        : "expense";
      const source: ExpenseSource = ALLOWED_SOURCES.has(r.source as ExpenseSource)
        ? (r.source as ExpenseSource)
        : "manual";
      const paymentMethod = ALLOWED_METHODS.has(r.paymentMethod as PaymentMethod)
        ? (r.paymentMethod as PaymentMethod)
        : undefined;
      const status: ExpenseStatus = ALLOWED_STATUS.has(r.status as ExpenseStatus)
        ? (r.status as ExpenseStatus)
        : "confirmed";

      const item = sanitizePromptInput(r.item, 80) || undefined;
      const storeName = sanitizePromptInput(r.storeName, 60) || undefined;
      const upiId = typeof r.upiId === "string" ? r.upiId.trim().toLowerCase().slice(0, 120) : undefined;

      const tagged = tagMerchant({
        storeName,
        item,
        upiId,
        stores,
        explicitPrimaryTag: typeof r.primaryTag === "string" ? r.primaryTag.trim() : undefined,
      });

      let storeId = tagged.storeId;
      if (!storeId && (storeName || upiId)) {
        const savedStore = await upsertStore(userId, {
          name: storeName || upiId || "Merchant",
          identity: upiId ? { type: "upi", value: upiId } : undefined,
          primaryTag: tagged.primaryTag,
        });
        storeId = savedStore.id;
        stores.push(savedStore);
      }

      const expense: Expense = {
        id: typeof r.id === "string" && r.id.trim() ? r.id.trim().slice(0, 64) : `exp_${crypto.randomBytes(6).toString("hex")}`,
        kind,
        amountInr: Math.round(amountNum * 100) / 100,
        item,
        storeId,
        storeName: tagged.storeName || storeName,
        paymentMethod,
        upiId,
        // These come back when a deleted entry is restored.
        payee: sanitizePromptInput(r.payee, 60) || undefined,
        ...(REF_TYPES.includes(r.refType as RefType) && typeof r.refId === "string" && /^[\w/-]{4,40}$/.test(r.refId) && { refType: r.refType as RefType, refId: r.refId }),
        eventId: typeof r.eventId === "string" && validEventId(r.eventId) ? r.eventId : undefined,
        primaryTag: tagged.primaryTag,
        secondaryTags: Array.isArray(r.secondaryTags)
          ? r.secondaryTags.slice(0, 6).map((s) => sanitizePromptInput(s, 30)).filter(Boolean)
          : tagged.secondaryTags,
        mark: r.mark === "vasool" || r.mark === "barbaad" ? r.mark : undefined,
        source,
        status,
        question: sanitizePromptInput(r.question, 160) || undefined,
        occurredAt:
          typeof r.occurredAt === "string" && !Number.isNaN(Date.parse(r.occurredAt))
            ? r.occurredAt
            : now,
        createdAt: now,
      };
      toSave.push(expense);
    }

    if (toSave.length === 0) {
      return NextResponse.json({ error: "no_valid_expenses" }, { status: 400 });
    }

    await saveExpenses(userId, toSave);
    return NextResponse.json({ expenses: toSave }, { status: 201 });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("expenses POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
