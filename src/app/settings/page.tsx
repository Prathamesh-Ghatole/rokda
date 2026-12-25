"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { User, Share2, LogOut } from "lucide-react";
import { PERSONAS } from "@/lib/personas";
import { APP_LANGUAGES, type AppLang } from "@/lib/i18n";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "@/components/MascotAvatar";

const ALL_APPS = ["GPay", "PhonePe", "Paytm", "Swiggy", "Zomato", "Zepto", "Blinkit", "Amazon", "Flipkart", "Myntra"];

function GoogleGIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.89c2.28-2.1 3.53-5.19 3.53-8.87Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.89-3c-1.08.72-2.45 1.15-4.04 1.15-3.11 0-5.75-2.1-6.69-4.92H1.3v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.31 14.32A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.59.38-2.32V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.59l4.01 3.09c.94-2.82 3.58-4.93 6.69-4.93Z" />
    </svg>
  );
}

function ProfileSettingsContent() {
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("oauth_error");

  const {
    state,
    t,
    setPersonaId,
    setAgeGroup,
    setProfession,
    toggleWatchedApp,
    setNudgesPaused,
    setVoiceRoastsEnabled,
    setAppLang,
    signInUser,
    signOutUser,
    wipeAllData,
  } = useRokda();

  const [nameInput, setNameInput] = useState(state.userName);
  const [emailInput, setEmailInput] = useState(state.userEmail);
  const [authMsg, setAuthMsg] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);

  const handleManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !emailInput.trim()) return;
    await signInUser(nameInput.trim(), emailInput.trim());
    setAuthMsg("Profile saved.");
    setTimeout(() => setAuthMsg(""), 4000);
  };

  const handleCopyInvite = () => {
    const url = `${window.location.origin}/join?ref=${encodeURIComponent(state.userHandle)}`;
    navigator.clipboard?.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <>
      {/* User Profile & Google Sign-In */}
      <section className="card-dark">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: "var(--accent-haldi)",
              color: "var(--ink)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              fontSize: 18,
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            {state.signedIn && state.userAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={state.userAvatarUrl}
                alt={state.userName}
                referrerPolicy="no-referrer"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : state.signedIn ? (
              state.userName.charAt(0).toUpperCase()
            ) : (
              <User size={20} />
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15.5, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {state.userName}
            </div>
            <div style={{ fontSize: 12, color: "#d6d3d1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {state.userEmail} · @{state.userHandle}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="tag"
            style={{ cursor: "pointer", padding: "6px 10px" }}
          >
            <Share2 size={12} /> {copiedInvite ? "Copied!" : "Invite"}
          </button>
        </div>

        {state.signedIn ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#4ade80", fontWeight: 700 }}>Signed in</span>
            <button
              type="button"
              onClick={signOutUser}
              className="tag"
              style={{ cursor: "pointer", padding: "6px 10px", background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)" }}
            >
              <LogOut size={12} /> Sign out
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <a
              href="/api/auth/google?next=/settings"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                width: "100%",
                padding: "11px 14px",
                borderRadius: 11,
                background: "#ffffff",
                color: "#0f1f18",
                fontWeight: 800,
                fontSize: 13.5,
                textDecoration: "none",
                border: "1px solid #d1d5db",
              }}
            >
              <GoogleGIcon /> Continue with Google
            </a>

            {oauthError && (
              <div style={{ fontSize: 12, color: "#fca5a5", fontWeight: 600 }}>
                Google Sign-In is almost ready. You can save your profile below for now.
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "2px 0" }}>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.16)" }} />
              <span style={{ fontSize: 11, color: "#a7f3d0", fontWeight: 600 }}>or quick profile</span>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.16)" }} />
            </div>

            <form onSubmit={handleManualSave} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <input
                className="input-box"
                placeholder="Your name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
              />
              <input
                className="input-box"
                type="email"
                placeholder="Email address"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <button type="submit" className="duo-btn" style={{ width: "100%", padding: "10px 12px", fontSize: 13 }}>
                Save Profile
              </button>
            </form>
          </div>
        )}
        {authMsg && <div style={{ fontSize: 12, color: "#4ade80", marginTop: 8, fontWeight: 700 }}>{authMsg}</div>}
      </section>

      {/* App Language */}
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

      {/* Watched Apps (UPI, Food, Quick-Commerce, Shopping) */}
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
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--ink)" }}>{p.regionLabel}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-2)" }}>Rokda Bhai</div>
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

      {/* About Rokda Bhai — Canonical Origin */}
      <section className="card" style={{ borderLeft: "4px solid var(--accent-sindoor)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <MascotAvatar persona={state.personaId} mood="suspicious" size={44} />
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: "var(--ink)" }}>About Rokda Bhai</div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Mumbai, 2019</div>
          </div>
        </div>
        <p style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.65 }}>
          Mumbai, 2019. Bhai bhi aise hi tha. ₹18 wali tapri, 12 baje ki Zepto, Swiggy pe weekend ₹800.
        </p>
        <p style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.65, marginTop: 8 }}>
          Ek din Siddhivinayak ke saamne card decline ho gaya. Prasad ka ₹51 bhi nahi tha. Mummy ne poocha &ldquo;paisa kidhar udaaya?&rdquo;. Jawab nahi tha.
        </p>
        <p style={{ fontSize: 13, color: "var(--ink)", fontWeight: 700, lineHeight: 1.65, marginTop: 8 }}>
          Us raat Bhai ne pehli baar bahi-khata kholi. Jo ₹12,000 me seekha, tujhe free me bata raha hai.
        </p>
      </section>

      {/* Spend Alerts + Voice Roasts + Clear Data */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button"
          onClick={() => setVoiceRoastsEnabled(!state.voiceRoastsEnabled)}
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
          <span>Voice Roasts</span>
          <span className={`tag ${state.voiceRoastsEnabled ? "green" : "red"}`}>
            {state.voiceRoastsEnabled ? "ON" : "OFF"}
          </span>
        </button>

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

export default function ProfileSettingsPage() {
  return (
    <Suspense fallback={null}>
      <ProfileSettingsContent />
    </Suspense>
  );
}
