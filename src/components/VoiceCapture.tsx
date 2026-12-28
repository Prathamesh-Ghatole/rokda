"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Mic, X } from "lucide-react";
import { ExpenseRow } from "@/components/ExpenseRow";
import type { ExpenseDraft } from "@/lib/expense";
import { useRokda } from "@/lib/store";

const PART_MS = 25_000; // Saaras takes 30 seconds per request.
const MAX_PARTS = 8;
const BARS = 24;

type Status = "idle" | "starting" | "listening" | "thinking";

const Ctx = createContext<{ openVoice: () => void }>({ openVoice: () => {} });
export const useVoiceCapture = () => useContext(Ctx);

export function VoiceCaptureProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openVoice = useCallback(() => setOpen(true), []);
  return (
    <Ctx.Provider value={{ openVoice }}>
      {children}
      {open && <VoiceSheet onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function VoiceSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="voice-sheet-backdrop" onClick={onClose}>
      <div className="voice-sheet" role="dialog" aria-modal="true" aria-label="Log expenses by voice" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="voice-sheet-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <VoiceBar autoStart showSaved />
      </div>
    </div>
  );
}

/** The mic button. Tap to talk, and the button itself becomes the live waveform. */
export function VoiceBar({ autoStart = false, showSaved = false }: { autoStart?: boolean; showSaved?: boolean }) {
  const { state, addExpenses } = useRokda();
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [heard, setHeard] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const barsRef = useRef<HTMLSpanElement>(null);
  const stopRef = useRef<((send: boolean) => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const aliveRef = useRef(true);

  const send = async (parts: Blob[]) => {
    setStatus("thinking");
    const form = new FormData();
    parts.forEach((p) => form.append("audio", p));
    const ac = (abortRef.current = new AbortController());
    try {
      const res = await fetch("/api/voice", { method: "POST", body: form, signal: ac.signal });
      const data = (await res.json()) as { transcript?: string; expenses?: ExpenseDraft[]; message?: string };
      if (res.status === 401) setMessage("Pehle sign in kar, phir likhunga.");
      else if (!res.ok) setMessage(data.message || "Likh nahi paaya. Ek baar phir bol.");
      else if (!data.transcript) setMessage("Kuch sunai nahi diya. Mic ke paas aake bol.");
      else if (!data.expenses?.length) {
        setHeard(data.transcript);
        setMessage("Isme koi kharcha nahi mila. Kya liya aur kitne ka, woh bata.");
      } else {
        const saved = addExpenses(data.expenses, "voice");
        setSavedIds(saved.map((s) => s.id));
        setHeard(data.transcript);
        const asks = saved.filter((s) => s.status === "needs_review").length;
        setMessage(
          `${saved.length} ${saved.length === 1 ? "kharcha" : "kharche"} likh ${saved.length === 1 ? "diya" : "diye"}.` +
            (asks ? ` ${asks} mein amount bata de.` : " Galat ho toh tap karke badal."),
        );
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setMessage("Internet nahi chal raha. Net check karke phir bol.");
    }
    setStatus("idle");
  };

  const start = async () => {
    setStatus("starting");
    setMessage("");
    setHeard("");
    setSavedIds([]);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setMessage("Mic band hai. Settings mein Rokda ko mic ki permission de.");
      setStatus("idle");
      return;
    }
    if (!aliveRef.current) return stream.getTracks().forEach((t) => t.stop());

    const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const parts: Blob[] = [];
    let recorder: MediaRecorder;
    let finished = false;
    let shouldSend = false;

    // ponytail: a word spoken exactly at a 25s cut can be lost; overlap the parts if that shows up.
    const record = () => {
      const chunks: Blob[] = [];
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        if (chunks.length) parts.push(new Blob(chunks, { type: recorder.mimeType || mimeType }));
        if (!finished) return record();
        stream.getTracks().forEach((t) => t.stop());
        if (shouldSend) void send(parts);
      };
      recorder.start();
    };
    record();

    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(analyser);
    const wave = new Uint8Array(analyser.fftSize);
    const levels: number[] = Array(BARS).fill(0);
    const meter = window.setInterval(() => {
      analyser.getByteTimeDomainData(wave);
      const rms = Math.sqrt(wave.reduce((n, v) => n + (v - 128) ** 2, 0) / wave.length) / 128;
      levels.push(Math.min(1, rms * 5));
      levels.shift();
      [...(barsRef.current?.children ?? [])].forEach((b, i) => {
        (b as HTMLElement).style.transform = `scaleY(${0.14 + levels[i] * 0.86})`;
      });
    }, 60);
    const splitter = window.setInterval(() => {
      if (parts.length + 1 >= MAX_PARTS) stopRef.current?.(true);
      else recorder.stop();
    }, PART_MS);

    stopRef.current = (doSend) => {
      stopRef.current = null;
      finished = true;
      shouldSend = doSend;
      window.clearInterval(meter);
      window.clearInterval(splitter);
      void audio.close();
      recorder.stop();
    };
    setStatus("listening");
  };

  useEffect(() => {
    aliveRef.current = true;
    // A timer lets React's development double-mount cancel the first start.
    const t = autoStart ? window.setTimeout(() => void start(), 0) : undefined;
    return () => {
      window.clearTimeout(t);
      aliveRef.current = false;
      stopRef.current?.(false);
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saved = state.transactions.filter((tx) => savedIds.includes(tx.id));

  return (
    <div className="voice-bar">
      <p className="voice-bar-note" aria-live="polite">
        {status === "listening"
          ? "Sun raha hoon. Sab ek saath bol de."
          : status === "thinking"
            ? "Hisaab likh raha hoon…"
            : message || "Ek saath sab bol de, main likh lunga."}
      </p>
      {heard && status === "idle" && <p className="voice-bar-heard">“{heard}”</p>}
      {showSaved && saved.map((tx) => <ExpenseRow key={tx.id} tx={tx} />)}
      <button
        type="button"
        className={`voice-bar-btn ${status}`}
        disabled={status === "starting" || status === "thinking"}
        onClick={() => (status === "listening" ? stopRef.current?.(true) : void start())}
      >
        {status === "listening" ? (
          <>
            <span className="voice-bar-wave" ref={barsRef} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            Ho gaya
          </>
        ) : (
          <>
            <Mic size={20} aria-hidden="true" />
            {status === "thinking" ? "Likh raha hoon…" : savedIds.length ? "Aur bol" : "Bol, kya kharcha hua?"}
          </>
        )}
      </button>
    </div>
  );
}
