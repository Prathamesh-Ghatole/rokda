"use client";

import React, { useRef, useState } from "react";
import { ScanLine, Check, UserPlus, Camera, Pencil, Hourglass, Search } from "lucide-react";
import { useRokda } from "@/lib/store";
import { Rupee } from "@/components/Rupee";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { ScanCamera } from "@/components/ScanCamera";
import { UserSearchModal, type RokdaUserHit } from "@/components/UserSearchModal";

interface SelectedFriend {
  name: string;
  rokdaUserId?: string;
  handle?: string;
}

interface ReceiptItem {
  name: string;
  priceInr: number;
}

const DEFAULT_RECEIPT = {
  title: "",
  items: [] as ReceiptItem[],
};

function ReceiptTearEdge() {
  return (
    <svg
      width="100%"
      height="9"
      viewBox="0 0 360 9"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ display: "block", marginTop: -1 }}
    >
      <path
        d="M0 0 L10 8 L20 0 L30 8 L40 0 L50 8 L60 0 L70 8 L80 0 L90 8 L100 0 L110 8 L120 0 L130 8 L140 0 L150 8 L160 0 L170 8 L180 0 L190 8 L200 0 L210 8 L220 0 L230 8 L240 0 L250 8 L260 0 L270 8 L280 0 L290 8 L300 0 L310 8 L320 0 L330 8 L340 0 L350 8 L360 0"
        fill="#ffffff"
        stroke="#d4dcd8"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function VasooliPage() {
  const { state, t, addSplit, toggleFriendPaid, addFriend } = useRokda();
  const [receiptTitle, setReceiptTitle] = useState(DEFAULT_RECEIPT.title);
  const [items, setItems] = useState<ReceiptItem[]>(DEFAULT_RECEIPT.items);
  const [editMode, setEditMode] = useState(false);
  const [rawPaste, setRawPaste] = useState("");
  const [scanning, setScanning] = useState(false);
  const [selectedFriends, setSelectedFriends] = useState<SelectedFriend[]>([]);
  const [newFriendName, setNewFriendName] = useState("");
  const [addingFriend, setAddingFriend] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [inviteToast, setInviteToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalInr = items.reduce((sum, it) => sum + it.priceInr, 0);
  const participantCount = selectedFriends.length + 1; // + You
  const perHeadLive = Math.round(totalInr / Math.max(1, participantCount));

  // Synced 1-to-1 with /app Vasooli pending counter
  const pendingFriendsAll = state.splits.flatMap((s) => s.friends.filter((f) => !f.paid));
  const pendingTotalAll = pendingFriendsAll.reduce((sum, f) => sum + f.shareInr, 0);

  const toggleSelectFriend = (name: string) => {
    setSelectedFriends((prev) => {
      const hit = prev.find((f) => f.name === name);
      if (hit) return prev.filter((f) => f.name !== name);
      return [...prev, { name }];
    });
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFriendName.trim();
    if (!clean) return;
    await addFriend(clean);
    setSelectedFriends((prev) =>
      prev.some((f) => f.name === clean) ? prev : [...prev, { name: clean }]
    );
    setNewFriendName("");
    setAddingFriend(false);
  };

  const handlePickRokdaUser = (u: RokdaUserHit) => {
    const display = u.name || u.handle;
    setSelectedFriends((prev) => {
      if (prev.some((f) => f.rokdaUserId === u.id)) return prev;
      // Avoid duplicate display name collisions with manual entries.
      const dedupName = prev.some((f) => f.name === display && !f.rokdaUserId)
        ? `${display} (@${u.handle})`
        : display;
      return [...prev, { name: dedupName, rokdaUserId: u.id, handle: u.handle }];
    });
    setSearchOpen(false);
  };

  const handleParseCustomBill = async () => {
    if (!rawPaste.trim()) {
      setEditMode(false);
      return;
    }
    setScanning(true);
    try {
      const res = await fetch("/api/scan-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billText: rawPaste }),
      });
      const data = await res.json();
      if (data?.title) setReceiptTitle(String(data.title));
      if (Array.isArray(data?.items) && data.items.length > 0) {
        setItems(data.items);
      } else if (data?.totalInr) {
        setItems([{ name: "Bill Total", priceInr: Number(data.totalInr) }]);
      }
      setEditMode(false);
      setRawPaste("");
    } finally {
      setScanning(false);
    }
  };

  const handleCreateSplit = async () => {
    const participants = ["You", ...selectedFriends.map((f) => f.name)];
    const splitTitle = receiptTitle || "Group Bill";
    addSplit({
      title: splitTitle,
      totalInr,
      friends: participants.map((name, idx) => ({
        name,
        shareInr: perHeadLive,
        paid: idx === 0,
      })),
    });

    // Fire invites for Rokda users (non-manual friends) so they land in Track J's inbox.
    const rokdaTargets = selectedFriends
      .filter((f) => f.rokdaUserId && f.handle)
      .map((f) => ({
        targetUserId: f.rokdaUserId as string,
        targetHandle: f.handle as string,
        shareInr: perHeadLive,
      }));

    if (rokdaTargets.length > 0) {
      const clientSplitId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `s_${Date.now()}`;
      try {
        const res = await fetch("/api/splits/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            splitId: clientSplitId,
            splitTitle,
            totalInr,
            targets: rokdaTargets,
          }),
        });
        if (res.ok) {
          setInviteToast(`Invites bhej diye: ${rokdaTargets.length} Rokda user${rokdaTargets.length === 1 ? "" : "s"} ko`);
          setTimeout(() => setInviteToast(null), 3200);
        } else {
          setInviteToast("Invite bhejne mein gadbad hui");
          setTimeout(() => setInviteToast(null), 3200);
        }
      } catch {
        setInviteToast("Network gadbad, invite nahi gaya");
        setTimeout(() => setInviteToast(null), 3200);
      }
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "https://rokda-nu.vercel.app";

  return (
    <>
      {/* Bilingual Tab Header: वसूली + Vasooli */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "2px 2px 0" }}>
        <div>
          <div className="devanagari-eyebrow">वसूली</div>
          <h1 style={{ fontSize: 23, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15 }}>Vasooli</h1>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
            Scan the bill. Send the split on WhatsApp.
          </p>
        </div>
        <button
          type="button"
          className="duo-btn"
          style={{ padding: "8px 12px", fontSize: 12 }}
          disabled={scanning}
          onClick={() => setCameraOpen(true)}
        >
          <Camera size={14} /> {scanning ? "Scanning..." : "Scan Photo"}
        </button>
      </div>

      <ScanCamera
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onResult={(data) => {
          if (data.title) setReceiptTitle(String(data.title));
          if (Array.isArray(data.items) && data.items.length > 0) {
            setItems(data.items);
          } else if (data.totalInr) {
            setItems([{ name: "Bill Total", priceInr: Number(data.totalInr) }]);
          }
        }}
      />

      {/* Thermal Receipt Card: 0 radius, solid hairline, perforated SVG tear-off bottom */}
      <section className="card" style={{ padding: 15 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <ScanLine size={17} color="var(--accent-emerald)" />
            <span className="card-title" style={{ fontSize: 15.5 }}>
              {receiptTitle || "Koi bill nahi hai"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditMode((m) => !m)}
            style={{
              background: "none",
              border: "none",
              color: "var(--accent-emerald-deep)",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Pencil size={12} /> {editMode ? "Done" : "Paste text"}
          </button>
        </div>

        {items.length === 0 && !editMode ? (
          <div
            style={{
              padding: "28px 14px",
              textAlign: "center",
              color: "var(--ink-muted)",
              border: "1.5px dashed var(--border-ink)",
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Camera size={22} color="var(--accent-emerald)" />
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>
              Scan Photo tap kar
            </div>
            <div style={{ fontSize: 11.5 }}>
              Bill scan hoga, items + total apne aap aa jayenge. Phir friends ke saath split kar.
            </div>
          </div>
        ) : editMode ? (
          <div style={{ marginBottom: 14 }}>
            <textarea
              className="input-box"
              rows={4}
              value={rawPaste}
              onChange={(e) => setRawPaste(e.target.value)}
              placeholder="Paste receipt text (e.g. Chai 4x 160, Biryani 760)..."
            />
            <button
              type="button"
              className="duo-btn ghost"
              style={{ width: "100%", marginTop: 8, padding: "9px 12px", fontSize: 12 }}
              disabled={scanning}
              onClick={handleParseCustomBill}
            >
              {scanning ? "Reading the bill..." : "Format Receipt"}
            </button>
          </div>
        ) : (
          <div style={{ marginBottom: 14 }}>
            <div
              className="card-receipt"
              style={{
                borderBottom: "none",
                padding: "10px 12px 12px",
              }}
            >
              {items.map((item, idx) => (
                <div
                  key={`${item.name}_${idx}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 0",
                    borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: "var(--ink-2)", fontWeight: 600 }}>{item.name}</span>
                  <Rupee amount={item.priceInr} size={13.5} weight={700} color="var(--ink)" />
                </div>
              ))}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingTop: 9,
                  marginTop: 6,
                  borderTop: "1.5px solid var(--ink)",
                  fontWeight: 800,
                }}
              >
                <span className="card-title" style={{ fontSize: 13.5 }}>Total ({participantCount} people)</span>
                <Rupee amount={totalInr} size={16.5} color="var(--accent-emerald-deep)" />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", gap: 4, fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", marginTop: 3 }}>
                <Rupee amount={perHeadLive} size={12.5} weight={700} color="var(--ink-2)" />
                <span>per person</span>
              </div>
            </div>
            <ReceiptTearEdge />
          </div>
        )}

        {/* Friends Picker (Saved pills + Rokda search + manual fallback) */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span className="card-title" style={{ fontSize: 13 }}>Split with</span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--accent-emerald-deep)",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Search size={13} /> Rokda users
              </button>
              <button
                type="button"
                onClick={() => setAddingFriend((a) => !a)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--ink-muted)",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <UserPlus size={13} /> + manual
              </button>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {state.friends.map((f) => {
              const active = selectedFriends.some((sf) => sf.name === f.friendName);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleSelectFriend(f.friendName)}
                  className={`tag ${active ? "green" : ""}`}
                  style={{ cursor: "pointer" }}
                >
                  {active ? "✓ " : "+ "}
                  {f.friendName}
                </button>
              );
            })}
            {selectedFriends
              .filter((sf) => sf.rokdaUserId && !state.friends.some((f) => f.friendName === sf.name))
              .map((sf) => (
                <button
                  key={sf.rokdaUserId}
                  type="button"
                  onClick={() =>
                    setSelectedFriends((prev) => prev.filter((p) => p.rokdaUserId !== sf.rokdaUserId))
                  }
                  className="tag green"
                  style={{ cursor: "pointer" }}
                  title={`@${sf.handle}`}
                >
                  ✓ {sf.name}
                </button>
              ))}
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

        <button className="duo-btn" style={{ width: "100%" }} onClick={handleCreateSplit}>
          Create Split (₹{perHeadLive}/person) →
        </button>
      </section>

      {/* Active Vasooli Splits */}
      <section className="card" style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
          <div className="card-title">Active Splits</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", display: "inline-flex", alignItems: "baseline", gap: 4 }}>
            <span>Pending ({pendingFriendsAll.length}):</span>
            <Rupee
              amount={pendingTotalAll}
              leak={pendingTotalAll > 0}
              size={13.5}
              color={pendingTotalAll > 0 ? "var(--accent-sindoor)" : "var(--accent-emerald-deep)"}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          {state.splits.length === 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
              <NoteGaddiIcon size={26} />
              <div>
                <div className="devanagari-eyebrow">कोई बाकी वसूली नहीं</div>
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
                  {t.emptyVasooliPrompt}
                </div>
              </div>
            </div>
          )}
          {state.splits.map((split, idx) => {
            const unpaid = split.friends.filter((f) => !f.paid);
            const paidOthers = split.friends.filter((f) => f.paid && f.name !== "You");
            const namesStr = unpaid.map((f) => f.name).join(" & ");
            const perHead = unpaid[0]?.shareInr ?? Math.round(split.totalInr / Math.max(1, split.friends.length));
            const inviteUrl = `${origin}/join?ref=${encodeURIComponent(state.userHandle)}&split=${encodeURIComponent(split.id)}`;
            const pressureLine =
              paidOthers.length > 0
                ? `${namesStr} abhi tak ${split.title} ka ₹${perHead} nahi diye, baaki sab bhar chuke! Settle on Rokda: ${inviteUrl}`
                : `Bhai ${split.title} ka ₹${perHead} baki hai (${namesStr}). Join me on Rokda to settle: ${inviteUrl}`;

            return (
              <div
                key={split.id}
                style={{
                  padding: "12px 0",
                  borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <div>
                    <span className="card-title" style={{ fontSize: 14.5 }}>{split.title}</span>
                    {unpaid.length > 0 && (
                      <div style={{ fontSize: 11.5, color: "var(--accent-sindoor)", fontWeight: 700, marginTop: 1 }}>
                        ₹{unpaid.reduce((s, f) => s + f.shareInr, 0).toLocaleString("en-IN")} pending · {unpaid.length} left
                      </div>
                    )}
                  </div>
                  <Rupee amount={split.totalInr} size={15} color="var(--ink)" />
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {split.friends.map((f) => (
                    <button
                      key={f.name}
                      onClick={() => toggleFriendPaid(split.id, f.name)}
                      className={`tag ${f.paid ? "green" : "red"}`}
                      style={{ cursor: "pointer" }}
                    >
                      {f.paid ? <Check size={11} /> : <Hourglass size={11} />}
                      <span>{f.name}</span>
                      <Rupee amount={f.shareInr} size={11.5} weight={700} color={f.paid ? "#ffffff" : "var(--accent-sindoor)"} />
                    </button>
                  ))}
                </div>

                {unpaid.length > 0 ? (
                  <a
                    className="duo-btn danger"
                    style={{ width: "100%", padding: "9px 12px", fontSize: 12 }}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://wa.me/?text=${encodeURIComponent(pressureLine)}`}
                  >
                    WhatsApp Reminder →
                  </a>
                ) : (
                  <div style={{ display: "flex", justifyContent: "center", padding: "6px 0" }}>
                    <span className="rubber-stamp vasool">VASOOL · ALL SETTLED</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <UserSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handlePickRokdaUser}
        alreadySelectedIds={selectedFriends
          .map((f) => f.rokdaUserId)
          .filter((id): id is string => Boolean(id))}
      />

      {inviteToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 90,
            transform: "translateX(-50%)",
            background: "var(--ink)",
            color: "var(--bg-card)",
            fontSize: 12.5,
            fontWeight: 700,
            padding: "10px 14px",
            border: "2.5px solid var(--ink)",
            borderRadius: 2,
            boxShadow: "4px 4px 0 var(--accent-emerald)",
            zIndex: 80,
            maxWidth: 360,
            textAlign: "center",
          }}
        >
          {inviteToast}
        </div>
      )}
    </>
  );
}
