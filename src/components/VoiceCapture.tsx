"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Mic, X } from "lucide-react";
import { useRokda } from "@/lib/store";

// Minimal client-safe OTP/PIN scrubber for the live preview. The authoritative
// scrub (cards, Aadhaar, mobile, UPI handles) runs server-side in sarvam.ts.
// This only kills the loudest case: "otp/pin/code <4-6 digits>" slipping into the UI.
function scrubLive(raw: string): string {
  if (!raw) return raw;
  return raw.replace(/\b(otp|o\.t\.p|pin|code|passcode|cvv)\b([^\d\n]{0,8})(\d{3,8})/gi, (_m, k, sep, d: string) => `${k}${sep}${"X".repeat(d.length)}`);
}

interface VoiceCaptureCtx {
  openVoice: () => void;
}

const Ctx = createContext<VoiceCaptureCtx>({ openVoice: () => {} });

export function useVoiceCapture() {
  return useContext(Ctx);
}

type Status = "listening" | "transcribing" | "needs-amount" | "saved" | "error";

export function VoiceCaptureProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openVoice = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Ctx.Provider value={{ openVoice }}>
      {children}
      {open && <VoiceCaptureModal onClose={close} />}
    </Ctx.Provider>
  );
}

function VoiceCaptureModal({ onClose }: { onClose: () => void }) {
  const { addHabit } = useRokda();
  const [status, setStatus] = useState<Status>("listening");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [finalMessage, setFinalMessage] = useState("");
  const [pendingTranscript, setPendingTranscript] = useState("");
  const [amountInput, setAmountInput] = useState("");

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recogRef = useRef<{ stop: () => void } | null>(null);
  const startedRef = useRef(false);
  const acRef = useRef<AbortController | null>(null);
  const [attemptId, setAttemptId] = useState(0);

  const stopLiveRecog = useCallback(() => {
    if (recogRef.current) {
      try { recogRef.current.stop(); } catch { /* already stopped */ }
      recogRef.current = null;
    }
  }, []);

  const teardown = useCallback(() => {
    stopLiveRecog();
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      try { mediaRef.current.stop(); } catch { /* already stopped */ }
    }
    mediaRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (acRef.current) {
      try { acRef.current.abort(); } catch { /* already aborted */ }
      acRef.current = null;
    }
    chunksRef.current = [];
  }, [stopLiveRecog]);

  const startLiveRecog = useCallback(() => {
    const SR =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SR) return;
    try {
      const recog = new SR() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      recog.lang = "en-IN";
      recog.continuous = true;
      recog.interimResults = true;
      recog.onresult = (e) => {
        let text = "";
        for (let i = 0; i < e.results.length; i++) {
          const alt = e.results[i][0];
          if (alt?.transcript) text += alt.transcript;
        }
        setLiveTranscript(scrubLive(text.trim()));
      };
      recog.onerror = () => {};
      recog.onend = () => {};
      recog.start();
      recogRef.current = recog;
    } catch {
      // unsupported browser — Saaras still gives the final transcript
    }
  }, []);

  const stopAndTranscribe = useCallback(async () => {
    const mr = mediaRef.current;
    if (!mr || mr.state === "inactive") return;
    setStatus("transcribing");
    stopLiveRecog();
    mr.stop();
  }, [stopLiveRecog]);

  // start recording on open and on retry (attemptId bump)
  useEffect(() => {
    if (startedRef.current && attemptId === 0) return;
    startedRef.current = true;
    // reset state for retries
    if (attemptId > 0) {
      setStatus("listening");
      setFinalMessage("");
      setLiveTranscript("");
    }

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mr = new MediaRecorder(stream);
        chunksRef.current = [];
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        mr.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const form = new FormData();
          form.append("audio", blob, "confession.webm");
          const ac = new AbortController();
          acRef.current = ac;
          try {
            const res = await fetch("/api/voice", { method: "POST", body: form, signal: ac.signal });
            const data = await res.json();
            if (data?.transcript) {
              const transcript = String(data.transcript);
              const parsedAmount = Number(data.amountInr) || 0;
              setPendingTranscript(transcript);
              if (parsedAmount > 0) {
                addHabit({
                  upiId: "voice.entry@upi",
                  label: transcript.slice(0, 32),
                  amountInr: parsedAmount,
                  count: 1,
                  source: "voice",
                });
                setFinalMessage(`Add kar diya. "${transcript}"`);
                setStatus("saved");
                window.setTimeout(onClose, 1400);
              } else {
                // Amount nahi mila transcript mein. Ask kar lo, guess mat maaro.
                setStatus("needs-amount");
              }
            } else {
              setFinalMessage(data?.error || "Awaaz saaf nahi aayi, ek baar aur bol.");
              setStatus("error");
            }
          } catch (err) {
            if ((err as { name?: string })?.name === "AbortError") {
              // Teardown or unmount killed the request. User already moved on.
              return;
            }
            setFinalMessage("Network dhoka de gaya. Dubara try kar.");
            setStatus("error");
          } finally {
            chunksRef.current = [];
            acRef.current = null;
            if (streamRef.current) {
              streamRef.current.getTracks().forEach((t) => t.stop());
              streamRef.current = null;
            }
          }
        };
        mr.start();
        mediaRef.current = mr;
        startLiveRecog();
      } catch {
        setFinalMessage("Mic band hai bhai. Settings mein khol.");
        setStatus("error");
      }
    })();

    return () => {
      teardown();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  // ESC to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        teardown();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, teardown]);

  const handleBackdrop = () => {
    if (status === "listening") {
      stopAndTranscribe();
    } else {
      teardown();
      onClose();
    }
  };

  const promptText =
    status === "listening"
      ? liveTranscript || "Bol bhai, sun raha hoon"
      : status === "transcribing"
        ? "Likh raha hoon..."
        : status === "needs-amount"
          ? `"${pendingTranscript}"`
          : finalMessage;

  const saveWithAmount = () => {
    const amt = Math.round(Number(amountInput));
    if (!amt || amt <= 0) return;
    addHabit({
      upiId: "voice.entry@upi",
      label: pendingTranscript.slice(0, 32),
      amountInr: amt,
      count: 1,
      source: "voice",
    });
    setFinalMessage(`Add kar diya. ₹${amt} ${pendingTranscript.slice(0, 20)}`);
    setStatus("saved");
    window.setTimeout(onClose, 1400);
  };

  return (
    <div
      className="voice-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Voice capture"
      onClick={handleBackdrop}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "auto",
        maxWidth: "none",
        transform: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        background: "rgba(0,0,0,0.6)",
        zIndex: 120,
      }}
    >
      <div
        className="voice-popup"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => { teardown(); onClose(); }}
          aria-label="Close"
          className="voice-close"
        >
          <X size={16} />
        </button>

        <div className={`voice-ring ${status === "listening" ? "pulsing" : ""}`}>
          <Mic size={34} />
        </div>

        <div className="voice-prompt" aria-live="polite">
          {promptText}
        </div>

        <div className="voice-hint">
          {status === "listening"
            ? "Bol ke bahar tap kar ya Done daba."
            : status === "transcribing"
              ? "Saaras ko bhejaa"
              : status === "needs-amount"
                ? "Kitne ka tha? Amount nahi mila transcript mein."
                : status === "saved"
                  ? "Bahi-khata mein chadh gaya"
                  : "Dubara try kar."}
        </div>

        {status === "listening" && (
          <div
            className="voice-hint"
            style={{ fontSize: 10.5, color: "var(--ink-muted)", marginTop: -4, opacity: 0.85 }}
          >
            Live preview Google ki help se chalta hai. Pakka text Sarvam karta hai.
          </div>
        )}

        {status === "listening" && (
          <button
            type="button"
            onClick={stopAndTranscribe}
            className="cta-mini"
          >
            Done
          </button>
        )}
        {status === "needs-amount" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveWithAmount();
            }}
            style={{ display: "flex", gap: 8, width: "100%", maxWidth: 260 }}
          >
            <input
              type="number"
              inputMode="numeric"
              autoFocus
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="e.g. 200"
              aria-label="Amount in rupees"
              className="input-box"
              style={{ flex: 1, padding: "10px 12px", fontSize: 15 }}
            />
            <button
              type="submit"
              className="cta-mini"
              disabled={!amountInput || Number(amountInput) <= 0}
            >
              Save
            </button>
          </form>
        )}
        {status === "error" && (
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => {
                teardown();
                startedRef.current = false;
                setAttemptId((n) => n + 1);
              }}
              className="cta-mini"
            >
              Dubara try kar
            </button>
            <button
              type="button"
              onClick={() => { teardown(); onClose(); }}
              className="cta-mini"
              style={{ background: "transparent", color: "var(--ink)", border: "1.5px solid var(--border-ink)" }}
            >
              Band kar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
