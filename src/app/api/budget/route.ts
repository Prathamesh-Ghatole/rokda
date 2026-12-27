import { NextResponse } from "next/server";
import { getBudgetStatus } from "@/lib/sarvamBudget";

export async function GET() {
  try {
    const status = await getBudgetStatus();
    return NextResponse.json(status);
  } catch (err) {
    console.error("budget error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
