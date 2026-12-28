"use client";

import { useEffect, useState } from "react";
import PhoneSimulator from "@/components/PhoneSimulator";

const DISCLAIMER =
  "* All brand names and logos are property of their respective owners. Demo use only, no commercial affiliation.";

export default function AppPage() {
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [shadeOpen, setShadeOpen] = useState(false);
  const [now, setNow] = useState<string>("");

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const day = d.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      const time = d.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      setNow(`${day} · ${time}`);
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Keep state in sync if the browser kicks us out of fullscreen (ESC / swipe).
  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) {
        setFullscreenActive(false);
        setShadeOpen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const enterFullscreen = () => {
    if (fullscreenActive) return;
    setFullscreenActive(true);
    // Fire fullscreen + mic permission together while the user gesture is
    // still fresh. Both are best-effort; neither blocks the other.
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      const req = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
      if (req) {
        const p = req();
        if (p && typeof (p as Promise<void>).catch === "function") {
          (p as Promise<void>).catch(() => {});
        }
      }
    } catch {
      // iOS Safari / policy denied — state is already flipped.
    }
    // Pre-prompt BOTH mic + rear camera so the user grants them once up front,
    // instead of being surprised later when they tap Kya bolta hai? (needs mic)
    // or Scan Bill (needs camera). Each release the stream immediately — we
    // only needed the permission grant, not an active recording.
    //   getUserMedia fails silently on HTTP origins (dev LAN); on HTTPS (prod)
    //   the browser shows its native permission prompts.
    const askGum = (constraints: MediaStreamConstraints) => {
      try {
        if (!navigator?.mediaDevices?.getUserMedia) return;
        navigator.mediaDevices
          .getUserMedia(constraints)
          .then((stream) => {
            stream.getTracks().forEach((t) => t.stop());
          })
          .catch(() => {
            // Denied / blocked / no device — downstream features will handle
            // their own error paths when the user actually invokes them.
          });
      } catch {
        // Ignore — permissions pre-prompt is best-effort.
      }
    };
    askGum({ audio: true });
    // Camera pre-grant is phone-only: on mobile the rear camera is the real
    // Scan Bill viewfinder. On PC, Scan Bill uses a static demo image and
    // never touches the webcam — so don't surprise desktop users with a
    // camera permission prompt they'll never need.
    const onPhone = typeof window !== "undefined" && window.innerWidth <= 560;
    if (onPhone) {
      askGum({ video: { facingMode: { ideal: "environment" } } });
    }
  };

  const exitFullscreen = () => {
    setFullscreenActive(false);
    setShadeOpen(false);
    try {
      const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> };
      const exit = doc.exitFullscreen?.bind(doc) ?? doc.webkitExitFullscreen?.bind(doc);
      if (document.fullscreenElement && exit) {
        const p = exit();
        if (p && typeof (p as Promise<void>).catch === "function") {
          (p as Promise<void>).catch(() => {});
        }
      }
    } catch {
      // Ignore.
    }
  };

  return (
    <div
      className={`rokda-app-page${fullscreenActive ? " rokda-fs-on" : ""}`}
      style={{
        height: "100dvh",
        width: "100vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "calc(env(safe-area-inset-top) + 16px) 10px calc(env(safe-area-inset-bottom) + 72px)",
        background:
          "linear-gradient(180deg, rgba(10,14,12,0.96) 0%, rgba(15,23,20,0.94) 100%)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        html, body { height: 100%; overflow: hidden; }

        /* Desktop baseline — gate + shade hotspot never show, simulator un-blurred. */
        .rokda-gate,
        .rokda-shade-hotspot { display: none; }
        .rokda-sim-wrap { transition: filter 260ms ease, opacity 260ms ease; }

        @media (max-width: 560px) {
          .rokda-app-page { padding: 0 !important; }
          .rokda-app-attribution { display: none !important; }

          /* Gate (fullscreen-prompt landing) shows by default on phones;
             hides as soon as the user enters fullscreen. */
          .rokda-gate {
            display: flex;
            position: fixed;
            inset: 0;
            z-index: 90;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 18px;
            padding: 24px;
            background: radial-gradient(
              ellipse at center,
              rgba(5, 150, 105, 0.22) 0%,
              rgba(10, 14, 12, 0.72) 55%,
              rgba(10, 14, 12, 0.94) 100%
            );
            animation: rokda-gate-fade 300ms ease-out;
          }
          .rokda-app-page.rokda-fs-on .rokda-gate { display: none; }

          /* Simulator blurred behind the gate until the user opts in. */
          .rokda-sim-wrap {
            filter: blur(14px) brightness(0.85);
            opacity: 0.55;
            pointer-events: none;
          }
          .rokda-app-page.rokda-fs-on .rokda-sim-wrap {
            filter: none;
            opacity: 1;
            pointer-events: auto;
          }

          /* Top 36px tap strip for pulling the notification shade. */
          .rokda-app-page.rokda-fs-on .rokda-shade-hotspot { display: block; }
        }

        @keyframes rokda-gate-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .rokda-gate-tagline {
          font-family: var(--font-mono, ui-monospace, monospace);
          color: rgba(255,255,255,0.78);
          font-size: 12px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-align: center;
        }
        .rokda-gate-button {
          padding: 16px 28px;
          font-size: 15px;
          font-weight: 800;
          font-family: var(--font-display, system-ui, sans-serif);
          letter-spacing: 0.02em;
          color: #0f1714;
          background: #ffffff;
          border: 2.5px solid #ffffff;
          border-radius: 999px;
          box-shadow:
            0 0 0 1px rgba(5, 150, 105, 0.45),
            0 10px 30px -8px rgba(5, 150, 105, 0.55),
            0 4px 14px -2px rgba(0, 0, 0, 0.5);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-align: center;
          max-width: 90vw;
          animation: rokda-gate-pulse 2.2s ease-in-out infinite;
        }
        .rokda-gate-button:active { transform: translateY(1px); }
        @keyframes rokda-gate-pulse {
          0%, 100% { box-shadow: 0 0 0 1px rgba(5,150,105,0.45), 0 10px 30px -8px rgba(5,150,105,0.55), 0 4px 14px -2px rgba(0,0,0,0.5); }
          50%      { box-shadow: 0 0 0 1px rgba(5,150,105,0.85), 0 14px 42px -6px rgba(5,150,105,0.75), 0 4px 14px -2px rgba(0,0,0,0.5); }
        }
        .rokda-gate-perms {
          max-width: 300px;
          text-align: center;
          color: rgba(255,255,255,0.72);
          font-size: 13px;
          line-height: 1.45;
          font-family: var(--font-display, system-ui, sans-serif);
          font-weight: 600;
        }
        .rokda-gate-perms strong {
          color: #ffffff;
          font-weight: 800;
        }
        .rokda-gate-note {
          position: absolute;
          bottom: calc(env(safe-area-inset-bottom) + 14px);
          left: 20px;
          right: 20px;
          text-align: center;
          color: rgba(255,255,255,0.58);
          font-size: 10.5px;
          line-height: 1.45;
          font-family: var(--font-mono, ui-monospace, monospace);
        }

        .rokda-shade-hotspot {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 36px;
          z-index: 95;
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
        }

        .rokda-shade-backdrop {
          position: fixed;
          inset: 0;
          z-index: 110;
          background: rgba(0,0,0,0.42);
          animation: rokda-backdrop-fade 180ms ease-out;
        }
        @keyframes rokda-backdrop-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .rokda-shade {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 120;
          background: linear-gradient(180deg, #0b1411 0%, #111c17 80%, #0b1411 100%);
          color: #ffffff;
          padding: calc(env(safe-area-inset-top) + 18px) 18px 10px;
          border-bottom-left-radius: 20px;
          border-bottom-right-radius: 20px;
          box-shadow: 0 16px 36px -10px rgba(0,0,0,0.55);
          animation: rokda-shade-down 220ms cubic-bezier(0.22, 1, 0.36, 1);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        @keyframes rokda-shade-down {
          from { transform: translateY(-100%); }
          to { transform: translateY(0); }
        }
        .rokda-shade-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 11px;
          color: rgba(255,255,255,0.6);
          letter-spacing: 0.04em;
        }
        .rokda-shade-empty {
          font-size: 13px;
          color: rgba(255,255,255,0.68);
          text-align: center;
          padding: 10px 0 4px;
        }
        .rokda-shade-exit {
          align-self: center;
          margin-top: 4px;
          padding: 11px 22px;
          font-size: 13.5px;
          font-weight: 800;
          font-family: var(--font-display, system-ui, sans-serif);
          letter-spacing: 0.02em;
          color: #ffffff;
          background: #dc2626;
          border: none;
          border-radius: 999px;
          cursor: pointer;
          box-shadow: 0 6px 18px -4px rgba(220, 38, 38, 0.55);
        }
        .rokda-shade-exit:active { transform: translateY(1px); }
        .rokda-shade-handle {
          align-self: center;
          width: 44px;
          height: 4px;
          border-radius: 2px;
          background: rgba(255,255,255,0.3);
          margin-top: 2px;
        }
      `}</style>

      <div className="rokda-sim-wrap">
        <PhoneSimulator />
      </div>

      <div className="rokda-gate" role="dialog" aria-label="Enter fullscreen app experience">
        <div className="rokda-gate-tagline">Rokda · live demo</div>
        <button
          type="button"
          className="rokda-gate-button"
          onClick={enterFullscreen}
          style={{ touchAction: "manipulation", WebkitTapHighlightColor: "rgba(5, 150, 105, 0.35)" }}
        >
          Enter Fullscreen Experience →
        </button>
        <div className="rokda-gate-perms">
          This demo uses your voice and bill-scan camera. Tap above to allow
          {" "}<strong>mic</strong>, <strong>camera</strong> + go <strong>fullscreen</strong>.
        </div>
        <div className="rokda-gate-note">{DISCLAIMER}</div>
      </div>

      <button
        type="button"
        className="rokda-shade-hotspot"
        aria-label="Open notifications"
        onClick={() => setShadeOpen(true)}
      />

      {shadeOpen && (
        <>
          <div
            className="rokda-shade-backdrop"
            onClick={() => setShadeOpen(false)}
            aria-hidden
          />
          <div className="rokda-shade" role="dialog" aria-label="Notifications">
            <div className="rokda-shade-meta">
              <span>{now}</span>
              <span>Silent</span>
            </div>
            <div className="rokda-shade-empty">No new notifications</div>
            <button type="button" className="rokda-shade-exit" onClick={exitFullscreen}>
              Exit Fullscreen
            </button>
            <div className="rokda-shade-handle" aria-hidden />
          </div>
        </>
      )}

      <div
        aria-hidden
        className="rokda-app-attribution"
        style={{
          position: "fixed",
          right: 12,
          bottom: "calc(env(safe-area-inset-bottom) + 8px)",
          maxWidth: 460,
          textAlign: "right",
          color: "rgba(255,255,255,0.45)",
          fontSize: 10,
          lineHeight: 1.4,
          fontFamily: "var(--font-mono, ui-monospace, monospace)",
          pointerEvents: "none",
          zIndex: 10,
        }}
      >
        {DISCLAIMER}
      </div>
    </div>
  );
}
