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

const BILL_IMAGE_URL = "/demo/bill-on-table.jpg";
const EASTER_IMAGE_URL = "/demo/easter-monkey.jpg";
const EASTER_DURATION_MS = 2000;

export function ScanCamera({ open, onClose, onResult }: ScanCameraProps) {
  const [phase, setPhase] = useState<"idle" | "flash" | "processing" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [imageMissing, setImageMissing] = useState(false);
  const [easterActive, setEasterActive] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const easterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setPhase("idle");
      setErrorMsg("");
      setEasterActive(false);
      abortRef.current?.abort();
      if (easterTimerRef.current !== null) {
        window.clearTimeout(easterTimerRef.current);
        easterTimerRef.current = null;
      }
      return;
    }
    // Camera just opened — flash the monkey easter egg for 2s, then reveal
    // the real "camera" viewfinder underneath.
    setEasterActive(true);
    easterTimerRef.current = window.setTimeout(() => {
      setEasterActive(false);
      easterTimerRef.current = null;
    }, EASTER_DURATION_MS);
    return () => {
      abortRef.current?.abort();
      if (easterTimerRef.current !== null) {
        window.clearTimeout(easterTimerRef.current);
        easterTimerRef.current = null;
      }
    };
  }, [open]);

  if (!open) return null;

  const handleShutter = async () => {
    if (phase !== "idle") return;
    setPhase("flash");
    setErrorMsg("");

    try {
      const imgRes = await fetch(BILL_IMAGE_URL);
      if (!imgRes.ok) throw new Error("bill_image_missing");
      const blob = await imgRes.blob();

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

      if (!scanRes.ok) throw new Error("scan_failed");
      const data = (await scanRes.json()) as ScanResult;
      onResult(data);
      onClose();
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const code = (err as Error).message;
      setErrorMsg(
        code === "bill_image_missing"
          ? "Bill ka image nahi mila. public/demo/bill-on-table.jpg rakh."
          : "Bill padh nahi paaya. Phir try kar."
      );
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
        <span style={{ opacity: 0.68 }}>Bill scan</span>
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
        {!imageMissing ? (
          <img
            src={BILL_IMAGE_URL}
            alt=""
            onError={() => setImageMissing(true)}
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "cover",
              width: "100%",
              height: "100%",
            }}
          />
        ) : (
          <div
            style={{
              color: "#fff",
              textAlign: "center",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              letterSpacing: "0.1em",
              padding: 24,
              opacity: 0.7,
            }}
          >
            BILL KA IMAGE CHAHIYE
            <div style={{ marginTop: 10, fontSize: 10, opacity: 0.6 }}>
              public/demo/bill-on-table.jpg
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
          Tap to scan
        </div>
      </div>

      {/* Easter egg: monkey selfie flashes full-cover for 2s whenever the
          camera opens. Fades out gracefully and the real viewfinder takes over. */}
      {easterActive && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 200,
            background: "#000",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            animation: "scan-easter-fade 240ms ease-out both",
          }}
        >
          <img
            src={EASTER_IMAGE_URL}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        </div>
      )}

      <style>{`
        @keyframes scan-easter-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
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
