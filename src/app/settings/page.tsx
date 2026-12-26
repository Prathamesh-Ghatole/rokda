"use client";

import React, { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { User, Share2, LogOut, PhoneCall, Mic, Square, Upload, Trash2 } from "lucide-react";
import { PERSONAS } from "@/lib/personas";
import { APP_LANGUAGES, type AppLang } from "@/lib/i18n";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "@/components/MascotAvatar";
import {
  getGharWaliDaysLeft,
  isGharWaliAwazWindowOpen,
  type GharWaliCaller,
} from "@/lib/ghar-wali-lines";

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
    setWeeklyBudgetInr,
    toggleWatchedApp,
    setNudgesPaused,
    setVoiceRoastsEnabled,
    setGharWaliEnabled,
    setGharWaliProfile,
    saveCustomParentVoice,
    clearCustomParentVoice,
    triggerTestGharWaliCall,
    setAppLang,
    signInUser,
    signOutUser,
    seedDemoData,
    wipeAllData,
  } = useRokda();

  const [nameInput, setNameInput] = useState(state.userName);
  const [emailInput, setEmailInput] = useState(state.userEmail);
  const [budgetDraft, setBudgetDraft] = useState(String(state.weeklyBudgetInr || 1500));
  const [authMsg, setAuthMsg] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [demoToolsVisible, setDemoToolsVisible] = useState(false);
  const [demoSeededMsg, setDemoSeededMsg] = useState(false);
  const [trainCaller, setTrainCaller] = useState<GharWaliCaller>("mummy");
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [recordingParent, setRecordingParent] = useState(false);
  const [cloningStatus, setCloningStatus] = useState("");
  const parentMediaRef = useRef<MediaRecorder | null>(null);
  const parentChunksRef = useRef<Blob[]>([]);
  const parentFileRef = useRef<HTMLInputElement | null>(null);
  const longPressRef = useRef<number | null>(null);

  const betaOpen = isGharWaliAwazWindowOpen();
  const betaDaysLeft = getGharWaliDaysLeft();

  const uploadVoiceSample = async (blob: Blob, filename: string) => {
    setCloningStatus(`Training ${trainCaller === "mummy" ? "Mummy" : "Papa"}'s voice on Sarvam...`);
    try {
      const form = new FormData();
      form.append("file", blob, filename);
      form.append("caller", trainCaller);
      form.append("name", `rokda-${trainCaller}-${state.userHandle}`);
      form.append("language", "hi-IN");
      const res = await fetch("/api/voice-clone", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data?.voiceId) {
        saveCustomParentVoice(trainCaller, String(data.voiceId));
        setCloningStatus(`${trainCaller === "mummy" ? "Mummy" : "Papa"} voice trained! Tap Test call above.`);
      } else {
        setCloningStatus(data?.error || "Voice training failed. Try a clearer 10s clip.");
      }
    } catch {
      setCloningStatus("Offline or network error while training voice.");
    }
  };

  const toggleRecordParentVoice = async () => {
    if (recordingParent && parentMediaRef.current) {
      parentMediaRef.current.stop();
      setRecordingParent(false);
      return;
    }
    if (!voiceConsent) {
      setCloningStatus("Please confirm permission checkbox first.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      parentChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) parentChunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(parentChunksRef.current, { type: "audio/webm" });
        await uploadVoiceSample(blob, `${trainCaller}-clip.webm`);
      };
      mr.start();
      parentMediaRef.current = mr;
      setRecordingParent(true);
      setCloningStatus("Recording 10-15s clip... tap Stop when done.");
    } catch {
      setCloningStatus("Mic permission blocked in browser.");
    }
  };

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
      {/* Bilingual Tab Header — खाता सेटिंग्स + Profile & Settings */}
      <div style={{ padding: "2px 2px 0" }}>
        <div className="devanagari-eyebrow">खाता सेटिंग्स</div>
        <h1 style={{ fontSize: 23, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
          Profile &amp; Settings
        </h1>
      </div>

      {/* User Profile & Google Sign-In — Crisp white card + emerald top-rule */}
      <section className="card-top-rule">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 8,
              background: "var(--accent-emerald)",
              color: "#ffffff",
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
            <div className="card-title" style={{ fontSize: 15.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {state.userName}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--ink-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {state.userEmail}
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--accent-emerald-deep)", marginTop: 1 }}>
              @{state.userHandle}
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
            <span style={{ fontSize: 12, color: "var(--accent-emerald-deep)", fontWeight: 700 }}>Signed in</span>
            <button
              type="button"
              onClick={signOutUser}
              className="tag"
              style={{ cursor: "pointer", padding: "6px 10px" }}
            >
              <LogOut size={12} /> Sign out
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <a
              href="/api/auth/google?next=/settings"
              className="duo-btn ghost"
              style={{ width: "100%", padding: "11px 14px", fontSize: 13.5 }}
            >
              <GoogleGIcon /> Continue with Google
            </a>

            {oauthError && (
              <div style={{ fontSize: 12, color: "var(--accent-sindoor)", fontWeight: 600 }}>
                Google Sign-In is almost ready. You can save your profile below for now.
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "2px 0" }}>
              <div style={{ flex: 1, height: 1, background: "var(--border-ink)" }} />
              <span style={{ fontSize: 11, color: "var(--ink-muted)", fontWeight: 700 }}>or quick profile</span>
              <div style={{ flex: 1, height: 1, background: "var(--border-ink)" }} />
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
        {authMsg && <div style={{ fontSize: 12, color: "var(--accent-emerald-deep)", marginTop: 8, fontWeight: 700 }}>{authMsg}</div>}
      </section>

      {/* App Language */}
      <section className="card">
        <label htmlFor="app-language" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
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
        <div className="card-title" style={{ fontSize: 13.5, marginBottom: 8 }}>{t.watchedApps}</div>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {ALL_APPS.map((app) => {
            const active = state.watchedApps.includes(app);
            return (
              <button
                key={app}
                onClick={() => toggleWatchedApp(app)}
                className={`tag ${active ? "green" : ""}`}
                style={{ cursor: "pointer", padding: "6px 11px" }}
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
        <div className="card-title" style={{ fontSize: 13.5, marginBottom: 8 }}>{t.personality}</div>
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
                  borderRadius: 8,
                  border: active ? "1.5px solid var(--accent-emerald)" : "1.5px solid var(--border-ink)",
                  borderLeft: active ? "4px solid var(--accent-emerald)" : "1.5px solid var(--border-ink)",
                  background: "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <MascotAvatar persona={p.id} mood="smug" size={36} />
                <div>
                  <div className="card-title" style={{ fontSize: 12.5, color: active ? "var(--accent-emerald-deep)" : "var(--ink)" }}>
                    {p.regionLabel}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>Rokda Bhai</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Weekly Budget (Keyboard-dismiss on Enter) */}
      <section className="card">
        <label htmlFor="settings-weekly-budget" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
          {t.weeklyBudgetLabel}
        </label>
        <input
          id="settings-weekly-budget"
          className="input-box"
          type="number"
          inputMode="numeric"
          min={100}
          step={100}
          value={budgetDraft}
          onChange={(e) => {
            setBudgetDraft(e.target.value);
            const parsed = Number(e.target.value);
            if (parsed >= 100) setWeeklyBudgetInr(parsed);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
        />
      </section>

      {/* What do you do? */}
      <section className="card">
        <label htmlFor="settings-work" className="card-title" style={{ display: "block", fontSize: 13.5, marginBottom: 8 }}>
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
        <div className="card-title" style={{ fontSize: 13.5, marginBottom: 8 }}>{t.age}</div>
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
      <section className="card-red-rule">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <MascotAvatar persona={state.personaId} mood="suspicious" size={48} />
          <div>
            <div className="card-title" style={{ fontSize: 14 }}>About Rokda Bhai</div>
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
          role="switch"
          aria-checked={state.voiceRoastsEnabled}
          onClick={() => setVoiceRoastsEnabled(!state.voiceRoastsEnabled)}
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1.5px solid var(--border-ink)",
            background: "#ffffff",
            cursor: "pointer",
            fontFamily: "var(--font-display)",
            fontSize: 13.5,
            fontWeight: 800,
            color: "var(--ink)",
          }}
        >
          <span>Voice Roasts</span>
          <span className={`hw-toggle ${state.voiceRoastsEnabled ? "on" : ""}`} aria-hidden="true">
            <span className="hw-toggle-knob" />
          </span>
        </button>

        {/* §3.5 Ghar Wali Awaz — Mummy/Papa Incoming Call Beta Tile + Live Voice Trainer */}
        <div
          id="ghar-wali"
          style={{
            border: "1.5px solid var(--border-ink)",
            borderLeft: betaOpen ? "4px solid var(--accent-sindoor)" : "4px solid var(--border-ink)",
            borderRadius: 8,
            padding: "12px",
            background: betaOpen ? "#ffffff" : "var(--bg-canvas)",
            opacity: betaOpen ? 1 : 0.72,
          }}
        >
          <button
            type="button"
            role="switch"
            aria-checked={betaOpen && state.gharWaliEnabled}
            disabled={!betaOpen}
            onClick={() => betaOpen && setGharWaliEnabled(!state.gharWaliEnabled)}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              border: "none",
              background: "transparent",
              cursor: betaOpen ? "pointer" : "not-allowed",
              textAlign: "left",
              color: "var(--ink)",
            }}
          >
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 800 }}>
                {betaOpen
                  ? `Ghar Wali Awaz · Beta · ${betaDaysLeft} din baaki`
                  : "Beta khatam · dhanyawad Mummy aur Papa."}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 2 }}>
                {betaOpen
                  ? "Mummy ya Papa ka incoming call jab tum 'Phir Bhi Dunga' dabao."
                  : "Limited-time hackathon beta ended Dec 30 23:59 IST."}
              </div>
            </div>
            <span className={`hw-toggle ${betaOpen && state.gharWaliEnabled ? "on" : ""}`} aria-hidden="true">
              <span className="hw-toggle-knob" />
            </span>
          </button>

          {betaOpen && state.gharWaliEnabled && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border-ink)", display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                className="duo-btn danger"
                style={{ width: "100%", fontSize: 12.5, padding: "10px 12px" }}
                onClick={triggerTestGharWaliCall}
              >
                <PhoneCall size={14} /> Test call sun lo (Papa bolenge)
              </button>

              {/* Live Parent Voice Training (Real users train their own Mummy/Papa voice) */}
              <div style={{ border: "1px solid var(--border-ink)", borderRadius: 6, padding: 10, background: "var(--bg-canvas)" }}>
                <div className="card-title" style={{ fontSize: 12.5, marginBottom: 6 }}>
                  Train Apni Mummy / Papa ki Awaaz (10-15s clip)
                </div>

                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  {(["mummy", "papa"] as const).map((c) => {
                    const trained = c === "mummy" ? Boolean(state.mummyVoiceId) : Boolean(state.papaVoiceId);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTrainCaller(c)}
                        className={`tag ${trainCaller === c ? "green" : ""}`}
                        style={{ flex: 1, justifyContent: "center", cursor: "pointer", padding: "6px 8px" }}
                      >
                        {c === "mummy" ? "Mummy" : "Papa"} {trained ? "✓" : ""}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
                  <input
                    className="input-box"
                    style={{ padding: "7px 9px", fontSize: 12.5 }}
                    placeholder="Ghar ka naam (e.g. Bittu)"
                    value={state.gharWaliNickname}
                    onChange={(e) => setGharWaliProfile(e.target.value, state.gharWaliCatchphrase)}
                  />
                  <input
                    className="input-box"
                    style={{ padding: "7px 9px", fontSize: 12 }}
                    placeholder="Signature line (e.g. Paisa bachaooo Bittu, papa ko batati hu)"
                    value={state.gharWaliCatchphrase}
                    onChange={(e) => setGharWaliProfile(state.gharWaliNickname, e.target.value)}
                  />
                </div>

                <label style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: 11.5, color: "var(--ink-2)", marginBottom: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={voiceConsent}
                    onChange={(e) => setVoiceConsent(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span>I have their explicit permission to train this voice for my personal Rokda alerts.</span>
                </label>

                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className={`duo-btn ${recordingParent ? "danger" : ""}`}
                    style={{ flex: 1, padding: "8px 10px", fontSize: 11.5 }}
                    onClick={toggleRecordParentVoice}
                  >
                    {recordingParent ? <Square size={13} /> : <Mic size={13} />}
                    {recordingParent ? "Stop" : "Record 10s"}
                  </button>
                  <button
                    type="button"
                    className="duo-btn ghost"
                    style={{ flex: 1, padding: "8px 10px", fontSize: 11.5 }}
                    onClick={() => {
                      if (!voiceConsent) {
                        setCloningStatus("Please confirm permission checkbox first.");
                        return;
                      }
                      parentFileRef.current?.click();
                    }}
                  >
                    <Upload size={13} /> Upload Audio
                  </button>
                  <input
                    ref={parentFileRef}
                    type="file"
                    accept="audio/*,.ogg,.opus,.mp3,.wav,.m4a"
                    style={{ display: "none" }}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      await uploadVoiceSample(f, f.name);
                      e.target.value = "";
                    }}
                  />
                </div>

                {((trainCaller === "mummy" && state.mummyVoiceId) ||
                  (trainCaller === "papa" && state.papaVoiceId)) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearCustomParentVoice(trainCaller);
                      setCloningStatus(`Removed trained ${trainCaller} voice.`);
                    }}
                    style={{
                      marginTop: 7,
                      background: "none",
                      border: "none",
                      color: "var(--accent-sindoor)",
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={12} /> Remove trained {trainCaller} voice
                  </button>
                )}

                {cloningStatus && (
                  <div style={{ marginTop: 7, fontSize: 11.5, fontWeight: 700, color: "var(--accent-emerald-deep)" }}>
                    {cloningStatus}
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ fontSize: 10.5, color: "var(--ink-muted)", marginTop: 8 }}>
            Mummy ne 2026-12-26 ko, Papa ne 2026-12-26 ko permission di.
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={!state.nudgesPaused}
          onClick={() => setNudgesPaused(!state.nudgesPaused)}
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1.5px solid var(--border-ink)",
            background: "#ffffff",
            cursor: "pointer",
            fontFamily: "var(--font-display)",
            fontSize: 13.5,
            fontWeight: 800,
            color: "var(--ink)",
          }}
        >
          <span>{t.spendAlerts}</span>
          <span className={`hw-toggle ${!state.nudgesPaused ? "on" : ""}`} aria-hidden="true">
            <span className="hw-toggle-knob" />
          </span>
        </button>

        <button className="duo-btn danger" style={{ width: "100%", fontSize: 12 }} onClick={wipeAllData}>
          {t.clearData}
        </button>

        {demoToolsVisible && (
          <button
            type="button"
            className="duo-btn ghost step-in"
            style={{ width: "100%", fontSize: 12 }}
            onClick={() => {
              seedDemoData();
              setDemoSeededMsg(true);
              setTimeout(() => setDemoSeededMsg(false), 2500);
            }}
          >
            {demoSeededMsg ? "Demo seed data restored!" : "Restore Demo Seed Data"}
          </button>
        )}

        <div
          style={{
            textAlign: "center",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            color: "var(--ink-muted)",
            paddingTop: 4,
            userSelect: "none",
            cursor: "pointer",
          }}
          onPointerDown={() => {
            longPressRef.current = window.setTimeout(() => setDemoToolsVisible((v) => !v), 550);
          }}
          onPointerUp={() => {
            if (longPressRef.current) window.clearTimeout(longPressRef.current);
          }}
          onPointerLeave={() => {
            if (longPressRef.current) window.clearTimeout(longPressRef.current);
          }}
        >
          Rokda v1.0 · hold for demo mode
        </div>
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
