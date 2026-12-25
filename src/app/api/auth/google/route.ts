import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const url = new URL(req.url);
  const origin = url.origin;

  if (!clientId) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=missing_google_client_id`);
  }

  const ref = url.searchParams.get("ref") || "";
  const next = url.searchParams.get("next") || "/app";
  const state = Buffer.from(JSON.stringify({ ref, next })).toString("base64url");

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
