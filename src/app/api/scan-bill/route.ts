import { NextResponse } from "next/server";
import {
  extractReceiptWithDocumentAi,
  NotABillError,
  parseBillForVasooli,
} from "@/lib/sarvam";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";
import {
  BudgetExhaustedError,
  budgetExhaustedBody,
  chargeBudget,
  checkBudget,
} from "@/lib/sarvamBudget";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "application/pdf"]);
const MAX_BILL_BYTES = 10 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    await requireUser();
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      // Both document-ai extraction and downstream LLM parsing cost budget.
      await checkBudget("document_ai");
      await checkBudget("reasoning_105b");

      const form = await req.formData();
      const file = form.get("file");
      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: "Receipt file is required" }, { status: 400 });
      }
      if (file.size > MAX_BILL_BYTES) {
        return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
      }
      const mime = file.type || "image/jpeg";
      if (!ALLOWED_MIMES.has(mime)) {
        return NextResponse.json({ error: "invalid_file_type" }, { status: 400 });
      }
      const fileName =
        "name" in file && typeof (file as File).name === "string"
          ? sanitizePromptInput((file as File).name, 80)
          : "receipt.jpg";
      const buf = Buffer.from(await file.arrayBuffer());
      const result = await extractReceiptWithDocumentAi(buf, fileName || "receipt.jpg", mime);
      await chargeBudget("document_ai");
      // extractReceiptWithDocumentAi also runs an LLM parse pass per sarvam.ts
      await chargeBudget("reasoning_105b");
      return NextResponse.json(result);
    }

    await checkBudget("reasoning_105b");
    const body = await req.json();
    const billText = sanitizePromptInput(body.billText, 2000);
    if (!billText.trim()) {
      return NextResponse.json({ error: "Bill text is empty" }, { status: 400 });
    }
    const result = await parseBillForVasooli(billText);
    await chargeBudget("reasoning_105b");
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (err instanceof BudgetExhaustedError)
      return NextResponse.json(budgetExhaustedBody(err), { status: 429 });
    if (err instanceof NotABillError)
      return NextResponse.json({ error: err.code, message: err.message }, { status: 400 });
    console.error("scan-bill error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
