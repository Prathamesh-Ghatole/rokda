"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar } from "@/components/MascotAvatar";
import { useRokda } from "@/lib/store";

function JoinContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { signInUser } = useRokda();

  const refHandle = params.get("ref") || "pratham";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      const { invitedBy } = await signInUser(name.trim(), email.trim(), refHandle);
      setStatus(invitedBy ? `Connected with ${invitedBy}! Opening Rokda...` : "Welcome to Rokda!");
      setTimeout(() => router.push("/vasooli"), 600);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}>
      <div className="card" style={{ maxWidth: 400, width: "100%", padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <NoteGaddiIcon size={26} />
          <strong style={{ fontSize: 18, letterSpacing: "0.04em" }}>ROKDA</strong>
        </div>

        <div className="card-dark" style={{ textAlign: "center", padding: 16, marginBottom: 16 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: "50%",
              background: "var(--bg-canvas)",
              border: "3px solid var(--accent-haldi)",
              margin: "0 auto 10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <MascotAvatar persona="vasooli" mood="proud" size={88} />
          </div>
          <div style={{ fontSize: 16, fontWeight: 800 }}>@{refHandle} invited you to Rokda</div>
          <div style={{ fontSize: 12.5, color: "#d6d3d1", marginTop: 4 }}>
            Sign in below to auto-connect as friends and see your split.
          </div>
        </div>

        <form onSubmit={handleJoin} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <input
            className="input-box"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="input-box"
            type="email"
            placeholder="Your Google email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit" className="duo-btn" style={{ width: "100%", padding: "13px 16px" }} disabled={submitting}>
            {submitting ? "Connecting..." : "Continue with Google →"}
          </button>
        </form>

        {status && (
          <div className="tag green" style={{ width: "100%", justifyContent: "center", marginTop: 12, padding: "8px 10px" }}>
            {status}
          </div>
        )}
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinContent />
    </Suspense>
  );
}
