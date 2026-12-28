"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { stripSensitiveOtps, type AgeGroup } from "@/lib/sarvam";
import { getPersona, type PersonaConfig, type PersonaId } from "@/lib/personas";
import { getUiCopy, type AppLang, type UiCopy } from "@/lib/i18n";
import type { MascotMood } from "@/components/MascotAvatar";
import {
  GHAR_WALI_TEST_LINE,
  getPrebakedAudioPath,
  pickCaller,
  type GharWaliCaller,
  type GharWaliMood,
} from "@/lib/ghar-wali-lines";
import { isTodayTimestamp } from "@/lib/streak";
import type { Expense, ExpenseDraft } from "@/lib/expense";
import { fromServer, isSample, isSpend, mergeLedger, sampleLedger, toServer, weekSpendInr, type LedgerTx } from "@/lib/ledger-sync";

export interface HabitEntry {
  id: string;
  upiId: string;
  label: string;
  amountInr: number;
  count: number;
  source: "popup" | "voice" | "sms" | "gmail";
  lastSeen: string;
}

export interface SplitFriend {
  name: string;
  shareInr: number;
  paid: boolean;
}

export interface VasooliSplit {
  id: string;
  title: string;
  totalInr: number;
  createdAt: string;
  friends: SplitFriend[];
}

export interface LivePopupState {
  open: boolean;
  type: "pre_spend" | "post_spend" | "meme";
  appName?: string;
  merchant?: string;
  upiId?: string;
  amountInr: number;
  roastLine: string;
  mood: MascotMood;
  sourceTag: string;
  lockoutUntilMs?: number;
}

export interface IncomingCallState {
  open: boolean;
  caller: GharWaliCaller;
  callerDisplayName: string;
  mood: GharWaliMood;
  lineId: string;
  text: string;
  audioUrl?: string;
  audioBase64?: string | null;
  mimeType?: string;
  isTest: boolean;
  appName?: string;
  amountInr: number;
  loadingLiveAudio?: boolean;
}

export interface SavedFriend {
  id: string;
  friendName: string;
  friendHandle: string;
  friendPhone?: string;
  joined: boolean;
}

export type RecentTransaction = LedgerTx;

export interface RokdaState {
  onboarded: boolean;
  userId: string;
  userName: string;
  userEmail: string;
  userHandle: string;
  userAvatarUrl?: string;
  signedIn: boolean;
  ageGroup: AgeGroup;
  ageYears?: number;
  profession: string;
  personaId: PersonaId;
  appLang: AppLang;
  nudgesPaused: boolean;
  voiceRoastsEnabled: boolean;
  dailyBannerDismissedDay?: string;
  gharWaliEnabled: boolean;
  gharWaliTestSeen: boolean;
  gharWaliLastFiredByApp: Record<string, number>;
  mummyVoiceId?: string;
  papaVoiceId?: string;
  customCallerName: string;
  gharWaliNickname: string;
  gharWaliCatchphrase: string;
  callsFired: number;
  callsAccepted: number;
  callsDeclined: number;
  callsIgnored: number;
  watchedApps: string[];
  savedInr: number;
  monthlyBudgetInr: number;
  weeklyBudgetInr: number;
  skippedCount: number;
  streakDays: number;
  goalName: string;
  goalTargetInr: number;
  goalAmountInr: number;
  habits: HabitEntry[];
  friends: SavedFriend[];
  transactions: RecentTransaction[];
  splits: VasooliSplit[];
  recentRoasts: string[];
}

const DEFAULT_STATE: RokdaState = {
  onboarded: false,
  userId: "u_default",
  userName: "John Doe",
  userEmail: "john.doe@example.com",
  userHandle: "johndoe",
  signedIn: false,
  ageGroup: "18-22",
  profession: "",
  personaId: "vasooli",
  appLang: "hinglish",
  nudgesPaused: false,
  voiceRoastsEnabled: true,
  gharWaliEnabled: false,
  gharWaliTestSeen: false,
  gharWaliLastFiredByApp: {},
  customCallerName: "Mummy",
  gharWaliNickname: "Bittu",
  gharWaliCatchphrase: "Paisa bachaooo Bittuuuuu, rukh abhi tere papa ko batati hu",
  callsFired: 0,
  callsAccepted: 0,
  callsDeclined: 0,
  callsIgnored: 0,
  watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
  savedInr: 2150,
  monthlyBudgetInr: 5000,
  weeklyBudgetInr: 1500,
  skippedCount: 9,
  streakDays: 4,
  goalName: "Goa Trip Goal",
  goalTargetInr: 7500,
  goalAmountInr: 0,
  habits: [
    {
      id: "h1",
      upiId: "raju.tapri@okaxis",
      label: "Tapri Chai",
      amountInr: 18,
      count: 14,
      source: "popup",
      lastSeen: "Today · 1:40 PM",
    },
    {
      id: "h2",
      upiId: "sharma.kirana@ybl",
      label: "Monster Can",
      amountInr: 125,
      count: 6,
      source: "voice",
      lastSeen: "Yesterday · 9:15 PM",
    },
    {
      id: "h3",
      upiId: "swiggy.upi@axisbank",
      label: "Late-night Biryani",
      amountInr: 420,
      count: 3,
      source: "gmail",
      lastSeen: "2 days ago · 11:52 PM",
    },
  ],
  friends: [
    { id: "f1", friendName: "Prathamesh", friendHandle: "prathamesh", joined: true },
    { id: "f2", friendName: "Rahul", friendHandle: "rahul", joined: false },
    { id: "f3", friendName: "Aman", friendHandle: "aman", joined: false },
    { id: "f4", friendName: "Riya", friendHandle: "riya", joined: true },
  ],
  transactions: sampleLedger(),
  splits: [
    {
      id: "s1",
      title: "Goa Biryani & Chai",
      totalInr: 1800,
      createdAt: "Today",
      friends: [
        { name: "You", shareInr: 450, paid: true },
        { name: "Prathamesh", shareInr: 450, paid: true },
        { name: "Rahul", shareInr: 450, paid: false },
        { name: "Aman", shareInr: 450, paid: false },
      ],
    },
  ],
  recentRoasts: [],
};

