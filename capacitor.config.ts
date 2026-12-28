import type { CapacitorConfig } from "@capacitor/cli";

// The apps load the hosted website, so all three platforms share one codebase.
// Local development: ROKDA_APP_URL=http://localhost:3001 npx cap sync android
// followed by: adb reverse tcp:3001 tcp:3001
const url = process.env.ROKDA_APP_URL || "https://rokda-nu.vercel.app";
const isLocal = url.startsWith("http://");

const config: CapacitorConfig = {
  appId: "com.rokda.app",
  appName: "Rokda",
  webDir: "out",
  server: { url: `${url}/home`, cleartext: isLocal },
  plugins: {
    StatusBar: { overlaysWebView: false, style: "LIGHT", backgroundColor: "#ffffff" },
  },
};

export default config;
