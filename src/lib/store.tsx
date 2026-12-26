"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { AgeGroup } from "@/lib/sarvam";
import { getPersona, type PersonaConfig, type PersonaId } from "@/lib/personas";
import { getUiCopy, type AppLang, type UiCopy } from "@/lib/i18n";
import type { MascotMood } from "@/components/MascotAvatar";
import {
  GHAR_WALI_TEST_LINE,
  getPrebakedAudioPath,
  isGharWaliAwazWindowOpen,
  pickCaller,
  type GharWaliCaller,
  type GharWaliMood,
} from "@/lib/ghar-wali-lines";
import { isTodayTimestamp } from "@/lib/streak";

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

export interface RecentTransaction {
  id: string;
  upiId: string;
  merchant: string;
  label: string;
  amountInr: number;
  source: string;
  createdAt: string;
}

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
  habits: HabitEntry[];
  friends: SavedFriend[];
  transactions: RecentTransaction[];
  splits: VasooliSplit[];
  recentRoasts: string[];
}

const DEFAULT_STATE: RokdaState = {
  onboarded: false,
  userId: "u_default",
  userName: "Pratham Solanki",
  userEmail: "pratham.solanki.p28@gmail.com",
  userHandle: "pratham",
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
  transactions: [
    { id: "tx1", upiId: "raju.tapri@okaxis", merchant: "Raju Tapri", label: "Tapri Chai", amountInr: 18, source: "android_notification", createdAt: "35m ago" },
    { id: "tx2", upiId: "sharma.kirana@ybl", merchant: "Sharma Kirana", label: "Monster Can", amountInr: 125, source: "voice", createdAt: "5h ago" },
    { id: "tx3", upiId: "swiggy.upi@axisbank", merchant: "Swiggy · Behrouz", label: "Late-night Food", amountInr: 420, source: "gmail_sync", createdAt: "Yesterday" },
    { id: "tx4", upiId: "zepto.pay@icici", merchant: "Zepto", label: "Midnight Snacks", amountInr: 238, source: "android_notification", createdAt: "2d ago" },
  ],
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

const STORAGE_KEY = "rokda_state_v1";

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
  completeOnboarding: (ageGroup: AgeGroup, personaId: PersonaId, profession?: string, weeklyBudget?: number, ageYears?: number) => void;
  resetOnboarding: () => void;
  setPersonaId: (id: PersonaId) => void;
  setAgeGroup: (age: AgeGroup) => void;
  setProfession: (profession: string) => void;
  setWeeklyBudgetInr: (budget: number) => void;
  toggleWatchedApp: (app: string) => void;
  setNudgesPaused: (paused: boolean) => void;
  setVoiceRoastsEnabled: (enabled: boolean) => void;
  dismissDailyBanner: () => void;
  setAppLang: (lang: AppLang) => void;
  recordBackOut: () => void;
  recordPayAnyway: () => void;
  addHabit: (entry: Omit<HabitEntry, "id" | "lastSeen">) => void;
  addSplit: (split: Omit<VasooliSplit, "id" | "createdAt">) => void;
  toggleFriendPaid: (splitId: string, friendName: string) => void;
  addFriend: (name: string, phone?: string) => Promise<void>;
  signInUser: (name: string, email: string, refHandle?: string) => Promise<{ invitedBy: string | null }>;
  signOutUser: () => Promise<void>;
  triggerLivePopup: (mode: "gpay" | "swiggy" | "amazon" | "postspend" | "tapri" | "meme") => Promise<void>;
  dismissPopup: () => void;
  seedDemoData: () => void;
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
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState((prev) => ({ ...prev, ...parsed }));
      } else if (typeof navigator !== "undefined") {
        // Default to Hinglish for Indian locales (en-IN, hi*, mr*), English otherwise
        const lang = (navigator.language || "").toLowerCase();
        const isIndianLocale = lang.startsWith("en-in") || lang.startsWith("hi") || lang.startsWith("mr");
        setState((prev) => ({ ...prev, appLang: isIndianLocale ? "hinglish" : "en" }));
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
        setState((prev) => ({
          ...prev,
          ...(data.authenticated && data.user
            ? {
                onboarded: true,
                signedIn: true,
                userId: data.user.id,
                userName: data.user.name,
                userEmail: data.user.email,
                userHandle: data.user.handle,
                userAvatarUrl: data.user.avatarUrl,
              }
            : {}),
          friends: Array.isArray(data.friends) && data.friends.length > 0 ? data.friends : prev.friends,
          splits: Array.isArray(data.splits) && data.splits.length > 0 ? data.splits : prev.splits,
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues
    }
  }, [state, hydrated]);

  const persona = getPersona(state.personaId);
  const t = getUiCopy(state.appLang);

  const completeOnboarding = (ageGroup: AgeGroup, personaId: PersonaId, profession = "", weeklyBudget = 1500, ageYears?: number) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      ageGroup,
      ageYears: ageYears ?? prev.ageYears,
      personaId,
      profession: profession.trim(),
      weeklyBudgetInr: weeklyBudget,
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

  const addHabit = (entry: Omit<HabitEntry, "id" | "lastSeen">) => {
    setState((prev) => {
      const existing = prev.habits.find(
        (h) => h.upiId.toLowerCase() === entry.upiId.toLowerCase() && h.amountInr === entry.amountInr
      );
      if (existing) {
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === existing.id
              ? { ...h, count: h.count + entry.count, label: entry.label || h.label, lastSeen: "Just now" }
              : h
          ),
        };
      }
      return {
        ...prev,
        habits: [
          { ...entry, id: `h_${Date.now()}`, lastSeen: "Just now" },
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
        onboarded: true,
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

    // Fetch the final line cleanly before showing popup (or fall back once) — NEVER overwrite a visible notification!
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

  const isGharWaliAwazActive = () => Boolean(state.gharWaliEnabled && isGharWaliAwazWindowOpen());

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
        const weeklySpentInr = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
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
   * Fires ONLY when (a) active + before sunset, (b) Settings test-call seen,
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
    const weeklySpentInr = state.transactions.reduce((sum, tx) => sum + tx.amountInr, 0);
    const repeatCountToday = state.transactions.filter((tx) => isTodayTimestamp(tx.createdAt)).length;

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

  const wipeAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({ ...DEFAULT_STATE, onboarded: true, habits: [], transactions: [], splits: [], savedInr: 0, streakDays: 0, recentRoasts: [] });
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
        toggleWatchedApp,
        setNudgesPaused,
        setVoiceRoastsEnabled,
        dismissDailyBanner,
        setAppLang,
        recordBackOut,
        recordPayAnyway,
        addHabit,
        addSplit,
        toggleFriendPaid,
        addFriend,
        signInUser,
        signOutUser,
        triggerLivePopup,
        dismissPopup,
        seedDemoData,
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
