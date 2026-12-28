"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Camera as CameraIcon } from "lucide-react";

interface ReceiptItem {
  name: string;
  priceInr: number;
}

interface ScanResult {
  title?: string;
  items?: ReceiptItem[];
  totalInr?: number;
}

interface ScanCameraProps {
  open: boolean;
  onClose: () => void;
  onResult: (data: ScanResult) => void;
}

// Canned result returned client-side when the user "scans" without a live
// camera. Burns zero Document AI / LLM budget — the same desktop demo was
// previously sending the exact same image to Sarvam on every single tap.
const DEMO_BILL_RESULT: ScanResult = {
  title: "Behrouz Biryani · Koramangala",
  totalInr: 1240,
  items: [
    { name: "Hyderabadi Mutton Biryani (1×)", priceInr: 520 },
    { name: "Dum Chicken Biryani (1×)", priceInr: 440 },
    { name: "Phirni", priceInr: 180 },
    { name: "Packaging + Taxes", priceInr: 100 },
  ],
};

export function ScanCamera({ open, onClose, onResult }: ScanCameraProps) {
  const [phase, setPhase] = useState<"idle" | "flash" | "processing" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [imageMissing, setImageMissing] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLiveMode(false);
  };

  useEffect(() => {
    if (!open) {
      setPhase("idle");
      setErrorMsg("");
      abortRef.current?.abort();
      stopStream();
      return;
    }
    // Try to open the rear camera on mobile. If it fails (desktop, no
    // permission, no camera), silently fall back to the static demo image.
    let cancelled = false;
    (async () => {
      if (!navigator?.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setLiveMode(true);
      } catch {
        // Permission denied / no camera / insecure origin — static-image fallback.
      }
    })();
    return () => {
      cancelled = true;
      abortRef.current?.abort();
      stopStream();
    };
  }, [open]);

  if (!open) return null;

  const captureFrameBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const v = videoRef.current;
      if (!v || !v.videoWidth || !v.videoHeight) {
        reject(new Error("video_not_ready"));
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("canvas_unsupported"));
        return;
      }
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) reject(new Error("blob_failed"));
          else resolve(blob);
        },
        "image/jpeg",
        0.92,
      );
    });
  };

  const handleShutter = async () => {
    if (phase !== "idle") return;
    setPhase("flash");
    setErrorMsg("");

    // No live camera (desktop / permission denied) — short-circuit with a
    // canned demo result so we don't burn Sarvam Document AI + reasoning
    // budget on the exact same static demo image every single tap.
    if (!liveMode) {
      setPhase("processing");
      // Tiny fake-processing pause so the UX still feels like a scan.
      await new Promise((r) => window.setTimeout(r, 700));
      onResult(DEMO_BILL_RESULT);
      onClose();
      return;
    }

    try {
      const blob = await captureFrameBlob();

      setPhase("processing");
      const ac = new AbortController();
      abortRef.current = ac;

      const form = new FormData();
      form.append("file", blob, "bill.jpg");

      const scanRes = await fetch("/api/scan-bill", {
        method: "POST",
        body: form,
        signal: ac.signal,
      });

      if (!scanRes.ok) {
        // Surface the server's human-friendly message (e.g. "not_a_bill")
        // so the user sees why the scan was rejected instead of a generic
        // "try again".
        let serverMsg = "";
        try {
          const errBody = (await scanRes.json()) as { error?: string; message?: string };
          serverMsg = errBody.message || "";
        } catch {
          // Non-JSON body; fall through to the generic error.
        }
        const err = new Error(serverMsg || "scan_failed");
        err.name = "ScanServerError";
        throw err;
      }
      const data = (await scanRes.json()) as ScanResult;
      onResult(data);
      onClose();
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const e = err as Error;
      let msg: string;
      if (e.name === "ScanServerError" && e.message && e.message !== "scan_failed") {
        msg = e.message;
      } else if (e.message === "bill_image_missing") {
        msg = "Bill ka image nahi mila. public/demo/bill-on-table.jpg rakh.";
      } else if (e.message === "video_not_ready") {
        msg = "Camera abhi ready nahi, thoda ruk ke phir try kar.";
      } else {
        msg = "Bill padh nahi paaya. Phir try kar.";
      }
      setErrorMsg(msg);
      setPhase("error");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan bill camera"
      style={{
        position: "absolute",
        inset: 0,
        background: "#000",
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        overflow: "hidden",
      }}
    >
      {/* Top bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          color: "#fff",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
        }}
      >
        <span style={{ opacity: 0.68 }}>{liveMode ? "Live · Bill scan" : "Bill scan"}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          style={{
            background: "none",
            border: "none",
            color: "#fff",
            cursor: "pointer",
            padding: 4,
            display: "inline-flex",
          }}
        >
          <X size={22} />
        </button>
      </div>

      {/* Viewfinder */}
      <div
        style={{
          flex: 1,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          animation:
            phase === "flash" ? "scan-handjerk 240ms cubic-bezier(.36,.07,.19,.97) both" : undefined,
        }}
      >
        {/* Live camera stream when available. */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: liveMode ? "block" : "none",
            background: "#000",
          }}
        />

        {/* No camera available — clean dark viewfinder with a hint. We don't
            render the demo bill image anymore (felt fake and misleading). On
            desktop the shutter still submits the static demo image under the
            hood for the scan flow, but the user never sees it. */}
        {!liveMode && (
          <div
            style={{
              color: "rgba(255,255,255,0.82)",
              textAlign: "center",
              fontFamily: "var(--font-display, system-ui, sans-serif)",
              padding: 24,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <CameraIcon size={40} color="rgba(255,255,255,0.5)" />
            <div style={{ fontSize: 15, fontWeight: 700 }}>
              Bill ko frame mein le
            </div>
            <div
              style={{
                fontSize: 11,
                opacity: 0.6,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                maxWidth: 240,
                lineHeight: 1.5,
              }}
            >
              Phone pe open kar · real camera milega
            </div>
          </div>
        )}

        {/* 4-corner viewfinder brackets */}
        <ViewfinderBrackets />

        {/* Flash */}
        {phase === "flash" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "#fff",
              opacity: 0.85,
              animation: "scan-flash 180ms ease-out forwards",
            }}
          />
        )}

        {/* Processing overlay */}
        {phase === "processing" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
              color: "#fff",
            }}
          >
            <Spinner />
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              Bill padh raha hai...
            </div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10.5,
                opacity: 0.7,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Sarvam Document AI
            </div>
          </div>
        )}

        {/* Error overlay */}
        {phase === "error" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.75)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
              padding: 24,
              textAlign: "center",
              color: "#fff",
            }}
          >
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>
              {errorMsg}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setPhase("idle");
                  setErrorMsg("");
                }}
                style={{
                  background: "#059669",
                  color: "#fff",
                  border: "2.5px solid #0f1714",
                  borderRadius: 2,
                  padding: "8px 14px",
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  boxShadow: "3px 3px 0 #0f1714",
                }}
              >
                Phir try kar
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: "transparent",
                  color: "#fff",
                  border: "2.5px solid rgba(255,255,255,0.4)",
                  borderRadius: 2,
                  padding: "8px 14px",
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Band kar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom shutter bar */}
      <div
        style={{
          padding: "22px 16px 28px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={handleShutter}
          disabled={phase !== "idle"}
          aria-label="Capture bill"
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "#fff",
            border: "4px solid rgba(255,255,255,0.4)",
            cursor: phase === "idle" ? "pointer" : "not-allowed",
            opacity: phase === "idle" ? 1 : 0.6,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
            outline: "none",
            touchAction: "manipulation",
          }}
        >
          <span
            style={{
              width: 54,
              height: 54,
              borderRadius: "50%",
              background: "#fff",
              boxShadow: "inset 0 0 0 2px #0f1714",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CameraIcon size={20} color="#0f1714" />
          </span>
        </button>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10.5,
            color: "rgba(255,255,255,0.65)",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          {liveMode ? "Tap to click" : "Tap to scan"}
        </div>
      </div>

      <style>{`
        @keyframes scan-flash {
          0% { opacity: 0.85; }
          100% { opacity: 0; }
        }
        @keyframes scan-handjerk {
          0% { transform: translate(0, 0) rotate(0deg); }
          15% { transform: translate(-3px, -2px) rotate(-0.6deg); }
          30% { transform: translate(4px, 1px) rotate(0.8deg); }
          45% { transform: translate(-2px, 3px) rotate(-0.4deg); }
          60% { transform: translate(3px, -1px) rotate(0.5deg); }
          75% { transform: translate(-1px, 2px) rotate(-0.2deg); }
          100% { transform: translate(0, 0) rotate(0deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes scan-handjerk {
            0%, 100% { transform: translate(0, 0); }
          }
        }
      `}</style>
    </div>
  );
}

function ViewfinderBrackets() {
  const b: React.CSSProperties = {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: "#fff",
    borderStyle: "solid",
  };
  return (
    <>
      <span style={{ ...b, top: 16, left: 16, borderWidth: "3px 0 0 3px" }} />
      <span style={{ ...b, top: 16, right: 16, borderWidth: "3px 3px 0 0" }} />
      <span style={{ ...b, bottom: 16, left: 16, borderWidth: "0 0 3px 3px" }} />
      <span style={{ ...b, bottom: 16, right: 16, borderWidth: "0 3px 3px 0" }} />
    </>
  );
}

function Spinner() {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        border: "3px solid rgba(255,255,255,0.25)",
        borderTopColor: "#fff",
        animation: "scan-spin 0.9s linear infinite",
      }}
    >
      <style>{`
        @keyframes scan-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
