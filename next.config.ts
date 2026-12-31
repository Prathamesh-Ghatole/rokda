import type { NextConfig } from "next";

/**
 * Security headers.
 *
 * The CSP doesn't limit scripts or connections yet: Google OAuth redirects,
 * Sarvam fetches, and the Capacitor webview's capacitor:// scheme all
 * need permissive connect-src/script-src rules that are fiddly to get
 * right under time pressure. Post-hackathon TODO: add a strict CSP with
 * nonces for inline scripts and an explicit connect-src allowlist.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "microphone=(self), camera=(self), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Allow the dev server (Turbopack HMR + chunks) to serve its assets to
  // phones on the same LAN. Without this, Next.js 16 blocks cross-origin
  // requests from 192.168.*.* and React never hydrates on mobile devices.
  allowedDevOrigins: [
    "192.168.1.67",
    "192.168.56.1",
    "192.168.1.*",
    "192.168.0.*",
    "10.0.0.*",
    "*.getbb.app",
  ],
  // Review builds open straight in the app: ROKDA_START=/home npx next build
  async redirects() {
    const start = process.env.ROKDA_START;
    return [
      // The old address. Google only accepts sign-ins from the new one.
      { source: "/:path*", has: [{ type: "host", value: "rokda-nu.vercel.app" }], destination: "https://rokda-preview.vercel.app/:path*", permanent: false },
      { source: "/app", destination: "/home", permanent: false }, // the old mock-up
      { source: "/nivesh", destination: "/insights", permanent: false },
      ...(start ? [{ source: "/", destination: start, permanent: false }] : []),
    ];
  },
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