const LEGACY_STORAGE_KEY = "rokda_state_v1";
const PREFS_KEY = "rokda_prefs_v1";
const FIN_KEY = "rokda_fin_v1";
const PII_KEY = "rokda_pii_v1";

// Partition RokdaState across three localStorage keys by sensitivity.
// Non-sensitive UI prefs.
const PREFS_FIELDS = [
  "onboarded",
  "appLang",
  "personaId",
  "dailyBannerDismissedDay",
  "nudgesPaused",
  "voiceRoastsEnabled",
  "gharWaliEnabled",
  "gharWaliTestSeen",
  "signedIn",
] as const;

// Financial data.
const FIN_FIELDS = [
  "transactions",
  "habits",
  "savedInr",
  "monthlyBudgetInr",
  "weeklyBudgetInr",
  "watchedApps",
  "skippedCount",
  "streakDays",
  "goalName",
  "goalTargetInr",
  "goalAmountInr",
  "splits",
  "callsFired",
  "callsAccepted",
  "callsDeclined",
  "callsIgnored",
  "gharWaliLastFiredByApp",
  "recentRoasts",
] as const;

// Identity / PII.
const PII_FIELDS = [
  "userEmail",
  "userName",
  "userHandle",
  "userId",
  "userAvatarUrl",
  "ageYears",
  "ageGroup",
  "profession",
  "friends",
  "mummyVoiceId",
  "papaVoiceId",
  "customCallerName",
  "gharWaliNickname",
  "gharWaliCatchphrase",
] as const;

function pick<K extends keyof RokdaState>(state: RokdaState, keys: readonly K[]): Partial<RokdaState> {
  const out: Partial<RokdaState> = {};
  for (const k of keys) {
    out[k] = state[k];
  }
  return out;
}

function readSplitStorage(): Partial<RokdaState> | null {
  try {
    const prefsRaw = localStorage.getItem(PREFS_KEY);
    const finRaw = localStorage.getItem(FIN_KEY);
    const piiRaw = localStorage.getItem(PII_KEY);
    if (!prefsRaw && !finRaw && !piiRaw) return null;
    const saved: Partial<RokdaState> = {
      ...(prefsRaw ? JSON.parse(prefsRaw) : {}),
      ...(finRaw ? JSON.parse(finRaw) : {}),
      ...(piiRaw ? JSON.parse(piiRaw) : {}),
    };
    // Demo rows from before Dec 28 have text such as "35m ago" for a date. Swap them for the dated ones.
    const dated = saved.transactions?.filter((tx) => !Number.isNaN(Date.parse(tx.createdAt)));
    if (dated && dated.length !== saved.transactions!.length) saved.transactions = [...dated, ...sampleLedger()];
    return saved;
  } catch {
    return null;
  }
}

function writeSplitStorage(state: RokdaState) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(pick(state, PREFS_FIELDS)));
    localStorage.setItem(FIN_KEY, JSON.stringify(pick(state, FIN_FIELDS)));
    localStorage.setItem(PII_KEY, JSON.stringify(pick(state, PII_FIELDS)));
  } catch {
    // Ignore quota issues
  }
}

function clearAllRokdaStorage() {
  try {
    for (const k of [LEGACY_STORAGE_KEY, PREFS_KEY, FIN_KEY, PII_KEY, "rokda_john_doe_seed"]) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore
  }
}

// Scrub + clamp habit label to prevent raw transcripts / PII hitting persistence.
function sanitizeHabitLabel(label: string | undefined, fallback: string): string {
  const base = (label ?? "").toString();
  const scrubbed = stripSensitiveOtps(base).trim();
  const clipped = scrubbed.slice(0, 32).trim();
  return clipped || fallback;
}

