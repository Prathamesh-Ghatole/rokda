import { NextResponse } from "next/server";
import { runViralMemeScraper } from "@/lib/meme-scraper";

export async function POST() {
  try {
    const result = await runViralMemeScraper(4);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Meme scraper failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
