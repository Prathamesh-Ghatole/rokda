"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bell, Smartphone, Mic, Check } from "lucide-react";
import { INDIAN_CITIES } from "@/lib/personas";
import type { AgeGroup } from "@/lib/sarvam";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";

function ageToGroup(age: number): AgeGroup {
  if (age <= 22) return "18-22";
  if (age <= 28) return "23-28";
  return "29+";
}

function getAgeReaction(age: number): string {
  if (age <= 20) return "Baccha hai re tu";
  if (age <= 28) return "Gabru Jawan";
  if (age <= 38) return "Bacche ka baap";
  return "Arey Taauji!";
}

export function OnboardingGate() {
  const { completeOnboarding } = useRokda();
  const [step, setStep] = useState<"swagat" | "shaktiya">("swagat");
  const [ageNum, setAgeNum] = useState<number>(21);
  const wheelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLButtonElement>(`[data-age="${ageNum}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "instant" as ScrollBehavior, inline: "center", block: "nearest" });
    }
  }, [step]);

  const handleWheelScroll = () => {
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
  };
  const [selectedCity, setSelectedCity] = useState<string>("Mumbai");
  const [profession, setProfession] = useState<string>("");
  const [perms, setPerms] = useState({
    notifications: true,
    appUsage: true,
    mic: true,
  });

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
        {/* Shaktiya Hero — Mascot Center → Speech Bubble Bottom */}
        <div className="card-dark" style={{ textAlign: "center", padding: "20px 16px" }}>
          <div
            style={{
              width: 132,
              height: 132,
              margin: "0 auto 14px",
              borderRadius: "50%",
              background: "var(--bg-canvas)",
              border: "3px solid var(--accent-haldi)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <MascotAvatar persona="sabka_bhai" mood="smug" size={122} />
          </div>

          <div
            style={{
              display: "inline-block",
              background: "var(--accent-haldi)",
              color: "var(--ink)",
              padding: "9px 15px",
              borderRadius: 12,
              border: "2.5px solid var(--border-ink)",
              fontWeight: 800,
              fontSize: 15.5,
              marginBottom: 12,
            }}
          >
            “Abb Bhai ko chahiye Shaktiya!”
          </div>

          <p style={{ fontSize: 13.5, color: "#e7e5e4", lineHeight: 1.55, maxWidth: 310, margin: "0 auto" }}>
            Ek baar jo tera budget set kar diya,
            <br />
            fir main tere UPI ki bhi nahi sunta.
          </p>
        </div>

        {/* 3 Clean Permission Toggles */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            {
              key: "notifications" as const,
              icon: Bell,
              title: "Notification Access",
              desc: "Catches bank UPI alerts so your BKL updates on its own.",
            },
            {
              key: "appUsage" as const,
              icon: Smartphone,
              title: "App Open Detection",
              desc: "Pops up right when you open GPay, Swiggy, or Zepto.",
            },
            {
              key: "mic" as const,
              icon: Mic,
              title: "Microphone",
              desc: "Only listens when you tap to speak an expense.",
            },
          ].map((item) => {
            const Icon = item.icon;
            const on = perms[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setPerms((p) => ({ ...p, [item.key]: !p[item.key] }))}
                className="card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  textAlign: "left",
                  cursor: "pointer",
                  background: on ? "var(--bg-card)" : "var(--bg-canvas)",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    background: on ? "var(--accent-haldi)" : "#e7e5e4",
                    border: "2px solid var(--border-ink)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} color="#1a1310" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "var(--ink)" }}>{item.title}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-2)", marginTop: 2 }}>{item.desc}</div>
                </div>
                <span className={`tag ${on ? "green" : ""}`} style={{ flexShrink: 0 }}>
                  {on ? (
                    <>
                      <Check size={11} /> Allowed
                    </>
                  ) : (
                    "Allow"
                  )}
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
            onClick={() => completeOnboarding(ageToGroup(ageNum), "vasooli", profession)}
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
      {/* Exclusive Sabka Bhai Welcome — Nameplate Top → Mascot Center → Speech Bubble Bottom */}
      <div className="card-dark" style={{ textAlign: "center", padding: "18px 16px 20px" }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: "var(--accent-haldi)",
            marginBottom: 4,
          }}
        >
          MAIN HOON
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.04em",
            color: "#ffffff",
            marginBottom: 14,
          }}
        >
          SABKA BHAI
        </div>

        <div
          style={{
            width: 146,
            height: 146,
            margin: "0 auto 16px",
            borderRadius: "50%",
            background: "var(--bg-canvas)",
            border: "3px solid var(--accent-haldi)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <MascotAvatar persona="sabka_bhai" mood="swagat" size={136} />
        </div>

        <div
          style={{
            display: "inline-block",
            background: "var(--accent-haldi)",
            color: "var(--ink)",
            padding: "9px 16px",
            borderRadius: 12,
            border: "2.5px solid var(--border-ink)",
            fontWeight: 800,
            fontSize: 16,
          }}
        >
          “Swagat toh karo humara!”
        </div>
      </div>

      {/* 1. City Picker Dropdown FIRST (so Age reactions match your city!) */}
      <div className="card">
        <label htmlFor="onboarding-city" style={{ display: "block", fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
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

      {/* 2. Tactile Dial / Wheel Age Scroller with City-Native Reaction */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 12.5, fontWeight: 800 }}>Age</span>
          <span className="tag" style={{ fontSize: 11.5, padding: "3px 10px" }}>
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
            {Array.from({ length: 35 }, (_, i) => i + 16).map((n) => (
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

      {/* 3. What do you do? (1-line relatable content signal) */}
      <div className="card">
        <label htmlFor="onboarding-work" style={{ display: "block", fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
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
