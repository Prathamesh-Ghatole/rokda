"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { INDIAN_CITIES, type PersonaId } from "@/lib/personas";
import type { AgeGroup } from "@/lib/sarvam";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";
import { NoteGaddiIcon } from "./NoteGaddiIcon";
import { Rupee } from "./Rupee";

function ageToGroup(age: number): AgeGroup {
  if (age <= 22) return "18-22";
  if (age <= 28) return "23-28";
  return "29+";
}

function getAgeReaction(age: number): string {
  if (age <= 20) return "College freshie";
  if (age <= 28) return "Gabru Jawan";
  if (age <= 38) return "Bacche ka baap";
  return "Arey Taauji!";
}

const DETECTABLE_APPS = [
  "GPay",
  "PhonePe",
  "Paytm",
  "Swiggy",
  "Zomato",
  "Zepto",
  "Blinkit",
  "Dunzo",
  "Instamart",
  "Meesho",
  "Flipkart",
  "Amazon",
];

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.89c2.28-2.1 3.53-5.19 3.53-8.87Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.89-3c-1.08.72-2.45 1.15-4.04 1.15-3.11 0-5.75-2.1-6.69-4.92H1.3v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.31 14.32A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.59.38-2.32V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.59l4.01 3.09c.94-2.82 3.58-4.93 6.69-4.93Z" />
    </svg>
  );
}

// Keep the "Login as John Doe · Demo" bypass available — without it, users
// whose Google OAuth is flaky (3rd-party cookie block, popup killer, missing
// env on preview deploys) have no fallback to try the app. Sarvam budget
// leakage is already mitigated separately: the scan-bill flow short-circuits
// with a canned result in demo mode, and /api/voice + /api/tts enforce
// per-user budget caps.
const JOHN_DOE_ENABLED = true;

function SignInStep() {
  const pathname = usePathname();
  const nextPath = pathname && pathname !== "/" ? pathname : "/home";
  const href = `/api/auth/google?next=${encodeURIComponent(nextPath)}`;
  const { loginAsJohnDoe } = useRokda();

  return (
    <div
      style={{
        minHeight: "100dvh",
        padding: "28px 18px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 18,
        justifyContent: "center",
        background: "var(--bg-canvas)",
      }}
    >
      <div
        className="card-top-rule"
        style={{
          padding: "22px 18px 20px",
          textAlign: "left",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            opacity: 0.08,
          }}
        >
          <NoteGaddiIcon size={96} />
        </div>

        <div className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
          आ, मिल।
        </div>
        <h1
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: "var(--ink)",
            letterSpacing: "-0.02em",
            marginTop: 4,
            lineHeight: 1.1,
          }}
        >
          Chal, sign in kar.
        </h1>
        <p
          style={{
            marginTop: 10,
            fontFamily: "var(--font-display)",
            fontSize: 14,
            fontWeight: 700,
            color: "var(--ink-2)",
            lineHeight: 1.5,
            maxWidth: 320,
          }}
        >
          Rokda Bhai sirf apne logon ki baat sunta hai.
        </p>

        <div style={{ display: "flex", justifyContent: "flex-start", marginTop: 18 }}>
          <MascotAvatar persona="vasooli" mood="smug" size={108} />
        </div>
      </div>

      <a
        href={href}
        className="duo-btn"
        style={{
          width: "100%",
          padding: "15px 16px",
          fontSize: 15,
          textDecoration: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          background: "#ffffff",
          color: "var(--ink)",
          border: "2.5px solid var(--ink)",
          borderRadius: 2,
          boxShadow: "4px 4px 0 var(--ink)",
          fontWeight: 800,
          fontFamily: "var(--font-display)",
        }}
      >
        <GoogleGIcon /> Sign in with Google
      </a>

      {JOHN_DOE_ENABLED && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "var(--ink-muted)",
              fontSize: 10.5,
              fontFamily: "var(--font-mono)",
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              padding: "2px 0",
            }}
          >
            <span style={{ flex: 1, height: 1, background: "var(--border-ink, rgba(0,0,0,0.15))" }} />
            ya
            <span style={{ flex: 1, height: 1, background: "var(--border-ink, rgba(0,0,0,0.15))" }} />
          </div>

          <button
            type="button"
            onClick={() => loginAsJohnDoe()}
            className="duo-btn"
            style={{
              width: "100%",
              padding: "13px 16px",
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              background: "var(--accent-gold)",
              color: "var(--ink)",
              border: "2.5px solid var(--ink)",
              borderRadius: 2,
              boxShadow: "3px 3px 0 var(--ink)",
              fontWeight: 800,
              fontFamily: "var(--font-display)",
              cursor: "pointer",
            }}
          >
            Login as John Doe · Demo
          </button>
        </>
      )}

      <div
        style={{
          fontSize: 11.5,
          color: "var(--ink-muted)",
          textAlign: "center",
          fontFamily: "var(--font-mono)",
          lineHeight: 1.5,
          padding: "0 6px",
        }}
      >
        {JOHN_DOE_ENABLED
          ? "Google sign-in: naam + email. Demo mode: pre-loaded sample data."
          : "Google sign-in: naam + email."}
      </div>
    </div>
  );
}

