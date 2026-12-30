import { NextRequest, NextResponse } from "next/server";
import { isOpen, isPublicPath } from "@/lib/access";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

// Per-IP sanity cap: 600 req/min, since people on one Wi-Fi or mobile network share an address. Abuse protection only — Sarvam budget cap
// lives in each Sarvam-calling route via checkBudget/chargeBudget.
const IP_LIMIT = 600;
const IP_WINDOW_MS = 60_000;
const JSON_DEFAULT_CAP = 32 * 1024; // 32KB
const UPLOAD_PREFIXES = ["/api/voice", "/api/voice-clone", "/api/scan-bill"];

interface Bucket {
  count: number;
  resetAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __rokdaIpBuckets: Map<string, Bucket> | undefined;
}
const buckets: Map<string, Bucket> =
  globalThis.__rokdaIpBuckets ?? (globalThis.__rokdaIpBuckets = new Map());

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function ipCheck(ip: string): { allowed: boolean; resetAt: number } {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || b.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
    if (buckets.size > 10_000) {
      const firstKey = buckets.keys().next().value;
      if (firstKey) buckets.delete(firstKey);
    }
    return { allowed: true, resetAt: now + IP_WINDOW_MS };
  }
  b.count += 1;
  return { allowed: b.count <= IP_LIMIT, resetAt: b.resetAt };
}

/** While Rokda is closed, only approved people who signed in get past the sign-in screen. */
function gate(req: NextRequest): NextResponse | null {
  const { pathname, search, searchParams } = req.nextUrl;
  if (isOpen() || isPublicPath(pathname) || verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value)) return null;
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const to = new URL("/", req.url);
  const why = searchParams.get("oauth_error");
  if (why) to.searchParams.set("oauth_error", why);
  else to.searchParams.set("next", pathname + search);
  return NextResponse.redirect(to);
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const stop = gate(req);
  if (stop) return stop;
  if (!pathname.startsWith("/api/")) {
    const res = NextResponse.next();
    if (!isOpen()) res.headers.set("X-Robots-Tag", "noindex");
    return res;
  }

  // Cron routes require CRON_SECRET bearer.
  if (pathname.startsWith("/api/cron/")) {
    const auth = req.headers.get("authorization") || "";
    const secret = process.env.CRON_SECRET;
    if (!secret || auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  // JSON body size cap on non-upload routes.
  const isUpload = UPLOAD_PREFIXES.some((p) => pathname.startsWith(p));
  if (!isUpload) {
    const len = Number(req.headers.get("content-length") || "0");
    if (len > JSON_DEFAULT_CAP) {
      return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    }
  }

  // Per-IP sanity cap.
  const ip = getClientIp(req);
  const r = ipCheck(ip);
  if (!r.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "X-RateLimit-Reset": String(r.resetAt) } }
    );
  }

  return NextResponse.next();
}
