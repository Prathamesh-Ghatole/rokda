"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { MascotAvatar } from "@/components/MascotAvatar";
import { useRokda } from "@/lib/store";

function GoogleGIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.89c2.28-2.1 3.53-5.19 3.53-8.87Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.89-3c-1.08.72-2.45 1.15-4.04 1.15-3.11 0-5.75-2.1-6.69-4.92H1.3v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.31 14.32A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.59.38-2.32V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.59l4.01 3.09c.94-2.82 3.58-4.93 6.69-4.93Z" />
    </svg>
  );
}

function JoinContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { signInUser } = useRokda();

  const refHandle = params.get("ref") || "johndoe";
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
      setStatus(invitedBy ? `Connected with ${invitedBy}. Opening Rokda...` : "Welcome to Rokda.");
      setTimeout(() => router.push("/vasooli"), 600);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}>
      <div className="card-top-rule" style={{ maxWidth: 400, width: "100%", padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <NoteGaddiIcon size={26} />
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 18, letterSpacing: "0.02em" }}>ROKDA</strong>
        </div>

        <div className="card" style={{ textAlign: "center", padding: 16, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
            <MascotAvatar persona="vasooli" mood="proud" size={92} />
          </div>
          <div className="card-title" style={{ fontSize: 16 }}>@{refHandle} invited you to Rokda</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 4 }}>
            Sign in below to auto-connect as friends and see your split.
          </div>
        </div>

        <a
          href={`/api/auth/google?ref=${encodeURIComponent(refHandle)}&next=/vasooli`}
          className="duo-btn ghost"
          style={{ width: "100%", padding: "12px 16px", fontSize: 14, marginBottom: 12, textDecoration: "none" }}
        >
          <GoogleGIcon /> Sign in with Google
        </a>

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 1, height: 1, background: "var(--border-ink)" }} />
          <span style={{ fontSize: 12, color: "var(--ink-muted)", fontWeight: 600 }}>or</span>
          <div style={{ flex: 1, height: 1, background: "var(--border-ink)" }} />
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
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit" className="duo-btn" style={{ width: "100%", padding: "13px 16px" }} disabled={submitting}>
            {submitting ? "Connecting..." : "Join Rokda →"}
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