interface RokdaContextValue {
  state: RokdaState;
  hydrated: boolean;
  persona: PersonaConfig;
  t: UiCopy;
  popup: LivePopupState | null;
  incomingCall: IncomingCallState | null;
  isGharWaliAwazActive: () => boolean;
  setGharWaliEnabled: (enabled: boolean) => void;
  setCustomCallerName: (name: string) => void;
  setGharWaliProfile: (nickname: string, catchphrase: string) => void;
  saveCustomParentVoice: (caller: GharWaliCaller, voiceId: string) => void;
  clearCustomParentVoice: (caller: GharWaliCaller) => void;
  triggerTestGharWaliCall: () => void;
  handlePopupPayAnyway: () => void;
  acceptIncomingCall: () => void;
  declineIncomingCall: () => void;
  finishIncomingCall: () => void;
  completeOnboarding: (
    ageGroup: AgeGroup,
    personaId: PersonaId,
    profession?: string,
    weeklyBudget?: number,
    ageYears?: number,
    goalName?: string,
    goalAmountInr?: number
  ) => void;
  resetOnboarding: () => void;
  setPersonaId: (id: PersonaId) => void;
  setAgeGroup: (age: AgeGroup) => void;
  setProfession: (profession: string) => void;
  setWeeklyBudgetInr: (budget: number) => void;
  setGoalName: (name: string) => void;
  setGoalAmountInr: (amount: number) => void;
  toggleWatchedApp: (app: string) => void;
  setNudgesPaused: (paused: boolean) => void;
  setVoiceRoastsEnabled: (enabled: boolean) => void;
  dismissDailyBanner: () => void;
  setAppLang: (lang: AppLang) => void;
  recordBackOut: () => void;
  recordPayAnyway: () => void;
  addHabit: (entry: Omit<HabitEntry, "id" | "lastSeen">) => void;
  logTransaction: (txn: {
    upiId?: string;
    merchant: string;
    label?: string;
    amountInr: number;
    source?: string;
  }) => void;
  addExpenses: (drafts: ExpenseDraft[], source: string) => RecentTransaction[];
  updateTransaction: (id: string, patch: Partial<RecentTransaction>) => void;
  deleteTransaction: (id: string) => void;
  restoreTransaction: (tx: RecentTransaction) => void;
  refreshExpenses: () => Promise<void>;
  addSplit: (split: Omit<VasooliSplit, "id" | "createdAt">) => void;
  toggleFriendPaid: (splitId: string, friendName: string) => void;
  addFriend: (name: string, phone?: string) => Promise<void>;
  signInUser: (name: string, email: string, refHandle?: string) => Promise<{ invitedBy: string | null }>;
  signOutUser: () => Promise<void>;
  triggerLivePopup: (mode: "gpay" | "swiggy" | "amazon" | "postspend" | "tapri" | "meme") => Promise<void>;
  dismissPopup: () => void;
  seedDemoData: () => void;
  loginAsJohnDoe: () => void;
  wipeAllData: () => void;
}

const RokdaContext = createContext<RokdaContextValue | null>(null);

