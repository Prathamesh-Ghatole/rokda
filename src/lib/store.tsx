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
import { getCopy } from "@/lib/copy";
import type { Expense, ExpenseDraft, Mark } from "@/lib/expense";
import { guessTag } from "@/lib/ledger-view";
import { addDays, savedIn, weeklyOf, type GoalKind, type JarEntry } from "@/lib/plan";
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
}

export interface IncomingCallState {
  open: boolean;
  caller: GharWaliCaller;
  callerDisplayName: string;
  mood: GharWaliMood;
  lineId: string;
  text: string;
  audioBase64?: string | null;
  mimeType?: string;
  isTest: boolean;
  /** The payment to come back to after the call. A trial call from Settings has none. */
  after?: LivePopupState;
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
  /** Who phones, and which callers have recorded their own voice. */
  caller: GharWaliCaller;
  voices: GharWaliCaller[];
  customCallerName: string;
  gharWaliNickname: string;
  gharWaliCatchphrase: string;
  callsFired: number;
  callsAccepted: number;
  callsDeclined: number;
  callsIgnored: number;
  watchedApps: string[];
  /** What was saved, one entry at a time. The total is always their sum. */
  jar: JarEntry[];
  /** False until a new account has set its budget. */
  planned: boolean;
  monthlyBudgetInr: number;
  weeklyBudgetInr: number;
  skippedCount: number;
  streakDays: number;
  goalName: string;
  goalKind: GoalKind;
  goalAmountInr: number;
  habits: HabitEntry[];
  friends: SavedFriend[];
  transactions: RecentTransaction[];
  splits: VasooliSplit[];
  recentRoasts: string[];
}

/** A month of saving for the demo. Nothing falls in a week that still has money left over to put in. */
const sampleJar = (now = new Date()): JarEntry[] =>
  ([[4, 500, "own"], [7, 890, "week"], [14, 1240, "week"], [16, 420, "skip"], [18, 1000, "own"], [21, 950, "week"], [24, 450, "skip"], [26, 1000, "own"]] as const).map(([ago, inr, why]) => ({
    at: addDays(now, -ago).toISOString(),
    inr,
    why,
  }));

/** Demo accounts live on this device only. The first form is the client's, the second the server's. */
export const isDemoEmail = (email: string) => /^(john\.doe[+@]|demo_)/.test(email);

/** The part of the state that follows an account to other devices. */
export interface Plan {
  monthlyBudgetInr: number;
  goalKind: GoalKind;
  goalName: string;
  goalAmountInr: number;
  jar: JarEntry[];
}
const samePlan = (a: string, b: string) => {
  if (!a) return false;
  const x = JSON.parse(a) as Plan, y = JSON.parse(b) as Plan;
  return x.monthlyBudgetInr === y.monthlyBudgetInr && x.goalKind === y.goalKind && x.goalName === y.goalName && x.goalAmountInr === y.goalAmountInr && x.jar.map((e) => e.at).join() === y.jar.map((e) => e.at).join();
};
const planOf = (s: RokdaState): Plan => ({ monthlyBudgetInr: s.monthlyBudgetInr, goalKind: s.goalKind, goalName: s.goalName, goalAmountInr: s.goalAmountInr, jar: s.jar });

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
  gharWaliEnabled: true,
  gharWaliTestSeen: false,
  gharWaliLastFiredByApp: {},
  caller: "mummy",
  voices: [],
  customCallerName: "",
  gharWaliNickname: "Bittu",
  gharWaliCatchphrase: "Paisa bachaooo Bittuuuuu, rukh abhi tere papa ko batati hu",
  callsFired: 0,
  callsAccepted: 0,
  callsDeclined: 0,
  callsIgnored: 0,
  watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
  jar: sampleJar(),
  planned: true,
  monthlyBudgetInr: 25000,
  weeklyBudgetInr: weeklyOf(25000),
  skippedCount: 9,
  streakDays: 4,
  goalName: "Goa trip",
  goalKind: "trip",
  goalAmountInr: 15000,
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
  "jar",
  "planned",
  "monthlyBudgetInr",
  "weeklyBudgetInr",
  "watchedApps",
  "skippedCount",
  "streakDays",
  "goalName",
  "goalKind",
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
  "caller",
  "voices",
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
    // Saved before budgets and the jar existed: a demo gets the new sample figures, a real account sets its own.
    if (saved.signedIn && !saved.jar) {
      if (isDemoEmail(saved.userEmail ?? "")) {
        for (const k of ["weeklyBudgetInr", "monthlyBudgetInr", "goalAmountInr", "goalName"] as const) delete saved[k];
        saved.transactions = [...(saved.transactions ?? []).filter((tx) => !isSample(tx)), ...sampleLedger()];
      } else Object.assign(saved, { jar: [], planned: false });
    }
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
  setCaller: (caller: GharWaliCaller) => void;
  setVoiceRecorded: (caller: GharWaliCaller, recorded: boolean) => void;
  triggerTestGharWaliCall: () => void;
  /** Rings home first; the second time the money is gone. Gives the new expense, if one was logged. */
  handlePopupPayAnyway: () => { rang: boolean; id?: string };
  acceptIncomingCall: () => void;
  declineIncomingCall: () => void;
  finishIncomingCall: () => void;
  completeOnboarding: (ageGroup: AgeGroup, personaId: PersonaId, ageYears?: number) => void;
  setPersonaId: (id: PersonaId) => void;
  setAgeGroup: (age: AgeGroup) => void;
  setProfession: (profession: string) => void;
  setPlan: (plan: Partial<Omit<Plan, "jar">>) => void;
  /** Puts money in the jar. Gives back a function that takes it out again. */
  save: (entry: Omit<JarEntry, "at">) => () => void;
  /** Takes an entry out of the jar. Gives back a function that puts it back. */
  unsave: (at: string) => () => void;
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

