import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  incrementFirestoreUserCount,
  incrementUserCount,
  readDb,
  syncUserToFirestore,
  writeDb,
} from "@/lib/db";
import { createSession } from "@/lib/session";

const OAUTH_STATE_COOKIE = "rokda_oauth_state";

function isSafeNext(next: string): boolean {
  if (!next.startsWith("/")) return false;
  if (next.startsWith("//")) return false;
  if (next.includes("\\")) return false;
  if (next.includes(":")) return false;
  return true;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state") || "";

  let refHandle = "";
  let nextPath = "/app";
  let stateNonce = "";
  try {
    const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
    if (typeof parsed.ref === "string") refHandle = parsed.ref.trim().toLowerCase();
    if (typeof parsed.next === "string" && isSafeNext(parsed.next)) nextPath = parsed.next;
    if (typeof parsed.nonce === "string") stateNonce = parsed.nonce;
  } catch {
    // Malformed state: treat as invalid below
  }

  const cookieStore = await cookies();
  const cookieNonce = cookieStore.get(OAUTH_STATE_COOKIE)?.value || "";
  // Always clear the state cookie after use
  cookieStore.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  if (!stateNonce || !cookieNonce || stateNonce !== cookieNonce) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=invalid_state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=missing_code_or_env`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/settings?oauth_error=token_exchange_failed`);
    }

    const tokenJson = await tokenRes.json();
    const accessToken = String(tokenJson.access_token || "");

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/settings?oauth_error=userinfo_failed`);
    }

    const profile = await userRes.json();
    const email = String(profile.email || "").trim().toLowerCase();
    const name = String(profile.name || email.split("@")[0] || "Rokda User").trim();
    const avatarUrl = typeof profile.picture === "string" ? profile.picture : undefined;

    if (!email) {
      return NextResponse.redirect(`${origin}/settings?oauth_error=no_email`);
    }

    const db = readDb();
    const existingUser = db.users.find((u) => u.email.toLowerCase() === email);
    const isNewUser = !existingUser;
    let user = existingUser;
    const now = new Date().toISOString();

    if (!user) {
      const handle = email.split("@")[0].replace(/[^a-z0-9]/g, "").slice(0, 16) || "user";
      user = {
        id: `u_${Date.now()}`,
        handle,
        name,
        email,
        avatarUrl,
        ageGroup: "18-22",
        profession: "",
        city: "Mumbai",
        personaId: "vasooli",
        appLang: "en",
        watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
        nudgesPaused: false,
        savedInr: 0,
        streakDays: 0,
        createdAt: now,
      };
      db.users.push(user);
    } else {
      user.name = name;
      if (avatarUrl) user.avatarUrl = avatarUrl;
    }

    if (refHandle) {
      const sender = db.users.find((u) => u.handle.toLowerCase() === refHandle);
      if (sender && sender.id !== user.id) {
        if (!db.friends.some((f) => f.ownerUserId === user!.id && f.friendHandle.toLowerCase() === sender.handle.toLowerCase())) {
          db.friends.unshift({
            id: `f_${Date.now()}_r`,
            ownerUserId: user.id,
            friendName: sender.name,
            friendHandle: sender.handle,
            joined: true,
            createdAt: now,
          });
        }
        const existingOnSender = db.friends.find(
          (f) => f.ownerUserId === sender.id && f.friendHandle.toLowerCase() === user!.handle.toLowerCase()
        );
        if (existingOnSender) {
          existingOnSender.joined = true;
          existingOnSender.friendName = user.name;
        } else {
          db.friends.unshift({
            id: `f_${Date.now()}_s`,
            ownerUserId: sender.id,
            friendName: user.name,
            friendHandle: user.handle,
            joined: true,
            createdAt: now,
          });
        }
      }
    }

    await writeDb(db);
    if (isNewUser) {
      await incrementUserCount();
    }
    try {
      await syncUserToFirestore(user);
      if (isNewUser) {
        await incrementFirestoreUserCount();
      }
    } catch (fbErr) {
      console.warn("firestore user sync failed (non-fatal):", fbErr);
    }
    await createSession(user.id);

    return NextResponse.redirect(`${origin}${nextPath}`);
  } catch (err) {
    console.error("google callback error:", err);
    return NextResponse.redirect(`${origin}/settings?oauth_error=unexpected`);
  }
}
