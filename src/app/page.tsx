"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, ArrowRight, BellRing, BookOpen, ScanLine, Trophy, Mic } from "lucide-react";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar } from "@/components/MascotAvatar";
import { PERSONAS, type PersonaId } from "@/lib/personas";

export default function LandingPage() {
  const [activePersona, setActivePersona] = useState<PersonaId>("vasooli");
  const current = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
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
            maxWidth: 1080,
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

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <a href="#features" style={{ color: "var(--ink-2)", textDecoration: "none", fontSize: 13.5, fontWeight: 700, padding: "6px 10px" }}>
              Features
            </a>
            <a href="#personalities" style={{ color: "var(--ink-2)", textDecoration: "none", fontSize: 13.5, fontWeight: 700, padding: "6px 10px" }}>
              10 Languages
            </a>
            <Link href="/app" className="duo-btn" style={{ padding: "8px 14px", fontSize: 12.5 }}>
              Open Web App <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section style={{ maxWidth: 1080, width: "100%", margin: "0 auto", padding: "44px 20px 36px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: 32,
            alignItems: "center",
          }}
        >
          {/* Left: Editorial Product Pitch & Download CTAs */}
          <div>
            <span className="tag" style={{ marginBottom: 14, fontSize: 11.5, padding: "4px 11px" }}>
              Android &amp; Web
            </span>
            <h1 style={{ fontSize: "clamp(34px, 5vw, 52px)", lineHeight: 1.06, fontWeight: 800, letterSpacing: "-0.025em" }}>
              Pause before you tap Pay.
            </h1>
            <p style={{ fontSize: 16.5, color: "var(--ink-2)", lineHeight: 1.65, marginTop: 16, maxWidth: 460 }}>
              Open GPay, Swiggy, or Zepto. <strong>Rokda Bhai</strong> shows up first.
            </p>
            <p style={{ fontSize: 15.5, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 10, maxWidth: 460 }}>
              Catch repeat UPI leaks, split group bills free, and keep what you meant to save.
            </p>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <Link href="/app" className="duo-btn" style={{ padding: "14px 20px", fontSize: 14.5 }}>
                <Download size={16} />
                Get Rokda
              </Link>
              <Link href="/app" className="duo-btn ghost" style={{ padding: "14px 18px", fontSize: 14 }}>
                Try Web App <ArrowRight size={15} />
              </Link>
            </div>

            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 20, fontSize: 12.5, fontWeight: 700, color: "var(--ink-muted)" }}>
              <span>10 Indian languages</span>
              <span>Free bill splits</span>
              <span>Zero setup friction</span>
            </div>
          </div>

          {/* Right: Live Visual Phone Preview + Floating Pre-Spend Popup */}
          <div style={{ position: "relative", maxWidth: 360, margin: "0 auto", width: "100%" }}>
            {/* Floating Pre-Spend Popup Overlapping Top of Phone */}
            <div
              style={{
                background: "#0f1f18",
                color: "#ffffff",
                border: "1.5px solid #10b981",
                borderRadius: 18,
                padding: 14,
                boxShadow: "0 14px 32px rgba(15, 31, 24, 0.22)",
                marginBottom: 14,
              }}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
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
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: "#6ee7b7", letterSpacing: "0.05em" }}>
                    GPAY OPENED · {current.name.toUpperCase()}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14, lineHeight: 1.3, marginTop: 3 }}>
                    “{current.sampleRoasts[0]}”
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <span className="duo-btn" style={{ flex: 1, padding: "7px 8px", fontSize: 11, pointerEvents: "none" }}>
                  {current.backOutLabel}
                </span>
                <span className="duo-btn danger" style={{ padding: "7px 10px", fontSize: 11, pointerEvents: "none" }}>
                  {current.payAnywayLabel}
                </span>
              </div>
            </div>

            {/* Clean Phone Home Screen Card */}
            <div className="card" style={{ borderRadius: 24, padding: 14, background: "var(--bg-canvas)" }}>
              <div className="card-dark" style={{ padding: "11px 13px", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 9.5, color: "#6ee7b7", fontWeight: 800 }}>SPENT THIS MONTH</div>
                    <div className="rupee" style={{ fontSize: 24, fontWeight: 800, color: "#ffffff" }}>₹801</div>
                  </div>
                  <span className="tag" style={{ background: "#064e3b", color: "#6ee7b7", borderColor: "#10b981" }}>🔥 4 Streak</span>
                </div>
              </div>

              <div className="scan-square" style={{ minHeight: 126, padding: 14, marginBottom: 10, pointerEvents: "none" }}>
                <div className="scan-reticle" style={{ width: 44, height: 44, marginBottom: 6 }}>
                  <div className="scan-line" style={{ width: 28 }} />
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, color: "var(--accent-haldi)" }}>SCAN BILL</div>
                <div style={{ fontSize: 11, color: "#d6d3d1" }}>Instant Vasooli split</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div className="card" style={{ background: "#ecfdf5", borderColor: "#a7f3d0", padding: 10, textAlign: "center" }}>
                  <Mic size={16} color="#047857" style={{ margin: "0 auto 2px" }} />
                  <div style={{ fontWeight: 800, fontSize: 12, color: "#065f46" }}>{current.voiceTitle}</div>
                  <div style={{ fontSize: 10, color: "#047857" }}>{current.voiceSub}</div>
                </div>
                <div className="card-khata" style={{ padding: 10, textAlign: "center" }}>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--accent-sindoor)" }}>PENDING VASOOLI</div>
                  <div className="rupee" style={{ fontWeight: 800, fontSize: 17, color: "var(--accent-sindoor)" }}>₹900</div>
                  <div style={{ fontSize: 10, color: "var(--ink-muted)" }}>Rahul &amp; Aman</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 CORE FEATURES */}
      <section id="features" style={{ maxWidth: 1080, width: "100%", margin: "0 auto", padding: "20px 20px 44px" }}>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 18 }}>How it works</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16 }}>
          <div className="card-khata">
            <BellRing size={20} color="#059669" />
            <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 10 }}>Before you pay</h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 6 }}>
              Open GPay, Swiggy, or Amazon. A sharp line lands before the PIN screen. Most times, you close the app.
            </p>
          </div>

          <div className="card-khata">
            <BookOpen size={20} color="#059669" />
            <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 10 }}>Bahi-Khata Ledger</h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 6 }}>
              Those ₹18 tapri trips and midnight orders add up quietly. Rokda tracks them, or logs anything you say in two seconds.
            </p>
          </div>

          <div className="card-khata">
            <ScanLine size={20} color="#059669" />
            <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 10 }}>Vasooli</h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 6 }}>
              Point your camera at a dinner bill. Split it with friends, no daily cap, and nudge them straight on WhatsApp.
            </p>
          </div>

          <div className="card-khata">
            <Trophy size={20} color="#059669" />
            <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 10 }}>Streaks &amp; Wrapped</h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6, marginTop: 6 }}>
              Every app you close builds a streak. On Sunday, see what you saved and where the rest went.
            </p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PERSONALITIES & 10 LANGUAGES STRIP */}
      <section id="personalities" style={{ maxWidth: 1080, width: "100%", margin: "0 auto", padding: "8px 20px 56px" }}>
        <div className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800 }}>Same Rokda Bhai. Ten Indian accents.</h2>
              <p style={{ fontSize: 13.5, color: "var(--ink-2)", marginTop: 4 }}>
                Tap any region to see how Rokda Bhai talks there.
              </p>
            </div>
            <Link href="/app" className="duo-btn" style={{ padding: "10px 16px", fontSize: 12.5 }}>
              Open Rokda <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: 10 }}>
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
                    padding: "9px 11px",
                    borderRadius: 12,
                    border: "2px solid var(--border-ink)",
                    background: active ? "var(--accent-haldi)" : "var(--bg-canvas)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <MascotAvatar persona={p.id} mood="smug" size={40} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)" }}>{p.regionLabel}</div>
                    <div style={{ fontSize: 11, color: "var(--ink-2)" }}>Rokda Bhai</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer style={{ marginTop: "auto", background: "var(--bg-hero)", color: "#a8a29e", padding: "18px 20px", textAlign: "center", fontSize: 12.5, fontWeight: 700 }}>
        Rokda. Save what you meant to.
      </footer>
    </div>
  );
}
