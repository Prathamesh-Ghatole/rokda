"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getCopy, LANGS } from "@/lib/copy";
import type { AgeGroup } from "@/lib/sarvam";
import { useRokda } from "@/lib/store";
import { GoogleG } from "./art";
import { FONTS, onViewport } from "./Shell";
import { Stand } from "./Stand";

const ageToGroup = (age: number): AgeGroup => (age <= 22 ? "18-22" : age <= 28 ? "23-28" : "29+");
// Whatever the line, the language row and the buttons leave free.
const fit = () => Math.max(0.6, Math.min(1.7, innerWidth / 222, (innerHeight - 490) / 217));

/**
 * The first screen. Signing in is the only step here; a new account then sets its budget and goal on /plan.
 * With `invitedBy` it is the page behind a friend's invite link; `event` is what that link is for.
 */
/** `closed` is where to go after signing in while only approved people may enter. */
export function Welcome({ invitedBy, event, closed }: { closed?: string; invitedBy?: string; event?: { line: string; next: string; onJoined: () => void } }) {
  const { state, setAppLang, setPersonaId, loginAsJohnDoe, completeOnboarding, signInUser } = useRokda();
  const t = getCopy(state.appLang);
  const path = usePathname();
  const router = useRouter();
  const scale = useSyncExternalStore(onViewport, fit, () => 1);
  const [asked, setAsked] = useState(Boolean(invitedBy || closed));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [oauthFailed, setOauthFailed] = useState("");
  const persona = state.appLang === "kn-IN" ? "macha" : "vasooli";

  useEffect(() => setOauthFailed(new URLSearchParams(location.search).get("oauth_error") ?? ""), []);

  // Someone coming back from Google is already signed in, so let them straight through.
  useEffect(() => {
    if (invitedBy || closed) return;
    let left = false;
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data) => {
        if (left) return;
        if (!data?.authenticated && !state.signedIn) return setAsked(true);
        const age = data?.user?.ageYearsFromGoogle && data.user.ageYears >= 18 ? (data.user.ageYears as number) : undefined;
        completeOnboarding(ageToGroup(age ?? 21), persona, age);
        const id = data?.user?.id ?? state.userId;
        import("@/lib/fcm").then(({ requestAndRegisterFcm }) => requestAndRegisterFcm(id)).catch(() => {});
      });
    return () => {
      left = true;
    };
    // Runs again only when sign-in changes; the choices above are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.signedIn]);

  const next = closed ? closed : event ? event.next : invitedBy ? "/vasooli" : path === "/settings" ? "/home" : path;
  const href = `/api/auth/google?next=${encodeURIComponent(next)}${invitedBy ? `&ref=${encodeURIComponent(invitedBy)}` : ""}`;

  const tryDemo = () => {
    loginAsJohnDoe();
    // The demo resets everything, including the language just picked here.
    setAppLang(state.appLang);
    setPersonaId(persona);
    if (path === "/settings") router.replace("/home");
  };
  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await signInUser(name.trim(), "", invitedBy);
      if (!event) return router.push("/vasooli");
      setBusy(false);
      event.onJoined();
    } catch {
      setError(t.offline);
      setBusy(false);
    }
  };

  const line = error || (oauthFailed ? (oauthFailed === "not_approved" ? t.notApproved : t.gfail) : event ? event.line : invitedBy ? t.invited(invitedBy) : t.hello);
  return (
    <div className={`rk hi ${FONTS}`} lang={t.html}>
      <header className="top">
        <span className="lab">Rokda</span>
        {LANGS.map((l) => (
          <button key={l.code} type="button" className="lng" lang={l.lang} aria-pressed={getCopy(l.code) === t} onClick={() => setAppLang(l.code)}>
            {l.name}
          </button>
        ))}
      </header>
      <h1 className={line === t.hello ? "hero" : "hero small"} role={error || oauthFailed ? "alert" : undefined}>
        {line}
      </h1>
      <Stand mood={error || oauthFailed ? "peer" : "happy"} scale={scale} beat={line}>
        <div className="signin" data-wait={asked ? undefined : ""}>
          <a className="btn" href={href}>
            <GoogleG />
            {t.google}
          </a>
          {closed ? null : invitedBy ? (
            <form className="hd2" onSubmit={join}>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} aria-label={t.yourName} placeholder={t.yourName} maxLength={40} autoComplete="given-name" />
              <button className="btn deep-btn" disabled={busy}>
                {t.join}
              </button>
            </form>
          ) : (
            <button type="button" className="btn deep-btn" onClick={tryDemo}>
              {t.demo}
            </button>
          )}
        </div>
      </Stand>
    </div>
  );
}
