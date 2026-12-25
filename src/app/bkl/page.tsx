"use client";

import React, { useRef, useState } from "react";
import { Mic, Square, ShieldCheck } from "lucide-react";
import { useRokda } from "@/lib/store";

export default function BklPage() {
  const { state, persona, addHabit } = useRokda();
  const [recording, setRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [smsText, setSmsText] = useState(
    "Rs. 18.00 debited from A/c 12345678901234 to raju.pan@okaxis via UPI. OTP is 482910."
  );
  const [parsedPreview, setParsedPreview] = useState<{
    merchant: string;
    amountInr: number;
    upiId?: string;
    redactedText: string;
    roast?: string;
  } | null>(null);
  const [loadingParse, setLoadingParse] = useState(false);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const toggleRecording = async () => {
    if (recording && mediaRef.current) {
      mediaRef.current.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setVoiceStatus("Listening...");
        const form = new FormData();
        form.append("audio", blob, "confession.webm");
        try {
          const res = await fetch("/api/voice", { method: "POST", body: form });
          const data = await res.json();
          if (data?.transcript) {
            setVoiceStatus(`Heard: "${data.transcript}"`);
            addHabit({
              upiId: "voice.entry@upi",
              label: data.transcript.slice(0, 32),
              amountInr: data.amountInr || 50,
              count: 1,
              source: "voice",
            });
          } else {
            setVoiceStatus(data?.error || "Could not hear clearly. Try again.");
          }
        } catch {
          setVoiceStatus("Voice request failed. Check connection.");
        }
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
      setVoiceStatus("Speak now (e.g. '₹125 Monster liya')...");
    } catch {
      setVoiceStatus("Mic permission blocked in browser.");
    }
  };

  const handleParseReceipt = async () => {
    setLoadingParse(true);
    try {
      const res = await fetch("/api/parse-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: smsText,
          source: "sms",
          ageGroup: state.ageGroup,
          slang: persona.slangKey,
          recentRoasts: state.recentRoasts,
        }),
      });
      const data = await res.json();
      if (data?.parsed) {
        setParsedPreview({
          merchant: data.parsed.merchant,
          amountInr: data.parsed.amountInr,
          upiId: data.parsed.upiId,
          redactedText: data.parsed.rawText,
          roast: data.roast,
        });
        addHabit({
          upiId: data.parsed.upiId || data.parsed.merchant,
          label: data.parsed.merchant,
          amountInr: data.parsed.amountInr || 0,
          count: 1,
          source: "sms",
        });
      }
    } finally {
      setLoadingParse(false);
    }
  };

  return (
    <>
      {/* 1. Bahi-Khata Ledger (BKL) FIRST */}
      <section className="card-khata">
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>Bahi-Khata Ledger (BKL)</h2>
        <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 12 }}>
          Your repeat spends, remembered automatically.
        </div>

        {state.habits.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>Clean slate. No leaks logged yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {state.habits.map((h) => (
              <div
                key={h.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  background: "var(--bg-canvas)",
                  border: "2px solid var(--border-ink)",
                  borderRadius: 11,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                    {h.upiId} <span className="tag red" style={{ marginLeft: 4 }}>{h.label} · {h.count}×</span>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--ink-muted)", marginTop: 3 }}>
                    {h.lastSeen} · Monthly burn ₹{(h.amountInr * h.count).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rupee" style={{ fontWeight: 800, fontSize: 16, color: "var(--accent-sindoor)" }}>
                  ₹{h.amountInr}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Voice Expense Recorder SECOND */}
      <section className="card" style={{ background: "var(--accent-haldi)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{persona.voiceTitle}</div>
            <div style={{ fontSize: 12, color: "var(--ink-2)" }}>{persona.voiceSub}</div>
          </div>
          <button
            className={`duo-btn ${recording ? "danger" : "ghost"}`}
            style={{ padding: "10px 14px", fontSize: 12 }}
            onClick={toggleRecording}
          >
            {recording ? <Square size={15} /> : <Mic size={15} />}
            {recording ? "Stop" : "Speak"}
          </button>
        </div>
        {voiceStatus && (
          <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 700, background: "rgba(255,255,255,0.7)", padding: "7px 10px", borderRadius: 8 }}>
            {voiceStatus}
          </div>
        )}
      </section>

      {/* Bank SMS / Gmail Parser + Live DPDP OTP Redaction */}
      <section className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, color: "var(--accent-note)", marginBottom: 6 }}>
          <ShieldCheck size={14} />
          PASTE BANK SMS OR RECEIPT
        </div>
        <textarea
          className="input-box"
          rows={3}
          value={smsText}
          onChange={(e) => setSmsText(e.target.value)}
        />
        <button
          className="duo-btn"
          style={{ width: "100%", marginTop: 10 }}
          disabled={loadingParse}
          onClick={handleParseReceipt}
        >
          {loadingParse ? "Reading..." : "Add to BKL"}
        </button>

        {parsedPreview && (
          <div style={{ marginTop: 12, padding: 10, background: "var(--bg-canvas)", border: "2px solid var(--border-ink)", borderRadius: 10, fontSize: 12 }}>
            <div><strong>Redacted Text:</strong> {parsedPreview.redactedText}</div>
            <div style={{ marginTop: 4 }}>
              <strong>Extracted:</strong> ₹{parsedPreview.amountInr} · {parsedPreview.merchant}
            </div>
            {parsedPreview.roast && (
              <div style={{ marginTop: 6, fontWeight: 800, color: "var(--accent-sindoor)" }}>
                “{parsedPreview.roast}”
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
