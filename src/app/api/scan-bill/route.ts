import { NextResponse } from "next/server";
import { parseBillForVasooli } from "@/lib/sarvam";

export async function POST(req: Request) {
  try {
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
