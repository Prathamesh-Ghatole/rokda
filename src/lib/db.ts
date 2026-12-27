import fs from "node:fs";
import path from "node:path";
import type { AgeGroup } from "./sarvam";
import type { PersonaId } from "./personas";
import type { AppLang } from "./i18n";

export type AppCategory = "upi" | "food" | "quick_commerce" | "shopping";
export type TimeWindow = "any" | "late_night" | "evening_tapri" | "month_end";

export interface DbUser {
  id: string;
  handle: string;
  name: string;
  email: string;
  avatarUrl?: string;
  ageGroup: AgeGroup;
  ageYears?: number;
  birthdayYmd?: string;
  ageYearsFromGoogle?: boolean;
  profession: string;
  city: string;
  personaId: PersonaId;
  appLang: AppLang;
  watchedApps: string[];
  nudgesPaused: boolean;
  savedInr: number;
  streakDays: number;
  createdAt: string;
  clonedVoiceId?: string;
}

export interface DbFriend {
  id: string;
  ownerUserId: string;
  friendName: string;
  friendHandle: string;
  friendPhone?: string;
  joined: boolean;
  createdAt: string;
}

export interface DbTransaction {
  id: string;
  userId: string;
  upiId: string;
  merchant: string;
  label: string;
  amountInr: number;
  appCategory: AppCategory;
  source: "android_notification" | "gmail_sync" | "voice" | "popup";
  createdAt: string;
}

export interface DbSplit {
  id: string;
  ownerUserId: string;
  title: string;
  totalInr: number;
  createdAt: string;
  friends: { name: string; handle?: string; shareInr: number; paid: boolean }[];
}

export interface ContentLine {
  id: string;
  text: string;
  appCategory: AppCategory;
  timeWindow: TimeWindow;
  source: "curated" | "meme_scraper" | "sarvam_live";
  memeHook?: string;
  createdAt: string;
}

export interface RokdaDatabase {
  users: DbUser[];
  friends: DbFriend[];
  transactions: DbTransaction[];
  splits: DbSplit[];
  contentBank: ContentLine[];
  seenByUser: Record<string, string[]>;
  appOpensToday: Record<string, Record<string, number>>; // userId -> appName -> count
  lastMemeScrapeAt?: string;
  sarvamSpend?: Record<string, number>; // YYYY-MM-DD UTC -> spent INR
  userCount?: number; // Global unique sign-in count
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "rokda-db.json");

function defaultSeed(): RokdaDatabase {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: "u_default",
        handle: "johndoe",
        name: "John Doe",
        email: "john.doe@example.com",
        ageGroup: "18-22",
        profession: "Builder & CS student",
        city: "Mumbai",
        personaId: "vasooli",
        appLang: "en",
        watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
        nudgesPaused: false,
        savedInr: 2150,
        streakDays: 4,
        createdAt: now,
      },
    ],
    friends: [
      { id: "f1", ownerUserId: "u_default", friendName: "Prathamesh", friendHandle: "prathamesh", joined: true, createdAt: now },
      { id: "f2", ownerUserId: "u_default", friendName: "Rahul", friendHandle: "rahul", joined: false, createdAt: now },
      { id: "f3", ownerUserId: "u_default", friendName: "Aman", friendHandle: "aman", joined: false, createdAt: now },
      { id: "f4", ownerUserId: "u_default", friendName: "Riya", friendHandle: "riya", joined: true, createdAt: now },
    ],
    transactions: [
      {
        id: "tx1",
        userId: "u_default",
        upiId: "raju.pan@okaxis",
        merchant: "Raju Panthela",
        label: "Tapri",
        amountInr: 18,
        appCategory: "upi",
        source: "android_notification",
        createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      },
      {
        id: "tx2",
        userId: "u_default",
        upiId: "sharma.kirana@ybl",
        merchant: "Sharma Kirana",
        label: "Monster Can",
        amountInr: 125,
        appCategory: "quick_commerce",
        source: "voice",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: "tx3",
        userId: "u_default",
        upiId: "swiggy.upi@axisbank",
        merchant: "Swiggy · Behrouz Biryani",
        label: "Late-night Food",
        amountInr: 420,
        appCategory: "food",
        source: "gmail_sync",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      },
      {
        id: "tx4",
        userId: "u_default",
        upiId: "zepto.pay@icici",
        merchant: "Zepto",
        label: "Midnight Snacks",
        amountInr: 238,
        appCategory: "quick_commerce",
        source: "android_notification",
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
      },
    ],
    splits: [
      {
        id: "s1",
        ownerUserId: "u_default",
        title: "Goa Biryani & Chai",
        totalInr: 1800,
        createdAt: now,
        friends: [
          { name: "You", handle: "johndoe", shareInr: 450, paid: true },
          { name: "Prathamesh", handle: "prathamesh", shareInr: 450, paid: true },
          { name: "Rahul", handle: "rahul", shareInr: 450, paid: false },
          { name: "Aman", handle: "aman", shareInr: 450, paid: false },
        ],
      },
    ],
    contentBank: [],
    seenByUser: {},
    appOpensToday: {},
    sarvamSpend: {},
    userCount: 0,
  };
}

