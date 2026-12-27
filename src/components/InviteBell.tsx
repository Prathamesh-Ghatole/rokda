"use client";

import React, { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useRokda } from "@/lib/store";
import { getClientFirestore } from "@/lib/firebase-client";
import { InviteInbox } from "./InviteInbox";

export function InviteBell() {
  const { state } = useRokda();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!state.signedIn || !state.userId) return;
    let unsub: (() => void) | null = null;
    try {
      const fs = getClientFirestore();
      const q = query(
        collection(fs, "splitInvites"),
        where("targetUserId", "==", state.userId),
        where("status", "==", "pending")
      );
      unsub = onSnapshot(
        q,
        (snap) => setCount(snap.size),
        (err) => {
          console.warn("InviteBell onSnapshot error:", err);
        }
      );
    } catch (err) {
      console.warn("InviteBell init error:", err);
    }
    return () => {
      if (unsub) unsub();
    };
  }, [state.signedIn, state.userId]);

  if (!state.signedIn || !state.userId) return null;

  const badgeText = count >= 10 ? "9+" : String(count);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count > 0 ? `${count} pending invites` : "Invites"}
        style={{
          position: "relative",
          width: 22,
          height: 22,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          padding: 0,
          color: "var(--ink)",
        }}
      >
        <Bell size={14} strokeWidth={2} />
        {count > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: -3,
              right: -3,
              width: 11,
              height: 11,
              borderRadius: 999,
              background: "var(--accent-sindoor)",
              color: "#ffffff",
              fontSize: 8,
              fontWeight: 800,
              lineHeight: "11px",
              textAlign: "center",
              fontFamily: "var(--font-mono)",
            }}
          >
            {badgeText}
          </span>
        )}
      </button>
      <InviteInbox open={open} onClose={() => setOpen(false)} />
    </>
  );
}
