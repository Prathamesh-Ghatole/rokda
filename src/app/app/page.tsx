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

  const spentThisMonth = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
  const budgetLeft = Math.max(0, (state.monthlyBudgetInr || 5000) - spentThisMonth);
  const budgetUsedPct = Math.min(100, Math.round((spentThisMonth / Math.max(1, state.monthlyBudgetInr || 5000)) * 100));
  const goalPct = Math.max(0, 100 - budgetUsedPct);

  return (
    <>
      <section className="card-dark" style={{ padding: "15px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 10.5, color: "#6ee7b7", fontWeight: 800, letterSpacing: "0.06em" }}>
              SPENT THIS MONTH
            </div>
            <div className="rupee" style={{ fontSize: 30, fontWeight: 800, color: "#ffffff", marginTop: 2 }}>
              ₹{spentThisMonth.toLocaleString("en-IN")}
            </div>
            <div style={{ fontSize: 12, color: "#a7f3d0", marginTop: 2 }}>
              ₹{budgetLeft.toLocaleString("en-IN")} left of ₹{(state.monthlyBudgetInr || 5000).toLocaleString("en-IN")} budget
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
            <span className="tag" style={{ fontSize: 12, padding: "5px 10px", background: "#064e3b", color: "#6ee7b7", borderColor: "#10b981" }}>
              🔥 {state.streakDays} Streak
            </span>
            <span style={{ fontSize: 11.5, color: "#d1fae5", fontWeight: 700 }}>
              {state.skippedCount ?? 9} impulses skipped
            </span>
          </div>
        </div>
        <div style={{ height: 6, background: "#1b362a", borderRadius: 99, marginTop: 12, overflow: "hidden" }}>
          <div style={{ width: `${budgetUsedPct}%`, height: "100%", background: budgetUsedPct > 80 ? "#ef4444" : "#34d399" }} />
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
