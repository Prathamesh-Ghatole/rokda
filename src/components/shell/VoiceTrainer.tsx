"use client";

import { useEffect, useRef, useState } from "react";
import type { GharWaliCaller } from "@/lib/ghar-wali-lines";
import { useRokda } from "@/lib/store";
import { useShell } from "./Shell";
import { toWav } from "./wav";

const MIN_SEC = 6;
const MAX_SEC = 15; // the script takes 8 to 10 seconds

/** Records the caller reading a short script and turns it into the voice used for calls. */
export function VoiceTrainer({ slot }: { slot: GharWaliCaller }) {
  const { t } = useShell();
  const { state, setVoiceRecorded } = useRokda();
  const [consent, setConsent] = useState(false);
  const [sec, setSec] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);
  const trained = state.voices.includes(slot);
  // The server checks the recording against these exact words.
  const script = t.script(state.gharWaliNickname.trim());

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);
  const recording = sec !== null;
  useEffect(() => {
    if (!recording) return;
    const from = Date.now();
    const id = window.setInterval(() => {
      const s = Math.floor((Date.now() - from) / 1000);
      setSec(s);
      if (s >= MAX_SEC) recorder.current?.stop();
    }, 250);
    return () => window.clearInterval(id);
  }, [recording]);

  const upload = async (blob: Blob) => {
    setBusy(true);
    setNote({ text: t.learning });
    try {
      const form = new FormData();
      form.append("file", await toWav(blob), `${slot}-clip.wav`);
      form.append("caller", slot);
      form.append("consent", "true"); // recording is only possible with the box ticked
      form.append("name", `rokda-${slot}`);
      form.append("language", state.appLang === "kn-IN" ? "kn-IN" : "hi-IN");
      form.append("expectedText", script);
      const res = await fetch("/api/voice-clone", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.voiceId) {
        setVoiceRecorded(slot, true);
        setNote({ text: t.learned });
      } else setNote({ text: res.status === 401 ? t.signin : res.status === 422 || res.status === 400 ? t.unclear : t.failed, bad: true });
    } catch {
      setNote({ text: t.offline, bad: true });
    } finally {
      setBusy(false);
    }
  };

  const forget = async () => {
    setBusy(true);
    const ok = await fetch(`/api/voice-clone?caller=${slot}`, { method: "DELETE" }).then((r) => r.ok, () => false);
    if (ok) setVoiceRecorded(slot, false);
    setNote(ok ? { text: t.forgot } : { text: t.failed, bad: true });
    setBusy(false);
  };

  const start = async () => {
    setNote(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const from = Date.now();
      r.ondataavailable = (e) => void (e.data.size && chunks.push(e.data));
      r.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (gone.current) return;
        setSec(null);
        if (Date.now() - from < MIN_SEC * 1000) return setNote({ text: t.recShort, bad: true });
        void upload(new Blob(chunks, { type: r.mimeType || "audio/webm" }));
      };
      r.start();
      recorder.current = r;
      setSec(0);
      if (gone.current) r.stop();
    } catch {
      setNote({ text: t.blocked, bad: true });
    }
  };

  return (
    <>
      <div>
        <p className="q">{t.readOut}</p>
        <p className="script">
          {script}
        </p>
      </div>
      <label className="tick">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {t.consent}
      </label>
      <button type="button" className="btn" disabled={busy || (!consent && !recording)} onClick={() => (recording ? recorder.current?.stop() : start())}>
        {recording ? `${t.recStop} · ${sec}s` : t.record}
      </button>
      {note && (
        <p className={note.bad ? "err" : "q"} role="status">
          {note.text}
        </p>
      )}
      {trained && !recording && !busy && (
        <button
          type="button"
          className="btn soft"
          onClick={forget}
        >
          {t.forget}
        </button>
      )}
    </>
  );
}
