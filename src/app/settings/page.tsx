"use client";

import React from "react";
import { PERSONAS } from "@/lib/personas";
import { APP_LANGUAGES, type AppLang } from "@/lib/i18n";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "@/components/MascotAvatar";

const ALL_APPS = ["GPay", "PhonePe", "Paytm", "Swiggy", "Zomato", "Zepto", "Blinkit"];

export default function SettingsPage() {
  const {
    state,
    t,
    setPersonaId,
    setAgeGroup,
    setProfession,
    toggleWatchedApp,
    setNudgesPaused,
    setAppLang,
    wipeAllData,
  } = useRokda();

  return (
    <>
      {/* App Language (switches entire app UI) */}
      <section className="card">
        <label htmlFor="app-language" style={{ display: "block", fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
          {t.language}
        </label>
        <select
          id="app-language"
          className="input-box"
          value={state.appLang}
          onChange={(e) => setAppLang(e.target.value as AppLang)}
          style={{ fontWeight: 700, cursor: "pointer" }}
        >
          {APP_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </section>

      {/* Watched Apps */}
      <section className="card">
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>{t.watchedApps}</div>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {ALL_APPS.map((app) => {
            const active = state.watchedApps.includes(app);
            return (
              <button
                key={app}
                onClick={() => toggleWatchedApp(app)}
                className={`tag ${active ? "green" : ""}`}
                style={{
                  cursor: "pointer",
                  padding: "6px 11px",
                  background: active ? "var(--accent-note)" : "var(--bg-canvas)",
                  color: active ? "#fff" : "var(--ink)",
                }}
              >
                {active ? "✓ " : "+ "}
                {app}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personality */}
      <section className="card">
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>{t.personality}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {PERSONAS.map((p) => {
            const active = state.personaId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPersonaId(p.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 9px",
                  borderRadius: 12,
                  border: "2px solid var(--border-ink)",
                  background: active ? "var(--accent-haldi)" : "var(--bg-canvas)",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <MascotAvatar persona={p.id} mood="smug" size={36} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--ink)" }}>{p.name}</div>
                  <div style={{ fontSize: 10.5, color: "var(--ink-2)" }}>{p.regionLabel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* What do you do? */}
      <section className="card">
        <label htmlFor="settings-work" style={{ display: "block", fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
          What do you do?
        </label>
        <input
          id="settings-work"
          className="input-box"
          maxLength={60}
          value={state.profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder="e.g. CS student, software dev, designer..."
        />
      </section>

      {/* Age */}
      <section className="card">
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>{t.age}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {(["18-22", "23-28", "29+"] as const).map((age) => (
            <button
              key={age}
              onClick={() => setAgeGroup(age)}
              className={`duo-btn ${state.ageGroup === age ? "" : "ghost"}`}
              style={{ padding: "8px 6px", fontSize: 12 }}
            >
              {age}
            </button>
          ))}
        </div>
      </section>

      {/* Spend Alerts + Clear Data */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button"
          onClick={() => setNudgesPaused(!state.nudgesPaused)}
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 12px",
            borderRadius: 11,
            border: "2px solid var(--border-ink)",
            background: "var(--bg-canvas)",
            cursor: "pointer",
            fontFamily: "var(--font-display)",
            fontSize: 13,
            fontWeight: 800,
            color: "var(--ink)",
          }}
        >
          <span>{t.spendAlerts}</span>
          <span className={`tag ${state.nudgesPaused ? "red" : "green"}`}>
            {state.nudgesPaused ? "OFF" : "ON"}
          </span>
        </button>

        <button className="duo-btn danger" style={{ width: "100%", fontSize: 12 }} onClick={wipeAllData}>
          {t.clearData}
        </button>
      </section>
    </>
  );
}
