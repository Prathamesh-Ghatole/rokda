"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chevron, GoogleG, Icon } from "@/components/shell/art";
import { Said, TopBar, useShell } from "@/components/shell/Shell";
import { play, setSounds } from "@/lib/sounds";
import { useSpeech } from "@/components/shell/speech";
import { Stand } from "@/components/shell/Stand";
import { SureButton } from "@/components/shell/Sheets";
import { VoiceTrainer } from "@/components/shell/VoiceTrainer";
import { getCopy, LANGS } from "@/lib/copy";
import { shareInvite } from "@/lib/invite";
import { inr } from "@/lib/ledger-view";
import { getPersona, PERSONAS } from "@/lib/personas";
import { VOICE_CALLER_KEYS } from "@/lib/expense";
import { isDemoEmail, useRokda } from "@/lib/store";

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

export default function SettingsPage() {
  const r = useRokda();
  const { state } = r;
  const { t, saying, say, openLanguages, gmail, sms } = useShell();
  const { speak, stop } = useSpeech();
  const [roast, setRoast] = useState(0);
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
    // Tapping the chosen one again shows its next roast.
    stop();
    r.setPersonaId(id);
    setRoast(id === state.personaId ? roast + 1 : 0);
  };

  const demo = isDemoEmail(state.userEmail);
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
          {saying ? <Said saying={saying} /> : oauthFailed ? t.gfail : (
            <>
              {line}
              <button type="button" className="sq" aria-label={t.hear} onClick={() => speak(line, persona.langCode)}>
                <Icon name="sound" />
              </button>
            </>
          )}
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
          label={t.sounds}
          on={state.voiceRoastsEnabled}
          onChange={(on) => {
            r.setVoiceRoastsEnabled(on);
            setSounds(on);
            if (on) play("coin");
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
              <button type="button" className="more mid-text" disabled={gmail.status === "busy"} onClick={async () => ((await gmail.leave()) ? say(t.mailGone, "cool") : say(t.offline, "peer"))}>
                {t.mailOff}
              </button>
            </>
          )}
          <Link className="btn soft google" href="/email">
            {t.mailTry}
          </Link>
        </Fold>
        {sms.status !== "unsupported" && (
          <Fold label={t.sms} value={sms.status === "granted" ? t.on : t.off}>
            <p>{sms.status === "denied" ? t.smsNo : t.smsWhat}</p>
            {sms.status !== "denied" && (
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  if (sms.status !== "granted" && !(await sms.ask())) return;
                  const n = await sms.check();
                  say(n === null ? t.failed : t.mailNew(n), n ? "happy" : "cool");
                }}
              >
                {sms.status === "granted" ? t.mailNow : t.smsOn}
              </button>
            )}
          </Fold>
        )}
        <Link className="set" href="/plan?edit=budget">
          <span>{t.pBudgetRow}</span>
          <span className="q num">{inr(state.monthlyBudgetInr)}</span>
        </Link>
        <Link className="set" href="/plan?edit=goal">
          <span>{t.savingFor}</span>
          <span className="q cut">{state.goalName}</span>
        </Link>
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
            <SureButton
              label={t.signout}
              sure={demo ? t.sure : t.outSure} // a demo lives only on this device
              onSure={async () => {
                await r.signOutUser();
                r.wipeAllData(); // clears this device and returns to the start
              }}
            />
          )}
          {/* For a real account this clears the device only. */}
          <SureButton label={t.wipe} sure={demo || !state.signedIn ? t.sure : t.outSure} onSure={r.wipeAllData} />
        </Fold>
      </section>
    </div>
  );
}
