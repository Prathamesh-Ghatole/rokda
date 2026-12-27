import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const OAUTH_STATE_COOKIE = "rokda_oauth_state";

function isSafeNext(next: string): boolean {
  if (!next.startsWith("/")) return false;
  if (next.startsWith("//")) return false;
  if (next.includes("\\")) return false;
  if (next.includes(":")) return false;
  return true;
}

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const url = new URL(req.url);
  const origin = url.origin;

  if (!clientId) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=missing_google_client_id`);
  }

  const ref = url.searchParams.get("ref") || "";
  const rawNext = url.searchParams.get("next") || "/app";
  const next = isSafeNext(rawNext) ? rawNext : "/app";

  const nonce = crypto.randomBytes(32).toString("base64url");
  const state = Buffer.from(JSON.stringify({ ref, next, nonce })).toString("base64url");

  const cookieStore = await cookies();
  cookieStore.set(OAUTH_STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
