"use client";

import React from "react";
import { X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";

export function WrappedModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, persona } = useRokda();

  if (!open) return null;

  const spentThisWeek = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
  const weeklyBudget = state.weeklyBudgetInr || 1500;
  const underBudget = spentThisWeek <= weeklyBudget;
  const topHabit = state.habits[0];
  const topBurn = topHabit ? topHabit.amountInr * topHabit.count : 0;

  // Pick a fresh non-repeating line using the current day index + recentRoasts
  const shareLine =
    state.recentRoasts[0] ||
    persona.sampleRoasts[new Date().getDate() % persona.sampleRoasts.length] ||
    persona.sampleRoasts[0];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(15, 23, 20, 0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: "100%", maxWidth: 360, position: "relative", padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close Wrapped"
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--ink-muted)",
          }}
        >
          <X size={20} />
        </button>

        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)" }}>
          Sunday Wrapped
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 16 }}>
          <h3 style={{ fontSize: 22, fontWeight: 800 }}>This Week</h3>
          <span className={`rubber-stamp ${underBudget ? "vasool" : ""}`}>
            {underBudget ? "PAISA VASOOL" : "PAISA BARBAAD"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <MascotAvatar persona={state.personaId} mood={underBudget ? "proud" : "unhinged"} size={82} />
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)" }}>Spent this week</div>
            <div className="rupee" style={{ fontSize: 28, fontWeight: 800, color: underBudget ? "var(--accent-note)" : "var(--accent-sindoor)" }}>
              ₹{spentThisWeek.toLocaleString("en-IN")}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-2)" }}>
              {topHabit ? `Top leak: ${topHabit.label} (₹${topBurn})` : `Budget: ₹${weeklyBudget.toLocaleString("en-IN")}`}
            </div>
          </div>
        </div>

        <div className="card-dark" style={{ marginBottom: 16, fontSize: 14.5, fontWeight: 700, lineHeight: 1.45 }}>
          “{shareLine}”
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 14 }}>
          <span>{state.streakDays}-day streak · Rokda Bhai</span>
          <span>rokda-nu.vercel.app</span>
        </div>

        <a
          className="duo-btn"
          style={{ width: "100%", padding: "11px 14px", fontSize: 13 }}
          target="_blank"
          rel="noopener noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(
            `My Rokda Weekly Wrapped: Spent ₹${spentThisWeek} of ₹${weeklyBudget} (${state.streakDays}-day streak). Rokda Bhai says: "${shareLine}"`
          )}`}
        >
          Share on WhatsApp →
        </a>
      </div>
    </div>
  );
}
