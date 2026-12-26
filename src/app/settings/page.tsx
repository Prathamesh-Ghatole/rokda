"use client";

import React, { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { User, Share2, LogOut, PhoneCall, Mic, Square, Trash2, ChevronDown, ChevronUp } from "lucide-react";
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
    setCustomCallerName,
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
  const [trainOpen, setTrainOpen] = useState(false);
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [recordingParent, setRecordingParent] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [cloningStatus, setCloningStatus] = useState<{ text: string; isError: boolean } | null>(null);
  const parentMediaRef = useRef<MediaRecorder | null>(null);
  const parentChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);
  const recordTickRef = useRef<number | null>(null);
  const longPressRef = useRef<number | null>(null);

  const betaOpen = isGharWaliAwazWindowOpen();
  const betaDaysLeft = getGharWaliDaysLeft();

  const callerSlot: GharWaliCaller = /papa|dad|baba|pitaji/i.test(state.customCallerName || "") ? "papa" : "mummy";
  const callerDisplay = state.customCallerName.trim() || "Mummy";
  const activeScriptText =
    callerSlot === "mummy"
      ? `Are ${state.gharWaliNickname.trim() || "beta"}! Ye har roz Swiggy aur Zepto pe paisa kyun uda raha hai? Ghar mein dal chawal bana hai na, phir bhi bahar se mangwana hai! Abhi woh app band kar, warna seedha ghar pe batati hu!`
      : `${state.gharWaliNickname.trim() || "Beta"}, paise ped pe lage hain kya? Amazon aur Swiggy pe roz kharcha kar raha hai! Abhi app band kar, ghar aake hisaab baat karte hain.`;

  const uploadVoiceSample = async (blob: Blob, filename: string) => {
    setCloningStatus({ text: `Verifying clarity & training ${callerDisplay}'s voice...`, isError: false });
    try {
      const form = new FormData();
      form.append("file", blob, filename);
      form.append("caller", callerSlot);
      form.append("name", `rokda-${callerSlot}-${state.userHandle}`);
      form.append("language", "hi-IN");
      form.append("expectedText", activeScriptText);
      const res = await fetch("/api/voice-clone", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data?.voiceId) {
        saveCustomParentVoice(callerSlot, String(data.voiceId));
        setCloningStatus({ text: `${callerDisplay}'s voice trained! Tap Test call above.`, isError: false });
      } else {
        setCloningStatus({
          text: data?.error || "Voice was not clear. Please read the full script for 8-10 seconds and re-record.",
          isError: true,
        });
      }
    } catch {
      setCloningStatus({ text: "Network error while training voice. Please try again.", isError: true });
    }
  };

  const toggleRecordParentVoice = async () => {
    if (recordingParent && parentMediaRef.current) {
      if (recordTickRef.current) {
        window.clearInterval(recordTickRef.current);
        recordTickRef.current = null;
      }
      parentMediaRef.current.stop();
      setRecordingParent(false);
      return;
    }
    if (!voiceConsent) {
      setCloningStatus({ text: "Please check the permission box first.", isError: true });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      parentChunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordingSec(0);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) parentChunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const elapsedSec = Math.round((Date.now() - recordStartRef.current) / 1000);
        if (elapsedSec < 6) {
          setCloningStatus({
            text: `Recording too short (${elapsedSec}s). Please read the full script for at least 8 seconds and try again.`,
            isError: true,
          });
          return;
        }
        const blob = new Blob(parentChunksRef.current, { type: "audio/webm" });
        await uploadVoiceSample(blob, `${callerSlot}-clip.webm`);
      };
      mr.start();
      parentMediaRef.current = mr;
      setRecordingParent(true);
      setCloningStatus({ text: "Recording... read the full script clearly (8-10 seconds).", isError: false });
      recordTickRef.current = window.setInterval(() => {
        setRecordingSec(Math.floor((Date.now() - recordStartRef.current) / 1000));
      }, 250);
    } catch {
      setCloningStatus({ text: "Microphone permission blocked in browser.", isError: true });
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

        {/* Part 1: Ghar Wali Awaz Feature Toggle + Test Call */}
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
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border-ink)" }}>
              <button
                type="button"
                className="duo-btn danger"
                style={{ width: "100%", fontSize: 12.5, padding: "10px 12px" }}
                onClick={triggerTestGharWaliCall}
              >
                <PhoneCall size={14} /> Test call sun lo ({callerDisplay})
              </button>
            </div>
          )}
        </div>

        {/* Part 2: Standalone Train Voice Accordion Card (header + body live in ONE card) */}
        {betaOpen && state.gharWaliEnabled && (
          <div
            style={{
              border: "1.5px solid var(--border-ink)",
              borderLeft: "4px solid var(--accent-emerald)",
              borderRadius: 8,
              padding: "12px",
              background: "#ffffff",
            }}
          >
            <button
              type="button"
              aria-expanded={trainOpen}
              onClick={() => setTrainOpen((o) => !o)}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                border: "none",
                background: "transparent",
                cursor: "pointer",
                textAlign: "left",
                color: "var(--ink)",
              }}
            >
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 800 }}>
                  Train Voice
                  {state.mummyVoiceId || state.papaVoiceId
                    ? ` · ${[state.mummyVoiceId ? "Mummy ✓" : "", state.papaVoiceId ? "Papa ✓" : ""].filter(Boolean).join(" · ")}`
                    : ""}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 2 }}>
                  Record Mummy or Papa reading a 10s script.
                </div>
              </div>
              {trainOpen ? <ChevronUp size={16} color="var(--ink-muted)" /> : <ChevronDown size={16} color="var(--ink-muted)" />}
            </button>

            {trainOpen && (
              <div
                className="step-in"
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: "1px solid var(--border-ink)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {/* Step 1: Caller Name (Any caller — Mummy, Papa, Dadi, Bestie, etc.) */}
                <div>
                  <label htmlFor="ghar-caller-name" className="card-title" style={{ display: "block", fontSize: 12.5, marginBottom: 5 }}>
                    1. Caller Name
                  </label>
                  <input
                    id="ghar-caller-name"
                    className="input-box"
                    style={{ padding: "8px 10px", fontSize: 13 }}
                    placeholder="e.g. Mummy, Papa, Dadi, Bestie..."
                    value={state.customCallerName}
                    onChange={(e) => setCustomCallerName(e.target.value)}
                  />
                </div>

                {/* Step 2: What do they call you? */}
                <div>
                  <label htmlFor="ghar-nickname" className="card-title" style={{ display: "block", fontSize: 12.5, marginBottom: 5 }}>
                    2. What do they call you?
                  </label>
                  <input
                    id="ghar-nickname"
                    className="input-box"
                    style={{ padding: "8px 10px", fontSize: 13 }}
                    placeholder="e.g. Bittu, Beta, Golu..."
                    value={state.gharWaliNickname}
                    onChange={(e) => setGharWaliProfile(e.target.value, state.gharWaliCatchphrase)}
                  />
                </div>

                {/* Step 3: Script to speak + Natural tone direction */}
                <div>
                  <div className="card-title" style={{ fontSize: 12.5 }}>
                    3. Ask {callerDisplay} to read this aloud
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 2, marginBottom: 7 }}>
                    {callerSlot === "mummy"
                      ? "Speak in a worried, slightly scolding tone (8-10 seconds)."
                      : "Speak in a firm, stern tone (8-10 seconds)."}
                  </div>

                  <div
                    style={{
                      border: "1.5px solid var(--border-ink)",
                      borderLeft: "3px solid var(--accent-sindoor)",
                      borderRadius: 6,
                      padding: "10px 11px",
                      background: "var(--bg-canvas)",
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: "var(--ink)",
                    }}
                  >
                    {callerSlot === "mummy" ? (
                      <>
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(worried) </em>
                        &ldquo;Are {state.gharWaliNickname.trim() || "beta"}! Ye har roz Swiggy aur Zepto pe paisa kyun uda raha hai?{" "}
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(scolding) </em>
                        Ghar mein dal chawal bana hai na, phir bhi bahar se mangwana hai!{" "}
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(firm) </em>
                        Abhi woh app band kar, warna seedha ghar pe batati hu!&rdquo;
                      </>
                    ) : (
                      <>
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(stern) </em>
                        &ldquo;{state.gharWaliNickname.trim() || "Beta"}, paise ped pe lage hain kya?{" "}
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(firm) </em>
                        Amazon aur Swiggy pe roz kharcha kar raha hai!{" "}
                        <em style={{ color: "var(--ink-muted)", fontSize: 11.5 }}>(serious) </em>
                        Abhi app band kar, ghar aake hisaab baat karte hain.&rdquo;
                      </>
                    )}
                  </div>
                </div>

                {/* Step 4: Consent + Record Only */}
                <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11.5, color: "var(--ink-2)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={voiceConsent}
                    onChange={(e) => setVoiceConsent(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span>They are recording this with their permission for my personal Rokda spend alerts.</span>
                </label>

                <button
                  type="button"
                  className={`duo-btn ${recordingParent ? "danger" : ""}`}
                  style={{ width: "100%", padding: "10px 12px", fontSize: 12.5 }}
                  onClick={toggleRecordParentVoice}
                >
                  {recordingParent ? <Square size={14} /> : <Mic size={14} />}
                  {recordingParent
                    ? `Stop & Train (${recordingSec}s / 10s)`
                    : `Record ${callerDisplay}'s Voice (8-10s)`}
                </button>

                {((callerSlot === "mummy" && state.mummyVoiceId) ||
                  (callerSlot === "papa" && state.papaVoiceId)) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearCustomParentVoice(callerSlot);
                      setCloningStatus({ text: `Removed trained ${callerDisplay} voice.`, isError: false });
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--accent-sindoor)",
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      cursor: "pointer",
                      alignSelf: "flex-start",
                    }}
                  >
                    <Trash2 size={12} /> Remove trained {callerDisplay} voice
                  </button>
                )}

                {cloningStatus && (
                  <div
                    role="status"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: `1.5px solid ${cloningStatus.isError ? "var(--accent-sindoor)" : "var(--accent-emerald)"}`,
                      color: cloningStatus.isError ? "var(--accent-sindoor)" : "var(--accent-emerald-deep)",
                      background: "#ffffff",
                    }}
                  >
                    {cloningStatus.text}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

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
