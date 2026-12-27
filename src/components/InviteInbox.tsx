"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  collection,
  onSnapshot,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";
import { useRokda } from "@/lib/store";
import { getClientFirestore } from "@/lib/firebase-client";

type Invite = {
  id: string;
  splitId: string;
  splitTitle: string;
  totalInr: number;
  inviterUserId: string;
  inviterName: string;
  targetUserId: string;
  targetHandle: string;
  shareInr: number;
  status: "pending" | "accepted" | "declined";
};

function toInvite(id: string, data: DocumentData): Invite {
  return {
    id,
    splitId: String(data.splitId ?? ""),
    splitTitle: String(data.splitTitle ?? "Bill"),
    totalInr: Number(data.totalInr ?? 0),
    inviterUserId: String(data.inviterUserId ?? ""),
    inviterName: String(data.inviterName ?? "Koi"),
    targetUserId: String(data.targetUserId ?? ""),
    targetHandle: String(data.targetHandle ?? ""),
    shareInr: Number(data.shareInr ?? 0),
    status: (data.status ?? "pending") as Invite["status"],
  };
}

export function InviteInbox({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useRokda();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !state.signedIn || !state.userId) return;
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
        (snap) => {
          const list: Invite[] = [];
          snap.forEach((doc) => list.push(toInvite(doc.id, doc.data())));
          setInvites(list);
        },
        (err) => {
          console.warn("InviteInbox onSnapshot error:", err);
          setError("Invites load nahi hue");
        }
      );
    } catch (err) {
      console.warn("InviteInbox init error:", err);
      setError("Firestore connect nahi hua");
    }
    return () => {
      if (unsub) unsub();
    };
  }, [open, state.signedIn, state.userId]);

  async function respond(inviteId: string, action: "accept" | "decline") {
    setBusyId(inviteId);
    setError(null);
    try {
      const res = await fetch("/api/splits/invite/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteId, action }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || "Kuch gadbad ho gaya");
      }
    } catch (err) {
      console.warn("respond error:", err);
      setError("Network dikkat");
    } finally {
      setBusyId(null);
    }
  }

  if (!open) return null;

  return (
    <>
      {/* overlay */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 20, 0.55)",
          zIndex: 79,
        }}
      />
      {/* sheet */}
      <div
        role="dialog"
        aria-label="Invites"
        style={{
          position: "fixed",
          top: 0,
          bottom: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "100%",
          maxWidth: 440,
          zIndex: 80,
          display: "flex",
          flexDirection: "column",
          background: "var(--bg-canvas)",
          paddingTop: "calc(env(safe-area-inset-top) + 12px)",
          paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)",
          paddingLeft: "max(env(safe-area-inset-left), 14px)",
          paddingRight: "max(env(safe-area-inset-right), 14px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 12,
            borderBottom: "2.5px solid var(--ink)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 22,
              color: "var(--ink)",
            }}
          >
            Invites
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 32,
              height: 32,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--bg-canvas)",
              border: "1.5px solid var(--ink)",
              borderRadius: 2,
              cursor: "pointer",
              color: "var(--ink)",
            }}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            paddingTop: 14,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {error && (
            <div
              style={{
                border: "2px solid var(--accent-sindoor)",
                background: "#fff5f5",
                color: "var(--accent-sindoor)",
                padding: "8px 10px",
                fontSize: 12,
                fontWeight: 700,
                borderRadius: 2,
              }}
            >
              {error}
            </div>
          )}

          {invites.length === 0 && !error && (
            <div
              style={{
                border: "2.5px dashed var(--ink)",
                padding: "22px 16px",
                textAlign: "center",
                color: "var(--ink-2)",
                fontSize: 13,
                lineHeight: 1.5,
                borderRadius: 2,
              }}
            >
              Abhi koi invite nahi.
              <br />
              Jab koi tujhe bill mein add karega, yahaan aayega.
            </div>
          )}

          {invites.map((inv) => {
            const initial = (inv.inviterName || "?").trim().charAt(0).toUpperCase() || "?";
            const isBusy = busyId === inv.id;
            return (
              <div
                key={inv.id}
                style={{
                  border: "2.5px solid var(--ink)",
                  boxShadow: "3px 3px 0 var(--ink)",
                  background: "#ffffff",
                  padding: 12,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 999,
                      border: "2px solid var(--ink)",
                      background: "var(--bg-canvas)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "var(--font-display)",
                      fontWeight: 800,
                      fontSize: 16,
                      color: "var(--ink)",
                      flexShrink: 0,
                    }}
                  >
                    {initial}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,
                        color: "var(--ink-2)",
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ color: "var(--ink)", fontWeight: 800 }}>{inv.inviterName}</span>{" "}
                      ne bulaya
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 800,
                        fontSize: 16,
                        color: "var(--ink)",
                        marginTop: 2,
                        lineHeight: 1.25,
                      }}
                    >
                      {inv.splitTitle}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 13,
                        color: "var(--accent-sindoor)",
                        fontWeight: 800,
                      }}
                    >
                      ₹{inv.shareInr} teri hissa
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 11,
                        color: "var(--ink-muted)",
                        marginTop: 2,
                      }}
                    >
                      ₹{inv.totalInr} total
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => respond(inv.id, "accept")}
                    style={{
                      flex: 1,
                      padding: "9px 10px",
                      fontSize: 12.5,
                      fontWeight: 800,
                      background: "#059669",
                      color: "#ffffff",
                      border: "2px solid var(--ink)",
                      boxShadow: "2px 2px 0 var(--ink)",
                      cursor: isBusy ? "not-allowed" : "pointer",
                      opacity: isBusy ? 0.6 : 1,
                      borderRadius: 2,
                    }}
                  >
                    {isBusy ? "Ruk..." : "Haan, jodo"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => respond(inv.id, "decline")}
                    style={{
                      padding: "9px 14px",
                      fontSize: 12.5,
                      fontWeight: 800,
                      background: "#ffffff",
                      color: "var(--accent-sindoor)",
                      border: "2px solid var(--accent-sindoor)",
                      boxShadow: "2px 2px 0 var(--ink)",
                      cursor: isBusy ? "not-allowed" : "pointer",
                      opacity: isBusy ? 0.6 : 1,
                      borderRadius: 2,
                    }}
                  >
                    Nahi
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
