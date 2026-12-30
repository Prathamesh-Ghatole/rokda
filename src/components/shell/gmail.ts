"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isSpend } from "@/lib/ledger-sync";
import { useRokda } from "@/lib/store";

const EVERY = 5 * 60_000;
const AT_KEY = "rokda-gmail-at";
const TRIED_KEY = "rokda-mail-tried";

export interface Gmail {
  status: "off" | "on" | "busy" | "failed";
  /** When Gmail was last checked on this device. */
  at: number;
  /** Looks for new payment emails. Resolves to how many expenses were added, or null if it failed. */
  check: () => Promise<number | null>;
  /** Cancels Rokda's access. Resolves to whether it worked. */
  leave: () => Promise<boolean>;
  /** Expenses that came from email and have not been shown in the ledger yet. */
  caught: string[];
  clearCaught: () => void;
  /** Whether to suggest email detection: not connected and never tried. */
  offer: boolean;
  tried: () => void;
}

/** Checks Gmail while the app is open and notices expenses that email brought in. */
export function useGmail(): Gmail {
  const { state, refreshExpenses } = useRokda();
  const refresh = useRef(refreshExpenses);
  refresh.current = refreshExpenses;
  const [status, setStatus] = useState<Gmail["status"]>("off");
  const [known, setKnown] = useState(false);
  const [at, setAt] = useState(0);
  const [hasTried, setHasTried] = useState(true);
  const [caught, setCaught] = useState<string[]>([]);
  const running = useRef(false);
  const looked = useRef(false); // an empty ledger only has news once someone looked for some

  const on = useRef(false);

  const check = useCallback(async () => {
    if (running.current) return null;
    running.current = looked.current = true;
    setStatus("busy");
    try {
      // The first check goes back a month, some emails at a time.
      let found = 0;
      for (let left = 8, more = true; more && left; left--) {
        const res = await fetch("/api/gmail/sync", { method: "POST" });
        const data = res.ok ? await res.json() : null;
        if (data?.mode !== "gmail") throw new Error("gmail");
        found += Number(data.savedCount) || 0;
        more = data.more === true;
      }
      const now = Date.now();
      localStorage.setItem(AT_KEY, String(now));
      setAt(now);
      await refresh.current();
      setStatus("on");
      return found;
    } catch {
      setStatus("failed");
      return null;
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    setHasTried(Boolean(localStorage.getItem(TRIED_KEY)));
    setAt(Number(localStorage.getItem(AT_KEY)) || 0);
    let left = false;
    const look = () => {
      if (on.current && document.visibilityState === "visible" && Date.now() - (Number(localStorage.getItem(AT_KEY)) || 0) > EVERY) void check();
    };
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (left) return;
        setKnown(true);
        on.current = Boolean(data?.gmailConnected);
        if (on.current) setStatus("on");
        look();
      })
      .catch(() => {});
    const id = window.setInterval(look, EVERY);
    document.addEventListener("visibilitychange", look);
    return () => {
      left = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [check, state.userId]);

  // The ledger as it was a moment ago. The first look only sets the baseline, so old entries are never news.
  const before = useRef<{ user: string; ids: Set<string> } | null>(null);
  useEffect(() => {
    const last = before.current;
    before.current = { user: state.userId, ids: new Set(state.transactions.map((tx) => tx.id)) };
    if (!last || last.user !== state.userId || (!last.ids.size && !looked.current)) return;
    const fresh = state.transactions.filter((tx) => tx.source === "email" && isSpend(tx) && tx.synced && !last.ids.has(tx.id)).map((tx) => tx.id);
    if (fresh.length) setCaught((ids) => [...new Set([...ids, ...fresh])]);
  }, [state.transactions, state.userId]);

  const leave = useCallback(async () => {
    const res = await fetch("/api/gmail/connect", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return false;
    on.current = false;
    localStorage.removeItem(AT_KEY);
    setAt(0);
    setStatus("off");
    return true;
  }, []);
  const clearCaught = useCallback(() => setCaught([]), []);
  const tried = useCallback(() => {
    looked.current = true;
    localStorage.setItem(TRIED_KEY, "1");
    setHasTried(true);
  }, []);
  const offer = known && status === "off" && !hasTried;
  return useMemo(() => ({ status, at, check, leave, caught, clearCaught, offer, tried }), [status, at, check, leave, caught, clearCaught, offer, tried]);
}
