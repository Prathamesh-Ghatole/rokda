"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { X, Search, Check } from "lucide-react";

export interface RokdaUserHit {
  id: string;
  handle: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (user: RokdaUserHit) => void;
  alreadySelectedIds?: string[];
}

function Avatar({ name, src }: { name: string; src?: string | null }) {
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={34}
        height={34}
        style={{
          width: 34,
          height: 34,
          borderRadius: "50%",
          objectFit: "cover",
          border: "2px solid var(--ink)",
          background: "var(--bg-card)",
        }}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      style={{
        width: 34,
        height: 34,
        borderRadius: "50%",
        border: "2px solid var(--ink)",
        background: "var(--accent-emerald)",
        color: "var(--ink)",
        fontWeight: 800,
        fontSize: 15,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {initial}
    </div>
  );
}

export function UserSearchModal({ open, onClose, onSelect, alreadySelectedIds = [] }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RokdaUserHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Autofocus when modal opens, reset on close.
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery("");
      setResults([]);
      setErr(null);
      setLoading(false);
      abortRef.current?.abort();
    }
  }, [open]);

  // Debounced search.
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`, {
          signal: ac.signal,
        });
        if (!res.ok) {
          setErr("Search nahi chal paya");
          setResults([]);
        } else {
          const data = await res.json();
          setResults(Array.isArray(data.users) ? data.users : []);
          setErr(null);
        }
      } catch (e) {
        if ((e as Error)?.name !== "AbortError") {
          setErr("Network gadbad hai");
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(handle);
  }, [query, open]);

  const handlePick = useCallback(
    (u: RokdaUserHit) => {
      if (alreadySelectedIds.includes(u.id)) return;
      onSelect(u);
    },
    [alreadySelectedIds, onSelect]
  );

  if (!open) return null;

  const q = query.trim();
  const showEmpty = q.length < 2 && !loading;
  const showNoMatch = q.length >= 2 && !loading && results.length === 0 && !err;

  return (
    <div
      className="voice-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Rokda user search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "auto",
        maxWidth: "none",
        transform: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        background: "rgba(0,0,0,0.5)",
        zIndex: 120,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          background: "var(--bg-card)",
          border: "2.5px solid var(--ink)",
          borderRadius: 2,
          boxShadow: "6px 6px 0 var(--ink)",
          display: "flex",
          flexDirection: "column",
          maxHeight: "78vh",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 14px",
            borderBottom: "2px solid var(--ink)",
            background: "var(--accent-emerald)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              className="devanagari-eyebrow"
              style={{ fontSize: 10, letterSpacing: "0.1em" }}
            >
              खोज
            </span>
            <strong style={{ fontSize: 14, color: "var(--ink)" }}>Rokda user dhoondh</strong>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              background: "var(--bg-card)",
              border: "2px solid var(--ink)",
              borderRadius: 2,
              width: 28,
              height: 28,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "2px 2px 0 var(--ink)",
            }}
          >
            <X size={14} />
          </button>
        </div>

        <div style={{ padding: "12px 14px", borderBottom: "1.5px solid var(--border-ink)" }}>
          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--ink-muted)",
              }}
            />
            <input
              ref={inputRef}
              className="input-box"
              style={{ padding: "9px 32px 9px 30px", fontSize: 13 }}
              placeholder="@handle, email ya naam"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
            {loading && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 12,
                  height: 12,
                  border: "2px solid var(--border-ink)",
                  borderTopColor: "var(--ink)",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
            )}
          </div>
        </div>

        <div style={{ overflowY: "auto", padding: "4px 0" }}>
          {showEmpty && (
            <div
              style={{
                padding: "28px 18px",
                textAlign: "center",
                color: "var(--ink-muted)",
                fontSize: 12.5,
              }}
            >
              kisi ko dhoondh ke add kar
            </div>
          )}

          {err && !loading && (
            <div
              style={{
                padding: "20px 18px",
                textAlign: "center",
                color: "var(--accent-sindoor)",
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              {err}
            </div>
          )}

          {showNoMatch && (
            <div
              style={{
                padding: "24px 18px",
                textAlign: "center",
                color: "var(--ink-muted)",
                fontSize: 12.5,
              }}
            >
              Koi match nahi mila. @handle check kar.
            </div>
          )}

          {results.map((u, idx) => {
            const already = alreadySelectedIds.includes(u.id);
            return (
              <div
                key={u.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 14px",
                  borderTop: idx === 0 ? "none" : "1px solid var(--border-ink)",
                  opacity: already ? 0.55 : 1,
                }}
              >
                <Avatar name={u.name || u.handle} src={u.avatarUrl || undefined} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: "var(--ink)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {u.name || u.handle}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "var(--ink-muted)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    @{u.handle}
                  </div>
                </div>
                {already ? (
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: "var(--accent-emerald-deep)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                    }}
                  >
                    <Check size={12} /> added
                  </span>
                ) : (
                  <button
                    type="button"
                    className="duo-btn"
                    style={{ padding: "6px 10px", fontSize: 11.5 }}
                    onClick={() => handlePick(u)}
                  >
                    Add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          to {
            transform: translateY(-50%) rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}

export default UserSearchModal;
