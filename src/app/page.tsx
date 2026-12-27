"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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

function UserCountChip() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/stats/user-count")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.count === "number") setCount(data.count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (count === null) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        background: "rgba(255,255,255,0.1)",
        color: "#ffffff",
        border: "1px solid rgba(255,255,255,0.25)",
        borderRadius: 999,
        fontFamily: "var(--font-mono)",
        fontWeight: 600,
        fontSize: 11,
        letterSpacing: "0.02em",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: "var(--accent-emerald)",
          flexShrink: 0,
        }}
      />
      <span>{count.toLocaleString("en-IN")} users tried</span>
    </div>
  );
}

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
  const [atBottomReady, setAtBottomReady] = useState(false);
  const callAudioRef = useRef<HTMLAudioElement | null>(null);
  const callTimerRef = useRef<number | null>(null);
  const featureCardRef = useRef<HTMLDivElement | null>(null);
  const hasTriggeredScrollRef = useRef(false);
  const restedAtBottomRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const roguesScrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateRoguesScrollState = () => {
    const el = roguesScrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    const el = roguesScrollerRef.current;
    if (!el) return;
    updateRoguesScrollState();
    el.addEventListener("scroll", updateRoguesScrollState, { passive: true });
    window.addEventListener("resize", updateRoguesScrollState);
    return () => {
      el.removeEventListener("scroll", updateRoguesScrollState);
      window.removeEventListener("resize", updateRoguesScrollState);
    };
  }, []);

  const scrollRogues = (dir: "left" | "right") => {
    const el = roguesScrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "right" ? el.clientWidth * 0.8 : -el.clientWidth * 0.8, behavior: "smooth" });
  };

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

    // Pre-baked static MP3: 0ms API latency, zero runtime API cost
    const audio = new Audio(LANDING_MUMMY_AUDIO);
    callAudioRef.current = audio;

    // Only use a fallback timer if playback fails or stalls. Never cut off playing audio mid-sentence!
    const fallbackEnd = window.setTimeout(() => finishLandingCall(), 24_000);
    callTimerRef.current = fallbackEnd;

    audio.onplaying = () => {
      window.clearTimeout(fallbackEnd);
      const durMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.ceil(audio.duration * 1000) + 1500
          : 24_000;
      callTimerRef.current = window.setTimeout(() => finishLandingCall(), durMs);
    };
    audio.onended = () => {
      if (callTimerRef.current) window.clearTimeout(callTimerRef.current);
      callTimerRef.current = window.setTimeout(() => finishLandingCall(), 350);
    };
    audio.onerror = () => {
      window.clearTimeout(fallbackEnd);
      callTimerRef.current = window.setTimeout(() => finishLandingCall(), 4000);
    };
    audio.play().catch(() => {
      window.clearTimeout(fallbackEnd);
      callTimerRef.current = window.setTimeout(() => finishLandingCall(), 4000);
    });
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
      <style>{`
        @media (max-width: 560px) {
          /* Push the red margin rule into the actual margin gutter and lighten it
             so body text and chapter markers no longer sit on top of it. */
          .comic-page {
            background-image:
              linear-gradient(
                to right,
                transparent 12px,
                rgba(220, 38, 38, 0.16) 12px,
                rgba(220, 38, 38, 0.16) 13.5px,
                transparent 13.5px
              ),
              repeating-linear-gradient(
                to bottom,
                transparent 0,
                transparent 31px,
                rgba(15, 23, 20, 0.035) 31px,
                rgba(15, 23, 20, 0.035) 32px
              ) !important;
          }
          /* Ch. 01 / 02 / 03 / 04 markers: drop the -20px negative margin and
             let the title wrap. Hide the decorative horizontal rule that was
             eating all the horizontal space on narrow viewports. A blunt
             dotted top border visually separates each chapter from the one
             above it. */
          .chapter-marker {
            margin-left: 0 !important;
            margin-right: 0 !important;
            flex-wrap: wrap !important;
            row-gap: 6px !important;
            border-top: 2px dotted rgba(15, 23, 20, 0.14) !important;
            padding-top: 28px !important;
          }
          .chapter-marker .rule {
            display: none !important;
          }
          .chapter-marker .title {
            white-space: normal !important;
            font-size: 20px !important;
            line-height: 1.15 !important;
            flex: 1 1 100% !important;
          }
          .chapter-marker .title .devanagari {
            display: inline !important;
          }
          /* Ch. 02 (framed-spread.image-right): on mobile, show the image
             BEFORE the text block. The desktop rule orders text first + image
             second for the right-aligned desktop layout; override on mobile. */
          .framed-spread.image-right .photo-frame {
            order: 0 !important;
          }
          .framed-spread.image-right .spread-text {
            order: 1 !important;
          }
          /* Wrap the 5-item Paanch cheezein list in a clean bordered card on
             mobile and drop the hairline that was floating under it. */
          .spread-list {
            border: 1.5px solid var(--border-ink) !important;
            border-radius: 3px;
            background: #ffffff;
            padding: 12px 14px !important;
            margin-top: 18px !important;
          }
          .spread-list li {
            padding: 6px 0 !important;
          }
          /* Rogues gallery: 2-row horizontal scroller. 10 personas stack as
             2 rows x 5 cols; user swipes sideways. No ragged trailing row.
             Flip the wrapper out of display:contents on mobile so its
             absolutely-positioned arrows + fades anchor to it. */
          .rogues-gallery-wrap {
            display: block !important;
            position: relative;
          }
          /* Dark edge fades: hint that there's more content in that direction.
             Only visible when the scroller actually CAN scroll that way. */
          .rogues-gallery-wrap::before,
          .rogues-gallery-wrap::after {
            content: "";
            position: absolute;
            top: 0;
            bottom: 0;
            width: 56px;
            pointer-events: none;
            z-index: 4;
            opacity: 0;
            transition: opacity 180ms ease;
          }
          .rogues-gallery-wrap::before {
            left: 0;
            background: linear-gradient(
              to right,
              rgba(15, 23, 20, 0.28) 0%,
              rgba(15, 23, 20, 0.12) 40%,
              rgba(15, 23, 20, 0) 100%
            );
          }
          .rogues-gallery-wrap::after {
            right: 0;
            background: linear-gradient(
              to left,
              rgba(15, 23, 20, 0.28) 0%,
              rgba(15, 23, 20, 0.12) 40%,
              rgba(15, 23, 20, 0) 100%
            );
          }
          .rogues-gallery-wrap.can-left::before { opacity: 1; }
          .rogues-gallery-wrap.can-right::after { opacity: 1; }
          /* Floating chevron arrows: tappable, pinned to edges, nudging the user */
          .rogues-swipe-arrow {
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: none;
            padding: 0;
            background: var(--ink);
            color: #ffffff;
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            font-family: var(--font-mono);
            font-weight: 800;
            font-size: 18px;
            line-height: 1;
            cursor: pointer;
            z-index: 5;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
            opacity: 0;
            pointer-events: none;
            transition: opacity 180ms ease;
          }
          .rogues-swipe-arrow.left { left: 6px; }
          .rogues-swipe-arrow.right { right: 6px; }
          .rogues-gallery-wrap.can-left .rogues-swipe-arrow.left {
            opacity: 1;
            pointer-events: auto;
            animation: swipe-nudge-left 1.4s ease-in-out infinite;
          }
          .rogues-gallery-wrap.can-right .rogues-swipe-arrow.right {
            opacity: 1;
            pointer-events: auto;
            animation: swipe-nudge-right 1.4s ease-in-out infinite;
          }
          @keyframes swipe-nudge-right {
            0%, 100% { transform: translateY(-50%) translateX(0); }
            50% { transform: translateY(-50%) translateX(-4px); }
          }
          @keyframes swipe-nudge-left {
            0%, 100% { transform: translateY(-50%) translateX(0); }
            50% { transform: translateY(-50%) translateX(4px); }
          }
          .rogues-gallery {
            display: grid !important;
            grid-auto-flow: column !important;
            grid-template-rows: repeat(2, 1fr) !important;
            grid-template-columns: unset !important;
            grid-auto-columns: 46% !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
            scroll-snap-type: x mandatory;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .rogues-gallery::-webkit-scrollbar { display: none; }
          .rogue-card {
            scroll-snap-align: start;
            padding: 10px 6px !important;
            gap: 4px !important;
          }
          .rogue-card > :first-child {
            width: 44px !important;
            height: 44px !important;
          }
          .rogue-card .rogue-sub {
            font-size: 11px !important;
            margin-top: 0 !important;
          }
          .rogue-card .rogue-label {
            font-size: 10px !important;
            letter-spacing: 0.04em !important;
          }
          /* Sticky sample preview panel: when you tap a Bhai card below,
             the speech bubble text visibly flips in place at the top. */
          .rogues-preview-panel {
            position: sticky !important;
            top: 44px !important;
            z-index: 5;
            background: var(--bg-card);
          }
        }
        /* Desktop default: swipe arrows hidden + the wrapper div becomes
           layout-transparent so the rogues-gallery renders exactly as a
           direct child of its section (identical to the pre-wrap layout).
           Both only switch on at <=560px via the @media block above. */
        .rogues-swipe-arrow { display: none; }
        .rogues-gallery-wrap { display: contents; }
        /* Clean 5x2 grid on desktop so all 10 personas fit with no empty
           trailing cells, and each card is square (5:5 aspect ratio).
           Overrides the auto-fill minmax(160px,1fr) default. */
        @media (min-width: 561px) {
          .rogues-gallery {
            grid-template-columns: repeat(5, 1fr) !important;
          }
          .rogues-gallery > .rogue-card {
            aspect-ratio: 1 / 1;
          }
        }
      `}</style>
      <header className="issue-masthead" style={{ position: "sticky", top: 0, zIndex: 40 }}>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#ffffff", textDecoration: "none" }}>
          <NoteGaddiIcon size={22} />
          <span>Rokda app</span>
        </Link>
      </header>

      <div className="comic-page">
        {/* COVER */}
        <section className="comic-cover">
          <div style={{ maxWidth: 1040, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 40, alignItems: "center" }}>
            <div style={{ paddingLeft: 24 }}>
              <div className="comic-cover-tagline">रुक। सोच। रोकड़ा बचा।</div>
              <h1 className="comic-cover-title">
                Ruk.<br />
                Soch.<br />
                <span className="accent">Rokda Bacha.</span>
              </h1>
              <p style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700, color: "var(--ink-2)", maxWidth: 420, marginTop: 22, lineHeight: 1.5 }}>
                GPay khola? Zepto kholi? <strong style={{ color: "var(--ink)" }}>Bhai PIN se pehle aa jaata hai.</strong> Har ₹18 ki chai bhi hisaab mein.
              </p>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 28 }}>
                <button
                  type="button"
                  className="cta-slab"
                  disabled
                  style={{ opacity: 0.55, cursor: "not-allowed" }}
                  title="APK jald aayega"
                >
                  <Download size={16} />
                  Install karo · Coming soon
                </button>
                <Link href="/app" className="cta-slab ghost">
                  Pehle dekh <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div style={{ position: "relative", padding: "40px 24px 24px" }}>
              <div className="sfx xl" style={{ position: "absolute", top: 4, left: 8, transform: "rotate(-8deg)", zIndex: 2 }}>
                HAIN?!
              </div>
              <div className="panel halftone tilt-r" style={{ padding: "22px 20px 26px", maxWidth: 360, marginLeft: "auto" }}>
                <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", minHeight: 180 }}>
                  <MascotAvatar persona={activePersona} mood={demoMood} size={176} />
                </div>
                <div className="speech right-tail" style={{ marginLeft: "auto", marginTop: 14 }}>
                  &ldquo;{demoFeedback ?? activeRoast}&rdquo;
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 24, justifyContent: "flex-end" }}>
                  <button type="button" onClick={handleDemoBackOut} className="cta-slab ghost" style={{ padding: "8px 12px", fontSize: 11.5 }}>
                    {current.backOutLabel}
                  </button>
                  <button type="button" onClick={handleDemoPayAnyway} className="cta-slab" style={{ padding: "8px 12px", fontSize: 11.5 }}>
                    {current.payAnywayLabel}
                  </button>
                </div>
              </div>
              <div className="sfx md emerald" style={{ position: "absolute", bottom: -2, right: 28, transform: "rotate(5deg)" }}>
                BACHAO!
              </div>
            </div>
          </div>
        </section>

        {/* Ch. 01 — BHAI KI KAHANI (cinematic 4-beat spread, scroll-snap proximity) */}
        <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "16px 20px 0" }}>
          <div className="chapter-marker">
            <span className="num">01</span>
            <div className="title">
              <span className="devanagari">भाई की कहानी</span>
              The Origin
            </div>
            <div className="rule" aria-hidden />
          </div>
        </section>

        <div className="framed-spread">
          <div className="photo-frame tilt-toward-right">
            <Image
              src="/comic/origin.jpeg"
              alt="Bhai ki Kahani — origin story in 4 comic panels: Mumbai tapri, Siddhivinayak card decline, Mummy's phone call, Rokda Bhai opening the bahi-khata ledger."
              width={1080}
              height={1350}
              priority
            />
          </div>

          <div className="spread-text">
            <div className="spread-eyebrow">Ch. 01 · Mumbai, 2019</div>
            <h2 className="spread-head">
              <span className="devanagari">चार पन्ने। एक रात। एक सबक।</span>
              Pehli chai se bahi-khata tak.
            </h2>
            <p className="spread-body">
              Rokda Bhai bhi aise hi tha. ₹18 ki tapri, 12-baje ki Zepto, Swiggy pe weekend ₹800. <strong>Ek raat Siddhivinayak pe card decline ho gaya.</strong> Mummy ne poocha &ldquo;paisa kidhar udaaya?&rdquo;. Jawab nahi tha.
            </p>
            <p className="spread-body">
              Usi raat ne Bhai banaya. Chashma pehen ke, chain lagake, har ₹18 likh ke. <strong>Jo ₹12,000 mein seekha, tujhe free mein bata raha hai.</strong>
            </p>
          </div>
        </div>

        {/* Ch. 02 — ROKDA KYA KARTA HAI */}
        <section id="ledger" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px 0" }}>
          <div className="chapter-marker">
            <div className="rule" style={{ flex: "1 1 auto", minWidth: 40 }} aria-hidden />
            <span className="num">02</span>
            <div className="title" style={{ textAlign: "left", whiteSpace: "nowrap" }}>
              <span style={{ fontFamily: "var(--font-devanagari)", color: "var(--accent-emerald-deep)" }}>रोकड़ा</span> kya karta hai?
            </div>
          </div>
        </section>

        <div className="framed-spread image-right">
          <div className="spread-text">
            <div className="spread-eyebrow emerald">Ch. 02 · 5 cheezein</div>
            <h2 className="spread-head">
              <span className="devanagari">रोकड़ा तेरी pocket mein baitha hai.</span>
              Paanch cheezein. Ek Bhai. Zero bhasan.
            </h2>
            <p className="spread-body">
              Rokda sirf track nahi karta. Har tap, har bill, har late-night Zepto pe <strong>beech mein ghus ke hand uthata hai.</strong> Phir bhi nahi ruka? Toh Mummy ka call aa jaata hai.
            </p>
            <ul className="spread-list">
              <li><span className="no">01</span><span><span className="label">Pre-spend RUK!</span><span className="sub">PIN se pehle popup.</span></span></li>
              <li><span className="no">02</span><span><span className="label">Bahi-Khata Ledger</span><span className="sub">Har ₹18 chup-chaap likh leta hai.</span></span></li>
              <li><span className="no">03</span><span><span className="label">Vasooli</span><span className="sub">Bill scan, WhatsApp pe seedha.</span></span></li>
              <li><span className="no">04</span><span><span className="label">Sunday Wrapped</span><span className="sub">Thermal receipt, budget reset.</span></span></li>
              <li><span className="no">05</span><span><span className="label">Ghar Wali Awaz</span><span className="sub">Mummy ka call aata hai.</span></span></li>
            </ul>
          </div>

          <div className="photo-frame tilt-toward-left">
            <Image
              src="/comic/features.jpeg"
              alt="Rokda kya karta hai — 5 feature panels: pre-spend RUK, Bahi-Khata ledger selfie, Vasooli, Sunday Wrapped receipt, Ghar Wali Awaz Mummy call."
              width={1080}
              height={1350}
            />
          </div>
        </div>

        {/* Ch. 03 — ROGUES GALLERY (10 regional Bhais) */}
        <section id="accents" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px 48px" }}>
          <div className="chapter-marker">
            <span className="num">03</span>
            <div className="title">
              Tera area. Tera Bhai.
            </div>
            <div className="rule" aria-hidden />
          </div>

          <p style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--ink-2)", maxWidth: 560, marginBottom: 18, paddingLeft: 4 }}>
            Same Bhai. Dus accent. Tap karo, wahi line, tumhari local awaz mein.
          </p>

          <div
            key={`${activePersona}-${roastIdx}-${demoMood}`}
            className="panel halftone step-in rogues-preview-panel"
            style={{ maxWidth: 520, marginBottom: 18, padding: "16px 18px" }}
          >
            <div style={{ display: "flex", gap: 14, alignItems: "flex-end" }}>
              <MascotAvatar persona={activePersona} mood={demoMood} size={68} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="panel-caption" style={{ padding: "3px 8px", fontSize: 11 }}>
                  SWIGGY OPENED · {current.regionLabel.toUpperCase()}
                </div>
                <div className="speech" style={{ marginTop: 10, fontSize: 15 }}>
                  &ldquo;{demoFeedback ?? current.sampleRoasts[(roastIdx + 1) % current.sampleRoasts.length] ?? activeRoast}&rdquo;
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rogues-gallery-wrap ${canScrollLeft ? "can-left" : ""} ${canScrollRight ? "can-right" : ""}`}
          >
            <div className="rogues-gallery" ref={roguesScrollerRef}>
              {PERSONAS.map((p) => {
                const active = p.id === activePersona;
                return (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPersona(p.id)}
                    className={`rogue-card ${active ? "active" : ""}`}
                    type="button"
                  >
                    <MascotAvatar persona={p.id} mood="smug" size={56} />
                    <div className="rogue-sub">Rokda Bhai</div>
                    <div className="rogue-label">{p.regionLabel}</div>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="rogues-swipe-arrow left"
              aria-label="Scroll Bhais left"
              onClick={() => scrollRogues("left")}
            >
              ‹
            </button>
            <button
              type="button"
              className="rogues-swipe-arrow right"
              aria-label="Scroll Bhais right"
              onClick={() => scrollRogues("right")}
            >
              ›
            </button>
          </div>
        </section>

      {/* Scroll-triggered Mummy call cue (hidden once Ch.04 is revealed) */}
      {!featureRevealed && (
        <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px" }}>
          <button
            type="button"
            onClick={() => {
              hasTriggeredScrollRef.current = false;
              handleTriggerMummyDemo();
            }}
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              padding: "28px 0 20px",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--ink-muted)",
            }}
            aria-label="Trigger Mummy demo call"
          >
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Hard scroll to continue
            </span>
            <ChevronDown size={18} className="scroll-cue-arrow" />
          </button>
        </section>
      )}

      {/* Ch. 04 — GHAR WALI AWAZ (revealed only after Mummy call completes) */}
      {featureRevealed && (
      <section className="step-in" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px 36px" }}>
        <div className="chapter-marker">
          <div className="rule" style={{ flex: "1 1 auto", minWidth: 40 }} aria-hidden />
          <span className="num">04</span>
          <div className="title" style={{ textAlign: "left", whiteSpace: "nowrap" }}>
            Ab phone seedha apno se aata hai.
          </div>
        </div>

        <div
          ref={featureCardRef}
          style={{
            marginTop: 20,
          }}
        >
            <div className="ghar-wali-showcase">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                  <span className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
                    घर वाली आवाज़
                  </span>
                  <span className="rubber-stamp sm">APNO KI AWAZ</span>
                </div>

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

                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, marginTop: 20, paddingLeft: 14 }}>
                  <Link href="/app" className="cta-mini">
                    Bhai ko sun
                  </Link>
                  <button
                    type="button"
                    onClick={handleTriggerMummyDemo}
                    className="text-link"
                  >
                    Replay Mummy ka call
                  </button>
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
                      MUMMY
                    </div>
                    <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.62)", marginTop: 2, fontWeight: 600 }}>
                      Mobile · HOME
                    </div>
                  </div>

                  {/* Contact Circle */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 86,
                        height: 86,
                        borderRadius: "50%",
                        background: "#3f2424",
                        border: "2px solid rgba(255,255,255,0.28)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-display)",
                        fontSize: 36,
                        fontWeight: 800,
                      }}
                    >
                      M
                    </div>
                    <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
                      Swiggy · 11:45 PM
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
                    Rokda Bhai bulaa raha hai
                  </div>
                </div>
              </div>
            </div>
          </div>
      </section>
      )}

      {/* क्यों ज़रूरी है — framed Notice block at the very bottom */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "16px 20px 48px" }}>
        <div className="notice-block">
          <div className="notice-header">
            <span className="notice-label">Notice</span>
            <span className="notice-meta">RBI&apos;s UPI Advisory, Dec 2026</span>
          </div>
          <div className="notice-body">
            <p style={{ fontSize: 15, lineHeight: 1.6, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>RBI bola: ₹500 se kam ka UPI? Bank ab SMS nahi karega.</strong>{" "}
              SMS pe chalne wale tracker ₹18 chai, ₹125 snack, ₹420 Swiggy chup-chaap chhod dete hain. Rokda har ₹1 pakadta hai, email alert aur app notification dono se.
            </p>
          </div>
        </div>
      </section>

      </div>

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
              Rokda Bhai bulaa raha hai
            </div>
          </div>
        </div>
      )}

      <footer style={{ marginTop: "auto", borderTop: "1.5px solid var(--border-ink)", color: "var(--ink-muted)", padding: "20px", textAlign: "center", fontSize: 13, fontWeight: 600 }}>
        Ruk. Soch. Rokda Bacha.
      </footer>

    </div>
  );
}
