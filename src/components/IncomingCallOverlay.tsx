"use client";

import { useEffect, useRef, useState } from "react";
import { useRokda } from "@/lib/store";
import { startPhoneRingtone, stopPhoneRingtone } from "@/lib/ringtone";
import { Icon } from "./shell/art";
import { useShell } from "./shell/Shell";

const RING_VIBRATION_PATTERN = [800, 400, 800, 400, 800, 400, 800, 400, 800, 400];

function formatCallTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function IncomingCallOverlay() {
  const { t } = useShell();
  const { incomingCall, acceptIncomingCall, declineIncomingCall, finishIncomingCall } = useRokda();
  const [phase, setPhase] = useState<"ringing" | "in_call">("ringing");
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const endTimerRef = useRef<number | null>(null);

  // Preload demo MP3s on mount so Test Call & Demo play at 0ms latency
  useEffect(() => {
    if (typeof window === "undefined") return;
    ["/audio/incoming-call/test-call.mp3", "/audio/landing-mummy-call.mp3"].forEach((url) => {
      const a = new Audio(url);
      a.preload = "auto";
      a.load();
    });
  }, []);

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
  };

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

  // Play cloned audio or preloaded MP3 directly so audio starts at 0ms with zero muted-AudioContext traps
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
    audio.preload = "auto";
    audioElRef.current = audio;

    audio.onended = () => {
      endTimerRef.current = window.setTimeout(() => {
        stopMedia();
        finishIncomingCall();
      }, 400);
    };
    audio.onerror = () => {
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

  const caller = incomingCall.callerDisplayName || (incomingCall.caller === "papa" ? "Papa" : "Mummy");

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

  const ringing = phase === "ringing";
  return (
    <dialog
      ref={(d) => {
        if (!d || d.open) return;
        d.showModal();
        d.querySelector<HTMLElement>(".pick")?.focus();
      }}
      className="call"
      aria-label={`${caller}. ${t.notReal}`}
      onCancel={(e) => {
        e.preventDefault();
        if (ringing) handleDecline();
        else handleEndEarly();
      }}
    >
      <p className="num" role={ringing ? "status" : "timer"}>
        {ringing ? t.callIn : formatCallTime(elapsedSec)}
      </p>
      <h2 className="hero">{caller}</h2>
      <div className="ring" data-ringing={ringing || undefined} data-quiet={muted || undefined} aria-hidden="true">
        {[...caller][0]?.toUpperCase()}
      </div>
      <p className="said">{!ringing && incomingCall.text.slice(0, typedCount)}</p>
      <div className="keys">
        {ringing ? (
          <>
            <button type="button" className="hang" onClick={handleDecline} aria-label={t.decline}>
              <Icon name="phone" />
            </button>
            <button type="button" className="pick" onClick={handleAccept} aria-label={t.accept}>
              <Icon name="phone" />
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={handleToggleMute} aria-label={muted ? t.unmute : t.mute}>
              <Icon name={muted ? "silent" : "sound"} />
            </button>
            <button type="button" className="hang" onClick={handleEndEarly} aria-label={t.decline}>
              <Icon name="phone" />
            </button>
          </>
        )}
      </div>
      <p className="q">{t.notReal}</p>
    </dialog>
  );
}
