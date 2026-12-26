"use client";

import React from "react";
import Link from "next/link";
import { MascotAvatar } from "@/components/MascotAvatar";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: "var(--bg-canvas)",
      }}
    >
      <div
        className="card-receipt"
        style={{
          width: "100%",
          maxWidth: 340,
          textAlign: "center",
          borderTop: "3px solid var(--accent-sindoor)",
          padding: "24px 20px",
          fontFamily: "var(--font-mono)",
        }}
      >
        <div className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
          कुछ गड़बड़ हो गई
        </div>
        <div style={{ fontSize: 34, fontWeight: 800, marginTop: 4, color: "var(--ink)" }}>500</div>
        <div style={{ display: "flex", justifyContent: "center", margin: "12px 0" }}>
          <MascotAvatar mood="unhinged" size={92} />
        </div>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.55, marginBottom: 16 }}>
          Printer jam ho gaya lagta hai. Ek baar retry kar ya Bahi-Khata par wapas jaa.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button type="button" onClick={reset} className="duo-btn" style={{ width: "100%" }}>
            Retry
          </button>
          <Link href="/bkl" className="duo-btn ghost" style={{ width: "100%" }}>
            Back to Bahi-Khata →
          </Link>
        </div>
      </div>
    </div>
  );
}
