import type { NextConfig } from "next";

/**
 * Security headers.
 *
 * CSP is intentionally omitted for the hackathon: Google OAuth redirects,
 * Sarvam fetches, and the Capacitor webview's capacitor:// scheme all
 * need permissive connect-src/script-src rules that are fiddly to get
 * right under time pressure. Post-hackathon TODO: add a strict CSP with
 * nonces for inline scripts and an explicit connect-src allowlist.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "microphone=(self), camera=(self), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
