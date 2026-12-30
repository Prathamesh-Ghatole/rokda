import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { accountForGoogle, backToApp, exchangeGoogleCode } from "@/lib/googleAuth";
import { NotApproved } from "@/lib/access";
import { createSession } from "@/lib/session";

const OAUTH_STATE_COOKIE = "rokda_oauth_state";

function isSafeNext(next: string): boolean {
  if (!next.startsWith("/")) return false;
  if (next.startsWith("//")) return false;
  if (next.includes("\\")) return false;
  if (next.includes(":")) return false;
  return true;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state") || "";

  let refHandle = "";
  let nextPath = "/home";
  let stateNonce = "";
  let native = false;
  try {
    const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
    if (typeof parsed.ref === "string") refHandle = parsed.ref.trim().toLowerCase();
    if (typeof parsed.next === "string" && isSafeNext(parsed.next)) nextPath = parsed.next;
    native = parsed.native === true;
    if (typeof parsed.nonce === "string") stateNonce = parsed.nonce;
  } catch {
    // Malformed state: treat as invalid below
  }

  if (native) return backToApp(code ? { kind: "login", code, ref: refHandle } : { kind: "login", error: "cancelled" });

  const cookieStore = await cookies();
  const cookieNonce = cookieStore.get(OAUTH_STATE_COOKIE)?.value || "";
  // Always clear the state cookie after use
  cookieStore.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  if (!stateNonce || !cookieNonce || stateNonce !== cookieNonce) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=invalid_state`);
  }

  // Changing your mind about Google keeps the invite.
  if (!code && nextPath.startsWith("/join")) return NextResponse.redirect(`${origin}${nextPath}`);
  if (!code) return NextResponse.redirect(`${origin}/settings?oauth_error=missing_code_or_env`);

  try {
    const tokens = await exchangeGoogleCode(code, `${origin}/api/auth/google/callback`);
    if (!tokens?.access_token) return NextResponse.redirect(`${origin}/settings?oauth_error=token_exchange_failed`);
    const user = await accountForGoogle(tokens.access_token, refHandle);
    if (!user) return NextResponse.redirect(`${origin}/settings?oauth_error=no_email`);
    await createSession(user);
    return NextResponse.redirect(`${origin}${nextPath}`);
  } catch (err) {
    if (err instanceof NotApproved) return NextResponse.redirect(`${origin}/settings?oauth_error=not_approved`);
    console.error("google callback error:", err);
    return NextResponse.redirect(`${origin}/settings?oauth_error=unexpected`);
  }
}
