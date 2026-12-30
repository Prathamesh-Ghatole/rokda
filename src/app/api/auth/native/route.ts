import { NextResponse } from "next/server";
import { NotApproved } from "@/lib/access";
import { saveGmailTokens } from "@/lib/firestoreStore";
import { accountForGoogle, exchangeGoogleCode, isPkceValue } from "@/lib/googleAuth";
import { createSession, readSession } from "@/lib/session";

/**
 * Last step of Google sign-in and Gmail connect in the phone apps. Google itself checks that `verifier`
 * belongs to the login this app started, so a code picked up by another app is useless.
 */
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "json_required" }, { status: 415 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const gmail = body.kind === "gmail";
    if (typeof body.code !== "string" || !body.code || body.code.length > 2000 || !isPkceValue(body.verifier)) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }
    const session = gmail ? await readSession() : null;
    if (gmail && !session) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

    const origin = new URL(req.url).origin;
    const path = gmail ? "/api/gmail/callback" : "/api/auth/google/callback";
    const tokens = await exchangeGoogleCode(body.code, `${origin}${path}`, body.verifier);
    if (!tokens?.access_token) return NextResponse.json({ error: "google_rejected" }, { status: 400 });

    if (gmail) {
      await saveGmailTokens(session!.userId, {
        refreshToken: tokens.refresh_token ?? "",
        accessToken: tokens.access_token,
        expiryDateMs: Date.now() + Number(tokens.expires_in || 3600) * 1000,
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }

    const user = await accountForGoogle(tokens.access_token, typeof body.ref === "string" ? body.ref.slice(0, 40) : "");
    if (!user) return NextResponse.json({ error: "no_account" }, { status: 400 });
    await createSession(user);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof NotApproved) return NextResponse.json({ error: "not_approved" }, { status: 403 });
    console.error("native auth error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
