"use client";

import React, { useEffect, useRef, useState } from "react";
import { INDIAN_CITIES, type PersonaId } from "@/lib/personas";
import type { AgeGroup } from "@/lib/sarvam";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";
import { Rupee } from "./Rupee";

function ageToGroup(age: number): AgeGroup {
  if (age <= 22) return "18-22";
  if (age <= 28) return "23-28";
  return "29+";
}

function getAgeReaction(age: number): string {
  if (age <= 20) return "College freshie";
  if (age <= 28) return "Gabru Jawan";
  if (age <= 38) return "Bacche ka baap";
  return "Arey Taauji!";
}

export function OnboardingGate() {
  const { completeOnboarding } = useRokda();
  const [step, setStep] = useState<"swagat" | "shaktiya">("swagat");
  const [ageNum, setAgeNum] = useState<number>(21);
  const [selectedCity, setSelectedCity] = useState<string>("Mumbai");
  const [profession, setProfession] = useState<string>("");
  const [weeklyBudget, setWeeklyBudget] = useState<number>(1500);
  const [perms, setPerms] = useState({
    notifications: true,
    appUsage: true,
    mic: true,
  });

  const wheelRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const resolvedPersona: PersonaId =
    INDIAN_CITIES.find((c) => c.city === selectedCity)?.personaId ?? "vasooli";

  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLButtonElement>(`[data-age="${ageNum}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "instant" as ScrollBehavior, inline: "center", block: "nearest" });
    }
  }, [step]);

  const handleWheelScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const el = wheelRef.current;
      if (!el) return;
      const centerX = el.getBoundingClientRect().left + el.clientWidth / 2;
      let closestAge = ageNum;
      let minDist = Infinity;
      el.querySelectorAll<HTMLButtonElement>("[data-age]").forEach((btn) => {
        const rect = btn.getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - centerX);
        if (dist < minDist) {
          minDist = dist;
          closestAge = Number(btn.dataset.age);
        }
      });
      if (closestAge !== ageNum) setAgeNum(closestAge);
    });
  };

  const handleTogglePerm = async (key: "notifications" | "appUsage" | "mic") => {
    const next = !perms[key];
    setPerms((p) => ({ ...p, [key]: next }));
    if (next && key === "notifications" && typeof window !== "undefined" && "Notification" in window) {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore if browser blocks programmatic prompt
      }
    }
  };

  if (step === "shaktiya") {
    return (
      <div
        style={{
          minHeight: "100dvh",
          padding: "20px 16px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {/* Shaktiya Header — White card with emerald top-rule, Bhai bleeding cleanly */}
        <div className="card-top-rule" style={{ textAlign: "center", padding: "18px 16px 14px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
            <MascotAvatar persona={resolvedPersona} mood="smug" size={112} />
          </div>
          <div className="card-title" style={{ fontSize: 19, marginBottom: 6 }}>
            “Abb Bhai ko chahiye Shaktiya!”
          </div>
          <p style={{ fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.55, maxWidth: 310, margin: "0 auto" }}>
            Ek baar jo tera budget set kar diya,
            <br />
            fir main tere UPI ki bhi nahi sunta.
          </p>
        </div>

        {/* Real Weekly Budget Input */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <label htmlFor="weekly-budget" className="card-title" style={{ fontSize: 13.5 }}>
              Weekly spending limit
            </label>
            <Rupee amount={weeklyBudget} size={17} color="var(--accent-emerald-deep)" />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[1000, 1500, 2500, 4000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setWeeklyBudget(amt)}
                className={`tag ${weeklyBudget === amt ? "green" : ""}`}
                style={{ cursor: "pointer", padding: "6px 12px" }}
              >
                <Rupee amount={amt} size={12.5} color={weeklyBudget === amt ? "#ffffff" : "var(--ink)"} weight={700} />
              </button>
            ))}
          </div>
        </div>

        {/* Clean Permission Rows with Hardware-Style Toggle Switches */}
        <div className="card" style={{ padding: "6px 16px" }}>
          {[
            {
              key: "notifications" as const,
              title: "Notification Access",
              desc: "Reads bank & UPI alerts so your ledger stays updated.",
            },
            {
              key: "appUsage" as const,
              title: "App Open Detection",
              desc: "Shows a nudge when you open GPay, Swiggy, or Zepto.",
            },
            {
              key: "mic" as const,
              title: "Microphone",
              desc: "Only listens when you tap to speak an expense.",
            },
          ].map((item, idx) => {
            const on = perms[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => handleTogglePerm(item.key)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "12px 0",
                  border: "none",
                  borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                  background: "transparent",
                  textAlign: "left",
                  cursor: "pointer",
                  fontFamily: "var(--font-body)",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div className="card-title" style={{ fontSize: 14 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>{item.desc}</div>
                </div>
                <span className={`hw-toggle ${on ? "on" : ""}`} aria-hidden="true">
                  <span className="hw-toggle-knob" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom-Anchored Primary CTA */}
        <div style={{ marginTop: "auto", paddingTop: 12 }}>
          <button
            className="duo-btn"
            style={{ width: "100%", padding: "15px 16px", fontSize: 15 }}
            onClick={() => completeOnboarding(ageToGroup(ageNum), resolvedPersona, profession, weeklyBudget, ageNum)}
          >
            Chalo Shuru Karein →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        padding: "20px 16px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      {/* Rokda Bhai Welcome — Integrated character with Devanagari dialogue + speech-tail SVG */}
      <div className="card-top-rule" style={{ padding: "18px 16px 10px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="devanagari-eyebrow">रोकड़ा भाई</div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink)", letterSpacing: "-0.02em", marginTop: 2 }}>
              Rokda Bhai
            </h1>
            <div
              style={{
                position: "relative",
                marginTop: 10,
                padding: "9px 12px",
                border: "1.5px solid var(--ink)",
                borderRadius: 8,
                background: "#ffffff",
                fontFamily: "var(--font-devanagari)",
                fontSize: 14.5,
                fontWeight: 800,
                color: "var(--ink)",
                lineHeight: 1.35,
              }}
            >
              “आ, मिल। पैसे की बात करते हैं।”
              {/* Speech-tail SVG pointing right toward Mascot's mouth */}
              <svg
                width="14"
                height="16"
                viewBox="0 0 14 16"
                aria-hidden="true"
                style={{ position: "absolute", right: -13, top: "50%", transform: "translateY(-50%)" }}
              >
                <path d="M0 2 L12 8 L0 14 Z" fill="#ffffff" />
                <path d="M0 2 L12 8 L0 14" fill="none" stroke="#0f1714" strokeWidth="1.8" strokeLinejoin="miter" />
              </svg>
            </div>
          </div>
          <div style={{ flexShrink: 0, marginBottom: -10, marginRight: -6 }}>
            <MascotAvatar persona={resolvedPersona} mood="proud" size={118} />
          </div>
        </div>
      </div>

      {/* 1. City Picker Dropdown (Maps directly to your regional accent) */}
      <div className="card">
        <label htmlFor="onboarding-city" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
          Your City
        </label>
        <select
          id="onboarding-city"
          className="input-box"
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          style={{ fontWeight: 700, cursor: "pointer" }}
        >
          {INDIAN_CITIES.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
      </div>

      {/* 2. Tactile Dial / Wheel Age Scroller (Strictly 18+ for India DPDP Act compliance) */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span className="card-title" style={{ fontSize: 13.5 }}>Age (18+)</span>
          <span className="tag" style={{ fontSize: 12, padding: "3px 10px" }}>
            {getAgeReaction(ageNum)}
          </span>
        </div>
        <div className="age-wheel-wrap">
          <div className="age-wheel-pointer" aria-hidden="true" />
          <div
            ref={wheelRef}
            className="age-wheel"
            role="listbox"
            aria-label="Select age"
            onScroll={handleWheelScroll}
            onWheel={(e) => {
              if (wheelRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                wheelRef.current.scrollLeft += e.deltaY;
              }
            }}
          >
            {Array.from({ length: 33 }, (_, i) => i + 18).map((n) => (
              <button
                key={n}
                type="button"
                data-age={n}
                role="option"
                aria-selected={ageNum === n}
                className={`age-chip ${ageNum === n ? "active" : ""}`}
                onClick={(e) => {
                  setAgeNum(n);
                  e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. What do you do? */}
      <div className="card">
        <label htmlFor="onboarding-work" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
          What do you do?
        </label>
        <input
          id="onboarding-work"
          className="input-box"
          maxLength={60}
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder="e.g. CS student, software dev, designer..."
        />
      </div>

      {/* Bottom-Anchored Primary CTA */}
      <div style={{ marginTop: "auto", paddingTop: 12 }}>
        <button
          className="duo-btn"
          style={{ width: "100%", padding: "15px 16px", fontSize: 15 }}
          onClick={() => setStep("shaktiya")}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
