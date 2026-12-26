"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mic, Flame, X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { WrappedModal } from "@/components/WrappedModal";
import { MascotAvatar, getBudgetMood } from "@/components/MascotAvatar";
import { Rupee } from "@/components/Rupee";
import { getStreakFlameState } from "@/lib/streak";

const DEMO_CYCLE: ("gpay" | "swiggy" | "amazon" | "postspend")[] = ["gpay", "swiggy", "amazon", "postspend"];
const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export default function MobileHomePage() {
  const { state, persona, t, triggerLivePopup, dismissDailyBanner } = useRokda();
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
  const overBudget = spentThisWeek > weeklyBudget;
  const filledTicks = Math.min(7, Math.ceil((spentThisWeek / Math.max(1, weeklyBudget)) * 7));
  const liveMood = getBudgetMood(spentThisWeek, weeklyBudget);
  const flame = getStreakFlameState(state.transactions, weeklyBudget);

  // Real ledger math: sum of THIS week's transactions that match a repeat-UPI habit in BKL (always <= spentThisWeek)
  const habitUpiSet = new Set(state.habits.map((h) => h.upiId.toLowerCase()));
  const repeatLeaksTxs = state.transactions.filter((tx) => habitUpiSet.has(tx.upiId.toLowerCase()));
  const repeatLeaksThisWeekInr = repeatLeaksTxs.reduce((sum, tx) => sum + tx.amountInr, 0);

  // Daily ₹-cap breach banner (todaySpend > weeklyBudget / 7), dismissable per day
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyCap = weeklyBudget / 7;
  const showDailyBreachBanner =
    flame.todaySpendInr > dailyCap && state.dailyBannerDismissedDay !== todayIso;

  const handleCycleDemo = () => {
    const mode = DEMO_CYCLE[demoIdx % DEMO_CYCLE.length];
    setDemoIdx((i) => i + 1);
    triggerLivePopup(mode);
  };

  return (
    <>
      {/* P0: Slim Thermal-Paper Daily ₹-Cap Breach Banner (Dismissable, 24h) */}
      {showDailyBreachBanner && (
        <div className="thermal-banner step-in" role="status">
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, flexWrap: "wrap" }}>
            <span>{t.dailyCapBreached}</span>
            <Rupee amount={budgetLeft} size={12.5} color="var(--accent-sindoor)" />
            <span style={{ color: "var(--ink-muted)" }}>{t.leftThisWeek}</span>
          </div>
          <button
            type="button"
            onClick={dismissDailyBanner}
            aria-label="Dismiss daily limit banner"
            style={{ background: "none", border: "none", color: "var(--ink-muted)", cursor: "pointer", padding: 2 }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <article className="khata-sheet">
        <section className="khata-row" style={{ position: "relative" }}>
          {overBudget && (
            <div style={{ position: "absolute", top: 0, right: 96, zIndex: 3 }}>
              <span className="rubber-stamp">PAISA BARBAAD</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="devanagari-eyebrow">इस हफ्ते का खर्च</div>
              <div className="khata-eyebrow" style={{ marginTop: 1 }}>Spent this week</div>
              <div style={{ marginTop: 4 }}>
                <Rupee
                  amount={spentThisWeek}
                  leak={budgetUsedPct >= 80}
                  size={34}
                  color={overBudget ? "var(--accent-sindoor)" : "var(--ink)"}
                />
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-2)", marginTop: 4, display: "flex", alignItems: "baseline", gap: 4, flexWrap: "wrap" }}>
                <Rupee amount={budgetLeft} size={12.5} weight={700} color="var(--accent-emerald-deep)" />
                <span>left of</span>
                <Rupee amount={weeklyBudget} size={12.5} weight={700} color="var(--ink-2)" />
                <span style={{ color: "var(--ink-muted)" }}>&nbsp;resets Sunday</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
              <div
                className={`streak-flame ${flame.decayed ? "decayed" : ""}`}
                title={flame.decayed ? t.streakDecayedHint : `${state.streakDays}${t.streakUnit}`}
                aria-label={
                  flame.decayed
                    ? `${state.streakDays}${t.streakUnit} (${t.streakDecayedHint})`
                    : `${state.streakDays}${t.streakUnit}`
                }
              >
                <Flame size={14} className="streak-flame-icon" aria-hidden="true" />
                <span>
                  {state.streakDays}
                  {t.streakUnit}
                </span>
              </div>
              <div style={{ marginBottom: -8, marginRight: -6 }}>
                <MascotAvatar persona={state.personaId} mood={liveMood} size={76} />
              </div>
            </div>
          </div>
          <div className="weekly-ticks" aria-label={`Weekly budget usage: ${budgetUsedPct}%`}>
            {WEEK_DAYS.map((day, idx) => {
              const isFilled = idx < filledTicks;
              const tone = !isFilled
                ? ""
                : budgetUsedPct >= 80
                  ? "over"
                  : budgetUsedPct >= 50
                    ? "warn"
                    : "filled";
              return (
                <div key={`${day}_${idx}`} className="weekly-tick">
                  <div className={`weekly-tick-bar ${tone}`} />
                  <span className="weekly-tick-label">{day}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="khata-row">
          <Link
            href="/bkl"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 10,
              textDecoration: "none",
              color: "var(--ink)",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div className="devanagari-eyebrow">{t.couldHaveSavedDeva}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-muted)", marginTop: 1 }}>
                {repeatLeaksTxs.length} repeat spends inside this week&apos;s ₹{spentThisWeek.toLocaleString("en-IN")}
              </div>
            </div>
            <Rupee amount={repeatLeaksThisWeekInr} leak={repeatLeaksThisWeekInr > 0} size={22} color="var(--accent-emerald-deep)" />
          </Link>
        </section>

        <section className="khata-row">
          <Link
            href="/vasooli?scan=1"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              textDecoration: "none",
              color: "var(--ink)",
            }}
          >
            <div className="scan-reticle" style={{ margin: 0, flexShrink: 0, width: 42, height: 42 }}>
              <div className="scan-line" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="card-title" style={{ fontSize: 16 }}>{t.scanBill}</div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>{t.instantSplit}</div>
            </div>
            <span className="khata-cta">Scan</span>
          </Link>
        </section>

        <section className="khata-row">
          <div className="khata-split">
            <Link
              href="/bkl?voice=1"
              style={{
                textDecoration: "none",
                color: "var(--ink)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                minWidth: 0,
              }}
            >
              <Mic size={18} color="var(--accent-emerald)" style={{ flexShrink: 0 }} aria-hidden />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="card-title" style={{ fontSize: 14, lineHeight: 1.15 }}>{persona.voiceTitle}</div>
                <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {persona.voiceSub}
                </div>
              </div>
            </Link>
            <Link
              href="/vasooli"
              style={{
                textDecoration: "none",
                color: "var(--ink)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 2,
                minWidth: 0,
              }}
            >
              <div className="khata-eyebrow" style={{ marginBottom: 0 }}>Vasooli</div>
              <Rupee
                amount={pendingTotal}
                leak={pendingTotal > 0}
                size={20}
                color={pendingTotal > 0 ? "var(--accent-sindoor)" : "var(--ink)"}
              />
              <div style={{ fontSize: 11, color: "var(--ink-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {pendingNames}
              </div>
            </Link>
          </div>
        </section>

        <section className="khata-row">
          <button
            type="button"
            onClick={() => setWrappedOpen(true)}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 10,
              background: "none",
              border: "none",
              cursor: "pointer",
              textAlign: "left",
              color: "var(--ink)",
              width: "100%",
              padding: 0,
            }}
          >
            <div>
              <div className="card-title" style={{ fontSize: 13.5 }}>Sunday Wrapped</div>
              <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 1 }}>
                Weekly thermal receipt ready.
              </div>
            </div>
            <span className="khata-cta">Print</span>
          </button>
        </section>

        <section className="khata-row">
          <button
            type="button"
            onClick={handleCycleDemo}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              background: "none",
              border: "none",
              cursor: "pointer",
              textAlign: "left",
              color: "var(--ink)",
              width: "100%",
              padding: 0,
            }}
          >
            <div>
              <div className="card-title" style={{ fontSize: 13.5 }}>Preview Rokda Bhai</div>
              <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 1 }}>
                Cycle through GPay, Swiggy, Amazon, post-spend.
              </div>
            </div>
            <span className="khata-cta sindoor">Play</span>
          </button>
        </section>
      </article>

      <WrappedModal open={wrappedOpen} onClose={() => setWrappedOpen(false)} />
    </>
  );
}
