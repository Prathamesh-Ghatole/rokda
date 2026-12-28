"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chevron, GoogleG } from "@/components/shell/art";
import { Said, TopBar, useShell } from "@/components/shell/Shell";
import { useSpeech } from "@/components/shell/speech";
import { Stand } from "@/components/shell/Stand";
import { VoiceTrainer } from "@/components/shell/VoiceTrainer";
import { getCopy, LANGS } from "@/lib/copy";
import { shareInvite } from "@/lib/invite";
import { inr } from "@/lib/ledger-view";
import { getPersona, PERSONAS } from "@/lib/personas";
import { VOICE_CALLER_KEYS } from "@/lib/expense";
import { useRokda } from "@/lib/store";

const APPS = ["GPay", "PhonePe", "Paytm", "Swiggy", "Zomato", "Zepto", "Blinkit", "Amazon", "Flipkart", "Myntra"];

function Fold({ label, value, start = false, children }: { label: string; value?: string; start?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(start);
  return (
    <div>
      <button type="button" className="set" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{label}</span>
        {value && !open && <span className="q cut">{value}</span>}
        <Chevron />
      </button>
      {open && <div className="deep">{children}</div>}
    </div>
  );
}

const Switch = ({ label, name, on, onChange }: { label: string; name?: string; on: boolean; onChange: (on: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={name} className="set" onClick={() => onChange(!on)}>
    <span>{label}</span>
    <span className="knob" aria-hidden="true" />
  </button>
);

/** Whole rupees. Keeps what is typed, and saves only amounts that make sense. */
function Rupees({ label, value, min, onSave }: { label: string; value: number; min: number; onSave: (n: number) => void }) {
  const [draft, setDraft] = useState(value ? String(value) : "");
  return (
    <label>
      <span className="q">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        maxLength={8}
        placeholder="₹"
        value={draft}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          setDraft(digits);
          if (Number(digits) >= min) onSave(Number(digits));
        }}
        onBlur={() => setDraft(value ? String(value) : "")}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </label>
  );
}

export default function SettingsPage() {
  const r = useRokda();
  const { state } = r;
  const { t, saying, say, openLanguages, gmail } = useShell();
  const { speak, stop } = useSpeech();
  const [roast, setRoast] = useState(0);
  const [sure, setSure] = useState(false);
  const [oauthFailed, setOauthFailed] = useState(false);
  // Google sends people back here after Connect Gmail.
  const [fromGmail] = useState(() => (typeof location === "undefined" ? "" : location.search.includes("gmail_error=") ? "bad" : location.search.includes("gmail=") ? "ok" : ""));
  const mailBad = gmail.status === "failed" || (fromGmail === "bad" && gmail.status === "off");
  const chips = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOauthFailed(new URLSearchParams(location.search).has("oauth_error"));
    const chosen = chips.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (chosen) chips.current!.scrollLeft = chosen.offsetLeft - (chips.current!.clientWidth - chosen.offsetWidth) / 2;
  }, []);

  const persona = getPersona(state.personaId);
  const line = persona.sampleRoasts[roast % persona.sampleRoasts.length];
  const pick = (id: typeof state.personaId) => {
    // Tapping the chosen one again plays its next roast.
    const n = id === state.personaId ? roast + 1 : 0;
    const next = getPersona(id);
    r.setPersonaId(id);
    setRoast(n);
    if (state.voiceRoastsEnabled) speak(next.sampleRoasts[n % next.sampleRoasts.length], next.langCode);
  };

  const demo = /^(john\.doe[+@]|demo_)/.test(state.userEmail);
  const invite = async () => {
    const result = await shareInvite(state.userHandle);
    if (result) say(result === "copied" ? t.copied : result, "happy");
  };

  return (
    <div className="prefs">
      <TopBar title={t.settings} back="/home" />
      <section className="you">
        <span className="me">
          {state.userAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.userAvatarUrl} alt="" referrerPolicy="no-referrer" />
          ) : (
            state.userName.trim().charAt(0).toUpperCase() || "₹"
          )}
        </span>
        <div>
          <p className="cut">{state.userName}</p>
          <div className="links" role="img" aria-label={t.streak(state.streakDays)}>
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} data-on={i < state.streakDays ? "" : undefined} />
            ))}
          </div>
        </div>
      </section>

      <section aria-label={t.style}>
        <p className="line" aria-live="polite">
          {saying ? <Said saying={saying} /> : oauthFailed ? t.gfail : line}
        </p>
        <Stand mood={saying?.mood ?? (oauthFailed ? "peer" : roast % 2 ? "cool" : "peer")} scale={0.8} beat={saying?.text ?? line}>
          <div className="slide" ref={chips} role="group" aria-label={t.style}>
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                aria-pressed={p.id === state.personaId}
                onClick={(e) => {
                  pick(p.id);
                  e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
                }}
              >
                {p.regionLabel}
              </button>
            ))}
          </div>
        </Stand>
      </section>

      <section className="list">
        <Switch
          label={t.voice}
          on={state.voiceRoastsEnabled}
          onChange={(on) => {
            r.setVoiceRoastsEnabled(on);
            if (on) speak(line, persona.langCode);
            else stop();
          }}
        />
        <button type="button" className="set" onClick={openLanguages} aria-haspopup="dialog">
          <span>{t.lang}</span>
          <span className="q">{LANGS.find((l) => getCopy(l.code) === t)?.name}</span>
        </button>
        <Fold label={t.mail} value={mailBad ? "!" : gmail.status === "off" ? t.off : t.on} start={Boolean(fromGmail)}>
          <p>{t.mailWhat}</p>
          {mailBad && (
            <p className="err" role="alert">
              {t.mailBad}
            </p>
          )}
          {gmail.status === "off" || mailBad ? (
            <a className="btn google" href="/api/gmail/connect">
              {t.mailJoin}
            </a>
          ) : (
            <>
              {gmail.at > 0 && <p className="q">{t.mailAt(new Date(gmail.at).toLocaleTimeString(`${t.loc}-u-nu-latn`, { hour: "numeric", minute: "2-digit" }))}</p>}
              <button
                type="button"
                className="btn"
                disabled={gmail.status === "busy"}
                onClick={async () => {
                  const n = await gmail.check();
                  if (n !== null) say(t.mailNew(n), n ? "happy" : "cool");
                }}
              >
                {gmail.status === "busy" ? t.work : t.mailNow}
              </button>
            </>
          )}
          <Link className="btn soft google" href="/email">
            {t.mailTry}
          </Link>
        </Fold>
        <Fold label={t.budget} value={inr(state.weeklyBudgetInr)}>
          <Rupees label={t.budget} value={state.weeklyBudgetInr} min={100} onSave={r.setWeeklyBudgetInr} />
          <label>
            <span className="q">{t.goal}</span>
            <input type="text" maxLength={40} value={state.goalName} onChange={(e) => r.setGoalName(e.target.value)} />
          </label>
          <Rupees label={t.goalAmt} value={state.goalAmountInr} min={1} onSave={r.setGoalAmountInr} />
        </Fold>
        <Fold label={t.nudge} value={state.nudgesPaused ? t.off : t.on}>
          <Switch label={!state.nudgesPaused ? t.on : t.off} name={t.nudge} on={!state.nudgesPaused} onChange={(on) => r.setNudgesPaused(!on)} />
          {!state.nudgesPaused && (
            <>
              <div>
                <p className="q">{t.apps}</p>
                <div className="wrap">
                  {APPS.map((a) => (
                    <button key={a} type="button" className="chip" aria-pressed={state.watchedApps.includes(a)} onClick={() => r.toggleWatchedApp(a)}>
                      {a}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" className="btn soft" onClick={() => r.triggerLivePopup("meme")}>
                {t.tryNudge}
              </button>
            </>
          )}
        </Fold>
        <Fold label={t.ghar} value={state.gharWaliEnabled ? state.customCallerName || t.callers[state.caller] : t.off}>
          <Switch label={state.gharWaliEnabled ? t.on : t.off} name={t.ghar} on={state.gharWaliEnabled} onChange={r.setGharWaliEnabled} />
          {state.gharWaliEnabled && (
            <>
              <div role="group" aria-label={t.caller}>
                <p className="q">{t.caller}</p>
                <div className="wrap">
                  {VOICE_CALLER_KEYS.map((c) => (
                    <button key={c} type="button" className="chip" aria-pressed={state.caller === c} onClick={() => r.setCaller(c)}>
                      {t.callers[c]}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                <span className="q">{t.callerName}</span>
                <input type="text" maxLength={24} value={state.customCallerName} onChange={(e) => r.setCustomCallerName(e.target.value)} placeholder={t.callers[state.caller]} />
              </label>
              <button type="button" className="btn soft" onClick={r.triggerTestGharWaliCall}>
                {t.testCall}
              </button>
              <Fold label={t.record}>
                <label>
                  <span className="q">{t.nick}</span>
                  <input type="text" maxLength={24} value={state.gharWaliNickname} onChange={(e) => r.setGharWaliProfile(e.target.value, state.gharWaliCatchphrase)} />
                </label>
                <VoiceTrainer key={state.caller} slot={state.caller} />
              </Fold>
            </>
          )}
        </Fold>
        <button type="button" className="set" onClick={invite}>
          <span>{t.invite}</span>
        </button>
        <Fold label={t.rest}>
          <label>
            <span className="q">{t.job}</span>
            <input type="text" maxLength={60} value={state.profession} onChange={(e) => r.setProfession(e.target.value)} />
          </label>
          {(demo || !state.signedIn) && (
            <a className="btn soft google" href="/api/auth/google?next=/settings">
              <GoogleG />
              {t.google}
            </a>
          )}
          {demo && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                r.seedDemoData();
                say(t.saved, "happy");
              }}
            >
              {t.demoBack}
            </button>
          )}
          {state.signedIn && (
            <button
              type="button"
              className="btn soft"
              onClick={async () => {
                await r.signOutUser();
                r.wipeAllData(); // clears this device and returns to the start
              }}
            >
              {t.signout}
            </button>
          )}
          <button type="button" className={`btn ${sure ? "" : "soft"}`} onClick={() => (sure ? r.wipeAllData() : setSure(true))} onBlur={() => setSure(false)}>
            {sure ? t.sure : t.wipe}
          </button>
        </Fold>
      </section>
    </div>
  );
}
