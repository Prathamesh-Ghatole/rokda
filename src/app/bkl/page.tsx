"use client";

import React, { useMemo, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "@/components/MascotAvatar";
import { Rupee } from "@/components/Rupee";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { useVoiceCapture } from "@/components/VoiceCapture";

export default function BklPage() {
  const { state, hydrated, persona, t } = useRokda();
  const { openVoice } = useVoiceCapture();
  const [brokeVerdict, setBrokeVerdict] = useState("");
  const [loadingVerdict, setLoadingVerdict] = useState(false);
  const recentVerdictsRef = useRef<string[]>([]);

  const handleWhyBroke = async () => {
    setLoadingVerdict(true);
    try {
      const totalSpent = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
      const res = await fetch("/api/why-broke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactions: state.transactions.map((tx) => ({
            label: tx.label,
            merchant: tx.merchant,
            amountInr: tx.amountInr,
            createdAt: tx.createdAt,
          })),
          habits: state.habits,
          totalSpent,
          weeklyBudgetInr: state.weeklyBudgetInr,
          ageGroup: state.ageGroup,
          profession: state.profession,
          slang: persona.slangKey,
          recentVerdicts: recentVerdictsRef.current,
        }),
      });
      const data = await res.json();
      if (data?.verdict) {
        const verdict = String(data.verdict);
        setBrokeVerdict(verdict);
        recentVerdictsRef.current = [verdict, ...recentVerdictsRef.current].slice(0, 5);
      }
    } finally {
      setLoadingVerdict(false);
    }
  };


  const totalRepeatBurn = state.habits.reduce((sum, h) => sum + h.amountInr * h.count, 0);
  const weeklyTxTotal = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);

  // Repeat-UPI set for the Rokda ₹ leak dot + median spend for VASOOL stamp
  const repeatUpiSet = useMemo(
    () => new Set(state.habits.map((h) => h.upiId.toLowerCase())),
    [state.habits]
  );

  const medianTxAmount = useMemo(() => {
    if (state.transactions.length === 0) return 0;
    const sorted = [...state.transactions].map((tx) => tx.amountInr).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  }, [state.transactions]);

  return (
    <>
      {/* Bilingual Tab Header: बही-खाता + Bahi-Khata Ledger */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "2px 2px 0" }}>
        <div>
          <div className="devanagari-eyebrow">बही-खाता</div>
          <h1 style={{ fontSize: 23, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
            Bahi-Khata Ledger
          </h1>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
            Jahan tera paisa bar-bar bhaagta hai.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--ink-muted)" }}>Spent this week</div>
          <Rupee amount={weeklyTxTotal} size={18} color="var(--ink)" />
        </div>
      </div>

      {/* Signature Red-Rule-Left "Why am I broke?" Prompt Card + Rokda Bhai beside it */}
      <section className="card-red-rule" style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flexShrink: 0, marginLeft: -4, marginBottom: -4 }}>
            <MascotAvatar
              persona={state.personaId}
              mood={loadingVerdict || brokeVerdict ? "unhinged" : "suspicious"}
              size={64}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div className="card-title" style={{ fontSize: 14.5 }}>
              Why am I broke?
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
              Tera UPI leak Bhai ko dikha.
            </div>
          </div>
          <button
            type="button"
            className="duo-btn danger"
            style={{
              padding: "8px 12px",
              fontSize: 12,
              flexShrink: 0,
              minWidth: 92,
              width: 92,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            disabled={loadingVerdict}
            onClick={handleWhyBroke}
          >
            {loadingVerdict ? "Padh raha…" : "Hisaab de"}
          </button>
        </div>

        {brokeVerdict && (
          <div
            className="step-in"
            style={{
              marginTop: 10,
              paddingTop: 10,
              borderTop: "1.5px solid var(--border-ink)",
              fontSize: 13.5,
              fontWeight: 700,
              lineHeight: 1.5,
              color: "var(--ink)",
            }}
          >
            &quot;{brokeVerdict}&quot;
          </div>
        )}
      </section>

      {/* Repeat Spends card (plain, matches Recent Transactions) */}
      <section className="card" style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div className="card-title">Repeat Spends</div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 700, color: "var(--ink-muted)" }}>
            KHATA FOLIO #01
          </span>
        </div>

        {!hydrated ? (
          <div style={{ display: "flex", flexDirection: "column" }} aria-label="Loading ledger">
            {[0, 1, 2].map((n) => (
              <div key={n} className="skeleton-row" style={{ borderTop: n === 0 ? "none" : undefined }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "62%" }}>
                  <div className="skeleton-bar" style={{ width: "75%" }} />
                  <div className="skeleton-bar" style={{ width: "48%", height: 9 }} />
                </div>
                <div className="skeleton-bar" style={{ width: 46, height: 15 }} />
              </div>
            ))}
          </div>
        ) : state.habits.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
            <NoteGaddiIcon size={28} />
            <div style={{ fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.5 }}>
              <div className="devanagari-eyebrow">खाता अभी खाली है</div>
              <div>Teri kahani yahaan likhi jaayegi. Shuru kar.</div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[...state.habits]
              .sort((a, b) => b.amountInr * b.count - a.amountInr * a.count)
              .map((h, idx) => {
              const monthlyTotal = h.amountInr * h.count;
              const isBarbaad = monthlyTotal >= 400 || h.count >= 5;
              return (
                <div
                  key={h.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    minHeight: 56,
                    padding: "6px 0",
                    borderTop: idx === 0 ? "none" : "1px solid rgba(15, 23, 20, 0.08)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 800, fontSize: 14.5, color: "var(--ink)" }}>{h.label}</span>
                      <span
                        className="tag red"
                        style={{ padding: "1px 6px", fontSize: 11, fontFamily: "var(--font-mono)" }}
                      >
                        {h.count}×
                      </span>
                      {isBarbaad && (
                        <span className="rubber-stamp sm">BARBAAD</span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-muted)", marginTop: 2, display: "flex", alignItems: "baseline", gap: 4 }}>
                      <Rupee amount={h.amountInr} size={11.5} weight={700} color="var(--ink-2)" />
                      <span style={{ fontFamily: "var(--font-mono)" }}>× {h.count}</span>
                      <span>· {h.upiId}</span>
                    </div>
                  </div>
                  <Rupee amount={monthlyTotal} leak size={16} color="var(--accent-sindoor)" />
                </div>
              );
            })}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingTop: 10,
                marginTop: 4,
                borderTop: "1.5px solid var(--ink)",
              }}
            >
              <span className="card-title" style={{ fontSize: 13 }}>Total repeat leaks / mo</span>
              <Rupee amount={totalRepeatBurn} leak size={17} color="var(--accent-sindoor)" />
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Voice Expense Note, white card + 4px emerald left-rule (zero mint wash) */}
      <section className="card-khata">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div className="card-title" style={{ fontSize: 15.5 }}>{persona.voiceTitle}</div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>{persona.voiceSub}</div>
          </div>
          <button
            className="duo-btn"
            style={{ padding: "9px 14px", fontSize: 12 }}
            onClick={openVoice}
          >
            <Mic size={15} />
            Speak
          </button>
        </div>
      </section>

      {/* Section 3: Recent Transactions (Clean hairline rows + leak dot + VASOOL stamp) */}
      <section className="card" style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
          <div className="card-title">Recent Transactions</div>
          {state.transactions.length > 0 && (
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", display: "inline-flex", alignItems: "baseline", gap: 4 }}>
              <span>This week:</span>
              <Rupee amount={weeklyTxTotal} size={13} color="var(--ink)" />
            </div>
          )}
        </div>
        {!hydrated ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[0, 1, 2].map((n) => (
              <div key={n} className="skeleton-row" style={{ borderTop: n === 0 ? "none" : undefined }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "60%" }}>
                  <div className="skeleton-bar" style={{ width: "70%" }} />
                  <div className="skeleton-bar" style={{ width: "44%", height: 9 }} />
                </div>
                <div className="skeleton-bar" style={{ width: 42, height: 14 }} />
              </div>
            ))}
          </div>
        ) : state.transactions.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
            <NoteGaddiIcon size={26} />
            <div>
              <div className="devanagari-eyebrow">कोई लेन-देन नहीं</div>
              <p style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
                {t.emptyBklPrompt}
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {state.transactions.map((tx, idx) => {
              const isLeak = repeatUpiSet.has(tx.upiId.toLowerCase());
              const beatsMedian = medianTxAmount > 0 && tx.amountInr <= medianTxAmount && !isLeak;
              return (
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
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{tx.merchant}</span>
                      {beatsMedian && <span className="rubber-stamp sm vasool">VASOOL</span>}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      {tx.label} · {tx.createdAt}
                    </div>
                  </div>
                  <Rupee
                    amount={tx.amountInr}
                    leak={isLeak}
                    size={15}
                    color={isLeak ? "var(--accent-sindoor)" : "var(--ink)"}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
