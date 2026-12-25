"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mic } from "lucide-react";
import { useRokda } from "@/lib/store";
import { WrappedModal } from "@/components/WrappedModal";

const DEMO_CYCLE: ("gpay" | "swiggy" | "amazon" | "postspend")[] = ["gpay", "swiggy", "amazon", "postspend"];

export default function MobileHomePage() {
  const { state, persona, t, triggerLivePopup } = useRokda();
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [demoIdx, setDemoIdx] = useState(0);

  const pendingFriends = state.splits.flatMap((s) => s.friends.filter((f) => !f.paid));
  const pendingTotal = pendingFriends.reduce((sum, f) => sum + f.shareInr, 0);
  const pendingNames =
    pendingFriends.length > 0
      ? pendingFriends
          .slice(0, 2)
          .map((f) => f.name)
          .join(" & ")
      : "All settled";

  const spentThisWeek = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
  const weeklyBudget = state.weeklyBudgetInr || 1500;
  const budgetLeft = Math.max(0, weeklyBudget - spentThisWeek);
  const budgetUsedPct = Math.min(100, Math.round((spentThisWeek / weeklyBudget) * 100));

  const handleCycleDemo = () => {
    const mode = DEMO_CYCLE[demoIdx % DEMO_CYCLE.length];
    setDemoIdx((i) => i + 1);
    triggerLivePopup(mode);
  };

  return (
    <>
      {/* Weekly Budget Hero (Resets every Sunday alongside Wrapped) */}
      <section className="card-dark" style={{ padding: "16px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 12, color: "#a7f3d0", fontWeight: 700 }}>Spent this week</div>
            <div className="rupee" style={{ fontSize: 32, fontWeight: 800, color: "#ffffff", marginTop: 2 }}>
              ₹{spentThisWeek.toLocaleString("en-IN")}
            </div>
            <div style={{ fontSize: 12.5, color: "#d1fae5", marginTop: 3 }}>
              ₹{budgetLeft.toLocaleString("en-IN")} left of ₹{weeklyBudget.toLocaleString("en-IN")} · resets Sunday
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
            <span className="tag" style={{ background: "#064e3b", color: "#6ee7b7", borderColor: "#10b981" }}>
              {state.streakDays}-day streak
            </span>
            <span style={{ fontSize: 12, color: "#d1fae5", fontWeight: 600 }}>
              {state.skippedCount ?? 9} skipped
            </span>
          </div>
        </div>
        <div style={{ height: 6, background: "#1b362a", borderRadius: 99, marginTop: 14, overflow: "hidden" }}>
          <div
            style={{
              width: `${budgetUsedPct}%`,
              height: "100%",
              background: budgetUsedPct > 80 ? "#dc2626" : "#34d399",
            }}
          />
        </div>
      </section>

      {/* Big Square PhonePe-Style Scan Bill Hero */}
      <Link href="/vasooli?scan=1" className="scan-square">
        <div className="scan-reticle">
          <div className="scan-line" />
        </div>
        <div style={{ fontWeight: 800, fontSize: 19, color: "#ffffff" }}>
          {t.scanBill}
        </div>
        <div style={{ fontSize: 13, color: "#d1fae5", marginTop: 4 }}>{t.instantSplit}</div>
      </Link>

      {/* Asymmetric Action Row (1.2fr Voice + 1fr Pending Vasooli) */}
      <section style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 10 }}>
        <Link
          href="/bkl?voice=1"
          className="card"
          style={{
            background: "#ecfdf5",
            borderColor: "#a7f3d0",
            textAlign: "left",
            textDecoration: "none",
            color: "#065f46",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <Mic size={19} color="#059669" />
          <div style={{ fontWeight: 800, fontSize: 15 }}>{persona.voiceTitle}</div>
          <div style={{ fontSize: 12, color: "#047857" }}>{persona.voiceSub}</div>
        </Link>

        <Link
          href="/vasooli"
          className="card"
          style={{
            textAlign: "left",
            textDecoration: "none",
            color: "var(--ink)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)" }}>Vasooli</div>
          <div className="rupee" style={{ fontWeight: 800, fontSize: 22, color: "var(--accent-sindoor)" }}>
            ₹{pendingTotal.toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{pendingNames}</div>
        </Link>
      </section>

      {/* Sunday Wrapped + Single Clean Judge Popup Preview */}
      <section className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800 }}>Sunday Wrapped</div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
            Your weekly spend summary is ready.
          </div>
        </div>
        <button className="duo-btn ghost" style={{ padding: "8px 12px", fontSize: 12 }} onClick={() => setWrappedOpen(true)}>
          View
        </button>
      </section>

      <button
        type="button"
        className="duo-btn ghost"
        style={{ width: "100%", padding: "11px 14px", fontSize: 13 }}
        onClick={handleCycleDemo}
      >
        Try a live popup (Judge preview) →
      </button>

      <WrappedModal open={wrappedOpen} onClose={() => setWrappedOpen(false)} />
    </>
  );
}
