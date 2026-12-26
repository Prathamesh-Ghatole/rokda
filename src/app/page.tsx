"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, ArrowRight, Mic, X } from "lucide-react";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar, type MascotMood } from "@/components/MascotAvatar";
import { Rupee } from "@/components/Rupee";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { getGharWaliDaysLeft, isGharWaliAwazWindowOpen } from "@/lib/ghar-wali-lines";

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
];

export default function LandingPage() {
  const [activePersona, setActivePersona] = useState<PersonaId>("vasooli");
  const [roastIdx, setRoastIdx] = useState(0);
  const [demoMood, setDemoMood] = useState<MascotMood>("suspicious");
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null);
  const [ribbonDismissed, setRibbonDismissed] = useState(false);

  const betaOpen = isGharWaliAwazWindowOpen();
  const betaDaysLeft = getGharWaliDaysLeft();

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
              <span>Mummy aur Papa ab bula sakte hain · {betaDaysLeft} din baaki →</span>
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
          <div>
            <h2 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>Same Rokda Bhai. Ten Indian accents.</h2>
            <p style={{ fontSize: 14.5, color: "var(--ink-2)", marginTop: 4 }}>
              Tap any region below and watch Rokda Bhai switch his accent live.
            </p>
          </div>
          <Link href="/app" className="duo-btn" style={{ padding: "10px 16px", fontSize: 13 }}>
            Open Rokda <ArrowRight size={14} />
          </Link>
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

      {/* RBI <= ₹500 SMS Note — Bottom strip right above footer */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "0 20px 44px" }}>
        <div
          style={{
            borderTop: "2px solid var(--ink)",
            paddingTop: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 740 }}>
            <div className="devanagari-eyebrow" style={{ marginBottom: 4 }}>क्यों ज़रूरी है</div>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>Banks stopped sending SMS alerts for UPI spends under ₹500.</strong>{" "}
              SMS-only trackers miss ₹18 tapri, ₹125 snacks, and ₹420 food orders. Rokda catches every ₹1+ spend via mandatory bank email alerts and app notifications.
            </p>
          </div>
          <Link href="/app" className="duo-btn" style={{ padding: "10px 16px", fontSize: 13 }}>
            Try it now <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <footer style={{ marginTop: "auto", borderTop: "1.5px solid var(--border-ink)", color: "var(--ink-muted)", padding: "20px", textAlign: "center", fontSize: 13, fontWeight: 600 }}>
        Rokda. Save what you meant to.
      </footer>
    </div>
  );
}
