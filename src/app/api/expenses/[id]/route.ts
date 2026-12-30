import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import {
  deleteExpense,
  getExpenseById,
  updateExpense,
  upsertStore,
} from "@/lib/firestoreStore";
import type { Expense, ExpenseKind, ExpenseStatus, PaymentMethod } from "@/lib/expense";
import { validEventId } from "@/lib/vasooliStore";
import { sanitizePromptInput } from "@/lib/sanitize";

const ALLOWED_KINDS = new Set<ExpenseKind>(["expense", "refund", "income"]);
const ALLOWED_METHODS = new Set<PaymentMethod>(["upi", "card", "cash", "netbanking", "wallet"]);
const ALLOWED_STATUS = new Set<ExpenseStatus>(["confirmed", "needs_review"]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireUser();
    const { id } = await context.params;
    if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });

    const existing = await getExpenseById(userId, id);
    if (!existing) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const body = await req.json();
    const patch: Partial<Expense> = {};

    if (body.amountInr !== undefined) {
      const n = Number(body.amountInr);
      if (Number.isFinite(n) && n >= 0 && n <= 1e7) {
        patch.amountInr = Math.round(n * 100) / 100;
      }
    }
    if (body.kind && ALLOWED_KINDS.has(body.kind)) patch.kind = body.kind;
    if (body.item !== undefined) patch.item = sanitizePromptInput(body.item, 80);
    if (body.storeName !== undefined) patch.storeName = sanitizePromptInput(body.storeName, 60);
    if (body.upiId !== undefined) patch.upiId = String(body.upiId || "").trim().toLowerCase().slice(0, 120);
    if (body.paymentMethod && ALLOWED_METHODS.has(body.paymentMethod)) patch.paymentMethod = body.paymentMethod;
    if (body.paymentMethod === null) patch.paymentMethod = null as unknown as undefined; // stored as null, read back as unset
    if (body.primaryTag !== undefined) patch.primaryTag = sanitizePromptInput(body.primaryTag, 40) || "Other";
    if (Array.isArray(body.secondaryTags)) {
      patch.secondaryTags = body.secondaryTags
        .slice(0, 6)
        .map((s: unknown) => sanitizePromptInput(s, 30))
        .filter(Boolean);
    }
    if (body.mark === "vasool" || body.mark === "barbaad" || body.mark === null) patch.mark = body.mark;
    if (body.eventId === null || (typeof body.eventId === "string" && validEventId(body.eventId))) patch.eventId = body.eventId;
    if (body.status && ALLOWED_STATUS.has(body.status)) patch.status = body.status;
    if (typeof body.occurredAt === "string" && !Number.isNaN(Date.parse(body.occurredAt))) patch.occurredAt = body.occurredAt;
    if (body.question !== undefined) patch.question = sanitizePromptInput(body.question, 160);

    // Once user edits a needs_review expense, default status to confirmed unless explicitly kept
    if (!patch.status && existing.status === "needs_review") {
      patch.status = "confirmed";
    }

    // User's correction always wins and updates saved store memory for future tagging
    const finalStoreName = patch.storeName ?? existing.storeName;
    const finalUpiId = patch.upiId ?? existing.upiId;
    const finalTag = patch.primaryTag ?? existing.primaryTag;
    if (finalStoreName || finalUpiId) {
      const store = await upsertStore(userId, {
        name: finalStoreName || finalUpiId || "Merchant",
        // Remembers the bank's name for a shop the user renamed. A receipt's sender can stand for many shops.
        identity: finalUpiId ? { type: "upi", value: finalUpiId } : existing.payee && !existing.receipt ? { type: "name", value: existing.payee } : undefined,
        primaryTag: finalTag,
        confirmed: (patch.status ?? existing.status) === "confirmed",
      });
      patch.storeId = store.id;
    }

    const updated = await updateExpense(userId, id, patch);
    return NextResponse.json({ expense: updated });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("expenses PATCH error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireUser();
    const { id } = await context.params;
    if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });

    const ok = await deleteExpense(userId, id);
    if (!ok) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("expenses DELETE error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
