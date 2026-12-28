"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSmsPermission, requestSmsPermission, startLiveBankSmsSync, syncRecentBankSms, type SmsPermissionStatus } from "@/lib/nativeSms";
import { useRokda } from "@/lib/store";

/** Bank SMS on Android builds that can read them. "unsupported" everywhere else, so nothing about SMS shows there. */
export function useSms() {
  const { state, refreshExpenses } = useRokda();
  const refresh = useRef(refreshExpenses);
  refresh.current = refreshExpenses;
  const [status, setStatus] = useState<SmsPermissionStatus>("unsupported");

  useEffect(() => void getSmsPermission().then(setStatus), []);

  /** Reads the last week. Resolves to how many expenses were added, or null if it failed. */
  const check = useCallback(async () => {
    const res = await syncRecentBankSms().catch(() => null);
    if (!res || res.permissionDenied) return null;
    if (res.savedCount || res.mergedCount) await refresh.current();
    return res.savedCount;
  }, []);

  const on = status === "granted" && state.signedIn;
  useEffect(() => {
    if (!on) return;
    let left = false, stop = async () => {};
    void check();
    void startLiveBankSmsSync(() => void refresh.current()).then((end) => (left ? void end() : (stop = end)));
    return () => {
      left = true;
      void stop();
    };
  }, [on, check]);

  const ask = useCallback(async () => {
    const next = await requestSmsPermission();
    setStatus(next);
    return next === "granted";
  }, []);
  return useMemo(() => ({ status, ask, check }), [status, ask, check]);
}
export type Sms = ReturnType<typeof useSms>;