/** `keepalive` lets it finish even if the page is reloaded or left straight away. */
const startDemoSession = (email: string) =>
  fetch("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: DEFAULT_STATE.userName, email, profession: DEFAULT_STATE.profession, ageGroup: DEFAULT_STATE.ageGroup }),
    keepalive: true,
  });

export function RokdaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RokdaState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  // The plan as the server last had it. Null until the server has been asked, so an old copy never overwrites a newer one.
  const sentPlan = useRef<string | null>(null);
  const planQueue = useRef<Promise<unknown>>(Promise.resolve());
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
      .then((r) => (r.ok ? r.json() : r.status === 401 ? { authenticated: false } : null))
      .then(async (data) => {
        if (!data) return true; // the server had trouble, so whether there is a session is not known
        // A demo whose sign-in never finished, or has expired, signs in again. Otherwise nothing it does could be saved.
        let demo = "";
        if (!data.authenticated) {
          demo = await new Promise<string>((done) => setState((prev) => (done(prev.signedIn && /^john\.doe[+@]/.test(prev.userEmail) ? prev.userEmail : ""), prev)));
          if (demo) await startDemoSession(demo);
        }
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
                todaySpendInr: 0,
                lastSpendAt: 0,
                dailyBannerDismissedDay: "",
                // Wipe demo-only goal/budget seeds so a real new user sees a
                // clean slate. They'll set their own in Settings or during
                // onboarding.
                goalName: "",
                goalKind: "other" as const,
                goalAmountInr: 0,
                jar: [],
                planned: false,
              }
            : {};
          const plan = isJohnDoeDemo ? null : (data.user?.plan as Plan | undefined);
          sentPlan.current = plan ? JSON.stringify(plan) : "";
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
                  voices: Object.keys(data.clonedVoices ?? {}) as GharWaliCaller[],
                }
              : {}),
            ...freshUserDefaults,
            ...(plan && { ...plan, weeklyBudgetInr: weeklyOf(plan.monthlyBudgetInr), planned: true }),
            // Server-side data only overrides when it exists AND not a fresh wipe
            friends: Array.isArray(data.friends) && data.friends.length > 0
              ? data.friends
              : isFreshSignIn ? [] : prev.friends,
            splits: Array.isArray(data.splits) && data.splits.length > 0
              ? data.splits
              : isFreshSignIn ? [] : prev.splits,
          };
        });
        return Boolean(data.authenticated || demo);
      })
      .then((session) => (session ? refreshExpenses() : undefined))
      .catch(() => {});
    // Emails and SMS can add expenses while the app is in the background.
    const onVisible = () => document.visibilityState === "visible" && latest.current.signedIn && void refreshExpenses();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeSplitStorage(state);
  }, [state, hydrated]);

  const plan = JSON.stringify(planOf(state));
  useEffect(() => {
    if (sentPlan.current === null || !state.signedIn || !state.planned || isDemoEmail(state.userEmail) || samePlan(sentPlan.current, plan)) return;
    const id = window.setTimeout(() => {
      // Counts as sent from here, so an undo while it is on its way is a new change. One at a time keeps them in order.
      sentPlan.current = plan;
      planQueue.current = planQueue.current
        .then(() => fetch("/api/plan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: plan, keepalive: true }))
        .then((res) => res.ok)
        .catch(() => false)
        .then((ok) => {
          if (!ok && sentPlan.current === plan) sentPlan.current = ""; // goes up with the next change
        });
    }, 500);
    return () => window.clearTimeout(id);
  }, [plan, state.signedIn, state.planned, state.userEmail]);

  const persona = getPersona(state.personaId);
  const t = getUiCopy(state.appLang);

  const completeOnboarding = (ageGroup: AgeGroup, personaId: PersonaId, ageYears?: number) =>
    setState((prev) => ({ ...prev, onboarded: true, ageGroup, ageYears: ageYears ?? prev.ageYears, personaId }));

  const setPersonaId = (personaId: PersonaId) => setState((prev) => ({ ...prev, personaId }));
  const setAgeGroup = (ageGroup: AgeGroup) => setState((prev) => ({ ...prev, ageGroup }));
  const setProfession = (profession: string) => setState((prev) => ({ ...prev, profession }));
  const setPlan = (plan: Partial<Omit<Plan, "jar">>) =>
    setState((prev) => {
      const next = { ...prev, ...plan, planned: true };
      next.weeklyBudgetInr = weeklyOf(next.monthlyBudgetInr);
      // A new goal after a finished one starts with whatever was left over, not with money already spent on the last.
      const done = prev.goalAmountInr > 0 && savedIn(prev.jar) >= prev.goalAmountInr;
      if (done && next.goalName !== prev.goalName) {
        const extra = savedIn(prev.jar) - prev.goalAmountInr;
        next.jar = extra > 0 ? [{ at: new Date().toISOString(), inr: extra, why: "own" }] : [];
      }
      return next;
    });
  const unsave = (at: string) => {
    const gone = latest.current.jar.filter((e) => e.at === at);
    setState((prev) => ({ ...prev, jar: prev.jar.filter((e) => e.at !== at) }));
    return () => setState((prev) => ({ ...prev, jar: [...prev.jar.filter((e) => e.at !== at), ...gone].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) }));
  };
  const save = (entry: Omit<JarEntry, "at">) => {
    const at = new Date().toISOString();
    setState((prev) => ({ ...prev, jar: [{ ...entry, at }, ...prev.jar].slice(0, 300) }));
    return () => void unsave(at);
  };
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
  const edits = useRef(0);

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
  const refreshExpenses = async (): Promise<void> => {
    const seen = edits.current;
    await Promise.all(uploads.current.values());
    const limit = 200;
    const res = await fetch(`/api/expenses?limit=${limit}`).catch(() => null);
    if (!res?.ok) return;
    const { expenses } = (await res.json()) as { expenses: Expense[] };
    // Something was changed here meanwhile, so this answer is already old and would undo it.
    if (edits.current !== seen) return refreshExpenses();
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
    mark?: Mark;
  }) => {
    if (!Number.isFinite(txn.amountInr) || txn.amountInr <= 0) return undefined;
    const entry: RecentTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      upiId: txn.upiId || "misc@upi",
      merchant: String(txn.merchant || "Payment").slice(0, 60),
      label: String(txn.label || txn.merchant || "Payment").slice(0, 60),
      amountInr: Math.round(txn.amountInr),
      source: txn.source || "sim",
      primaryTag: guessTag(txn.label || txn.merchant),
      mark: txn.mark,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      transactions: [entry, ...prev.transactions].slice(0, 200),
    }));
    upload([entry]);
    return entry.id;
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
    edits.current++;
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
    edits.current++;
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
        signal: AbortSignal.timeout(6000), // a slow line is worse than a stock one: until it comes, the button looks dead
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

  /** A new caller starts with their usual name; a typed name belonged to the last one. */
  const setCaller = (caller: GharWaliCaller) => setState((prev) => ({ ...prev, caller, customCallerName: "" }));

  const setVoiceRecorded = (caller: GharWaliCaller, recorded: boolean) =>
    setState((prev) => ({ ...prev, voices: [...prev.voices.filter((v) => v !== caller), ...(recorded ? [caller] : [])] }));

  const launchIncomingCall = async (opts: {
    caller: GharWaliCaller;
    callerDisplayName?: string;
    mood: GharWaliMood;
    lineId: string;
    fallbackText: string;
    isTest: boolean;
    after?: LivePopupState;
    appName?: string;
    amountInr: number;
    reason: string;
  }) => {
    setIncomingCall({
      open: true,
      caller: opts.caller,
      callerDisplayName: (opts.callerDisplayName ?? state.customCallerName).trim(),
      mood: opts.mood,
      lineId: opts.lineId,
      text: opts.fallbackText,
      audioBase64: null,
      isTest: opts.isTest,
      after: opts.after,
      appName: opts.appName,
      amountInr: opts.amountInr,
      loadingLiveAudio: true,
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

    // The line and the voice are made while the phone rings.
    try {
      const res = await fetch("/api/ghar-wali-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caller: opts.caller,
          fallbackText: opts.fallbackText,
          nickname: state.gharWaliNickname,
          appName: opts.appName,
          amountInr: opts.amountInr,
          weeklySpentInr: weekSpendInr(state.transactions),
          weeklyBudgetInr: state.weeklyBudgetInr,
          goalName: state.goalName,
          appLang: state.appLang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setIncomingCall((curr) =>
          curr?.open
            ? { ...curr, text: data.line || curr.text, audioBase64: data.audioBase64, mimeType: data.mimeType, loadingLiveAudio: false }
            : curr
        );
        return;
      }
    } catch {
      // Offline: the call still rings and shows its line as text.
    }
    setIncomingCall((curr) => curr && { ...curr, loadingLiveAudio: false });
  };

  const triggerTestGharWaliCall = () =>
    void launchIncomingCall({
      caller: state.caller,
      mood: "concerned",
      lineId: "test-call",
      fallbackText: "",
      isTest: true,
      appName: "Zomato",
      amountInr: 349,
      reason: "settings_test",
    });

  /**
   * Escalation-only trigger guard when user taps "Phir Bhi Dunga" on a pre-spend popup:
   * Fires ONLY when (a) active, (b) vice-router escalation matched,
   * (c) not fired in last 30m for same app.
   */
  const handlePopupPayAnyway = (): { rang: boolean; id?: string } => {
    if (!popup) return { rang: false };
    // "Try it" nudges are pretend: they always bring the call, and only a demo account logs them.
    const pretend = popup.type === "meme";
    const called = popup.mood === "told_you_so" || popup.mood === "smug_papa_dodger";
    if (!called && isGharWaliAwazActive()) {
      const lastFired = state.gharWaliLastFiredByApp?.[popup.appName || "UPI"] ?? 0;
      const withinCooldown = Date.now() - lastFired < 30 * 60 * 1000;
      const routed = pickCaller({
        appName: popup.appName,
        amountInr: popup.amountInr,
        repeatCountToday: state.transactions.filter((tx) => isSpend(tx) && isTodayTimestamp(tx.createdAt)).length,
        weeklySpentInr: weekSpendInr(state.transactions),
        weeklyBudgetInr: state.weeklyBudgetInr,
      });
      if (pretend || (routed.matchedEscalation && !withinCooldown)) {
        dismissPopup();
        void launchIncomingCall({
          caller: state.caller,
          mood: routed.mood,
          lineId: routed.line.lineId,
          fallbackText: "",
          isTest: pretend,
          after: popup,
          appName: popup.appName,
          amountInr: popup.amountInr,
          reason: routed.reason,
        });
        return { rang: true };
      }
    }

    const id = !pretend || isDemoEmail(state.userEmail)
      ? logTransaction({
          upiId: popup.upiId || `${(popup.appName || "upi").toLowerCase()}@upi`,
          merchant: popup.appName || "Payment",
          amountInr: popup.amountInr,
          source: "popup_pay_anyway",
          mark: "barbaad",
        })
      : undefined;
    if (called) setState((prev) => ({ ...prev, callsIgnored: prev.callsIgnored + 1 }));
    if (!pretend) recordPayAnyway();
    dismissPopup();
    return { rang: false, id };
  };

  const acceptIncomingCall = () => {
    setState((prev) => ({
      ...prev,
      callsAccepted: incomingCall?.isTest ? prev.callsAccepted : prev.callsAccepted + 1,
    }));
  };

  /** Every call about a payment comes back to that payment, so it ends in "saved" or "paid". */
  const endCall = (mood: "told_you_so" | "smug_papa_dodger") => {
    const after = incomingCall?.after;
    setIncomingCall(null);
    if (after) setPopup({ ...after, mood, roastLine: getCopy(state.appLang)[mood === "told_you_so" ? "callEnd" : "callCut"] });
  };
  const declineIncomingCall = () => {
    if (!incomingCall?.isTest) setState((prev) => ({ ...prev, callsDeclined: prev.callsDeclined + 1 }));
    endCall("smug_papa_dodger");
  };
  const finishIncomingCall = () => endCall("told_you_so");

  const seedDemoData = () => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      jar: sampleJar(),
      transactions: sampleLedger(),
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
    void startDemoSession(ephemeralEmail).catch(() => {
      // Best-effort: the next load tries again.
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
        setCaller,
        setVoiceRecorded,
        triggerTestGharWaliCall,
        handlePopupPayAnyway,
        acceptIncomingCall,
        declineIncomingCall,
        finishIncomingCall,
        completeOnboarding,
        setPersonaId,
        setAgeGroup,
        setProfession,
        setPlan,
        save,
        unsave,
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
