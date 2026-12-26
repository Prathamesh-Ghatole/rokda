"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, ArrowRight, Mic, X, Phone, PhoneOff, MicOff, ChevronDown } from "lucide-react";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar, type MascotMood } from "@/components/MascotAvatar";
import { Rupee } from "@/components/Rupee";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { getGharWaliDaysLeft, isGharWaliAwazWindowOpen } from "@/lib/ghar-wali-lines";
import { startPhoneRingtone, stopPhoneRingtone, unlockRingtoneAudio } from "@/lib/ringtone";

const LEDGER_ENTRIES = [
  {
    num: "01",
    title: "Before you pay",
    desc: "Open GPay, Swiggy, or Zepto. Rokda Bhai pops up before the PIN screen.",
  },
  {
    num: "02",
    title: "Bahi-Khata Ledger",
    desc: "Those ₹18 tapri trips and midnight orders add up quietly. Rokda tracks them automatically, or logs anything you say in two seconds.",
  },
  {
    num: "03",
    title: "Vasooli",
    desc: "Point your camera at a dinner bill. Split it with friends, no daily cap, and nudge the whole group straight on WhatsApp.",
  },
  {
    num: "04",
    title: "Weekly budget & Sunday Wrapped",
    desc: "Rolling weekly limits reset every Sunday with your thermal receipt Wrapped, so one bad weekend never ruins the whole month.",
  },
  {
    num: "05",
    title: "Ghar Wali Awaz",
    desc: "Tap Pay Anyway once too often, and your phone rings with a call from Mummy, Papa, Dadi, or anyone you actually listen to.",
  },
];

const LANDING_MUMMY_AUDIO = "/audio/landing-mummy-call.mp3";

