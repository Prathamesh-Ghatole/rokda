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

  // Stays out of the way until someone invites you.
  if (!open && !count) return null;

  const badgeText = count >= 10 ? "9+" : String(count);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count > 0 ? `${count} pending invites` : "Invites"}
        className="sq"
        style={{ position: "relative" }}
      >
        <Bell size={24} strokeWidth={2} />
        {count > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 6,
              right: 6,
              width: 18,
              height: 18,
              borderRadius: 999,
              background: "#9c1458",
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 800,
              lineHeight: "18px",
              textAlign: "center",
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
