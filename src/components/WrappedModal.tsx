"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";

export function WrappedModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, persona } = useRokda();
  const [barbaad, setBarbaad] = useState(true);

  if (!open) return null;

  const topHabit = state.habits[0];
  const topBurn = topHabit ? topHabit.amountInr * topHabit.count : 540;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(20, 17, 15, 0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card-khata"
        style={{ width: "100%", maxWidth: 360, position: "relative", padding: 18 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close Wrapped"
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--ink)",
          }}
        >
          <X size={20} />
        </button>

        <div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent-sindoor)", letterSpacing: "0.08em" }}>
          ROKDA · WEEKLY BKL WRAPPED
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, marginBottom: 14 }}>
          <h3 style={{ fontSize: 21, fontWeight: 800 }}>Dec Week 4</h3>
          <span className={`rubber-stamp ${barbaad ? "" : "vasool"}`}>
            {barbaad ? "PAISA BARBAAD" : "PAISA VASOOL"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <MascotAvatar persona={state.personaId} mood={barbaad ? "unhinged" : "proud"} size={84} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--ink-muted)" }}>SAVED THIS MONTH</div>
            <div className="rupee" style={{ fontSize: 28, fontWeight: 800, color: "var(--accent-note)" }}>
              ₹{state.savedInr.toLocaleString("en-IN")}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-sindoor)" }}>
              Top Leak: {topHabit ? `${topHabit.label} (₹${topBurn})` : "None yet"}
            </div>
          </div>
        </div>

        <div className="card-dark" style={{ marginBottom: 14, fontSize: 14.5, fontWeight: 700, lineHeight: 1.4 }}>
          “{persona.sampleRoasts[0]}”
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, fontWeight: 800, color: "var(--ink-muted)", marginBottom: 14 }}>
          <span>🔥 {state.streakDays}-DAY STREAK · {persona.name.toUpperCase()}</span>
          <span>rokda.app</span>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button className="duo-btn ghost" style={{ flex: 1, padding: "9px 10px", fontSize: 11.5 }} onClick={() => setBarbaad((b) => !b)}>
            Flip Stamp
          </button>
          <a
            className="duo-btn safe"
            style={{ flex: 1, padding: "9px 10px", fontSize: 11.5 }}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(
              `My Rokda Weekly Wrapped: Saved ₹${state.savedInr} (🔥 ${state.streakDays} streak). ${persona.name} says: "${persona.sampleRoasts[0]}"`
            )}`}
          >
            Share WhatsApp →
          </a>
        </div>
      </div>
    </div>
  );
}
