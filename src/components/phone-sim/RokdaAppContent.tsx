"use client";

import React, { useState } from "react";
import { Mic, Flame, X, Home, BookOpen, IndianRupee, Sprout, User } from "lucide-react";
import { useRokda } from "@/lib/store";
import { WrappedModal } from "@/components/WrappedModal";
import { MascotAvatar, getBudgetMood } from "@/components/MascotAvatar";
import { Rupee } from "@/components/Rupee";
import { getStreakFlameState } from "@/lib/streak";
import { useVoiceCapture, VoiceCaptureProvider } from "@/components/VoiceCapture";
import BklPage from "@/app/bkl/page";
import VasooliPage from "@/app/vasooli/page";
import NiveshPage from "@/app/nivesh/page";
import SettingsPage from "@/app/settings/page";

type InnerRoute = "home" | "bkl" | "vasooli" | "nivesh" | "settings";

const DEMO_CYCLE: ("gpay" | "swiggy" | "amazon" | "postspend")[] = [
  "gpay",
  "swiggy",
  "amazon",
  "postspend",
];
const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEK_DAY_FULL = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getTodayIdxMondayFirst(now: Date = new Date()): number {
  return (now.getDay() + 6) % 7;
}

// Tightens the layout of full-page components (Bkl/Vasooli/Settings) when
// rendered inside the narrow phone screen. Overrides .page-body style class
// bleed-through so the content uses the full phone width instead of eating
// the red-margin rule designed for the standalone 440px app shell.
function PhoneRouteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        padding: "6px 6px",
        maxWidth: "100%",
        width: "100%",
        overflowX: "hidden",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        .phone-route-frame-wrapper {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          box-sizing: border-box;
          /* Scale down fonts so standalone-app typography fits the phone screen */
          font-size: 13px;
          line-height: 1.35;
        }
        .phone-route-frame-wrapper h1 { font-size: 18px !important; line-height: 1.15; }
        .phone-route-frame-wrapper h2 { font-size: 15px !important; line-height: 1.2; }
        .phone-route-frame-wrapper h3,
        .phone-route-frame-wrapper .card-title { font-size: 13px !important; }
        .phone-route-frame-wrapper p,
        .phone-route-frame-wrapper span,
        .phone-route-frame-wrapper li,
        .phone-route-frame-wrapper label { font-size: inherit; }
        .phone-route-frame-wrapper button {
          font-size: 12px !important;
          padding: 7px 10px !important;
        }
        .phone-route-frame-wrapper .duo-btn {
          padding: 9px 12px !important;
          font-size: 12.5px !important;
        }
        .phone-route-frame-wrapper input,
        .phone-route-frame-wrapper textarea,
        .phone-route-frame-wrapper .input-box {
          font-size: 12.5px !important;
          padding: 7px 10px !important;
        }
        .phone-route-frame-wrapper * {
          max-width: 100%;
          box-sizing: border-box;
        }
        .phone-route-frame-wrapper :where(.page-body, .app-shell, .bottom-nav, .topbar) {
          all: unset;
          display: block;
          width: 100%;
          max-width: 100%;
        }
        .phone-route-frame-wrapper .page-body {
          padding: 4px !important;
          background: transparent !important;
          display: flex !important;
          flex-direction: column;
          gap: 10px;
        }
        /* Fallback: give every direct section / card child a bottom margin so
           pages that don't wrap content in .page-body still breathe. */
        .phone-route-frame-wrapper > div > section,
        .phone-route-frame-wrapper > div > .card,
        .phone-route-frame-wrapper > div > .card-khata,
        .phone-route-frame-wrapper > div > .card-top-rule,
        .phone-route-frame-wrapper > div > .card-red-rule,
        .phone-route-frame-wrapper section,
        .phone-route-frame-wrapper .card,
        .phone-route-frame-wrapper .card-khata,
        .phone-route-frame-wrapper .card-top-rule,
        .phone-route-frame-wrapper .card-red-rule {
          margin-bottom: 10px;
        }
        .phone-route-frame-wrapper section:last-child,
        .phone-route-frame-wrapper .card:last-child {
          margin-bottom: 0;
        }
        .phone-route-frame-wrapper .card,
        .phone-route-frame-wrapper .card-khata,
        .phone-route-frame-wrapper .card-top-rule,
        .phone-route-frame-wrapper .card-red-rule {
          margin-left: 0 !important;
          margin-right: 0 !important;
          max-width: 100% !important;
          overflow: hidden;
        }
        /* Buttons / inputs can be absurdly wide inline — clamp them too */
        .phone-route-frame-wrapper button,
        .phone-route-frame-wrapper input,
        .phone-route-frame-wrapper select,
        .phone-route-frame-wrapper textarea,
        .phone-route-frame-wrapper a {
          max-width: 100%;
        }
      `}</style>
      <div className="phone-route-frame-wrapper">{children}</div>
    </div>
  );
}

export function HomeTab() {
  const { state, persona, t, triggerLivePopup, dismissDailyBanner } = useRokda();
  const { openVoice } = useVoiceCapture();
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [demoIdx, setDemoIdx] = useState(0);

  const pendingFriends = state.splits.flatMap((s) =>
    s.friends.filter((f) => !f.paid),
  );
  const pendingTotal = pendingFriends.reduce((sum, f) => sum + f.shareInr, 0);
  const pendingNames =
    pendingFriends.length > 0
      ? pendingFriends
          .slice(0, 2)
          .map((f) => f.name)
          .join(" & ")
      : "All settled";

  const spentThisWeek = state.transactions.reduce(
    (sum, tx) => sum + tx.amountInr,
    0,
  );
  const weeklyBudget = state.weeklyBudgetInr || 1500;
  const budgetLeft = Math.max(0, weeklyBudget - spentThisWeek);
  const budgetUsedPct = Math.min(
    100,
    Math.round((spentThisWeek / weeklyBudget) * 100),
  );
  const overBudget = spentThisWeek > weeklyBudget;
  const todayIdx = getTodayIdxMondayFirst();
  const filledTicks = Math.min(7, todayIdx + 1);
  const liveMood = getBudgetMood(spentThisWeek, weeklyBudget);
  const flame = getStreakFlameState(state.transactions, weeklyBudget);

  const habitUpiSet = new Set(
    state.habits.map((h) => h.upiId.toLowerCase()),
  );
  const repeatLeaksTxs = state.transactions.filter((tx) =>
    habitUpiSet.has(tx.upiId.toLowerCase()),
  );
  const repeatLeaksThisWeekInr = repeatLeaksTxs.reduce(
    (sum, tx) => sum + tx.amountInr,
    0,
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyCap = weeklyBudget / 7;
  const showDailyBreachBanner =
    flame.todaySpendInr > dailyCap &&
    state.dailyBannerDismissedDay !== todayIso;

  const handleCycleDemo = () => {
    const mode = DEMO_CYCLE[demoIdx % DEMO_CYCLE.length];
    setDemoIdx((i) => i + 1);
    triggerLivePopup(mode);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        padding: "12px 10px 14px",
      }}
    >
      {showDailyBreachBanner && (
        <div className="thermal-banner step-in" role="status">
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 5,
              flexWrap: "wrap",
            }}
          >
            <span>{t.dailyCapBreached}</span>
            <Rupee
              amount={budgetLeft}
              size={12.5}
              color="var(--accent-sindoor)"
            />
            <span style={{ color: "var(--ink-muted)" }}>{t.leftThisWeek}</span>
          </div>
          <button
            type="button"
            onClick={dismissDailyBanner}
            aria-label="Dismiss daily limit banner"
            style={{
              background: "none",
              border: "none",
              color: "var(--ink-muted)",
              cursor: "pointer",
              padding: 2,
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <section
        className="card-top-rule"
        style={{ padding: "14px 16px 14px", position: "relative" }}
      >
        {overBudget && (
          <div style={{ position: "absolute", top: 14, right: 92, zIndex: 3 }}>
            <span className="rubber-stamp">PAISA BARBAAD</span>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 8,
          }}
        >
          <div style={{ flex: 1 }}>
            <div className="devanagari-eyebrow">इस हफ्ते का खर्च</div>
            <div
              className="card-title"
              style={{
                fontSize: 13,
                color: "var(--ink-muted)",
                marginTop: 1,
              }}
            >
              Spent this week
            </div>
            <div style={{ marginTop: 4 }}>
              <Rupee
                amount={spentThisWeek}
                leak={budgetUsedPct >= 80}
                size={34}
                color={overBudget ? "var(--accent-sindoor)" : "var(--ink)"}
              />
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--ink-2)",
                marginTop: 4,
                display: "flex",
                alignItems: "baseline",
                gap: 4,
                flexWrap: "wrap",
              }}
            >
              <Rupee
                amount={budgetLeft}
                size={12.5}
                weight={700}
                color="var(--accent-emerald-deep)"
              />
              <span>left of</span>
              <Rupee
                amount={weeklyBudget}
                size={12.5}
                weight={700}
                color="var(--ink-2)"
              />
              <span>· resets Sunday</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 4,
              flexShrink: 0,
            }}
          >
            <div
              className={`streak-flame ${flame.decayed ? "decayed" : ""}`}
              title={
                flame.decayed
                  ? t.streakDecayedHint
                  : `${state.streakDays}${t.streakUnit}`
              }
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
              <MascotAvatar
                persona={state.personaId}
                mood={liveMood}
                size={76}
              />
            </div>
          </div>
        </div>

        <div
          className="weekly-ticks"
          aria-label={`Weekly budget usage: ${budgetUsedPct}%`}
        >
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
              <div
                key={`${day}_${idx}`}
                className="weekly-tick"
                title={WEEK_DAY_FULL[idx]}
                aria-label={WEEK_DAY_FULL[idx]}
              >
                <div className={`weekly-tick-bar ${tone}`} />
                <span className="weekly-tick-label">{day}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div
        className="card-khata"
        style={{
          padding: "11px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          color: "var(--ink)",
        }}
      >
        <div>
          <div className="devanagari-eyebrow">{t.couldHaveSavedDeva}</div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--ink-muted)",
              marginTop: 1,
            }}
          >
            {repeatLeaksTxs.length} repeat spends inside this week&apos;s ₹
            {spentThisWeek.toLocaleString("en-IN")}
          </div>
        </div>
        <Rupee
          amount={repeatLeaksThisWeekInr}
          leak={repeatLeaksThisWeekInr > 0}
          size={22}
          color="var(--accent-emerald-deep)"
        />
      </div>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={openVoice}
          className="card-khata"
          style={{
            textAlign: "left",
            color: "var(--ink)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 4,
            cursor: "pointer",
            font: "inherit",
          }}
        >
          <Mic size={19} color="var(--accent-emerald)" />
          <div className="card-title" style={{ fontSize: 15 }}>
            {persona.voiceTitle}
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
            {persona.voiceSub}
          </div>
        </button>

        <div
          className="card-red-rule"
          style={{
            textAlign: "left",
            color: "var(--ink)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <div
            className="card-title"
            style={{ fontSize: 12.5, color: "var(--ink-muted)" }}
          >
            Vasooli
          </div>
          <Rupee
            amount={pendingTotal}
            leak={pendingTotal > 0}
            size={22}
            color="var(--accent-sindoor)"
          />
          <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
            {pendingNames}
          </div>
        </div>
      </section>

      <section
        className="card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
        }}
      >
        <div>
          <div className="card-title" style={{ fontSize: 14.5 }}>
            Sunday Wrapped
          </div>
          <div
            style={{
              fontSize: 12,
              color: "var(--ink-muted)",
              marginTop: 2,
            }}
          >
            Sunday ka parchi tayaar hai.
          </div>
        </div>
        <button
          className="duo-btn ghost"
          style={{ padding: "8px 12px", fontSize: 12 }}
          onClick={() => setWrappedOpen(true)}
        >
          Chhap de
        </button>
      </section>

      <WrappedModal open={wrappedOpen} onClose={() => setWrappedOpen(false)} />
    </div>
  );
}

function InnerNav({
  route,
  onChange,
}: {
  route: InnerRoute;
  onChange: (r: InnerRoute) => void;
}) {
  const items: { id: InnerRoute; label: string; Icon: React.ElementType }[] = [
    { id: "home", label: "Home", Icon: Home },
    { id: "bkl", label: "BKL", Icon: BookOpen },
    { id: "vasooli", label: "Vasooli", Icon: IndianRupee },
    { id: "nivesh", label: "Nivesh", Icon: Sprout },
  ];
  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        background: "var(--ink)",
        borderTop: "3px solid var(--accent-emerald)",
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        zIndex: 12,
      }}
    >
      {items.map((it) => {
        const active = route === it.id;
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => onChange(it.id)}
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              padding: "6px 2px 7px",
              fontFamily: "var(--font-mono)",
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: active ? "#ffffff" : "rgba(255,255,255,0.55)",
              background: active ? "rgba(5,150,105,0.14)" : "transparent",
              border: "none",
              borderTop: `2px solid ${active ? "var(--accent-emerald)" : "transparent"}`,
              marginTop: -1.5,
              cursor: "pointer",
            }}
          >
            <it.Icon size={14} strokeWidth={active ? 2.6 : 2} />
            <span>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const INNER_NAV_HEIGHT = 44;

function RokdaAppContentInner() {
  const { state } = useRokda();
  const [route, setRoute] = useState<InnerRoute>("home");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "var(--bg-canvas, #f5efe1)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Mini topbar inside phone */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          background: "var(--ink)",
          color: "#ffffff",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: 14,
            letterSpacing: "-0.01em",
          }}
        >
          <span
            style={{
              width: 20,
              height: 20,
              background: "var(--accent-emerald)",
              color: "#ffffff",
              borderRadius: 4,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            ₹
          </span>
          Rokda
        </div>
        <button
          type="button"
          aria-label="Profile and settings"
          onClick={() => setRoute("settings")}
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: state.userAvatarUrl
              ? "transparent"
              : "var(--accent-emerald)",
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            border: route === "settings"
              ? "2px solid var(--accent-emerald)"
              : "1.5px solid #ffffff",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 12,
            padding: 0,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          {state.signedIn && state.userAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={state.userAvatarUrl}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              referrerPolicy="no-referrer"
            />
          ) : state.signedIn && state.userName ? (
            state.userName.trim().charAt(0).toUpperCase()
          ) : (
            <User size={14} />
          )}
        </button>
      </div>

      {/* Scrollable content (hidden scrollbar — phone feel) */}
      <div
        className="sim-noscroll"
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          paddingBottom: INNER_NAV_HEIGHT,
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {route === "home" && <HomeTab />}
        {route === "bkl" && <PhoneRouteFrame><BklPage /></PhoneRouteFrame>}
        {route === "vasooli" && <PhoneRouteFrame><VasooliPage /></PhoneRouteFrame>}
        {route === "nivesh" && <PhoneRouteFrame><NiveshPage /></PhoneRouteFrame>}
        {route === "settings" && <PhoneRouteFrame><SettingsPage /></PhoneRouteFrame>}
      </div>

      <InnerNav route={route} onChange={setRoute} />
    </div>
  );
}

export default function RokdaAppContent() {
  return (
    <VoiceCaptureProvider>
      <RokdaAppContentInner />
    </VoiceCaptureProvider>
  );
}
