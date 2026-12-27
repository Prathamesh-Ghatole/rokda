import { NextResponse } from "next/server";
import { runViralMemeScraper } from "@/lib/meme-scraper";

function checkCronAuth(req: Request): boolean {
  const auth = req.headers.get("authorization") || "";
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return auth === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!checkCronAuth(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await runViralMemeScraper(4);
    return NextResponse.json(result);
  } catch (err) {
    console.error("cron scrape-memes error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return POST(req);
}
