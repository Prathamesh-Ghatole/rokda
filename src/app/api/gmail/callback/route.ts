import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backToApp } from "@/lib/googleAuth";
import { readSession } from "@/lib/session";
import { saveGmailTokens } from "@/lib/firestoreStore";

const GMAIL_STATE_COOKIE = "rokda_gmail_oauth_state";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state") || "";

  let stateUserId = "";
  let stateNonce = "";
  let native = false;
  try {
    const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
    stateUserId = typeof parsed.userId === "string" ? parsed.userId : "";
    native = parsed.native === true;
    stateNonce = typeof parsed.nonce === "string" ? parsed.nonce : "";
  } catch {
    // invalid state
  }

  if (native) return backToApp(code ? { kind: "gmail", code } : { kind: "gmail", error: "cancelled" });

  const cookieStore = await cookies();
  const cookieNonce = cookieStore.get(GMAIL_STATE_COOKIE)?.value || "";
  cookieStore.set(GMAIL_STATE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  const session = await readSession();
  if (!session || !stateNonce || stateNonce !== cookieNonce || stateUserId !== session.userId) {
    return NextResponse.redirect(`${origin}/settings?gmail_error=invalid_state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/settings?gmail_error=missing_code_or_env`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/gmail/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/settings?gmail_error=token_exchange_failed`);
    }

    const tokenJson = await tokenRes.json();
    const refreshToken = String(tokenJson.refresh_token || "");
    const accessToken = String(tokenJson.access_token || "");
    const expiresIn = Number(tokenJson.expires_in || 3600);

    if (!refreshToken && !accessToken) {
      return NextResponse.redirect(`${origin}/settings?gmail_error=no_token`);
    }

    // Store refresh token server-only under users/{userId}/private/gmail
    await saveGmailTokens(session.userId, {
      ...(refreshToken ? { refreshToken } : {}),
      accessToken,
      expiryDateMs: Date.now() + expiresIn * 1000,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.redirect(`${origin}/settings?gmail=connected`);
  } catch (err) {
    console.error("gmail callback error:", err);
    return NextResponse.redirect(`${origin}/settings?gmail_error=unexpected`);
  }
}
