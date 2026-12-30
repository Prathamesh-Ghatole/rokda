import { APP_SCHEME_AUTH } from "./nativeScheme";

const KEY = "rokda-google-verifier";
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/**
 * Google refuses to run inside an app's own web view. In the phone apps, any link to Google sign-in or Gmail
 * connect opens the phone's browser instead, and the browser hands the result back through a rokda link.
 */
export async function initNativeGoogle(): Promise<void> {
  const [{ App }, { Browser }] = await Promise.all([import("@capacitor/app"), import("@capacitor/browser")]);

  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="/api/auth/google"], a[href^="/api/gmail/connect"]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      void (async () => {
        const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
        const url = new URL(a.href);
        // The app may be reloaded while the browser is open, so this can't live in memory.
        localStorage.setItem(KEY, JSON.stringify({ verifier, next: url.searchParams.get("next") || "/home" }));
        url.searchParams.set("native", b64url(new Uint8Array(digest)));
        await Browser.open({ url: url.href });
      })();
    },
    true
  );

  const finish = async (link: string) => {
    if (!link.startsWith(APP_SCHEME_AUTH)) return;
    const saved = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    void Browser.close().catch(() => {});
    if (!saved) return;
    const { verifier, next } = JSON.parse(saved) as { verifier: string; next: string };
    const q = new URL(link).searchParams;
    const kind = q.get("kind") === "gmail" ? "gmail" : "login";
    let ok = false;
    let why = q.get("error") ?? "failed";
    if (q.get("code")) {
      const res = await fetch("/api/auth/native", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, code: q.get("code"), ref: q.get("ref") ?? "", verifier }),
      }).catch(() => null);
      ok = Boolean(res?.ok);
      if (res?.status === 403) why = "not_approved";
    }
    location.href =
      kind === "gmail" ? `/settings?${ok ? "gmail=connected" : `gmail_error=${why}`}` : ok ? next : `/home?oauth_error=${why}`;
  };

  await App.addListener("appUrlOpen", ({ url }) => void finish(url));
  const launch = await App.getLaunchUrl();
  if (launch?.url) void finish(launch.url);
}
