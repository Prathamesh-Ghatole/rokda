"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { AgeGroup } from "@/lib/sarvam";
import { getPersona, type PersonaConfig, type PersonaId } from "@/lib/personas";
import { getUiCopy, type AppLang, type UiCopy } from "@/lib/i18n";
import { calcRoundUpDelta } from "@/lib/countup";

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
  mood: "suspicious" | "unhinged" | "smug" | "proud";
  sourceTag: string;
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
  profession: string;
  personaId: PersonaId;
  appLang: AppLang;
  nudgesPaused: boolean;
  voiceRoastsEnabled: boolean;
  roundUpEnabled: boolean;
  devanagariDigits: boolean;
  dailyBannerDismissedDay?: string;
  lastRoundUpDeltaInr: number;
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
  roundUpEnabled: false,
  devanagariDigits: false,
  lastRoundUpDeltaInr: 0,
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
      upiId: "raju.pan@okaxis",
      label: "Cigarette",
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
    { id: "tx1", upiId: "raju.pan@okaxis", merchant: "Raju Panthela", label: "Tapri", amountInr: 18, source: "android_notification", createdAt: "35m ago" },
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
  completeOnboarding: (ageGroup: AgeGroup, personaId: PersonaId, profession?: string, weeklyBudget?: number) => void;
  resetOnboarding: () => void;
  setPersonaId: (id: PersonaId) => void;
  setAgeGroup: (age: AgeGroup) => void;
  setProfession: (profession: string) => void;
  setWeeklyBudgetInr: (budget: number) => void;
  toggleWatchedApp: (app: string) => void;
  setNudgesPaused: (paused: boolean) => void;
  setVoiceRoastsEnabled: (enabled: boolean) => void;
  setRoundUpEnabled: (enabled: boolean) => void;
  setDevanagariDigits: (enabled: boolean) => void;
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

  const completeOnboarding = (ageGroup: AgeGroup, personaId: PersonaId, profession = "", weeklyBudget = 1500) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      ageGroup,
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
  const setRoundUpEnabled = (roundUpEnabled: boolean) => setState((prev) => ({ ...prev, roundUpEnabled }));
  const setDevanagariDigits = (devanagariDigits: boolean) => setState((prev) => ({ ...prev, devanagariDigits }));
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
      const roundUpDelta = prev.roundUpEnabled ? calcRoundUpDelta(entry.amountInr) : 0;
      const savedInr = prev.savedInr + roundUpDelta;
      const existing = prev.habits.find(
        (h) => h.upiId.toLowerCase() === entry.upiId.toLowerCase() && h.amountInr === entry.amountInr
      );
      if (existing) {
        return {
          ...prev,
          savedInr,
          lastRoundUpDeltaInr: roundUpDelta,
          habits: prev.habits.map((h) =>
            h.id === existing.id
              ? { ...h, count: h.count + entry.count, label: entry.label || h.label, lastSeen: "Just now" }
              : h
          ),
        };
      }
      return {
        ...prev,
        savedInr,
        lastRoundUpDeltaInr: roundUpDelta,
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
        completeOnboarding,
        resetOnboarding,
        setPersonaId,
        setAgeGroup,
        setProfession,
        setWeeklyBudgetInr,
        toggleWatchedApp,
        setNudgesPaused,
        setVoiceRoastsEnabled,
        setRoundUpEnabled,
        setDevanagariDigits,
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
