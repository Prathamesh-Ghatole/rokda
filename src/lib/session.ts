import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isApproved } from "./access";

const COOKIE_NAME = "rokda_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET env var is required (32+ random bytes, base64 or hex)."
    );
  }
  return secret;
}

function b64urlEncode(buf: Buffer | string): string {
  const b = typeof buf === "string" ? Buffer.from(buf, "utf8") : buf;
  return b.toString("base64url");
}

function b64urlDecode(s: string): Buffer {
  return Buffer.from(s, "base64url");
}

function sign(payload: string): string {
  const secret = getSecret();
  const h = crypto.createHmac("sha256", secret);
  h.update(payload);
  return h.digest("base64url");
}

function constantTimeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export interface SessionData {
  userId: string;
  /** Checked against the approved list on every request, so removing someone locks them out at once. */
  email: string;
  iat: number;
}

export async function createSession(user: { id: string; email: string }): Promise<void> {
  const payload: SessionData = { userId: user.id, email: user.email, iat: Math.floor(Date.now() / 1000) };
  const encoded = b64urlEncode(JSON.stringify(payload));
  const token = `${encoded}.${sign(encoded)}`;

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function readSession(): Promise<SessionData | null> {
  return verifySessionToken((await cookies()).get(COOKIE_NAME)?.value);
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function verifySessionToken(token: string | undefined | null): SessionData | null {
  if (!token) return null;
  try {
    const dot = token.lastIndexOf(".");
    if (dot <= 0) return null;
    const encoded = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expected = sign(encoded);
    if (!constantTimeEqual(sig, expected)) return null;
    const parsed = JSON.parse(b64urlDecode(encoded).toString("utf8")) as SessionData;
    if (!parsed || typeof parsed.userId !== "string" || !parsed.userId || typeof parsed.iat !== "number") return null;
    if (Date.now() / 1000 - parsed.iat > MAX_AGE_SECONDS) return null;
    return isApproved(parsed.email) ? parsed : null;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const SESSION_MAX_AGE_SECONDS = MAX_AGE_SECONDS;