export default function LandingPage() {
  const [activePersona, setActivePersona] = useState<PersonaId>("vasooli");
  const [roastIdx, setRoastIdx] = useState(0);
  const [demoMood, setDemoMood] = useState<MascotMood>("suspicious");
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null);
  const [ribbonDismissed, setRibbonDismissed] = useState(false);

  // Scroll-down shutter -> Full-screen Mummy incoming call (static pre-baked MP3, zero API calls, zero captions)
  const [callStage, setCallStage] = useState<"idle" | "ringing" | "in_call">("idle");
  const [shutterWiping, setShutterWiping] = useState(false);
  const [callMuted, setCallMuted] = useState(false);
  const [callSec, setCallSec] = useState(0);
  const [featureRevealed, setFeatureRevealed] = useState(false);
  const [previewPhoneCaller, setPreviewPhoneCaller] = useState<"mummy" | "papa" | "dadi" | "bestie">("mummy");
  const [atBottomReady, setAtBottomReady] = useState(false);
  const callAudioRef = useRef<HTMLAudioElement | null>(null);
  const callTimerRef = useRef<number | null>(null);
  const featureCardRef = useRef<HTMLDivElement | null>(null);
  const hasTriggeredScrollRef = useRef(false);
  const restedAtBottomRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const betaOpen = isGharWaliAwazWindowOpen();
  const betaDaysLeft = getGharWaliDaysLeft();

  // Unlock browser AudioContext on first user tap/keypress so scroll-triggered ringtone plays aloud
  useEffect(() => {
    const unlock = () => unlockRingtoneAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const stopLandingCallMedia = () => {
    stopPhoneRingtone();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(0);
    }
    if (callTimerRef.current) {
      window.clearTimeout(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (callAudioRef.current) {
      callAudioRef.current.pause();
      callAudioRef.current.src = "";
      callAudioRef.current = null;
    }
  };

  const finishLandingCall = () => {
    stopLandingCallMedia();
    setCallStage("idle");
    setShutterWiping(false);
    setCallMuted(false);
    setCallSec(0);
    setFeatureRevealed(true);
    window.setTimeout(() => {
      featureCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const handleTriggerMummyDemo = () => {
    setCallSec(0);
    setCallMuted(false);
    setShutterWiping(true);
    setCallStage("ringing");
    startPhoneRingtone();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate([700, 350, 700, 350, 700, 350]);
      } catch {
        // Ignore on desktop
      }
    }
    window.setTimeout(() => setShutterWiping(false), 520);
  };

  const handleAcceptMummyDemo = () => {
    stopPhoneRingtone();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(0);
    }
    setCallStage("in_call");
    setCallSec(0);

    // Pre-baked static MP3 — 0ms API latency, zero runtime API cost
    const audio = new Audio(LANDING_MUMMY_AUDIO);
    callAudioRef.current = audio;

    const fallbackEnd = window.setTimeout(() => finishLandingCall(), 11_000);
    callTimerRef.current = fallbackEnd;

    audio.onended = () => {
      window.clearTimeout(fallbackEnd);
      callTimerRef.current = window.setTimeout(() => finishLandingCall(), 300);
    };
    audio.onerror = () => {
      // Fallback timer cleanly finishes and reveals feature card
    };
    audio.play().catch(() => {});
  };

  // Two-stage hard-stop scroll gate:
  // 1) User reaches bottom of page and stops scrolling (~400ms settle -> hard stop)
  // 2) Only on a SECOND deliberate downward wheel/touch pull at the bottom does the shutter + Mummy call open
  useEffect(() => {
    if (featureRevealed || callStage !== "idle") return;

    const isAtBottom = () =>
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

    const handleScroll = () => {
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      if (!isAtBottom()) {
        restedAtBottomRef.current = false;
        setAtBottomReady(false);
        return;
      }
      // Wait for the initial scroll momentum to stop completely before arming the second scroll
      settleTimerRef.current = window.setTimeout(() => {
        if (isAtBottom() && !hasTriggeredScrollRef.current) {
          restedAtBottomRef.current = true;
          setAtBottomReady(true);
        }
      }, 420);
    };

    const handleWheel = (e: WheelEvent) => {
      if (
        e.deltaY > 18 &&
        isAtBottom() &&
        restedAtBottomRef.current &&
        !hasTriggeredScrollRef.current
      ) {
        hasTriggeredScrollRef.current = true;
        handleTriggerMummyDemo();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const delta = touchStartYRef.current - (e.touches[0]?.clientY ?? touchStartYRef.current);
      if (
        delta > 36 &&
        isAtBottom() &&
        restedAtBottomRef.current &&
        !hasTriggeredScrollRef.current
      ) {
        hasTriggeredScrollRef.current = true;
        touchStartYRef.current = null;
        handleTriggerMummyDemo();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    handleScroll();

    return () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featureRevealed, callStage]);

  useEffect(() => {
    if (callStage !== "in_call") return;
    const secInterval = window.setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => window.clearInterval(secInterval);
  }, [callStage]);

  useEffect(() => {
    return () => stopLandingCallMedia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];
  const activeRoast = current.sampleRoasts[roastIdx % current.sampleRoasts.length] ?? current.sampleRoasts[0];

  const handleSelectPersona = (id: PersonaId) => {
    setActivePersona(id);
    setRoastIdx(0);
    setDemoMood("suspicious");
    setDemoFeedback(null);
  };

  const handleDemoBackOut = () => {
    setDemoMood("proud");
    setDemoFeedback("₹420 bachaya! Shabash, bahi-khata mein likh diya.");
  };

  const handleDemoPayAnyway = () => {
    setDemoMood("unhinged");
    setRoastIdx((i) => i + 1);
    setDemoFeedback("Theek hai udaa le, Sunday receipt mein hisaab hoga.");
  };

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#ffffff" }}>
      {/* Clean Opaque Crisp White Website Navbar (Zero backdrop-filter) */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: "#ffffff",
          color: "var(--ink)",
          borderBottom: "1.5px solid var(--border-ink)",
        }}
      >
        <div
          style={{
            maxWidth: 1040,
            margin: "0 auto",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link href="/" className="brand-mark" style={{ fontSize: 20 }}>
            <NoteGaddiIcon size={28} />
            ROKDA
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <a href="#ledger" style={{ color: "var(--ink-2)", textDecoration: "none", fontSize: 14, fontWeight: 700 }}>
              What it does
            </a>
            <a href="#accents" style={{ color: "var(--ink-2)", textDecoration: "none", fontSize: 14, fontWeight: 700 }}>
              Accents
            </a>
            <Link href="/app" className="duo-btn" style={{ padding: "8px 14px", fontSize: 13 }}>
              Open Web App <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Thin Chalk-Style Beta Ribbon (§3.5 Ghar Wali Awaz) */}
      {betaOpen && !ribbonDismissed && (
        <div
          style={{
            background: "var(--bg-canvas)",
            borderBottom: "1.5px solid var(--border-ink)",
            padding: "8px 20px",
          }}
        >
          <div
            style={{
              maxWidth: 1040,
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              fontSize: 12.5,
              fontWeight: 700,
              color: "var(--ink)",
            }}
          >
            <Link
              href="/settings#ghar-wali"
              style={{ color: "var(--ink)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}
            >
              <span className="tag red" style={{ padding: "1px 6px", fontSize: 10.5 }}>NAYA BETA</span>
              <span>Mummy, Papa, ya kisi bhi apne ki awaaz mein call · {betaDaysLeft} din baaki →</span>
            </Link>
            <button
              type="button"
              onClick={() => setRibbonDismissed(true)}
              aria-label="Dismiss beta ribbon"
              style={{ background: "none", border: "none", color: "var(--ink-muted)", cursor: "pointer", padding: 2 }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* HERO SECTION — Bilingual Devanagari Lockup + Live Interactive Preview */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "48px 20px 40px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: 40,
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "var(--font-devanagari)",
                fontSize: "clamp(20px, 2.4vw, 26px)",
                fontWeight: 800,
                color: "var(--accent-emerald-deep)",
                marginBottom: 8,
              }}
            >
              रुक, सोच ले एक बार।
            </div>
            <h1 style={{ fontSize: "clamp(38px, 5.2vw, 56px)", lineHeight: 1.04, fontWeight: 800, letterSpacing: "-0.03em" }}>
              Pause before you tap Pay.
            </h1>
            <p style={{ fontSize: 18, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 18, maxWidth: 440 }}>
              Open GPay, Swiggy, or Zepto. <strong>Rokda Bhai</strong> shows up before the PIN screen.
            </p>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
              <Link href="/app" className="duo-btn" style={{ padding: "14px 22px", fontSize: 15 }}>
                <Download size={16} />
                Get Rokda
              </Link>
              <Link href="/app" className="duo-btn ghost" style={{ padding: "14px 20px", fontSize: 14.5 }}>
                Try Web App <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {/* Right: Live Interactive Pre-Spend Popup (ONLY #0f1f18 dark panel) + Crisp White Phone Shell */}
          <div style={{ position: "relative", maxWidth: 360, margin: "0 auto", width: "100%" }}>
            <div className="bhai-popup" style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                <div style={{ flexShrink: 0, marginBottom: -4, marginLeft: -4 }}>
                  <MascotAvatar persona={activePersona} mood={demoMood} size={64} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "#059669" }}>
                    GPAY OPENED · {current.regionLabel.toUpperCase()}
                  </div>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, lineHeight: 1.35, marginTop: 3 }}>
                    “{demoFeedback ?? activeRoast}”
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={handleDemoBackOut}
                  className="duo-btn"
                  style={{ flex: 1, padding: "8px 10px", fontSize: 12 }}
                >
                  {current.backOutLabel}
                </button>
                <button
                  type="button"
                  onClick={handleDemoPayAnyway}
                  className="duo-btn danger"
                  style={{ padding: "8px 12px", fontSize: 12 }}
                >
                  {current.payAnywayLabel}
                </button>
              </div>
            </div>

            <div className="card" style={{ borderRadius: 14, padding: 12, background: "var(--bg-canvas)" }}>
              <div className="card-top-rule" style={{ padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-muted)", fontWeight: 700 }}>Spent this week</div>
                    <Rupee amount={801} leak size={26} color="var(--ink)" style={{ marginTop: 2 }} />
                  </div>
                  <span className="tag green">4-day streak</span>
                </div>
              </div>

              <Link href="/vasooli?scan=1" className="scan-square" style={{ minHeight: 112, padding: 12, marginBottom: 10 }}>
                <div className="scan-reticle" style={{ width: 40, height: 40, marginBottom: 6 }}>
                  <div className="scan-line" style={{ width: 24 }} />
                </div>
                <div className="card-title" style={{ fontSize: 15 }}>Scan Bill</div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Split a bill</div>
              </Link>

              <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: 8 }}>
                <div className="card-khata" style={{ padding: 11, textAlign: "left" }}>
                  <Mic size={16} color="var(--accent-emerald)" style={{ marginBottom: 3 }} />
                  <div className="card-title" style={{ fontSize: 13 }}>{current.voiceTitle}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>{current.voiceSub}</div>
                </div>
                <div className="card-red-rule" style={{ padding: 11, textAlign: "left" }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--ink-muted)" }}>Vasooli</div>
                  <Rupee amount={900} leak size={18} color="var(--accent-sindoor)" style={{ marginTop: 2 }} />
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>2 pending</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BHAI KI KAHANI — Canonical Origin Story */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "48px 20px 12px" }}>
        <div
          className="card-red-rule"
          style={{
            padding: "28px 30px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 28,
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontFamily: "var(--font-devanagari)", fontSize: 13, fontWeight: 800, color: "var(--accent-sindoor)", marginBottom: 6 }}>
              भाई की कहानी · Mumbai, 2019
            </div>
            <p style={{ fontSize: 15.5, color: "var(--ink)", lineHeight: 1.7 }}>
              Mumbai, 2019. Bhai bhi aise hi tha. ₹18 wali tapri, 12 baje ki Zepto, Swiggy pe weekend ₹800.
            </p>
            <p style={{ fontSize: 15.5, color: "var(--ink)", lineHeight: 1.7, marginTop: 12 }}>
              Ek din Siddhivinayak ke saamne card decline ho gaya. Prasad ka ₹51 bhi nahi tha. Mummy ne poocha &ldquo;paisa kidhar udaaya?&rdquo;. Jawab nahi tha.
            </p>
            <p style={{ fontSize: 15.5, color: "var(--ink-2)", lineHeight: 1.7, marginTop: 12 }}>
              Us raat Bhai ne pehli baar bahi-khata kholi. Har ₹18 likha. Teen mahine me pocket bhar gayi.
            </p>
            <p style={{ fontSize: 15.5, color: "var(--ink)", fontWeight: 700, lineHeight: 1.7, marginTop: 12 }}>
              Ab Bhai sab ko bolta hai. Chashma pehen ke, chain lagake. Kyunki jo cheez Bhai ko ₹12,000 me seekhni padi, tujhe free me bata raha hai.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10 }}>
            <MascotAvatar persona={activePersona} mood="suspicious" size={140} />
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-muted)" }}>
              Rokda Bhai · Earned the shades the hard way.
            </div>
          </div>
        </div>
      </section>

      {/* SINGLE VERTICAL EDITORIAL LEDGER */}
      <section id="ledger" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "52px 20px" }}>
        <div className="devanagari-eyebrow" style={{ marginBottom: 4 }}>बही-खाता सिस्टम</div>
        <h2 style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 24 }}>
          What Rokda does
        </h2>
        <div style={{ borderTop: "2px solid var(--ink)" }}>
          {LEDGER_ENTRIES.map((entry) => (
            <div
              key={entry.num}
              style={{
                display: "grid",
                gridTemplateColumns: "64px minmax(180px, 240px) 1fr",
                gap: 20,
                padding: "22px 0",
                borderBottom: "1px solid var(--border-ink)",
                alignItems: "baseline",
              }}
            >
              <span className="rupee" style={{ fontSize: 14, fontWeight: 800, color: "var(--accent-emerald)" }}>
                {entry.num}
              </span>
              <h3 style={{ fontSize: 19, fontWeight: 800, color: "var(--ink)" }}>{entry.title}</h3>
              <p style={{ fontSize: 15, color: "var(--ink-2)", lineHeight: 1.6 }}>{entry.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE 10 INDIAN ACCENTS */}
      <section id="accents" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "8px 20px 64px" }}>
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>Same Rokda Bhai. Ten Indian accents.</h2>
          <p style={{ fontSize: 14.5, color: "var(--ink-2)", marginTop: 4 }}>
            Tap any region below and watch Rokda Bhai switch his accent live.
          </p>
        </div>

        {/* Live Accent Notification Preview right next to the 10-region picker */}
        <div
          key={`${activePersona}-${roastIdx}-${demoMood}`}
          className="bhai-popup step-in"
          style={{ maxWidth: 480, marginBottom: 18 }}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
            <div style={{ flexShrink: 0, marginBottom: -4, marginLeft: -4 }}>
              <MascotAvatar persona={activePersona} mood={demoMood} size={64} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "#059669" }}>
                SWIGGY OPENED · {current.regionLabel.toUpperCase()}
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15.5, lineHeight: 1.35, marginTop: 3 }}>
                “{demoFeedback ?? current.sampleRoasts[(roastIdx + 1) % current.sampleRoasts.length] ?? activeRoast}”
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              type="button"
              onClick={handleDemoBackOut}
              className="duo-btn"
              style={{ flex: 1, padding: "8px 10px", fontSize: 12 }}
            >
              {current.backOutLabel}
            </button>
            <button
              type="button"
              onClick={handleDemoPayAnyway}
              className="duo-btn danger"
              style={{ padding: "8px 12px", fontSize: 12 }}
            >
              {current.payAnywayLabel}
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
          {PERSONAS.map((p) => {
            const active = p.id === activePersona;
            return (
              <button
                key={p.id}
                onClick={() => handleSelectPersona(p.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: active ? "1.5px solid var(--accent-emerald)" : "1.5px solid var(--border-ink)",
                  borderLeft: active ? "4px solid var(--accent-emerald)" : "1.5px solid var(--border-ink)",
                  background: "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <MascotAvatar persona={p.id} mood="smug" size={40} />
                <div>
                  <div className="card-title" style={{ fontSize: 13.5, color: active ? "var(--accent-emerald-deep)" : "var(--ink)" }}>
                    {p.regionLabel}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Rokda Bhai</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* RBI <= ₹500 SMS Note (Clean editorial strip, zero button clutter) */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px 36px" }}>
        <div style={{ borderTop: "2px solid var(--ink)", paddingTop: 20 }}>
          <div style={{ maxWidth: 760 }}>
            <div className="devanagari-eyebrow" style={{ marginBottom: 4 }}>क्यों ज़रूरी है</div>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>Banks stopped sending SMS alerts for UPI spends under ₹500.</strong>{" "}
              SMS-only trackers miss ₹18 tapri, ₹125 snacks, and ₹420 food orders. Rokda catches every ₹1+ spend via mandatory bank email alerts and app notifications.
            </p>
          </div>
        </div>

        {/* Hard-stop bottom cue -> requires stopping at bottom, then scrolling down again */}
        {!featureRevealed && (
          <div
            onClick={() => {
              hasTriggeredScrollRef.current = true;
              handleTriggerMummyDemo();
            }}
            style={{
              marginTop: 40,
              padding: "24px 0 18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              color: atBottomReady ? "var(--ink)" : "var(--ink-muted)",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              {atBottomReady ? "Scroll down again to open" : "Scroll down for more"}
            </span>
            <ChevronDown size={18} className="scroll-cue-arrow" />
          </div>
        )}

        {/* Revealed after the 10-second Mummy call finishes — Editorial 2-column showcase */}
        {featureRevealed && (
          <div
            ref={featureCardRef}
            className="step-in"
            style={{
              marginTop: 32,
              borderTop: "2px solid var(--ink)",
              paddingTop: 32,
            }}
          >
            <div className="ghar-wali-showcase">
              {/* Left: Editorial Feature Breakdown (Zero jargon, numbered ledger rows) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                  <span className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
                    घर वाली आवाज़ · {betaDaysLeft} दिन बाकी
                  </span>
                  <span className="rubber-stamp sm">APNO KI AWAZ</span>
                </div>

                <h3 style={{ fontSize: "clamp(26px, 3.2vw, 34px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.025em", color: "var(--ink)" }}>
                  Ab phone seedha apno se aata hai.
                </h3>
                <p style={{ fontSize: 15, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 10, maxWidth: 520 }}>
                  Jab Rokda Bhai ke bolne par bhi tum nahi rukte, toh seedha unka call aata hai jinki baat tum maante ho: Mummy, Papa, Dadi, Partner, ya Best Friend.
                </p>

                <div style={{ marginTop: 22, borderTop: "1.5px solid var(--border-ink)" }}>
                  {[
                    {
                      num: "01",
                      title: "Kisi ki bhi awaaz train karo (10 sec)",
                      desc: "Mummy, Papa, Dadi, Partner, ya Best Friend. Bas Settings mein 10 second ka simple script padhwa ke record karo.",
                    },
                    {
                      num: "02",
                      title: "Sirf zaroorat pe call aati hai",
                      desc: "Raat ko Swiggy, bada Amazon order, ya budget cross hone par jab tum \"Phir Bhi Dunga\" dabao.",
                    },
                    {
                      num: "03",
                      title: "Apna Caller Name aur Nickname set karo",
                      desc: "Call screen pe wahi naam aayega jo tum save karoge, aur woh tumhe tumhare ghar ke naam se daantenge.",
                    },
                    {
                      num: "04",
                      title: "Poora control tumhare haath mein",
                      desc: "Koi zabardasti nahi. Call uthao ya kaato, aur 1 tap mein Settings se kabhi bhi off karo.",
                    },
                  ].map((row) => (
                    <div
                      key={row.num}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "34px 1fr",
                        gap: 12,
                        padding: "13px 0",
                        borderBottom: "1px solid var(--border-ink)",
                        alignItems: "baseline",
                      }}
                    >
                      <span className="rupee" style={{ fontSize: 12.5, fontWeight: 800, color: "var(--accent-sindoor)" }}>
                        {row.num}
                      </span>
                      <div>
                        <div className="card-title" style={{ fontSize: 15 }}>{row.title}</div>
                        <div style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.5, marginTop: 2 }}>
                          {row.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={handleTriggerMummyDemo}
                    className="duo-btn ghost"
                    style={{ padding: "9px 14px", fontSize: 12.5 }}
                  >
                    <Phone size={14} /> Replay Mummy Call
                  </button>
                  <Link
                    href="/settings#ghar-wali"
                    style={{ fontSize: 13, fontWeight: 800, color: "var(--accent-emerald-deep)", textDecoration: "none" }}
                  >
                    Train voice in Settings →
                  </Link>
                </div>
              </div>

              {/* Right: Desktop-Only Sculpted Phone Incoming Call Preview (Hidden on mobile!) */}
              <div className="desktop-phone-showcase">
                <div
                  style={{
                    width: 268,
                    height: 510,
                    borderRadius: 34,
                    border: "3px solid var(--ink)",
                    background: "linear-gradient(180deg, #0b1411 0%, #111c17 58%, #070c0a 100%)",
                    padding: "14px 18px 20px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "space-between",
                    color: "#ffffff",
                    position: "relative",
                  }}
                >
                  {/* Top Phone Speaker Notch */}
                  <div style={{ width: 64, height: 6, borderRadius: 99, background: "rgba(255,255,255,0.18)" }} />

                  {/* Caller Name Card */}
                  <div style={{ textAlign: "center", marginTop: 6 }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.14em", color: "rgba(255,255,255,0.6)" }}>
                      INCOMING CALL
                    </div>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 800, marginTop: 4, letterSpacing: "-0.02em" }}>
                      {previewPhoneCaller.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.62)", marginTop: 2, fontWeight: 600 }}>
                      {previewPhoneCaller === "bestie" ? "Mobile · SPEED DIAL" : "Mobile · HOME"}
                    </div>
                  </div>

                  {/* Contact Circle */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 86,
                        height: 86,
                        borderRadius: "50%",
                        background:
                          previewPhoneCaller === "mummy"
                            ? "#3f2424"
                            : previewPhoneCaller === "papa"
                              ? "#1f2937"
                              : previewPhoneCaller === "dadi"
                                ? "#3b2f1e"
                                : "#163529",
                        border: "2px solid rgba(255,255,255,0.28)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-display)",
                        fontSize: 36,
                        fontWeight: 800,
                      }}
                    >
                      {previewPhoneCaller.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
                      {previewPhoneCaller === "mummy"
                        ? "Swiggy · 11:45 PM"
                        : previewPhoneCaller === "papa"
                          ? "Amazon · ₹2,499"
                          : previewPhoneCaller === "dadi"
                            ? "Tapri · 4× today"
                            : "Zepto · 1:10 AM"}
                    </div>
                  </div>

                  {/* Accept / Decline Mock Buttons */}
                  <div style={{ width: "100%", display: "flex", justifyContent: "space-around", alignItems: "center", padding: "0 10px" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                      <span
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: "50%",
                          background: "#dc2626",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <PhoneOff size={18} />
                      </span>
                      <span style={{ fontSize: 10, color: "rgba(255,255,255,0.7)", fontWeight: 700 }}>Decline</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                      <button
                        type="button"
                        onClick={handleTriggerMummyDemo}
                        aria-label="Accept preview call"
                        className="call-accept-btn"
                        style={{
                          width: 54,
                          height: 54,
                          borderRadius: "50%",
                          border: "none",
                          background: "#059669",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                      >
                        <Phone size={21} />
                      </button>
                      <span style={{ fontSize: 10, color: "#ffffff", fontWeight: 800 }}>Accept</span>
                    </div>
                  </div>

                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 9.5, color: "rgba(255,255,255,0.4)" }}>
                    ·Rokda Bhai bulaa raha hai
                  </div>
                </div>

                {/* Caller Switcher Pill */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
                  {(
                    [
                      { id: "mummy", label: "Mummy" },
                      { id: "papa", label: "Papa" },
                      { id: "dadi", label: "Dadi" },
                      { id: "bestie", label: "Bestie" },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPreviewPhoneCaller(c.id)}
                      className={`tag ${previewPhoneCaller === c.id ? "green" : ""}`}
                      style={{ cursor: "pointer", padding: "4px 10px" }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Upward White Shutter Curtain Wipe */}
      {shutterWiping && <div className="shutter-curtain" aria-hidden="true" />}

      {/* Full-Screen Mummy Incoming Call Stunt Overlay (Zero captions, static pre-baked MP3 + ringtone) */}
      {callStage !== "idle" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Simulated call from Rokda Bhai, not a real call"
          className="incoming-call-screen"
        >
          <div style={{ textAlign: "center", paddingTop: 28 }}>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 12,
                letterSpacing: "0.12em",
                color: "rgba(255,255,255,0.68)",
                textTransform: "uppercase",
              }}
            >
              {callStage === "ringing"
                ? "Incoming call"
                : `00:${String(callSec).padStart(2, "0")}`}
            </div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, color: "#ffffff", marginTop: 8 }}>
              MUMMY
            </h2>
            <div style={{ fontSize: 13.5, color: "rgba(255,255,255,0.65)", marginTop: 4, fontWeight: 600 }}>
              Mobile · HOME
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, padding: "0 24px" }}>
            <div
              style={{
                width: 118,
                height: 118,
                borderRadius: "50%",
                background: callMuted ? "#374151" : "#3f2424",
                border: "2.5px solid rgba(255,255,255,0.28)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 48,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              M
            </div>

            {callStage === "ringing" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "rgba(255,255,255,0.75)", fontSize: 13.5, fontWeight: 700 }}>
                <span>MUMMY calling</span>
                <span className="ring-dots" aria-hidden="true">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </div>
            )}
          </div>

          <div style={{ width: "100%", maxWidth: 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 24, paddingBottom: 24 }}>
            {callStage === "ringing" ? (
              <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 18px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={finishLandingCall}
                    aria-label="Decline call"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: "50%",
                      border: "none",
                      background: "#dc2626",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <PhoneOff size={24} />
                  </button>
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", fontWeight: 700 }}>Decline</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={handleAcceptMummyDemo}
                    aria-label="Accept call"
                    className="call-accept-btn"
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: "50%",
                      border: "none",
                      background: "#059669",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Phone size={28} />
                  </button>
                  <span style={{ fontSize: 12, color: "#ffffff", fontWeight: 800 }}>Accept</span>
                </div>
              </div>
            ) : (
              <div style={{ width: "100%", display: "flex", justifyContent: "space-around", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !callMuted;
                    setCallMuted(next);
                    if (callAudioRef.current) callAudioRef.current.muted = next;
                  }}
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
                >
                  <span
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: callMuted ? "#ffffff" : "rgba(255,255,255,0.14)",
                      color: callMuted ? "#0f1714" : "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {callMuted ? <MicOff size={22} /> : <Mic size={22} />}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{callMuted ? "Muted" : "Mute"}</span>
                </button>

                <button
                  type="button"
                  onClick={finishLandingCall}
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
                >
                  <span
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: "50%",
                      background: "#dc2626",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <PhoneOff size={24} />
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>End</span>
                </button>
              </div>
            )}

            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "rgba(255,255,255,0.42)" }}>
              ·Rokda Bhai bulaa raha hai
            </div>
          </div>
        </div>
      )}

      <footer style={{ marginTop: "auto", borderTop: "1.5px solid var(--border-ink)", color: "var(--ink-muted)", padding: "20px", textAlign: "center", fontSize: 13, fontWeight: 600 }}>
        Rokda. Save what you meant to.
      </footer>
    </div>
  );
}
