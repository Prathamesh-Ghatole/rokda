import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET() {
  const db = readDb();
  const count = db.userCount ?? 0;
  return NextResponse.json(
    { count },
    {
      headers: {
        "Cache-Control": "public, max-age=10",
      },
    }
  );
}
