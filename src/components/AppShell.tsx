"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, IndianRupee, Sprout, User, Volume2, VolumeX, X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";
import { NoteGaddiIcon } from "./NoteGaddiIcon";
import { OnboardingGate } from "./OnboardingGate";
import { IncomingCallOverlay } from "./IncomingCallOverlay";
import { VoiceCaptureProvider } from "./VoiceCapture";
import { InviteBell } from "./InviteBell";

async function initNativeShell() {
  if (typeof window === "undefined") return;
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: "#ffffff" });
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    // Capacitor not available in web — safe to ignore.
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    persona,
    t,
    popup,
    dismissPopup,
    recordBackOut,
    handlePopupPayAnyway,
    addHabit,
    setVoiceRoastsEnabled,
  } = useRokda();
  const [customOpen, setCustomOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [lockoutLeftSec, setLockoutLeftSec] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    initNativeShell();
  }, []);

  useEffect(() => {
    const until = popup?.lockoutUntilMs;
    if (!popup?.open || !until || until <= Date.now()) {
      setLockoutLeftSec(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLockoutLeftSec(rem);
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [popup?.open, popup?.lockoutUntilMs]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeaking(false);
  };

  useEffect(() => {
    stopAudio();
    if (!popup?.open || !state.voiceRoastsEnabled || !popup.roastLine) return;

    const controller = new AbortController();
    setSpeaking(true);

    fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        text: popup.roastLine,
        langCode: persona.langCode,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.audioBase64 || controller.signal.aborted) {
          setSpeaking(false);
          return;
        }
        const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
        audioRef.current = audio;
        audio.onended = () => setSpeaking(false);
        audio.onerror = () => setSpeaking(false);
        audio.play().catch(() => setSpeaking(false));
      })
      .catch(() => setSpeaking(false));

    return () => {
      controller.abort();
      stopAudio();
    };
  }, [popup?.open, popup?.roastLine, state.voiceRoastsEnabled, persona.langCode]);

  const dynamicChips = React.useMemo(() => {
    const fromHistory = [...state.habits]
      .sort((a, b) => b.count - a.count)
      .map((h) => h.label)
      .filter(Boolean);
    const amt = popup?.amountInr ?? 100;
    const contextual =
      amt <= 40
        ? ["Chai", "Snacks", "Auto"]
        : amt <= 200
          ? ["Snacks", "Cold Drink", "Auto", "Food"]
          : ["Food", "Shopping", "Outing", "Bills"];
    return Array.from(new Set([...fromHistory, ...contextual])).slice(0, 4);
  }, [state.habits, popup?.amountInr]);

  if (pathname === "/" || pathname.startsWith("/join") || pathname === "/app") {
    return <>{children}</>;
  }

  if (!state.onboarded) {
    return (
      <div className="app-shell">
        <div style={{ flex: 1, overflowY: "auto" }}>
          <OnboardingGate />
        </div>
      </div>
    );
  }

  return (
    <VoiceCaptureProvider>
    <div
      className="app-shell"
      style={{
        position: "relative",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <header
        className="topbar"
        style={{
          paddingTop: "calc(env(safe-area-inset-top) + 10px)",
        }}
      >
        <Link href="/home" className="brand-mark">
          <NoteGaddiIcon size={24} />
          {t.brand}
        </Link>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <InviteBell />
          <Link
            href="/settings"
            aria-label="Profile"
            style={{
              width: 30,
              height: 30,
              borderRadius: "50%",
              background: state.userAvatarUrl ? "transparent" : "var(--accent-emerald)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              border: "1.5px solid var(--ink)",
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 13,
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            {state.signedIn && state.userAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={state.userAvatarUrl}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                referrerPolicy="no-referrer"
              />
            ) : state.signedIn && state.userName ? (
              state.userName.trim().charAt(0).toUpperCase()
            ) : (
              <User size={14} />
            )}
          </Link>
        </div>
      </header>

      <main className="page-body">{children}</main>

      <nav
        className="bottom-nav"
        aria-label="Primary Navigation"
        style={{
          paddingBottom: "calc(env(safe-area-inset-bottom) + 10px)",
        }}
      >
        <Link href="/home" className={`nav-item ${pathname === "/home" ? "active" : ""}`}>
          <Home size={18} strokeWidth={pathname === "/home" ? 2.6 : 2} />
          <span>{t.navHome}</span>
        </Link>
        <Link href="/bkl" className={`nav-item ${pathname === "/bkl" ? "active" : ""}`}>
          <BookOpen size={18} strokeWidth={pathname === "/bkl" ? 2.6 : 2} />
          <span>{t.navBkl}</span>
        </Link>
        <Link href="/vasooli" className={`nav-item ${pathname === "/vasooli" ? "active" : ""}`}>
          <IndianRupee size={18} strokeWidth={pathname === "/vasooli" ? 2.6 : 2} />
          <span>{t.navVasooli}</span>
        </Link>
        <Link href="/nivesh" className={`nav-item ${pathname === "/nivesh" ? "active" : ""}`}>
          <Sprout size={18} strokeWidth={pathname === "/nivesh" ? 2.6 : 2} />
          <span>Nivesh</span>
        </Link>
      </nav>

      {popup && popup.open && (
        <div
          className="bhai-popup step-in"
          style={{
            position: "absolute",
            top: "calc(env(safe-area-inset-top) + 14px)",
            left: 12,
            right: 12,
            zIndex: 60,
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flexShrink: 0, marginBottom: -4, marginLeft: -4 }}>
              <MascotAvatar persona={state.personaId} mood={popup.mood} size={68} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: "#059669",
                    letterSpacing: "0.05em",
                  }}
                >
                  {popup.sourceTag}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !state.voiceRoastsEnabled;
                      if (!next) stopAudio();
                      setVoiceRoastsEnabled(next);
                    }}
                    aria-label={state.voiceRoastsEnabled ? "Mute voice roast" : "Enable voice roast"}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: state.voiceRoastsEnabled ? "#047857" : "rgba(255,255,255,0.08)",
                      border: `1px solid ${state.voiceRoastsEnabled ? "#059669" : "rgba(255,255,255,0.2)"}`,
                      borderRadius: 6,
                      padding: "3px 8px",
                      color: state.voiceRoastsEnabled ? "#ffffff" : "#a8a29e",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {state.voiceRoastsEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                    {state.voiceRoastsEnabled ? (speaking ? "Bol raha hai" : "Awaaz chaalu") : "Chup"}
                  </button>
                  <button
                    onClick={() => {
                      stopAudio();
                      dismissPopup();
                    }}
                    aria-label="Close popup"
                    style={{ background: "none", border: "none", color: "#a8a29e", cursor: "pointer" }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15.5, lineHeight: 1.3, marginTop: 4 }}>
                “{popup.roastLine}”
              </div>
            </div>
          </div>

          {popup.type === "post_spend" ? (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {dynamicChips.map((chip) => (
                  <button
                    key={chip}
                    className="duo-btn"
                    style={{ padding: "7px 11px", fontSize: 11.5 }}
                    onClick={() => {
                      addHabit({
                        upiId: popup.upiId || "merchant@upi",
                        label: chip,
                        amountInr: popup.amountInr,
                        count: 1,
                        source: "popup",
                      });
                      setCustomOpen(false);
                      dismissPopup();
                    }}
                  >
                    {chip}
                  </button>
                ))}
                <button
                  className="duo-btn ghost"
                  style={{ padding: "7px 11px", fontSize: 11.5 }}
                  onClick={() => setCustomOpen((o) => !o)}
                >
                  + Other
                </button>
              </div>
              {customOpen && (
                <form
                  style={{ display: "flex", gap: 6, marginTop: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = customLabel.trim();
                    if (!clean) return;
                    addHabit({
                      upiId: popup.upiId || "merchant@upi",
                      label: clean,
                      amountInr: popup.amountInr,
                      count: 1,
                      source: "popup",
                    });
                    setCustomLabel("");
                    setCustomOpen(false);
                    dismissPopup();
                  }}
                >
                  <input
                    className="input-box"
                    style={{ padding: "7px 10px", fontSize: 12 }}
                    placeholder="Kis cheez ka tha?"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="duo-btn" style={{ padding: "7px 12px", fontSize: 11.5 }}>
                    Save
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button
                className="duo-btn"
                style={{ flex: 1, padding: "9px 10px", fontSize: 12 }}
                onClick={() => {
                  recordBackOut();
                  dismissPopup();
                }}
              >
                {persona.backOutLabel}
              </button>
              <button
                className="duo-btn danger"
                disabled={lockoutLeftSec > 0}
                style={{
                  padding: "9px 12px",
                  fontSize: 12,
                  opacity: lockoutLeftSec > 0 ? 0.55 : 1,
                  cursor: lockoutLeftSec > 0 ? "not-allowed" : "pointer",
                }}
                onClick={() => {
                  if (lockoutLeftSec > 0) return;
                  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                    navigator.vibrate(30);
                  }
                  handlePopupPayAnyway();
                }}
              >
                {lockoutLeftSec > 0
                  ? `${persona.payAnywayLabel} (${lockoutLeftSec}s)`
                  : persona.payAnywayLabel}
              </button>
            </div>
          )}
        </div>
      )}

      <IncomingCallOverlay />
    </div>
    </VoiceCaptureProvider>
  );
}
