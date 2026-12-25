import { NextResponse } from "next/server";
import { extractReceiptWithDocumentAi, parseBillForVasooli } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // Real photo / PDF receipt upload -> Sarvam Document AI
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: "Receipt file is required" }, { status: 400 });
      }
      const fileName = "name" in file && typeof file.name === "string" ? file.name : "receipt.jpg";
      const buf = Buffer.from(await file.arrayBuffer());
      const result = await extractReceiptWithDocumentAi(buf, fileName, file.type || "image/jpeg");
      return NextResponse.json(result);
    }

    // Pasted receipt text -> Sarvam 105B
    const body = await req.json();
    const billText = String(body.billText || "");
    if (!billText.trim()) {
      return NextResponse.json({ error: "Bill text is empty" }, { status: 400 });
    }
    const result = await parseBillForVasooli(billText);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse bill" },
      { status: 500 }
    );
  }
}
