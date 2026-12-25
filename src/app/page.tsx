"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, ArrowRight, Mic } from "lucide-react";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar } from "@/components/MascotAvatar";
import { PERSONAS, type PersonaId } from "@/lib/personas";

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
    desc: "Rolling weekly limits reset every Sunday with your Wrapped card, so one bad weekend never ruins the whole month.",
  },
];

export default function LandingPage() {
  const [activePersona, setActivePersona] = useState<PersonaId>("vasooli");
  const current = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#ffffff" }}>
      {/* Clean Crisp White Website Navbar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(10px)",
          color: "var(--ink)",
          borderBottom: "1px solid var(--border-ink)",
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

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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

      {/* HERO SECTION — Single Sharp Promise + Live Contextual Preview */}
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

          {/* Right: Live Visual Phone Preview + Floating Pre-Spend Popup */}
          <div style={{ position: "relative", maxWidth: 360, margin: "0 auto", width: "100%" }}>
            <div
              style={{
                background: "#0f1f18",
                color: "#ffffff",
                border: "1.5px solid #10b981",
                borderRadius: 18,
                padding: 14,
                boxShadow: "0 14px 30px rgba(15, 31, 24, 0.18)",
                marginBottom: 14,
              }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: "50%",
                    background: "#ecfdf5",
                    border: "2px solid #34d399",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <MascotAvatar persona={activePersona} mood="suspicious" size={50} />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7" }}>
                    GPay opened · {current.regionLabel}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.35, marginTop: 3 }}>
                    “{current.sampleRoasts[0]}”
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <span className="duo-btn" style={{ flex: 1, padding: "8px 10px", fontSize: 12, pointerEvents: "none" }}>
                  {current.backOutLabel}
                </span>
                <span className="duo-btn danger" style={{ padding: "8px 12px", fontSize: 12, pointerEvents: "none" }}>
                  {current.payAnywayLabel}
                </span>
              </div>
            </div>

            <div className="card" style={{ borderRadius: 24, padding: 14, background: "var(--bg-canvas)" }}>
              <div className="card-dark" style={{ padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 12, color: "#a7f3d0", fontWeight: 600 }}>Spent this week</div>
                    <div className="rupee" style={{ fontSize: 26, fontWeight: 800, color: "#ffffff" }}>₹801</div>
                  </div>
                  <span className="tag" style={{ background: "#064e3b", color: "#6ee7b7", borderColor: "#10b981" }}>
                    4-day streak
                  </span>
                </div>
              </div>

              <div className="scan-square" style={{ minHeight: 122, padding: 14, marginBottom: 10, pointerEvents: "none" }}>
                <div className="scan-reticle" style={{ width: 42, height: 42, marginBottom: 6 }}>
                  <div className="scan-line" style={{ width: 26 }} />
                </div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>Scan Bill</div>
                <div style={{ fontSize: 12, color: "#d1fae5" }}>Split a bill</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: 8 }}>
                <div className="card" style={{ background: "#ecfdf5", borderColor: "#a7f3d0", padding: 11, textAlign: "center" }}>
                  <Mic size={16} color="#047857" style={{ margin: "0 auto 3px" }} />
                  <div style={{ fontWeight: 800, fontSize: 13, color: "#065f46" }}>{current.voiceTitle}</div>
                  <div style={{ fontSize: 12, color: "#047857" }}>{current.voiceSub}</div>
                </div>
                <div className="card" style={{ padding: 11, textAlign: "center" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)" }}>Vasooli</div>
                  <div className="rupee" style={{ fontWeight: 800, fontSize: 18, color: "var(--accent-sindoor)", marginTop: 2 }}>₹900</div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>2 pending</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RBI <= ₹500 SMS CLIFF BAND — Light Emerald Tint (Zero jarring black bar) */}
      <section style={{ background: "#ecfdf5", borderTop: "1px solid #a7f3d0", borderBottom: "1px solid #a7f3d0", color: "var(--ink)", padding: "22px 20px" }}>
        <div
          style={{
            maxWidth: 1040,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <p style={{ fontSize: 15, lineHeight: 1.55, maxWidth: 740, color: "#065f46" }}>
            <strong style={{ color: "#0f1714" }}>Banks stopped sending SMS alerts for UPI spends under ₹500.</strong>{" "}
            SMS-only expense trackers are now blind to ₹18 tapri, ₹125 snacks, and ₹420 food orders. Rokda catches every ₹1+ spend via mandatory bank email alerts and app notifications.
          </p>
          <Link href="/app" className="duo-btn" style={{ padding: "10px 16px", fontSize: 13 }}>
            Try it now <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* BHAI KI KAHANI — Canonical Origin Story */}
      <section style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "48px 20px 12px" }}>
        <div
          className="card"
          style={{
            padding: "28px 30px",
            borderLeft: "4px solid var(--accent-sindoor)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 28,
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent-sindoor)", marginBottom: 8 }}>
              Bhai ki Kahani · Mumbai, 2019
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

      {/* SINGLE VERTICAL EDITORIAL LEDGER (Replaces generic 4-card SaaS grid) */}
      <section id="ledger" style={{ maxWidth: 1040, width: "100%", margin: "0 auto", padding: "52px 20px" }}>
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
              <span className="rupee" style={{ fontSize: 14, fontWeight: 800, color: "var(--accent-note)" }}>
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
              Tap any region to preview how he talks in the popup above.
            </p>
          </div>
          <Link href="/app" className="duo-btn" style={{ padding: "10px 16px", fontSize: 13 }}>
            Open Rokda <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
          {PERSONAS.map((p) => {
            const active = p.id === activePersona;
            return (
              <button
                key={p.id}
                onClick={() => setActivePersona(p.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: active ? "2px solid var(--accent-note)" : "1px solid var(--border-ink)",
                  background: active ? "#ecfdf5" : "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <MascotAvatar persona={p.id} mood="smug" size={40} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: "var(--ink)" }}>{p.regionLabel}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Rokda Bhai</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <footer style={{ marginTop: "auto", borderTop: "1px solid var(--border-ink)", color: "var(--ink-muted)", padding: "20px", textAlign: "center", fontSize: 13, fontWeight: 600 }}>
        Rokda. Save what you meant to.
      </footer>
    </div>
  );
}
