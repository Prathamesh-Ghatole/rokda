"use client";

import React, { useState } from "react";
import { ScanLine, Check } from "lucide-react";
import { useRokda } from "@/lib/store";

const SAMPLE_BILL = `Bawarchi Biryani & Chai
Hyderabadi Chicken Biryani 2x 760
Masala Chai 4x 160
Tandoori Roti & Butter Chicken 680
Cold Drinks 200
Grand Total: Rs 1800`;

export default function VasooliPage() {
  const { state, addSplit, toggleFriendPaid } = useRokda();
  const [billText, setBillText] = useState(SAMPLE_BILL);
  const [friendsCsv, setFriendsCsv] = useState("You, Prathamesh, Rahul, Aman");
  const [scanning, setScanning] = useState(false);

  const handleScanSplit = async () => {
    setScanning(true);
    try {
      const res = await fetch("/api/scan-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billText }),
      });
      const data = await res.json();
      const total = Number(data?.totalInr || 1200);
      const title = String(data?.title || "Group Bill Split");
      const names = friendsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const safeNames = names.length > 0 ? names : ["You", "Friend 1"];
      const perHead = Math.round(total / safeNames.length);

      addSplit({
        title,
        totalInr: total,
        friends: safeNames.map((name, idx) => ({
          name,
          shareInr: perHead,
          paid: idx === 0,
        })),
      });
    } finally {
      setScanning(false);
    }
  };

  return (
    <>
      {/* Big Bill Scanner Card */}
      <section className="card-dark">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <ScanLine size={18} color="#f5b82e" />
          <span style={{ fontWeight: 800, fontSize: 15, color: "var(--accent-haldi)" }}>
            SCAN BILL · INSTANT VASOOLI SPLIT
          </span>
        </div>
        <textarea
          className="input-box"
          rows={4}
          value={billText}
          onChange={(e) => setBillText(e.target.value)}
          placeholder="Paste restaurant / chai / Swiggy bill text..."
        />
        <input
          className="input-box"
          style={{ marginTop: 8 }}
          value={friendsCsv}
          onChange={(e) => setFriendsCsv(e.target.value)}
          placeholder="Friends (comma separated)"
        />
        <button
          className="duo-btn"
          style={{ width: "100%", marginTop: 10 }}
          disabled={scanning}
          onClick={handleScanSplit}
        >
          {scanning ? "Reading Bill..." : "Split Bill Instantly →"}
        </button>
      </section>

      {/* Active Vasooli Splits */}
      <section className="card-khata">
        <div style={{ fontSize: 11, fontWeight: 800, color: "var(--accent-sindoor)", letterSpacing: "0.06em" }}>
          VASOOLI · UNLIMITED FREE SPLITWISE
        </div>
        <h2 style={{ fontSize: 19, fontWeight: 800, margin: "4px 0 12px" }}>Active Splits</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {state.splits.map((split) => {
            const unpaid = split.friends.filter((f) => !f.paid);
            const namesStr = unpaid.map((f) => f.name).join(" & ");
            const perHead = unpaid[0]?.shareInr ?? Math.round(split.totalInr / Math.max(1, split.friends.length));
            const waMsg = `Bhai ${split.title} ka ₹${perHead} baki hai (${namesStr}). UPI kar de jaldi — via Rokda`;

            return (
              <div
                key={split.id}
                style={{
                  padding: 12,
                  background: "var(--bg-canvas)",
                  border: "2px solid var(--border-ink)",
                  borderRadius: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <strong style={{ fontSize: 14.5 }}>{split.title}</strong>
                  <strong className="rupee" style={{ fontSize: 14 }}>
                    ₹{split.totalInr.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                  {split.friends.map((f) => (
                    <button
                      key={f.name}
                      onClick={() => toggleFriendPaid(split.id, f.name)}
                      className={`tag ${f.paid ? "green" : "red"}`}
                      style={{ cursor: "pointer" }}
                    >
                      {f.paid ? <Check size={11} /> : "⏳"} {f.name} ₹{f.shareInr}
                    </button>
                  ))}
                </div>

                {unpaid.length > 0 ? (
                  <a
                    className="duo-btn danger"
                    style={{ width: "100%", padding: "9px 12px", fontSize: 12 }}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://wa.me/?text=${encodeURIComponent(waMsg)}`}
                  >
                    WhatsApp Reminder →
                  </a>
                ) : (
                  <div className="tag green" style={{ width: "100%", justifyContent: "center", padding: "7px 10px" }}>
                    All Settled!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
