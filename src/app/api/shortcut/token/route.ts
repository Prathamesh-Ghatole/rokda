import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { createShortcutToken } from "@/lib/shortcutToken";

export const dynamic = "force-dynamic";

// GET so the user can open it in Safari on the iPhone and copy the token.
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    return NextResponse.json({ token: createShortcutToken(await requireUser()) }, { headers });
  } catch (e) {
    if (e instanceof AuthError)
      return NextResponse.json({ error: "unauthenticated" }, { status: 401, headers });
    console.error("shortcut token error:", e instanceof Error ? e.name : "unknown");
    return NextResponse.json({ error: "operation_failed" }, { status: 500, headers });
  }
}