let memoryFallback: RokdaDatabase | null = null;

export async function getDb(): Promise<RokdaDatabase> {
  return readDb();
}

export function readDb(): RokdaDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const seed = defaultSeed();
      writeDb(seed);
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw) as RokdaDatabase;
  } catch {
    if (!memoryFallback) memoryFallback = defaultSeed();
    return memoryFallback;
  }
}

let writeQueue: Promise<void> = Promise.resolve();

export function writeDb(data: RokdaDatabase): Promise<void> {
  memoryFallback = data;
  writeQueue = writeQueue.then(async () => {
    try {
      if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
      const tmp = DB_PATH + ".tmp";
      await fs.promises.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
      await fs.promises.rename(tmp, DB_PATH);
    } catch (err) {
      // Read-only serverless filesystems (e.g., Vercel) fall back to in-memory cache
      console.error("db write failed:", err);
    }
  });
  return writeQueue;
}

export async function incrementUserCount(): Promise<number> {
  const db = readDb();
  const next = (db.userCount ?? 0) + 1;
  db.userCount = next;
  await writeDb(db);
  return next;
}

export async function syncUserToFirestore(user: DbUser): Promise<void> {
  try {
    const { getAdminFirestore } = await import("./firebase-admin");
    const fs = getAdminFirestore();
    await fs.collection("users").doc(user.id).set(
      {
        id: user.id,
        handle: user.handle,
        name: user.name,
        email: user.email.toLowerCase(),
        avatarUrl: user.avatarUrl || null,
        createdAt: user.createdAt,
        fcmTokens: [],
      },
      { merge: true }
    );

    const { FieldValue } = await import("firebase-admin/firestore");
    await fs.doc("appMeta/global").set(
      {
        userCount: FieldValue.increment(0),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn("syncUserToFirestore failed (non-fatal):", err);
  }
}

export async function incrementFirestoreUserCount(): Promise<number> {
  try {
    const { getAdminFirestore } = await import("./firebase-admin");
    const { FieldValue } = await import("firebase-admin/firestore");
    const fs = getAdminFirestore();
    await fs.doc("appMeta/global").set({ userCount: FieldValue.increment(1) }, { merge: true });
    const snap = await fs.doc("appMeta/global").get();
    return (snap.data()?.userCount as number) || 1;
  } catch (err) {
    console.warn("incrementFirestoreUserCount failed (non-fatal):", err);
    return 0;
  }
}

export function getAppCategory(appName: string): AppCategory {
  const lower = appName.toLowerCase();
  if (/swiggy|zomato|eatsure|dominos|cafe/.test(lower)) return "food";
  if (/zepto|blinkit|instamart|bigbasket|dunzo/.test(lower)) return "quick_commerce";
  if (/amazon|flipkart|myntra|ajio|meesho|nykaa/.test(lower)) return "shopping";
  return "upi";
}

export function getIstClock(date = new Date()): { hour: number; day: number; label: string } {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12) % 24;
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);
  const label = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return { hour, day, label: `${label} IST` };
}

export function getCurrentTimeWindow(date = new Date()): TimeWindow {
  const { hour, day } = getIstClock(date);
  if (hour >= 22 || hour < 5) return "late_night";
  if (hour >= 15 && hour <= 18) return "evening_tapri";
  if (day >= 22) return "month_end";
  return "any";
}
