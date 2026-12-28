"use client";

import { useEffect, useState } from "react";
import type { MascotMood } from "@/components/MascotAvatar";
import { inr } from "@/lib/ledger-view";
import { isDemoEmail, useRokda } from "@/lib/store";
import { Icon } from "./art";
import { BigLine } from "./Line";
import { useShell, type Mood } from "./Shell";
import { useCloser } from "./Savings";
import { CloseButton, Sheet } from "./Sheets";
import { useSpeech } from "./speech";
import { Stand } from "./Stand";

const MOODS: Partial<Record<MascotMood, Mood>> = { smug: "cool", smug_papa_dodger: "cool", told_you_so: "happy", proud: "happy" };

/** Bhai steps in before a payment, or asks what one was for. */
export function Nudge() {
  const { popup } = useRokda();
  return popup?.open ? <NudgeSheet key={popup.roastLine} popup={popup} /> : null;
}

function NudgeSheet({ popup }: { popup: NonNullable<ReturnType<typeof useRokda>["popup"]> }) {
  const { state, persona, dismissPopup, recordBackOut, save, handlePopupPayAnyway, addHabit, setVoiceRoastsEnabled } = useRokda();
  const { t, say } = useShell();
  const { speak, stop } = useSpeech();
  const closer = useCloser();
  // A try-out is pretend money, so it reaches only the demo account's savings.
  const counts = popup.amountInr > 0 && (popup.type !== "meme" || isDemoEmail(state.userEmail));
  const [other, setOther] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const asking = popup.type === "post_spend";
  const sound = state.voiceRoastsEnabled;

  useEffect(() => {
    if (sound) speak(popup.roastLine, persona.langCode);
    else stop();
  }, [sound, popup.roastLine, persona.langCode, speak, stop]);

  // After dodging the call, paying takes a few seconds of thinking.
  useEffect(() => {
    const until = popup.lockoutUntilMs;
    if (!until) return;
    const update = () => setWait(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [popup.lockoutUntilMs]);

  const answer = (label: string) => {
    if (!label.trim()) return;
    addHabit({ upiId: popup.upiId || "merchant@upi", label: label.trim(), amountInr: popup.amountInr, count: 1, source: "popup" });
    dismissPopup();
  };
  const small = popup.amountInr <= 40 ? ["Chai", "Snacks", "Auto"] : popup.amountInr <= 200 ? ["Snacks", "Cold Drink", "Auto", "Food"] : ["Food", "Shopping", "Outing", "Bills"];
  const guesses = [...new Set([...[...state.habits].sort((a, b) => b.count - a.count).map((h) => h.label).filter(Boolean), ...small])].slice(0, 4);

  return (
    <Sheet label={popup.roastLine} onClose={dismissPopup}>
      {(close) => (
        <div className="nudge">
          <div className="hd2">
            <button type="button" className="sq" aria-label={sound ? t.mute : t.unmute} onClick={() => setVoiceRoastsEnabled(!sound)}>
              <Icon name={sound ? "sound" : "silent"} />
            </button>
            <span className="cut">{popup.merchant ?? popup.appName}</span>
            <CloseButton onClick={close} />
          </div>
          <div className="meet">
            {popup.amountInr > 0 && (
              <div className={`big num ${asking ? "" : "waste"}`}>
                {inr(popup.amountInr)}
                <BigLine cut={asking ? "none" : "barbaad"} />
              </div>
            )}
            <p>{popup.roastLine}</p>
          </div>
          <Stand mood={asking ? "peer" : (MOODS[popup.mood] ?? "peer")} scale={0.9} beat={popup.roastLine}>
            {asking ? (
              other === null ? (
                <div className="wrap">
                  {guesses.map((g) => (
                    <button key={g} type="button" className="chip" onClick={() => answer(g)}>
                      {g}
                    </button>
                  ))}
                  <button type="button" className="chip deep-btn" onClick={() => setOther("")}>
                    {t.other}
                  </button>
                </div>
              ) : (
                <form
                  className="hd2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    answer(other);
                  }}
                >
                  <input type="text" autoFocus value={other} onChange={(e) => setOther(e.target.value)} aria-label={t.q} placeholder={t.ph} maxLength={60} autoComplete="off" />
                  <button className="btn deep-btn">{t.ok}</button>
                </form>
              )
            ) : (
              <div className="signin">
                <button
                  type="button"
                  className="btn"
                  data-first=""
                  onClick={() => {
                    recordBackOut();
                    const undo = counts ? save({ inr: popup.amountInr, why: "skip" }) : undefined;
                    close();
                    say(undo ? [t.kept(inr(popup.amountInr)), closer(popup.amountInr)].filter(Boolean).join(" ") : t.bravo, "happy", undo);
                  }}
                >
                  {t.nBack}
                </button>
                <button
                  type="button"
                  className="btn deep-btn"
                  disabled={wait > 0}
                  onClick={() => {
                    navigator.vibrate?.(30);
                    handlePopupPayAnyway();
                  }}
                >
                  {t.nPay}
                  {wait > 0 && <span className="num">{wait}</span>}
                </button>
              </div>
            )}
          </Stand>
        </div>
      )}
    </Sheet>
  );
}
