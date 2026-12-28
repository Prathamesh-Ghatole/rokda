import { NextResponse } from "next/server";
import { extractExpenses } from "@/lib/expense-extract";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import { getSarvamKey, stripSensitiveOtps } from "@/lib/sarvam";
import { BudgetExhaustedError, budgetExhaustedBody, chargeBudget, checkBudget } from "@/lib/sarvamBudget";

/**
 * Reads "samosa 60 and auto 120" as a list, or "white monster from ramesh kirana store" as the answer to "what was this ₹125?" when an amount comes with it.
 * Saves nothing.
 */
export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const text = stripSensitiveOtps(sanitizePromptInput(body.text, 300)).trim();
    const amountInr = Number(body.amountInr);
    const list = body.amountInr === undefined;
    if (!text || !(list || amountInr > 0)) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    await checkBudget("reasoning_105b", userId);
    if (list) {
      const expenses = await extractExpenses(text, getSarvamKey());
      await chargeBudget("reasoning_105b");
      return NextResponse.json({ transcript: text, expenses });
    }
    const [found] = await extractExpenses(`${text}. Total ${amountInr} rupaye.`, getSarvamKey());
    await chargeBudget("reasoning_105b");
    // The payment already has its amount, so only what, where and which tag are taken from the answer.
    return NextResponse.json(found ? { item: found.item, storeName: found.storeName, primaryTag: found.primaryTag } : { item: text.slice(0, 60) });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (e instanceof BudgetExhaustedError) return NextResponse.json(budgetExhaustedBody(e), { status: 429 });
    console.error("understand error:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
