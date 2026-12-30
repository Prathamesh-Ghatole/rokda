import crypto from "node:crypto";
import { isApproved, NotApproved } from "./access";
import { getAdminFirestore } from "./firebase-admin";
import { incrementFirestoreUserCount, type DbUser } from "./db";
import { APP_SCHEME_AUTH } from "./nativeScheme";
import { findUserByHandle, listFriends, saveFriend, saveUserProfile } from "./firestoreStore";

export interface GoogleTokens {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

export const isPkceValue = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(v);

export async function exchangeGoogleCode(code: string, redirectUri: string, verifier?: string): Promise<GoogleTokens | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      ...(verifier ? { code_verifier: verifier } : {}),
    }),
  });
  if (!res.ok) {
    console.warn("google token exchange failed:", res.status, (await res.text()).slice(0, 200));
    return null;
  }
  return res.json();
}

async function findByEmail(email: string): Promise<DbUser | null> {
  const snap = await getAdminFirestore().collection("users").where("email", "==", email).limit(20).get();
  // Restarts used to create a second account for the same person. The oldest one is the real one.
  const found = snap.docs.map((d) => ({ ...(d.data() as DbUser), id: d.id }));
  return found.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0] ?? null;
}

/** Finds or creates the Rokda account for a Google login. Accounts live in Firestore, so restarts don't lose them. */
export async function accountForGoogle(accessToken: string, refHandle = ""): Promise<DbUser | null> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const profile = await res.json();
  const email = String(profile.email || "").trim().toLowerCase();
  if (!email || profile.verified_email !== true) return null;
  if (!isApproved(email)) throw new NotApproved(); // before anything about them is saved
  const name = String(profile.name || email.split("@")[0]).trim().slice(0, 60);
  const avatarUrl = typeof profile.picture === "string" ? profile.picture : undefined;

  const existing = await findByEmail(email);
  if (existing) {
    const user = { ...existing, name, ...(avatarUrl ? { avatarUrl } : {}) };
    await saveUserProfile(user);
    return user;
  }

  const hash = crypto.createHash("sha256").update(`google:${profile.id || email}`).digest("hex");
  const base = email.split("@")[0].replace(/[^a-z0-9]/g, "").slice(0, 16) || "user";
  const now = new Date().toISOString();
  const user: DbUser = {
    id: `u_${hash.slice(0, 24)}`,
    handle: (await findUserByHandle(base)) ? `${base}_${hash.slice(0, 4)}` : base,
    name,
    email,
    avatarUrl,
    ageGroup: "18-22",
    profession: "",
    city: "Mumbai",
    personaId: "vasooli",
    appLang: "hinglish",
    watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
    nudgesPaused: false,
    savedInr: 0,
    streakDays: 0,
    createdAt: now,
  };
  await saveUserProfile(user);
  await incrementFirestoreUserCount();

  const sender = refHandle ? await findUserByHandle(refHandle.trim().toLowerCase()) : null;
  if (sender && sender.id !== user.id) {
    const link = async (owner: DbUser, friend: DbUser, suffix: string) => {
      const known = (await listFriends(owner.id)).find((f) => f.friendHandle?.toLowerCase() === friend.handle.toLowerCase());
      await saveFriend(owner.id, {
        ...(known ?? { id: `f_${Date.now()}_${suffix}`, createdAt: now }),
        ownerUserId: owner.id,
        friendName: friend.name,
        friendHandle: friend.handle,
        joined: true,
      });
    };
    await Promise.all([link(user, sender, "r"), link(sender, user, "s")]);
  }
  return user;
}

/** Sends the browser back to the app. The button is there for browsers that block automatic app links. */
export function backToApp(params: Record<string, string>): Response {
  const link = `${APP_SCHEME_AUTH}?${new URLSearchParams(params)}`;
  const attr = link.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return new Response(
    `<!doctype html><html lang="hi-Latn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rokda</title>
<meta http-equiv="refresh" content="0;url=${attr}">
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#9c1458;font:700 20px system-ui">
<a href="${attr}" style="background:#fff;color:#141c33;padding:18px 32px;border-radius:16px;text-decoration:none">Rokda kholo</a>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } }
  );
}
