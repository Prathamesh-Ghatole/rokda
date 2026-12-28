import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isPkceValue } from "@/lib/googleAuth";
import { AuthError, requireUser } from "@/lib/requireUser";

const GMAIL_STATE_COOKIE = "rokda_gmail_oauth_state";

/**
 * Separate Gmail OAuth flow (gmail.readonly ONLY) — decoupled from sign-in
 * so judges and regular users can log in without granting Gmail access.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    // The phone's browser has no Rokda login. The app proves who it is when it finishes at /api/auth/native.
    const native = url.searchParams.get("native");
    if (native && !isPkceValue(native)) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    const userId = native ? "" : await requireUser();
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const origin = url.origin;

    if (!clientId) {
      return NextResponse.redirect(`${origin}/settings?gmail_error=missing_google_client_id`);
    }

    const nonce = crypto.randomBytes(32).toString("base64url");
    const state = Buffer.from(JSON.stringify({ userId, nonce, native: Boolean(native) })).toString("base64url");

    const cookieStore = await cookies();
    cookieStore.set(GMAIL_STATE_COOKIE, nonce, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 10,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${origin}/api/gmail/callback`,
      response_type: "code",
      scope: "https://www.googleapis.com/auth/gmail.readonly",
      access_type: "offline",
      prompt: "consent",
      state,
      ...(native ? { code_challenge: native, code_challenge_method: "S256" } : {}),
    });

    return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  } catch (e) {
    if (e instanceof AuthError) {
      const origin = new URL(req.url).origin;
      return NextResponse.redirect(`${origin}/settings?gmail_error=unauthenticated`);
    }
    console.error("gmail connect error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