export function OnboardingGate() {
  const { completeOnboarding, state, toggleWatchedApp, hydrated } = useRokda();

  // Fetch any Google-populated age info from the server (ageYears + ageYearsFromGoogle)
  // so we can skip the age step when Google provided a valid birthday.
  const [googleAge, setGoogleAge] = useState<{ ageYears: number; fromGoogle: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!state.signedIn) return;
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !data.authenticated || !data.user) return;
        const u = data.user as { ageYears?: number; ageYearsFromGoogle?: boolean };
        if (typeof u.ageYears === "number" && u.ageYears > 0 && u.ageYearsFromGoogle === true) {
          setGoogleAge({ ageYears: u.ageYears, fromGoogle: true });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state.signedIn]);

  const [step, setStep] = useState<"swagat" | "goal" | "shaktiya">("swagat");
  const [ageNum, setAgeNum] = useState<number>(21);
  const [selectedCity, setSelectedCity] = useState<string>("Mumbai");
  const [profession, setProfession] = useState<string>("");
  const [weeklyBudget, setWeeklyBudget] = useState<number>(1500);
  const [goalName, setGoalNameLocal] = useState<string>("");
  const [goalAmountInr, setGoalAmountInrLocal] = useState<number>(50000);
  const [perms, setPerms] = useState({
    notifications: true,
    appUsage: true,
    mic: true,
  });

  // Keep the ageNum synced with the Google-provided age (if valid 18+)
  useEffect(() => {
    if (googleAge && googleAge.ageYears >= 18 && googleAge.ageYears <= 50) {
      setAgeNum(googleAge.ageYears);
    }
  }, [googleAge]);

  // Opportunistic FCM registration once the user is signed in. Non-blocking —
  // if the user denies notification permission or the browser doesn't support
  // service workers, we silently move on. InviteBell still works via polling.
  useEffect(() => {
    if (!state.signedIn || !state.userId) return;
    import("@/lib/fcm").then(({ requestAndRegisterFcm }) => {
      requestAndRegisterFcm(state.userId).catch(() => {});
    });
  }, [state.signedIn, state.userId]);

  const wheelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startScroll: number; moved: boolean }>({
    active: false,
    startX: 0,
    startScroll: 0,
    moved: false,
  });
  const onWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
    el.style.cursor = "grabbing";
  };
  const onWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const el = wheelRef.current;
    if (!el) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 4) dragRef.current.moved = true;
    el.scrollLeft = dragRef.current.startScroll - dx;
  };
  const onWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelRef.current;
    if (el) {
      try { el.releasePointerCapture(e.pointerId); } catch {}
      el.style.cursor = "grab";
    }
    dragRef.current.active = false;
  };
  const rafRef = useRef<number | null>(null);

  const resolvedPersona: PersonaId =
    INDIAN_CITIES.find((c) => c.city === selectedCity)?.personaId ?? "vasooli";

  const ageProvidedByGoogle = Boolean(googleAge && googleAge.fromGoogle);

  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLButtonElement>(`[data-age="${ageNum}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "instant" as ScrollBehavior, inline: "center", block: "nearest" });
    }
  }, [step, ageNum]);

  const handleWheelScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const el = wheelRef.current;
      if (!el) return;
      const centerX = el.getBoundingClientRect().left + el.clientWidth / 2;
      let closestAge = ageNum;
      let minDist = Infinity;
      el.querySelectorAll<HTMLButtonElement>("[data-age]").forEach((btn) => {
        const rect = btn.getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - centerX);
        if (dist < minDist) {
          minDist = dist;
          closestAge = Number(btn.dataset.age);
        }
      });
      if (closestAge !== ageNum) setAgeNum(closestAge);
    });
  };

  const handleTogglePerm = async (key: "notifications" | "appUsage" | "mic") => {
    const next = !perms[key];
    setPerms((p) => ({ ...p, [key]: next }));
    if (next && key === "notifications" && typeof window !== "undefined" && "Notification" in window) {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore if browser blocks programmatic prompt
      }
    }
  };

  // Wait for client store to hydrate from localStorage before deciding what to render.
  // Without this guard, SSR renders SignInStep (defaults say unsigned) while the
  // client may hydrate to a signed-in state — classic hydration mismatch.
  if (!hydrated) {
    return <div style={{ minHeight: "100dvh", background: "var(--bg-canvas)" }} />;
  }

  // Step 0: show sign-in gate if user is not signed in yet
  const isSignedIn =
    state.signedIn ||
    (Boolean(state.userEmail) && state.userEmail !== "john.doe@example.com");

  if (!isSignedIn) {
    return <SignInStep />;
  }

  if (step === "goal") {
    const canProceed = goalName.trim().length > 0 && goalAmountInr > 0;
    const quickPicks = [10000, 50000, 100000, 500000];
    return (
      <div
        style={{
          minHeight: "100dvh",
          padding: "20px 16px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div className="card-top-rule" style={{ padding: "18px 16px 14px" }}>
          <div className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
            सपना क्या है?
          </div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: "var(--ink)",
              letterSpacing: "-0.02em",
              marginTop: 4,
              lineHeight: 1.15,
            }}
          >
            Tera goal kya hai, bhai?
          </h1>
          <p
            style={{
              marginTop: 8,
              fontSize: 13,
              color: "var(--ink-2)",
              lineHeight: 1.5,
              fontFamily: "var(--font-display)",
              fontWeight: 700,
            }}
          >
            Goa trip, PS5, iPhone, down payment. Kuch bhi.
          </p>
        </div>

        <div className="card">
          <label htmlFor="goal-name" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
            Goal ka naam
          </label>
          <input
            id="goal-name"
            className="input-box"
            type="text"
            maxLength={40}
            value={goalName}
            onChange={(e) => setGoalNameLocal(e.target.value)}
            placeholder="Goa Trip"
            style={{ fontWeight: 700 }}
          />
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label htmlFor="goal-amount" className="card-title" style={{ fontSize: 13.5 }}>
              Goal amount
            </label>
            <Rupee amount={goalAmountInr} size={17} color="var(--accent-emerald-deep)" />
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 10 }}>
            Kitne mein ban jaaega?
          </div>
          <input
            id="goal-amount"
            className="input-box"
            type="number"
            min={0}
            value={goalAmountInr || ""}
            onChange={(e) => {
              const n = Number(e.target.value);
              setGoalAmountInrLocal(Number.isFinite(n) ? n : 0);
            }}
            placeholder="50000"
            style={{ fontWeight: 700, marginBottom: 10 }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {quickPicks.map((amt) => {
              const on = goalAmountInr === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setGoalAmountInrLocal(amt)}
                  style={{
                    padding: "5px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: "var(--font-display)",
                    cursor: "pointer",
                    background: on ? "var(--accent-emerald)" : "transparent",
                    color: on ? "#ffffff" : "var(--ink)",
                    border: `2px solid ${on ? "var(--accent-emerald)" : "var(--ink)"}`,
                    borderRadius: 2,
                  }}
                >
                  <Rupee amount={amt} size={11.5} color={on ? "#ffffff" : "var(--ink)"} weight={700} />
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 12, display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setStep("swagat")}
            style={{
              flex: "0 0 auto",
              padding: "15px 18px",
              fontSize: 15,
              fontWeight: 800,
              fontFamily: "var(--font-display)",
              cursor: "pointer",
              background: "#ffffff",
              color: "var(--ink)",
              border: "2.5px solid var(--ink)",
              borderRadius: 2,
            }}
          >
            ← Peeche
          </button>
          <button
            type="button"
            className="duo-btn"
            disabled={!canProceed}
            onClick={() => canProceed && setStep("shaktiya")}
            style={{
              flex: 1,
              padding: "15px 16px",
              fontSize: 15,
              opacity: canProceed ? 1 : 0.55,
              cursor: canProceed ? "pointer" : "not-allowed",
            }}
          >
            Aage →
          </button>
        </div>
      </div>
    );
  }

  if (step === "shaktiya") {
    return (
      <div
        style={{
          minHeight: "100dvh",
          padding: "20px 16px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div className="card-top-rule" style={{ textAlign: "center", padding: "18px 16px 14px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
            <MascotAvatar persona={resolvedPersona} mood="smug" size={112} />
          </div>
          <div className="card-title" style={{ fontSize: 19, marginBottom: 6 }}>
            “Abb Bhai ko chahiye Shaktiya!”
          </div>
          <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.55, maxWidth: 310, margin: "0 auto" }}>
            Ek baar jo tera budget set kar diya,
            <br />
            fir main tere UPI ki bhi nahi sunta.
          </p>
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label htmlFor="weekly-budget" className="card-title" style={{ fontSize: 13.5 }}>
              Hafte ka budget
            </label>
            <Rupee amount={weeklyBudget} size={17} color="var(--accent-emerald-deep)" />
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 10 }}>
            Jitna chahiye tune daal.
          </div>
          <input
            id="weekly-budget"
            type="number"
            min={100}
            max={100000}
            className="input-box"
            value={weeklyBudget || ""}
            onChange={(e) => {
              const n = Number(e.target.value);
              setWeeklyBudget(Number.isFinite(n) ? n : 0);
            }}
            placeholder="1500"
            style={{ fontWeight: 700, marginBottom: 10 }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[1000, 1500, 2500, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setWeeklyBudget(amt)}
                className={`tag ${weeklyBudget === amt ? "green" : ""}`}
                style={{ cursor: "pointer", padding: "6px 12px" }}
              >
                <Rupee amount={amt} size={12.5} color={weeklyBudget === amt ? "#ffffff" : "var(--ink)"} weight={700} />
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: "6px 16px" }}>
          <button
            type="button"
            role="switch"
            aria-checked={perms.notifications}
            onClick={() => handleTogglePerm("notifications")}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 0",
              border: "none",
              background: "transparent",
              textAlign: "left",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
            }}
          >
            <div style={{ flex: 1 }}>
              <div className="card-title" style={{ fontSize: 14 }}>Notification Access</div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                Bank aur UPI ke alert padh ke bahi-khata update karta hoon.
              </div>
            </div>
            <span className={`hw-toggle ${perms.notifications ? "on" : ""}`} aria-hidden="true">
              <span className="hw-toggle-knob" />
            </span>
          </button>

          <div style={{ padding: "12px 0", borderTop: "1px solid var(--border-ink)" }}>
            <div className="card-title" style={{ fontSize: 14 }}>App Open Detection</div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
              {state.watchedApps.length === 0
                ? "Jin apps mein paisa udta hai woh chuno. Bhai wahaan ruk ke poochega."
                : `${state.watchedApps.length} apps selected. Tap to toggle.`}
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: 10,
              }}
            >
              {DETECTABLE_APPS.map((app) => {
                const on = state.watchedApps.includes(app);
                return (
                  <button
                    key={app}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggleWatchedApp(app)}
                    style={{
                      padding: "6px 11px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      fontFamily: "var(--font-display)",
                      cursor: "pointer",
                      background: on ? "var(--accent-emerald)" : "transparent",
                      color: on ? "#ffffff" : "var(--ink-2)",
                      border: `1.5px solid ${on ? "var(--accent-emerald)" : "var(--border-ink)"}`,
                      borderRadius: 2,
                    }}
                  >
                    {on ? "✓ " : ""}{app}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={perms.mic}
            onClick={() => handleTogglePerm("mic")}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 0",
              border: "none",
              borderTop: "1px solid var(--border-ink)",
              background: "transparent",
              textAlign: "left",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
            }}
          >
            <div style={{ flex: 1 }}>
              <div className="card-title" style={{ fontSize: 14 }}>Microphone</div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                Sirf tab sunega jab tu button dabaake bolega.
              </div>
            </div>
            <span className={`hw-toggle ${perms.mic ? "on" : ""}`} aria-hidden="true">
              <span className="hw-toggle-knob" />
            </span>
          </button>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 12, display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setStep("goal")}
            style={{
              flex: "0 0 auto",
              padding: "15px 18px",
              fontSize: 15,
              fontWeight: 800,
              fontFamily: "var(--font-display)",
              cursor: "pointer",
              background: "#ffffff",
              color: "var(--ink)",
              border: "2.5px solid var(--ink)",
              borderRadius: 2,
            }}
          >
            ← Peeche
          </button>
          <button
            className="duo-btn"
            style={{ flex: 1, padding: "15px 16px", fontSize: 15 }}
            onClick={() => completeOnboarding(ageToGroup(ageNum), resolvedPersona, profession, weeklyBudget, ageNum, goalName.trim(), goalAmountInr)}
          >
            Chalo Shuru Karein
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        padding: "20px 16px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div className="card-top-rule" style={{ padding: "18px 16px 10px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="devanagari-eyebrow">रोकड़ा भाई</div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink)", letterSpacing: "-0.02em", marginTop: 2 }}>
              Rokda Bhai
            </h1>
            <div
              style={{
                position: "relative",
                marginTop: 10,
                padding: "9px 12px",
                border: "1.5px solid var(--ink)",
                borderRadius: 8,
                background: "#ffffff",
                fontFamily: "var(--font-devanagari)",
                fontSize: 14.5,
                fontWeight: 800,
                color: "var(--ink)",
                lineHeight: 1.35,
              }}
            >
              “आ, मिल। पैसे की बात करते हैं।”
              <svg
                width="14"
                height="16"
                viewBox="0 0 14 16"
                aria-hidden="true"
                style={{ position: "absolute", right: -13, top: "50%", transform: "translateY(-50%)" }}
              >
                <path d="M0 2 L12 8 L0 14 Z" fill="#ffffff" />
                <path d="M0 2 L12 8 L0 14" fill="none" stroke="#0f1714" strokeWidth="1.8" strokeLinejoin="miter" />
              </svg>
            </div>
          </div>
          <div style={{ flexShrink: 0, marginBottom: -10, marginRight: -6 }}>
            <MascotAvatar persona={resolvedPersona} mood="proud" size={118} />
          </div>
        </div>
      </div>

      <div className="card">
        <label htmlFor="onboarding-city" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
          Your City
        </label>
        <select
          id="onboarding-city"
          className="input-box"
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          style={{ fontWeight: 700, cursor: "pointer" }}
        >
          {INDIAN_CITIES.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
      </div>

      {/* Age wheel. Strictly 18+ for India DPDP Act compliance. */}
      {/* Skipped if Google People API gave us a valid birthday age. */}
      {ageProvidedByGoogle ? (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="card-title" style={{ fontSize: 13.5 }}>Age</span>
            <span className="tag green" style={{ fontSize: 12, padding: "3px 10px" }}>
              Google: {ageNum}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 6, lineHeight: 1.5 }}>
            Google se birthday mil gayi. Age auto-set. {getAgeReaction(ageNum)}.
          </div>
        </div>
      ) : (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <span className="card-title" style={{ fontSize: 13.5 }}>Age (18+)</span>
            <span className="tag" style={{ fontSize: 12, padding: "3px 10px" }}>
              {getAgeReaction(ageNum)}
            </span>
          </div>
          <div className="age-wheel-wrap">
            <div className="age-wheel-pointer" aria-hidden="true" />
            <div
              ref={wheelRef}
              className="age-wheel"
              role="listbox"
              aria-label="Select age — drag to scroll"
              onScroll={handleWheelScroll}
              onPointerDown={onWheelPointerDown}
              onPointerMove={onWheelPointerMove}
              onPointerUp={onWheelPointerUp}
              onPointerCancel={onWheelPointerUp}
              style={{ cursor: "grab", touchAction: "pan-x", userSelect: "none" }}
              onWheel={(e) => {
                if (wheelRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.preventDefault();
                  wheelRef.current.scrollLeft += e.deltaY;
                }
              }}
            >
              {Array.from({ length: 33 }, (_, i) => i + 18).map((n) => (
                <button
                  key={n}
                  type="button"
                  data-age={n}
                  role="option"
                  aria-selected={ageNum === n}
                  className={`age-chip ${ageNum === n ? "active" : ""}`}
                  onClick={(e) => {
                    // Swallow the click if the user actually dragged the wheel.
                    if (dragRef.current.moved) {
                      dragRef.current.moved = false;
                      e.preventDefault();
                      return;
                    }
                    setAgeNum(n);
                    e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <label htmlFor="onboarding-work" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
          What do you do?
        </label>
        <input
          id="onboarding-work"
          className="input-box"
          maxLength={60}
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder="jaise CS student, dev, designer"
        />
      </div>

      <div style={{ marginTop: "auto", paddingTop: 12 }}>
        <button
          className="duo-btn"
          style={{ width: "100%", padding: "15px 16px", fontSize: 15 }}
          onClick={() => setStep("goal")}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