export function RokdaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RokdaState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [popup, setPopup] = useState<LivePopupState | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallState | null>(null);

  useEffect(() => {
    try {
      // Migration: if legacy single-blob key exists, split it into three and delete.
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        try {
          const parsed = JSON.parse(legacyRaw) as Partial<RokdaState>;
          const merged = { ...DEFAULT_STATE, ...parsed } as RokdaState;
          writeSplitStorage(merged);
          localStorage.removeItem(LEGACY_STORAGE_KEY);
          setState((prev) => ({ ...prev, ...parsed }));
        } catch {
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
      } else {
        const split = readSplitStorage();
        if (split) {
          setState((prev) => ({ ...prev, ...split }));
        } else if (typeof navigator !== "undefined") {
          // Default to Hinglish for Indian locales (en-IN, hi*, mr*), English otherwise
          const lang = (navigator.language || "").toLowerCase();
          const isIndianLocale = lang.startsWith("en-in") || lang.startsWith("hi") || lang.startsWith("mr");
          setState((prev) => ({ ...prev, appLang: isIndianLocale ? "hinglish" : "en" }));
        }
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }

    // Hydrate server-persisted Google OAuth session, friends & splits cleanly
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setState((prev) => {
          // Fresh sign-in detection: previously signed-out, now server says signed-in.
          // Wipe the DEFAULT_STATE demo seeds so a new user sees real zeros, not demo data.
          // Exception: John Doe demo accounts (email starts with "john.doe+" or is
          // "john.doe@example.com") keep their seeds so the demo stays rich on reload.
          const email = String(data?.user?.email || "").toLowerCase();
          const isJohnDoeDemo = Boolean(data?.user?.isDemo) || email === "john.doe@example.com" || email.startsWith("john.doe+");
          // A real account also starts clean when someone else, or the demo, used this device before.
          const isFreshSignIn =
            data.authenticated === true && !isJohnDoeDemo && (!prev.signedIn || prev.userId !== data.user?.id);
          const freshUserDefaults = isFreshSignIn
            ? {
                habits: [],
                transactions: [],
                splits: [],
                splitsHistoryShared: [],
                recentRoasts: [],
                streakDays: 0,
                skippedCount: 0,
                callsIgnored: 0,
                callsFired: 0,
                callsAccepted: 0,
                callsDeclined: 0,
                savedInr: 0,
                todaySpendInr: 0,
                lastSpendAt: 0,
                dailyBannerDismissedDay: "",
                // Wipe demo-only goal/budget seeds so a real new user sees a
                // clean slate. They'll set their own in Settings or during
                // onboarding.
                goalName: "",
                goalTargetInr: 0,
                goalAmountInr: 0,
              }
            : {};
          return {
            ...prev,
            ...(data.authenticated && data.user
              ? {
                  // Do NOT force onboarded:true here — let the gate's `onboarded`
                  // flag reflect whether the user actually walked through the
                  // age/goal/budget/permission steps. Only completeOnboarding()
                  // flips it to true.
                  signedIn: true,
                  userId: data.user.id,
                  userName: data.user.name,
                  userEmail: data.user.email,
                  userHandle: data.user.handle,
                  userAvatarUrl: data.user.avatarUrl,
                }
              : {}),
            ...freshUserDefaults,
            // Server-side data only overrides when it exists AND not a fresh wipe
            friends: Array.isArray(data.friends) && data.friends.length > 0
              ? data.friends
              : isFreshSignIn ? [] : prev.friends,
            splits: Array.isArray(data.splits) && data.splits.length > 0
              ? data.splits
              : isFreshSignIn ? [] : prev.splits,
          };
        });
      })
      .then(() => refreshExpenses())
      .catch(() => {});
    // Emails and SMS can add expenses while the app is in the background.
    const onVisible = () => document.visibilityState === "visible" && void refreshExpenses();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeSplitStorage(state);
  }, [state, hydrated]);

  const persona = getPersona(state.personaId);
  const t = getUiCopy(state.appLang);

  const completeOnboarding = (
    ageGroup: AgeGroup,
    personaId: PersonaId,
    profession = "",
    weeklyBudget = 1500,
    ageYears?: number,
    goalName?: string,
    goalAmountInr?: number
  ) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      ageGroup,
      ageYears: ageYears ?? prev.ageYears,
      personaId,
      profession: profession.trim(),
      weeklyBudgetInr: weeklyBudget,
      goalName: typeof goalName === "string" && goalName.trim().length > 0 ? goalName.trim() : prev.goalName,
      goalAmountInr: typeof goalAmountInr === "number" && goalAmountInr > 0 ? Math.round(goalAmountInr) : prev.goalAmountInr,
    }));
  };

  const resetOnboarding = () => {
    setState((prev) => ({ ...prev, onboarded: false }));
  };

  const setPersonaId = (personaId: PersonaId) => setState((prev) => ({ ...prev, personaId }));
  const setAgeGroup = (ageGroup: AgeGroup) => setState((prev) => ({ ...prev, ageGroup }));
  const setProfession = (profession: string) => setState((prev) => ({ ...prev, profession }));
  const setWeeklyBudgetInr = (weeklyBudgetInr: number) =>
    setState((prev) => ({ ...prev, weeklyBudgetInr: Math.max(100, Math.round(weeklyBudgetInr) || 1500) }));
  const setGoalName = (goalName: string) =>
    setState((prev) => ({ ...prev, goalName: goalName.slice(0, 40) }));
  const setGoalAmountInr = (goalAmountInr: number) =>
    setState((prev) => ({ ...prev, goalAmountInr: Math.max(0, Math.round(goalAmountInr) || 0) }));
  const setNudgesPaused = (nudgesPaused: boolean) => setState((prev) => ({ ...prev, nudgesPaused }));
  const setVoiceRoastsEnabled = (voiceRoastsEnabled: boolean) => setState((prev) => ({ ...prev, voiceRoastsEnabled }));
  const dismissDailyBanner = () =>
    setState((prev) => ({ ...prev, dailyBannerDismissedDay: new Date().toISOString().slice(0, 10) }));
  const setAppLang = (appLang: AppLang) => setState((prev) => ({ ...prev, appLang }));

  const toggleWatchedApp = (app: string) => {
    setState((prev) => ({
      ...prev,
      watchedApps: prev.watchedApps.includes(app)
        ? prev.watchedApps.filter((a) => a !== app)
        : [...prev.watchedApps, app],
    }));
  };

  const recordBackOut = () => {
    setState((prev) => ({
      ...prev,
      skippedCount: (prev.skippedCount ?? 0) + 1,
      streakDays: prev.streakDays + 1,
    }));
  };

  const recordPayAnyway = () => {
    setState((prev) => ({ ...prev, streakDays: 0 }));
  };

  // Uploads in progress, so an edit made right after logging waits for its expense to exist.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const uploads = useRef(new Map<string, Promise<void>>());

  /** Saves new expenses to the server. If it fails they stay unsynced and go up on the next refresh. */
  const upload = (entries: LedgerTx[]) => {
    const pending = entries.filter((tx) => !isSample(tx) && !uploads.current.has(tx.id));
    if (!pending.length) return;
    const ids = new Set(pending.map((tx) => tx.id));
    const done = fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenses: pending.map(toServer) }),
    })
      .then((res) => {
        if (!res.ok) return;
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) => (ids.has(tx.id) ? { ...tx, synced: true } : tx)),
        }));
      })
      .catch(() => {})
      .finally(() => ids.forEach((id) => uploads.current.delete(id)));
    ids.forEach((id) => uploads.current.set(id, done));
  };

  /** Brings in what the server has (email, SMS, other devices) and uploads what it is missing. */
  const refreshExpenses = async () => {
    await Promise.all(uploads.current.values());
    const limit = 200;
    const res = await fetch(`/api/expenses?limit=${limit}`).catch(() => null);
    if (!res?.ok) return;
    const { expenses } = (await res.json()) as { expenses: Expense[] };
    const server = expenses.map(fromServer);
    const complete = server.length < limit;
    const { toUpload } = mergeLedger(latest.current.transactions, server, complete);
    setState((prev) => ({ ...prev, transactions: mergeLedger(prev.transactions, server, complete).merged.slice(0, limit) }));
    for (let i = 0; i < toUpload.length; i += 50) upload(toUpload.slice(i, i + 50));
  };

  // Low-level transaction writer. Prepends to state.transactions so the Home
  // "Spent this week" card and streak flame stay in sync with any new spend
  // — voice logs, popup chips, simulated-app payments, etc.
  const logTransaction = (txn: {
    upiId?: string;
    merchant: string;
    label?: string;
    amountInr: number;
    source?: string;
  }) => {
    if (!Number.isFinite(txn.amountInr) || txn.amountInr <= 0) return;
    const entry: RecentTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      upiId: txn.upiId || "misc@upi",
      merchant: String(txn.merchant || "Payment").slice(0, 60),
      label: String(txn.label || txn.merchant || "Payment").slice(0, 60),
      amountInr: Math.round(txn.amountInr),
      source: txn.source || "sim",
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      transactions: [entry, ...prev.transactions].slice(0, 200),
    }));
    upload([entry]);
  };

  const addExpenses = (drafts: ExpenseDraft[], source: string): RecentTransaction[] => {
    const now = new Date().toISOString();
    const entries = drafts.map((d): RecentTransaction => ({
      id: `tx_${crypto.randomUUID()}`,
      upiId: "",
      merchant: d.storeName || d.item,
      label: d.item,
      amountInr: d.amountInr ?? 0,
      source,
      createdAt: now,
      storeName: d.storeName,
      paymentMethod: d.paymentMethod,
      primaryTag: d.primaryTag,
      secondaryTags: d.secondaryTags,
      mark: d.mark,
      status: d.status,
      question: d.question,
    }));
    setState((prev) => ({ ...prev, transactions: [...entries, ...prev.transactions].slice(0, 200) }));
    upload(entries);
    return entries;
  };

  const updateTransaction = (id: string, patch: Partial<RecentTransaction>) => {
    const before = latest.current.transactions.find((tx) => tx.id === id);
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) => (tx.id === id ? { ...tx, ...patch, id } : tx)),
    }));
    if (!before || isSample(before)) return;
    const all = toServer({ ...before, ...patch, id });
    const done: Promise<void> = Promise.resolve(uploads.current.get(id)).then(() =>
      fetch(`/api/expenses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(all),
      })
        .then((res) => res.ok)
        .catch(() => false)
        .then((ok) => {
          if (ok) return;
          setState((prev) => ({
            ...prev,
            transactions: prev.transactions.map((tx) => (tx.id === id ? { ...tx, synced: false } : tx)),
          }));
        })
    ).finally(() => {
      if (uploads.current.get(id) === done) uploads.current.delete(id);
    });
    // A refresh waits for this too, or it would bring back the row as it was before the edit.
    uploads.current.set(id, done);
  };

  const deleteTransaction = (id: string) => {
    const before = latest.current.transactions.find((tx) => tx.id === id);
    setState((prev) => ({ ...prev, transactions: prev.transactions.filter((tx) => tx.id !== id) }));
    if (!before || isSample(before)) return;
    void Promise.resolve(uploads.current.get(id)).then(() =>
      fetch(`/api/expenses/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {})
    );
  };

  /** Puts a just-deleted expense back. */
  const restoreTransaction = (tx: RecentTransaction) => {
    const entry = { ...tx, synced: false };
    setState((prev) => ({
      ...prev,
      transactions: [entry, ...prev.transactions].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)),
    }));
    upload([entry]);
  };

  const addHabit = (entry: Omit<HabitEntry, "id" | "lastSeen">) => {
    const fallback = `misc · ₹${entry.amountInr}`;
    const safeLabel = sanitizeHabitLabel(entry.label, fallback);
    const safeEntry: Omit<HabitEntry, "id" | "lastSeen"> = { ...entry, label: safeLabel };
    // Every habit add is also a spend — mirror it into transactions so the
    // Home "Spent this week" card updates alongside the BKL habit count.
    logTransaction({
      upiId: safeEntry.upiId,
      merchant: safeEntry.label,
      label: safeEntry.label,
      amountInr: safeEntry.amountInr,
      source: safeEntry.source,
    });
    setState((prev) => {
      const existing = prev.habits.find(
        (h) => h.upiId.toLowerCase() === safeEntry.upiId.toLowerCase() && h.amountInr === safeEntry.amountInr
      );
      if (existing) {
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === existing.id
              ? { ...h, count: h.count + safeEntry.count, label: safeEntry.label || h.label, lastSeen: "Just now" }
              : h
          ),
        };
      }
      return {
        ...prev,
        habits: [
          { ...safeEntry, id: `h_${Date.now()}`, lastSeen: "Just now" },
          ...prev.habits,
        ],
      };
    });
  };

  const addSplit = (split: Omit<VasooliSplit, "id" | "createdAt">) => {
    setState((prev) => ({
      ...prev,
      splits: [{ ...split, id: `s_${Date.now()}`, createdAt: "Just now" }, ...prev.splits],
    }));
  };

  const toggleFriendPaid = (splitId: string, friendName: string) => {
    setState((prev) => ({
      ...prev,
      splits: prev.splits.map((s) =>
        s.id !== splitId
          ? s
          : {
              ...s,
              friends: s.friends.map((f) => (f.name === friendName ? { ...f, paid: !f.paid } : f)),
            }
      ),
    }));
  };

  const addFriend = async (friendName: string, friendPhone?: string) => {
    const clean = friendName.trim();
    if (!clean) return;
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: state.userId, friendName: clean, friendPhone }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.friends)) {
          setState((prev) => ({ ...prev, friends: data.friends }));
          return;
        }
      }
    } catch {
      // Fallback local add
    }
    setState((prev) => ({
      ...prev,
      friends: [
        { id: `f_${Date.now()}`, friendName: clean, friendHandle: clean.toLowerCase().replace(/\s+/g, ""), friendPhone, joined: false },
        ...prev.friends,
      ],
    }));
  };

  const signInUser = async (name: string, email: string, refHandle?: string) => {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, refHandle, profession: state.profession, ageGroup: state.ageGroup }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setState((prev) => ({
        ...prev,
        // Keep prev.onboarded — only completeOnboarding() should flip it.
        signedIn: true,
        userId: data.user.id,
        userName: data.user.name,
        userEmail: data.user.email,
        userHandle: data.user.handle,
        friends: Array.isArray(data.friends) ? data.friends : prev.friends,
      }));
      return { invitedBy: data.invitedBy ?? null };
    }
    return { invitedBy: null };
  };

  const signOutUser = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network error
    }
    setState((prev) => ({
      ...prev,
      signedIn: false,
      userAvatarUrl: undefined,
    }));
  };

  const triggerLivePopup = async (mode: "gpay" | "swiggy" | "amazon" | "postspend" | "tapri" | "meme") => {
    if (mode === "postspend") {
      setPopup({
        open: true,
        type: "post_spend",
        merchant: "Sharma Kirana",
        upiId: "sharma.kirana@ybl",
        amountInr: 125,
        roastLine: `${persona.voiceSub} 1 tap kar, yaad rakh lunga.`,
        mood: "suspicious",
        sourceTag: "UPI ₹125 · sharma.kirana@ybl",
      });
      return;
    }

    // Fetch the final line cleanly before showing popup (or fall back once). NEVER overwrite a visible notification!
    const payload =
      mode === "tapri"
        ? {
            triggerType: "payment" as const,
            appName: "Google Pay",
            merchant: "Raju Panthela",
            amountInr: 18,
            repeatCount: 14,
            sourceTag: "raju.pan@okaxis · 14×",
            mood: "unhinged" as const,
          }
        : mode === "swiggy"
          ? {
              triggerType: "app_open" as const,
              appName: "Swiggy",
              merchant: "Swiggy",
              amountInr: 0,
              repeatCount: 3,
              sourceTag: "SWIGGY OPENED",
              mood: "suspicious" as const,
            }
          : mode === "amazon"
            ? {
                triggerType: "app_open" as const,
                appName: "Amazon",
                merchant: "Amazon",
                amountInr: 0,
                repeatCount: 2,
                sourceTag: "AMAZON OPENED",
                mood: "smug" as const,
              }
            : mode === "meme"
              ? {
                  triggerType: "payment" as const,
                  appName: "Swiggy",
                  merchant: "Swiggy",
                  amountInr: 420,
                  repeatCount: 3,
                  sourceTag: "ROKDA · SWIGGY",
                  mood: "smug" as const,
                }
              : {
                  triggerType: "app_open" as const,
                  appName: "Google Pay",
                  merchant: "Google Pay",
                  amountInr: 0,
                  repeatCount: 2,
                  sourceTag: "GPAY OPENED",
                  mood: "suspicious" as const,
                };

    let finalLine = "";
    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          triggerType: payload.triggerType,
          appName: payload.appName,
          merchant: payload.merchant,
          amountInr: payload.amountInr,
          repeatCount: payload.repeatCount,
          monthlyViceInr: payload.amountInr * payload.repeatCount,
          ageGroup: state.ageGroup,
          profession: state.profession,
          slang: persona.slangKey,
          langCode: state.appLang === "en" || state.appLang === "hinglish" ? "en-IN" : state.appLang,
          recentRoasts: state.recentRoasts,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.line) finalLine = String(data.line);
      }
    } catch {
      // Fall back to unseen local line below
    }

    if (!finalLine) {
      const unseenLocal = persona.sampleRoasts.filter((r) => !state.recentRoasts.includes(r));
      finalLine =
        unseenLocal.length > 0
          ? unseenLocal[Math.floor(Math.random() * unseenLocal.length)]
          : persona.sampleRoasts[Math.floor(Math.random() * persona.sampleRoasts.length)];
    }

    setState((prev) => ({
      ...prev,
      recentRoasts: [finalLine, ...prev.recentRoasts].slice(0, 25),
    }));

    setPopup({
      open: true,
      type: mode === "meme" ? "meme" : "pre_spend",
      appName: payload.appName,
      merchant: payload.merchant,
      amountInr: payload.amountInr,
      roastLine: finalLine,
      mood: payload.mood,
      sourceTag: payload.sourceTag,
    });
  };

  const dismissPopup = () => setPopup(null);

  const isGharWaliAwazActive = () => state.gharWaliEnabled;

  const setGharWaliEnabled = (gharWaliEnabled: boolean) =>
    setState((prev) => ({ ...prev, gharWaliEnabled }));

  const setCustomCallerName = (customCallerName: string) =>
    setState((prev) => ({ ...prev, customCallerName }));

  const setGharWaliProfile = (gharWaliNickname: string, gharWaliCatchphrase: string) =>
    setState((prev) => ({ ...prev, gharWaliNickname, gharWaliCatchphrase }));

  const saveCustomParentVoice = (caller: GharWaliCaller, voiceId: string) =>
    setState((prev) => ({
      ...prev,
      ...(caller === "mummy" ? { mummyVoiceId: voiceId } : { papaVoiceId: voiceId }),
    }));

  const clearCustomParentVoice = (caller: GharWaliCaller) =>
    setState((prev) => ({
      ...prev,
      ...(caller === "mummy" ? { mummyVoiceId: undefined } : { papaVoiceId: undefined }),
    }));

  const launchIncomingCall = async (opts: {
    caller: GharWaliCaller;
    callerDisplayName?: string;
    mood: GharWaliMood;
    lineId: string;
    fallbackText: string;
    isTest: boolean;
    appName?: string;
    amountInr: number;
    reason: string;
  }) => {
    const trainedVoiceId = opts.caller === "mummy" ? state.mummyVoiceId : state.papaVoiceId;
    const instantDemoAudioUrl = opts.isTest
      ? "/audio/incoming-call/test-call.mp3"
      : opts.caller === "mummy"
        ? "/audio/landing-mummy-call.mp3"
        : "/audio/incoming-call/test-call.mp3";
    const displayName = (opts.callerDisplayName || state.customCallerName || (opts.caller === "papa" ? "Papa" : "Mummy")).trim();

    setIncomingCall({
      open: true,
      caller: opts.caller,
      callerDisplayName: displayName,
      mood: opts.mood,
      lineId: opts.lineId,
      text: opts.fallbackText,
      audioUrl: trainedVoiceId ? undefined : instantDemoAudioUrl,
      audioBase64: null,
      isTest: opts.isTest,
      appName: opts.appName,
      amountInr: opts.amountInr,
      loadingLiveAudio: Boolean(trainedVoiceId),
    });

    setState((prev) => ({
      ...prev,
      gharWaliTestSeen: prev.gharWaliTestSeen || opts.isTest,
      callsFired: opts.isTest ? prev.callsFired : prev.callsFired + 1,
      gharWaliLastFiredByApp:
        !opts.isTest && opts.appName
          ? { ...prev.gharWaliLastFiredByApp, [opts.appName]: Date.now() }
          : prev.gharWaliLastFiredByApp,
    }));

    // If user trained their own Mummy/Papa voice, generate live reasoning-aware line + cloned audio
    if (trainedVoiceId) {
      try {
        const weeklySpentInr = weekSpendInr(state.transactions);
        const res = await fetch("/api/ghar-wali-call", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            voiceId: trainedVoiceId,
            caller: opts.caller,
            mood: opts.mood,
            fallbackText: opts.fallbackText,
            useExactText: opts.isTest,
            nickname: state.gharWaliNickname,
            catchphrase: state.gharWaliCatchphrase,
            appName: opts.appName,
            amountInr: opts.amountInr,
            weeklySpentInr,
            weeklyBudgetInr: state.weeklyBudgetInr || 1500,
            goalName: state.goalName,
            goalTargetInr: state.goalTargetInr,
            savedInr: state.savedInr,
            reason: opts.reason,
            langCode: persona.langCode,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setIncomingCall((curr) =>
            curr && curr.open
              ? {
                  ...curr,
                  text: data.line || curr.text,
                  audioBase64: data.audioBase64 || null,
                  mimeType: data.mimeType || "audio/wav",
                  loadingLiveAudio: false,
                }
              : curr
          );
          return;
        }
      } catch {
        // Offline or network error: keep subtitle-only call theater running cleanly
      }
      setIncomingCall((curr) => (curr ? { ...curr, loadingLiveAudio: false } : curr));
    }
  };

  const triggerTestGharWaliCall = () => {
    const displayName = state.customCallerName.trim() || "Papa";
    const isPapaLike = /papa|dad|baba|pitaji/i.test(displayName);
    const caller: GharWaliCaller = isPapaLike ? "papa" : "mummy";
    launchIncomingCall({
      caller,
      callerDisplayName: displayName,
      mood: caller === "papa" ? "angry" : "concerned",
      lineId: GHAR_WALI_TEST_LINE.lineId,
      fallbackText: GHAR_WALI_TEST_LINE.text,
      isTest: true,
      appName: "Test Call",
      amountInr: 0,
      reason: "settings_test_primer",
    });
  };

  /**
   * Escalation-only trigger guard when user taps "Phir Bhi Dunga" on a pre-spend popup:
   * Fires ONLY when (a) active, (b) Settings test-call seen,
   * (c) vice-router escalation matched, (d) not fired in last 30m for same app.
   */
  const handlePopupPayAnyway = () => {
    if (!popup) return;
    // If already post-call (told_you_so or smug_papa_dodger), user is ignoring the call & paying anyway
    if (popup.mood === "told_you_so" || popup.mood === "smug_papa_dodger") {
      setState((prev) => ({
        ...prev,
        callsIgnored: prev.callsIgnored + 1,
        streakDays: 0,
      }));
      dismissPopup();
      return;
    }

    const appKey = popup.appName || "UPI";
    const lastFired = state.gharWaliLastFiredByApp?.[appKey] ?? 0;
    const withinCooldown = Date.now() - lastFired < 30 * 60 * 1000;
    const weeklySpentInr = weekSpendInr(state.transactions);
    const repeatCountToday = state.transactions.filter((tx) => isSpend(tx) && isTodayTimestamp(tx.createdAt)).length;

    const routed = pickCaller({
      appName: popup.appName,
      amountInr: popup.amountInr,
      repeatCountToday,
      weeklySpentInr,
      weeklyBudgetInr: state.weeklyBudgetInr || 1500,
    });

    if (
      isGharWaliAwazActive() &&
      state.gharWaliTestSeen &&
      routed.matchedEscalation &&
      !withinCooldown
    ) {
      const savedPopup = popup;
      dismissPopup();
      launchIncomingCall({
        caller: routed.caller,
        mood: routed.mood,
        lineId: routed.line.lineId,
        fallbackText: routed.line.text,
        isTest: false,
        appName: savedPopup.appName,
        amountInr: savedPopup.amountInr,
        reason: routed.reason,
      });
      return;
    }

    // User tapped "Phir bhi dunga" — the spend actually goes through.
    // Log it so Home / weekly-budget / streak all reflect the new reality.
    if (popup.amountInr > 0) {
      logTransaction({
        upiId: popup.upiId || `${(popup.appName || "upi").toLowerCase()}@upi`,
        merchant: popup.appName || "Payment",
        label: popup.appName ? `${popup.appName} spend` : "Pay anyway",
        amountInr: popup.amountInr,
        source: "popup_pay_anyway",
      });
    }
    recordPayAnyway();
    dismissPopup();
  };

  const acceptIncomingCall = () => {
    setState((prev) => ({
      ...prev,
      callsAccepted: incomingCall?.isTest ? prev.callsAccepted : prev.callsAccepted + 1,
    }));
  };

  const declineIncomingCall = () => {
    const call = incomingCall;
    setIncomingCall(null);
    if (!call || call.isTest) return;

    setState((prev) => ({ ...prev, callsDeclined: prev.callsDeclined + 1 }));
    setPopup({
      open: true,
      type: "pre_spend",
      appName: call.appName,
      amountInr: call.amountInr,
      roastLine: "Papa se darta hai, tapri se nahi?",
      mood: "smug_papa_dodger",
      sourceTag: `${call.caller.toUpperCase()} CALL DECLINED`,
      lockoutUntilMs: Date.now() + 10_000,
    });
  };

  const finishIncomingCall = () => {
    const call = incomingCall;
    setIncomingCall(null);
    if (!call || call.isTest) return;

    setPopup({
      open: true,
      type: "pre_spend",
      appName: call.appName,
      amountInr: call.amountInr,
      roastLine: "Dekha? Ab back out kar bhai.",
      mood: "told_you_so",
      sourceTag: `${call.caller.toUpperCase()} CALL ENDED`,
    });
  };

  const seedDemoData = () => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      onboarded: true,
      signedIn: prev.signedIn,
      userName: prev.userName,
      userEmail: prev.userEmail,
      userHandle: prev.userHandle,
      appLang: prev.appLang,
      personaId: prev.personaId,
    }));
  };

  const loginAsJohnDoe = () => {
    // Bypass Google OAuth for demo: pretend John Doe is signed in,
    // skip onboarding, and seed the full demo dataset (habits, txns, splits).
    // Also seed a real server-side session so /api/voice and other
    // requireUser()-gated endpoints authenticate instead of 401-ing.
    //
    // CRITICAL: use a per-browser ephemeral email like john.doe+abc123@...
    // so every device gets its OWN server user. Without this, every John Doe
    // worldwide would share one db record and one phone's scans/splits/txns
    // would leak into another phone's John Doe session.
    const ephemeralEmail = (() => {
      if (typeof window === "undefined") return DEFAULT_STATE.userEmail;
      try {
        let seed = window.localStorage.getItem("rokda_john_doe_seed");
        if (!seed) {
          seed =
            (window.crypto?.randomUUID?.() ??
              Math.random().toString(36).slice(2) + Date.now().toString(36))
              .replace(/-/g, "")
              .slice(0, 12);
          window.localStorage.setItem("rokda_john_doe_seed", seed);
        }
        return `john.doe+${seed}@example.com`;
      } catch {
        return DEFAULT_STATE.userEmail;
      }
    })();

    setState(() => ({
      ...DEFAULT_STATE,
      onboarded: true,
      signedIn: true,
      userEmail: ephemeralEmail,
    }));
    void fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: DEFAULT_STATE.userName,
        email: ephemeralEmail,
        profession: DEFAULT_STATE.profession,
        ageGroup: DEFAULT_STATE.ageGroup,
      }),
    }).catch(() => {
      // Session seed is best-effort; client state already shows signed-in.
    });
  };

  const wipeAllData = () => {
    clearAllRokdaStorage();
    setState({ ...DEFAULT_STATE, onboarded: false });
    // Fire-and-forget server-side logout
    try {
      void fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    } catch {
      // Ignore
    }
    // Force clean reload to clear any in-memory caches held by consumers
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  return (
    <RokdaContext.Provider
      value={{
        state,
        hydrated,
        persona,
        t,
        popup,
        incomingCall,
        isGharWaliAwazActive,
        setGharWaliEnabled,
        setCustomCallerName,
        setGharWaliProfile,
        saveCustomParentVoice,
        clearCustomParentVoice,
        triggerTestGharWaliCall,
        handlePopupPayAnyway,
        acceptIncomingCall,
        declineIncomingCall,
        finishIncomingCall,
        completeOnboarding,
        resetOnboarding,
        setPersonaId,
        setAgeGroup,
        setProfession,
        setWeeklyBudgetInr,
        setGoalName,
        setGoalAmountInr,
        toggleWatchedApp,
        setNudgesPaused,
        setVoiceRoastsEnabled,
        dismissDailyBanner,
        setAppLang,
        recordBackOut,
        recordPayAnyway,
        addHabit,
        logTransaction,
        addExpenses,
        updateTransaction,
        deleteTransaction,
        restoreTransaction,
        refreshExpenses,
        addSplit,
        toggleFriendPaid,
        addFriend,
        signInUser,
        signOutUser,
        triggerLivePopup,
        dismissPopup,
        seedDemoData,
        loginAsJohnDoe,
        wipeAllData,
      }}
    >
      {children}
    </RokdaContext.Provider>
  );
}

export function useRokda() {
  const ctx = useContext(RokdaContext);
  if (!ctx) throw new Error("useRokda must be used inside RokdaProvider");
  return ctx;
}
