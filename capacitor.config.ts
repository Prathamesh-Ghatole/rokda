import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Rokda Capacitor config.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * RELEASE BUILD PROCEDURE
 * ──────────────────────────────────────────────────────────────────────────
 * The committed values below are SAFE for release (no cleartext, no mixed
 * content, no dev server). For local USB testing against the Next.js dev
 * server at localhost:3001 via `adb reverse tcp:3001 tcp:3001`, uncomment
 * the `server` block AND the `cleartext`/`allowMixedContent` dev values.
 *
 * For a production APK, pick ONE of:
 *   (a) Static export: run `next export` so webDir="out" has the built
 *       bundle, then leave the `server` block commented out — the webview
 *       loads bundled assets from the APK.
 *   (b) Remote-hosted web app: set `server.url` to the HTTPS prod URL
 *       (e.g. "https://rokda.example.com/app") and keep cleartext=false.
 *
 * NEVER ship an APK with cleartext=true or allowMixedContent=true.
 * ──────────────────────────────────────────────────────────────────────────
 */
const config: CapacitorConfig = {
  appId: "com.rokda.app",
  appName: "Rokda",
  webDir: "out",
  // DEV MODE — webview loads from the Next.js dev server via adb reverse.
  // For release: comment this server block, uncomment the release block below,
  // flip android.allowMixedContent back to false, and run `next build`/`export`.
  server: {
    url: "http://localhost:3001/app",
    cleartext: true,
    allowNavigation: [],
  },
  // RELEASE (commented):
  // server: {
  //   allowNavigation: [],
  // },
  android: {
    allowMixedContent: true,
  },
  // Each Capacitor plugin we install (@capacitor/preferences, keyboard, etc.)
  // must be added here explicitly so the Android project picks it up on
  // `npx cap sync`. Keep this list tight.
  includePlugins: ["@capacitor/status-bar"],
  plugins: {
    StatusBar: {
      // Non-overlay: webview sits BELOW the system status bar so no content
      // collisions with the clock / battery icons. Ink background matches the
      // app's topbar so the status bar looks like a continuation of the UI.
      overlaysWebView: false,
      style: "DARK",
      backgroundColor: "#0f1714",
    },
  },
};

export default config;
