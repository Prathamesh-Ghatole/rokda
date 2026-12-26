"use client";

import React, { useEffect, useRef, useState } from "react";
import { Phone, PhoneOff, MicOff, Mic } from "lucide-react";
import { useRokda } from "@/lib/store";
import { startPhoneRingtone, stopPhoneRingtone } from "@/lib/ringtone";

const RING_VIBRATION_PATTERN = [800, 400, 800, 400, 800, 400, 800, 400, 800, 400];

function formatCallTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function IncomingCallOverlay() {
  const { incomingCall, acceptIncomingCall, declineIncomingCall, finishIncomingCall } = useRokda();
  const [phase, setPhase] = useState<"ringing" | "in_call">("ringing");
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const endTimerRef = useRef<number | null>(null);

  const stopMedia = () => {
    stopPhoneRingtone();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(0);
    }
    if (endTimerRef.current) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  // Reset state, fire 5-ring vibrate cadence, and arm 15s auto-decline when a new call opens
  useEffect(() => {
    if (!incomingCall?.open) {
      stopMedia();
      setPhase("ringing");
      setMuted(false);
      setElapsedSec(0);
      setTypedCount(0);
      return;
    }

    setPhase("ringing");
    setMuted(false);
    setElapsedSec(0);
    setTypedCount(0);
    startPhoneRingtone();

    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(RING_VIBRATION_PATTERN);
      } catch {
        // Ignore on desktop / unsupported browsers
      }
    }

    const autoDeclineTimer = window.setTimeout(() => {
      stopMedia();
      declineIncomingCall();
    }, 15_000);

    return () => {
      window.clearTimeout(autoDeclineTimer);
      stopMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingCall?.open, incomingCall?.lineId, incomingCall?.caller]);

  // In-call elapsed timer + letter-by-letter Hinglish subtitle typewriter
  useEffect(() => {
    if (!incomingCall?.open || phase !== "in_call") return;

    const tick = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    const textLen = incomingCall.text.length;
    const stepMs = Math.max(28, Math.min(55, Math.floor(4500 / Math.max(1, textLen))));
    const typer = window.setInterval(() => {
      setTypedCount((c) => (c >= textLen ? textLen : c + 1));
    }, stepMs);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(typer);
    };
  }, [incomingCall?.open, incomingCall?.text, phase]);

  // Play cloned audio or pre-baked MP3 through Web Audio bandpass phone-EQ filter (1700Hz, Q 0.5)
  useEffect(() => {
    if (!incomingCall?.open || phase !== "in_call") return;
    if (incomingCall.loadingLiveAudio) return;

    const src = incomingCall.audioBase64
      ? `data:${incomingCall.mimeType || "audio/wav"};base64,${incomingCall.audioBase64}`
      : incomingCall.audioUrl || "";

    const scheduleSubtitleOnlyEnd = () => {
      const readMs = Math.max(4800, incomingCall.text.length * 65);
      endTimerRef.current = window.setTimeout(() => {
        stopMedia();
        finishIncomingCall();
      }, readMs);
    };

    if (!src) {
      scheduleSubtitleOnlyEnd();
      return;
    }

    const audio = new Audio(src);
    audio.crossOrigin = "anonymous";
    audioElRef.current = audio;

    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaElementSource(audio);
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 1700;
        filter.Q.value = 0.5;
        source.connect(filter);
        filter.connect(ctx.destination);
      }
    } catch {
      // Fall back to direct audio element playback if Web Audio routing is blocked
    }

    audio.onended = () => {
      endTimerRef.current = window.setTimeout(() => {
        stopMedia();
        finishIncomingCall();
      }, 450);
    };
    audio.onerror = () => {
      // No pre-baked MP3 or offline: continue call theater with live Hinglish subtitles (never fake TTS!)
      scheduleSubtitleOnlyEnd();
    };
    audio.play().catch(() => {
      scheduleSubtitleOnlyEnd();
    });

    return () => {
      if (endTimerRef.current) {
        window.clearTimeout(endTimerRef.current);
        endTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingCall?.open, incomingCall?.audioBase64, incomingCall?.audioUrl, incomingCall?.loadingLiveAudio, phase]);

  if (!incomingCall?.open) return null;

  const isPapa = incomingCall.caller === "papa";
  const callerLabel = isPapa ? "PAPA" : "MUMMY";
  const callerInitial = isPapa ? "P" : "M";

  const handleAccept = () => {
    stopPhoneRingtone();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(0);
    }
    acceptIncomingCall();
    setPhase("in_call");
  };

  const handleDecline = () => {
    stopMedia();
    declineIncomingCall();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioElRef.current) {
      audioElRef.current.muted = next;
    }
  };

  const handleEndEarly = () => {
    stopMedia();
    finishIncomingCall();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Simulated call from Rokda Bhai, not a real call"
      className="incoming-call-screen"
    >
      {/* Top Status */}
      <div style={{ textAlign: "center", paddingTop: 28 }}>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 12,
            letterSpacing: "0.12em",
            color: "rgba(255,255,255,0.68)",
            textTransform: "uppercase",
          }}
        >
          {phase === "ringing" ? "Incoming call" : formatCallTime(elapsedSec)}
        </div>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 38,
            fontWeight: 800,
            color: "#ffffff",
            marginTop: 8,
            letterSpacing: "-0.02em",
          }}
        >
          {callerLabel}
        </h2>
        <div style={{ fontSize: 13.5, color: "rgba(255,255,255,0.65)", marginTop: 4, fontWeight: 600 }}>
          Mobile · HOME
        </div>
      </div>

      {/* Center Contact Avatar + Live Subtitle */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, padding: "0 24px" }}>
        <div
          className={phase === "ringing" ? "call-avatar-ring" : ""}
          style={{
            width: 118,
            height: 118,
            borderRadius: "50%",
            background: muted ? "#374151" : isPapa ? "#1f2937" : "#3f2424",
            border: "2.5px solid rgba(255,255,255,0.28)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--font-display)",
            fontSize: 48,
            fontWeight: 800,
            color: "#ffffff",
            filter: muted ? "grayscale(1)" : undefined,
          }}
        >
          {callerInitial}
        </div>

        {phase === "ringing" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "rgba(255,255,255,0.75)", fontSize: 13.5, fontWeight: 700 }}>
            <span>{callerLabel} calling</span>
            <span className="ring-dots" aria-hidden="true">
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </span>
          </div>
        ) : (
          <div
            style={{
              width: "100%",
              maxWidth: 340,
              minHeight: 74,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.18)",
              borderRadius: 10,
              padding: "12px 14px",
              textAlign: "center",
            }}
          >
            <div className="devanagari-eyebrow" style={{ color: "#ffffff", fontSize: 15, lineHeight: 1.5, fontWeight: 700 }}>
              “{incomingCall.text.slice(0, typedCount)}”
            </div>
            {incomingCall.loadingLiveAudio && (
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>
                Connecting voice...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Controls + Chalk Footer */}
      <div style={{ width: "100%", maxWidth: 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, paddingBottom: 24 }}>
        {phase === "ringing" ? (
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 18px" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={handleDecline}
                aria-label="Decline call"
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <PhoneOff size={24} />
              </button>
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", fontWeight: 700 }}>Decline</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={handleAccept}
                aria-label="Accept call"
                className="call-accept-btn"
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Phone size={28} />
              </button>
              <span style={{ fontSize: 12, color: "#ffffff", fontWeight: 800 }}>Accept</span>
            </div>
          </div>
        ) : (
          <div style={{ width: "100%", display: "flex", justifyContent: "space-around", alignItems: "center" }}>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? "Unmute call" : "Mute call"}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                background: "none",
                border: "none",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: muted ? "#ffffff" : "rgba(255,255,255,0.14)",
                  color: muted ? "#0f1714" : "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {muted ? <MicOff size={22} /> : <Mic size={22} />}
              </span>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{muted ? "Muted" : "Mute"}</span>
            </button>

            <button
              type="button"
              onClick={handleEndEarly}
              aria-label="End call"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                background: "none",
                border: "none",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  background: "#dc2626",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PhoneOff size={24} />
              </span>
              <span style={{ fontSize: 12, fontWeight: 700 }}>End</span>
            </button>
          </div>
        )}

        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            color: "rgba(255,255,255,0.42)",
            letterSpacing: "0.04em",
          }}
        >
          ·Rokda Bhai bulaa raha hai
        </div>
      </div>
    </div>
  );
}
