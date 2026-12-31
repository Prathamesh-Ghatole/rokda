import type { CapacitorConfig } from "@capacitor/cli";

// The apps load the hosted website, so all three platforms share one codebase.
// Local development: ROKDA_APP_URL=http://localhost:3001 npx cap sync android
// followed by: adb reverse tcp:3001 tcp:3001
const url = process.env.ROKDA_APP_URL || "https://rokda-preview.vercel.app";
const isLocal = url.startsWith("http://");
// Private preview links sign in on another getbb.app page, which must stay inside the app.
const allowNavigation = new URL(url).hostname.endsWith(".getbb.app") ? ["getbb.app", "*.getbb.app"] : [];

const config: CapacitorConfig = {
  appId: "com.rokda.app",
  appName: "Rokda",
  webDir: "out",
  backgroundColor: "#9c1458", // the splash colour, so nothing flashes white while the first page loads
  server: { url: `${url}/home`, cleartext: isLocal, allowNavigation },
  plugins: {
    StatusBar: { overlaysWebView: false, style: "LIGHT", backgroundColor: "#ffffff" },
  },
};

export default config;
