"use client";

import React, { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { useRokda } from "@/lib/store";

export default function BklPage() {
  const { state, persona, addHabit } = useRokda();
  const [recording, setRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [brokeVerdict, setBrokeVerdict] = useState("");
  const [loadingVerdict, setLoadingVerdict] = useState(false);

  const handleWhyBroke = async () => {
    setLoadingVerdict(true);
    try {
      const totalSpent = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
      const res = await fetch("/api/why-broke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          habits: state.habits,
          totalSpent,
          ageGroup: state.ageGroup,
          profession: state.profession,
          slang: persona.slangKey,
        }),
      });
      const data = await res.json();
      if (data?.verdict) setBrokeVerdict(String(data.verdict));
    } finally {
      setLoadingVerdict(false);
    }
  };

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
        setVoiceStatus("Listening, go ahead...");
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

  const totalRepeatBurn = state.habits.reduce((sum, h) => sum + h.amountInr * h.count, 0);

  return (
    <>
      {/* Page-Level Heading — Entire Page IS the Bahi-Khata Ledger */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "2px 2px 0" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>Bahi-Khata Ledger</h1>
          <p style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
            Repeat leaks and recent spends in one place.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)" }}>Monthly leaks</div>
          <div className="rupee" style={{ fontSize: 17, fontWeight: 800, color: "var(--accent-sindoor)" }}>
            ₹{totalRepeatBurn.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* 1-Tap "Why am I broke?" Diagnosis */}
      <div>
        <button
          type="button"
          className="duo-btn ghost"
          style={{ width: "100%", padding: "11px 14px", fontSize: 13 }}
          disabled={loadingVerdict}
          onClick={handleWhyBroke}
        >
          {loadingVerdict ? "Scanning your khata..." : "Why am I broke?"}
        </button>
        {brokeVerdict && (
          <div
            className="card-dark"
            style={{ marginTop: 10, padding: "12px 14px", fontSize: 14, fontWeight: 700, lineHeight: 1.45 }}
          >
            “{brokeVerdict}”
          </div>
        )}
      </div>

      {/* Section 1: Repeat Spends (Clean list, human labels first, no card-in-card boxing) */}
      <section className="card" style={{ padding: "14px 16px" }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)", marginBottom: 10 }}>
          Repeat Spends
        </div>

        {state.habits.length === 0 ? (
          <div style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.65 }}>
            <p>
              Mumbai, 2019. Siddhivinayak ke saamne ₹51 prasad ke liye card decline ho gaya tha. Us raat Bhai ne pehli baar bahi-khata kholi.
            </p>
            <p style={{ marginTop: 8, fontWeight: 800, color: "var(--ink)" }}>
              Teri kahani yahaan likhi jaayegi. Shuru kar.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {state.habits.map((h, idx) => (
              <div
                key={h.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "11px 0",
                  borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 14.5, color: "var(--ink)" }}>{h.label}</span>
                    <span className="tag red" style={{ padding: "2px 8px", fontSize: 11 }}>{h.count}×</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 3 }}>
                    {h.upiId} · ₹{(h.amountInr * h.count).toLocaleString("en-IN")}/mo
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

      {/* Section 2: Voice Expense Note */}
      <section className="card" style={{ background: "#ecfdf5", borderColor: "#a7f3d0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#065f46" }}>{persona.voiceTitle}</div>
            <div style={{ fontSize: 12, color: "#047857" }}>{persona.voiceSub}</div>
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
          <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 700, background: "rgba(255,255,255,0.8)", padding: "7px 10px", borderRadius: 8 }}>
            {voiceStatus}
          </div>
        )}
      </section>

      {/* Section 3: Recent Transactions (Clean hairline rows, no nested boxes) */}
      <section className="card" style={{ padding: "14px 16px" }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink)", marginBottom: 8 }}>
          Recent Transactions
        </div>
        {state.transactions.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>
            No transactions yet. New UPI and bank email alerts appear here automatically.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {state.transactions.map((tx, idx) => (
              <div
                key={tx.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 0",
                  borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{tx.merchant}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                    {tx.label} · {tx.createdAt}
                  </div>
                </div>
                <div className="rupee" style={{ fontWeight: 800, fontSize: 14.5 }}>
                  ₹{tx.amountInr.toLocaleString("en-IN")}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
