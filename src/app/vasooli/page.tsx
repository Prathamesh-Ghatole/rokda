"use client";

import React, { useState } from "react";
import { ScanLine, Check, UserPlus } from "lucide-react";
import { useRokda } from "@/lib/store";

const SAMPLE_BILL = `Bawarchi Biryani & Chai
Hyderabadi Chicken Biryani 2x 760
Masala Chai 4x 160
Tandoori Roti & Butter Chicken 680
Cold Drinks 200
Grand Total: Rs 1800`;

export default function VasooliPage() {
  const { state, addSplit, toggleFriendPaid, addFriend } = useRokda();
  const [billText, setBillText] = useState(SAMPLE_BILL);
  const [selectedFriends, setSelectedFriends] = useState<string[]>(["Prathamesh", "Rahul", "Aman"]);
  const [newFriendName, setNewFriendName] = useState("");
  const [addingFriend, setAddingFriend] = useState(false);
  const [scanning, setScanning] = useState(false);

  const toggleSelectFriend = (name: string) => {
    setSelectedFriends((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFriendName.trim();
    if (!clean) return;
    await addFriend(clean);
    setSelectedFriends((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setNewFriendName("");
    setAddingFriend(false);
  };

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
      const participants = ["You", ...selectedFriends];
      const perHead = Math.round(total / Math.max(1, participants.length));

      addSplit({
        title,
        totalInr: total,
        friends: participants.map((name, idx) => ({
          name,
          shareInr: perHead,
          paid: idx === 0,
        })),
      });
    } finally {
      setScanning(false);
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "https://rokda.app";

  return (
    <>
      {/* Bill Scanner + Friends Selector */}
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
          placeholder="Paste or scan bill items..."
        />

        {/* Friends Picker (1-Tap Saved Friends + Add Friend) */}
        <div style={{ marginTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: "#d6d3d1" }}>SPLIT WITH FRIENDS</span>
            <button
              type="button"
              onClick={() => setAddingFriend((a) => !a)}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent-haldi)",
                fontSize: 11.5,
                fontWeight: 800,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <UserPlus size={13} /> Add Friend
            </button>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.friends.map((f) => {
              const active = selectedFriends.includes(f.friendName);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleSelectFriend(f.friendName)}
                  className={`tag ${active ? "" : ""}`}
                  style={{
                    cursor: "pointer",
                    background: active ? "var(--accent-haldi)" : "#292524",
                    color: active ? "var(--ink)" : "#e7e5e4",
                    borderColor: active ? "var(--accent-haldi)" : "#57534e",
                  }}
                >
                  {active ? "✓ " : "+ "}
                  {f.friendName}
                </button>
              );
            })}
          </div>

          {addingFriend && (
            <form onSubmit={handleAddFriend} style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <input
                className="input-box"
                style={{ padding: "8px 10px", fontSize: 12.5 }}
                placeholder="Friend's name"
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                autoFocus
              />
              <button type="submit" className="duo-btn" style={{ padding: "8px 12px", fontSize: 12 }}>
                Add
              </button>
            </form>
          )}
        </div>

        <button
          className="duo-btn"
          style={{ width: "100%", marginTop: 12 }}
          disabled={scanning}
          onClick={handleScanSplit}
        >
          {scanning ? "Reading Bill..." : "Split Bill Instantly →"}
        </button>
      </section>

      {/* Active Vasooli Splits */}
      <section className="card-khata">
        <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 12 }}>Active Splits</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {state.splits.map((split) => {
            const unpaid = split.friends.filter((f) => !f.paid);
            const namesStr = unpaid.map((f) => f.name).join(" & ");
            const perHead = unpaid[0]?.shareInr ?? Math.round(split.totalInr / Math.max(1, split.friends.length));
            const inviteUrl = `${origin}/join?ref=${encodeURIComponent(state.userHandle)}&split=${encodeURIComponent(split.id)}`;
            const waMsg = `Bhai ${split.title} ka ₹${perHead} baki hai (${namesStr}). Join me on Rokda to settle: ${inviteUrl}`;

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
