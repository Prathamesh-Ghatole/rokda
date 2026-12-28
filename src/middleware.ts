import { NextRequest, NextResponse } from "next/server";

export const config = {
  matcher: ["/api/:path*"],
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

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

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
