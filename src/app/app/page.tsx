"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mic, Sparkles } from "lucide-react";
import { useRokda } from "@/lib/store";
import { WrappedModal } from "@/components/WrappedModal";

export default function MobileHomePage() {
  const { state, persona, t, triggerLivePopup } = useRokda();
  const [wrappedOpen, setWrappedOpen] = useState(false);

  const pendingFriends = state.splits.flatMap((s) => s.friends.filter((f) => !f.paid));
  const pendingTotal = pendingFriends.reduce((sum, f) => sum + f.shareInr, 0);
  const pendingNames =
    pendingFriends.length > 0
      ? pendingFriends
          .slice(0, 2)
          .map((f) => f.name)
          .join(" & ")
      : "All settled";

  const goalPct = Math.min(100, Math.round((state.savedInr / Math.max(1, state.goalTargetInr)) * 100));

  return (
    <>
      <section className="card-dark" style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 10.5, color: "var(--accent-haldi)", fontWeight: 800, letterSpacing: "0.06em" }}>
              {t.savedThisMonth}
            </div>
            <div className="rupee" style={{ fontSize: 30, fontWeight: 800, color: "#4ade80", marginTop: 2 }}>
              ₹{state.savedInr.toLocaleString("en-IN")}
            </div>
          </div>
          <span className="tag red" style={{ fontSize: 12.5, padding: "6px 11px" }}>
            🔥 {state.streakDays} Streak
          </span>
        </div>
      </section>

      <Link href="/vasooli?scan=1" className="scan-square">
        <div className="scan-reticle">
          <div className="scan-line" />
        </div>
        <div style={{ fontWeight: 800, fontSize: 19, color: "var(--accent-haldi)", letterSpacing: "0.04em" }}>
          {t.scanBill}
        </div>
        <div style={{ fontSize: 12.5, color: "#d6d3d1", marginTop: 4 }}>{t.instantSplit}</div>
      </Link>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Link
          href="/bkl?voice=1"
          className="card"
          style={{
            background: "#ecfdf5",
            borderColor: "#a7f3d0",
            textAlign: "center",
            textDecoration: "none",
            color: "#065f46",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <Mic size={20} color="#059669" />
          <div style={{ fontWeight: 800, fontSize: 14 }}>{persona.voiceTitle}</div>
          <div style={{ fontSize: 11.5, color: "#047857" }}>{persona.voiceSub}</div>
        </Link>

        <Link
          href="/vasooli"
          className="card-khata"
          style={{
            textAlign: "center",
            textDecoration: "none",
            color: "var(--ink)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 800, color: "var(--accent-sindoor)", letterSpacing: "0.04em" }}>
            {t.pendingVasooli}
          </div>
          <div className="rupee" style={{ fontWeight: 800, fontSize: 21, color: "var(--accent-sindoor)" }}>
            ₹{pendingTotal.toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>{pendingNames}</div>
        </Link>
      </section>

      <section className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 800 }}>
            {state.goalName} · {goalPct}%
          </div>
          <div
            style={{
              width: 170,
              height: 8,
              background: "#e7e5e4",
              border: "1.5px solid var(--border-ink)",
              borderRadius: 99,
              marginTop: 6,
              overflow: "hidden",
            }}
          >
            <div style={{ width: `${goalPct}%`, height: "100%", background: "var(--accent-note)" }} />
          </div>
        </div>
        <button className="tag" style={{ cursor: "pointer", padding: "6px 10px" }} onClick={() => setWrappedOpen(true)}>
          Wrapped Ready
        </button>
      </section>

      <section className="card" style={{ padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, color: "var(--ink-muted)", marginBottom: 8 }}>
          <Sparkles size={13} />
          PREVIEW NUDGES ({persona.name.toUpperCase()})
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button className="duo-btn" style={{ padding: "8px 8px", fontSize: 11 }} onClick={() => triggerLivePopup("gpay")}>
            Open GPay
          </button>
          <button className="duo-btn danger" style={{ padding: "8px 8px", fontSize: 11 }} onClick={() => triggerLivePopup("swiggy")}>
            Open Swiggy
          </button>
          <button className="duo-btn safe" style={{ padding: "8px 8px", fontSize: 11 }} onClick={() => triggerLivePopup("amazon")}>
            Open Amazon
          </button>
          <button className="duo-btn ghost" style={{ padding: "8px 8px", fontSize: 11 }} onClick={() => triggerLivePopup("postspend")}>
            Post-Spend Chips
          </button>
        </div>
      </section>

      <WrappedModal open={wrappedOpen} onClose={() => setWrappedOpen(false)} />
    </>
  );
}
