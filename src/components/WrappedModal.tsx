"use client";

import React from "react";
import { X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";
import { Rupee } from "./Rupee";

function PerforatedEdge({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="100%"
      height="10"
      viewBox="0 0 340 10"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ display: "block", transform: flip ? "scaleY(-1)" : undefined }}
    >
      <path
        d="M0 10 L10 0 L20 10 L30 0 L40 10 L50 0 L60 10 L70 0 L80 10 L90 0 L100 10 L110 0 L120 10 L130 0 L140 10 L150 0 L160 10 L170 0 L180 10 L190 0 L200 10 L210 0 L220 10 L230 0 L240 10 L250 0 L260 10 L270 0 L280 10 L290 0 L300 10 L310 0 L320 10 L330 0 L340 10 Z"
        fill="#ffffff"
      />
    </svg>
  );
}

export function WrappedModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, persona } = useRokda();

  if (!open) return null;

  const spentThisWeek = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
  const weeklyBudget = state.weeklyBudgetInr || 1500;
  const underBudget = spentThisWeek <= weeklyBudget;
  const topHabit = state.habits[0];
  const topBurn = topHabit ? topHabit.amountInr * topHabit.count : 0;

  const shareLine =
    state.recentRoasts[0] ||
    persona.sampleRoasts[new Date().getDate() % persona.sampleRoasts.length] ||
    persona.sampleRoasts[0];

  const todayDevanagari = new Date().toLocaleDateString("hi-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(15, 23, 20, 0.84)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        overflowY: "auto",
      }}
      onClick={onClose}
    >
      {/* Full-bleed vertical 9:16 Thermal-Printer Receipt Roll */}
      <div
        className="step-in"
        style={{
          width: "100%",
          maxWidth: 340,
          position: "relative",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <PerforatedEdge />

        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px 20px",
            minHeight: 540,
            display: "flex",
            flexDirection: "column",
            fontFamily: "var(--font-mono)",
            color: "var(--ink)",
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close Wrapped"
            style={{
              position: "absolute",
              top: 18,
              right: 14,
              background: "#ffffff",
              border: "1.5px solid var(--border-ink)",
              borderRadius: 4,
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--ink)",
            }}
          >
            <X size={15} />
          </button>

          {/* Thermal Receipt Header in Devanagari */}
          <div style={{ textAlign: "center", borderBottom: "1.5px dashed var(--ink)", paddingBottom: 12 }}>
            <div style={{ fontFamily: "var(--font-devanagari)", fontSize: 15, fontWeight: 800, color: "var(--accent-emerald-deep)" }}>
              रोकड़ा बही-खाता · साप्ताहिक रसीद
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, marginTop: 2, letterSpacing: "-0.02em" }}>
              SUNDAY WRAPPED
            </h3>
            <div style={{ fontFamily: "var(--font-devanagari)", fontSize: 11.5, color: "var(--ink-muted)", marginTop: 3 }}>
              {todayDevanagari}
            </div>
          </div>

          {/* Itemized Dot-Matrix Rows */}
          <div style={{ padding: "14px 0", borderBottom: "1.5px dashed var(--border-ink)", display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>WEEKLY LIMIT</span>
              <Rupee amount={weeklyBudget} size={13} weight={700} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>SPENT THIS WEEK</span>
              <Rupee
                amount={spentThisWeek}
                leak={!underBudget}
                size={13}
                weight={800}
                color={underBudget ? "var(--accent-emerald-deep)" : "var(--accent-sindoor)"}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>IMPULSES SKIPPED</span>
              <span style={{ fontWeight: 800 }}>{state.skippedCount ?? 9}×</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>ACTIVE STREAK</span>
              <span style={{ fontWeight: 800 }}>{state.streakDays} DAYS</span>
            </div>
            {topHabit && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--accent-sindoor)" }}>
                <span>TOP LEAK: {topHabit.label.toUpperCase()}</span>
                <Rupee amount={topBurn} leak size={13} weight={800} color="var(--accent-sindoor)" />
              </div>
            )}
            {state.callsFired > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink)" }}>
                <span>GHAR SE SANDESH</span>
                <span style={{ fontWeight: 800 }}>
                  {state.callsFired} call · {state.callsAccepted} pick up ki
                </span>
              </div>
            )}
            {state.callsIgnored > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--accent-sindoor)" }}>
                <span>PAPA KI CALL IGNORE KI</span>
                <span style={{ fontWeight: 800 }}>{state.callsIgnored}×</span>
              </div>
            )}
          </div>

          {/* Total Spend Hero Block */}
          <div style={{ padding: "14px 0", borderBottom: "1.5px dashed var(--ink)", textAlign: "center" }}>
            <div style={{ fontSize: 10.5, letterSpacing: "0.1em", color: "var(--ink-muted)" }}>TOTAL KHARCHA</div>
            <div style={{ marginTop: 4 }}>
              <Rupee
                amount={spentThisWeek}
                size={36}
                color={underBudget ? "var(--accent-emerald-deep)" : "var(--accent-sindoor)"}
              />
            </div>
            <div style={{ marginTop: 10 }}>
              <span className={`rubber-stamp ${underBudget ? "vasool" : ""}`}>
                {underBudget ? "PAISA VASOOL" : "PAISA BARBAAD"}
              </span>
            </div>
          </div>

          {/* Bhai's Verdict Quote */}
          <div
            style={{
              margin: "14px 0",
              padding: "10px 12px",
              borderLeft: "3px solid var(--accent-emerald)",
              borderTop: "1px solid var(--border-ink)",
              borderBottom: "1px solid var(--border-ink)",
              fontFamily: "var(--font-body)",
              fontSize: 13.5,
              fontWeight: 700,
              lineHeight: 1.45,
            }}
          >
            “{shareLine}”
          </div>

          {/* Shopkeeper's Stamp — Rokda Bhai Face + Tear-Off Footer */}
          <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, paddingTop: 6 }}>
            <div style={{ opacity: 0.92 }}>
              <MascotAvatar persona={state.personaId} mood={underBudget ? "proud" : "unhinged"} size={66} />
            </div>
            <div style={{ textAlign: "right", flex: 1 }}>
              <div style={{ fontFamily: "var(--font-devanagari)", fontSize: 13, fontWeight: 800, color: "var(--ink)" }}>
                धन्यवाद। फिर आना।
              </div>
              <div style={{ fontSize: 10.5, color: "var(--ink-muted)", marginTop: 2 }}>
                DHANYAVAAD · PHIR AANA
              </div>
              <div style={{ fontSize: 10, color: "var(--ink-muted)", marginTop: 2 }}>
                rokda-nu.vercel.app
              </div>
            </div>
          </div>

          <a
            className="duo-btn"
            style={{ width: "100%", marginTop: 14, padding: "11px 14px", fontSize: 12.5, fontFamily: "var(--font-body)" }}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(
              `Spent ₹${spentThisWeek} of ₹${weeklyBudget} this week (${state.streakDays}-day streak). Rokda Bhai: "${shareLine}"`
            )}`}
          >
            Share Receipt on WhatsApp →
          </a>
        </div>

        <PerforatedEdge flip />
      </div>
    </div>
  );
}
