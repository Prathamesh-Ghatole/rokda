import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state") || "";

  let refHandle = "";
  let nextPath = "/app";
  try {
    const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
    if (typeof parsed.ref === "string") refHandle = parsed.ref.trim().toLowerCase();
    if (typeof parsed.next === "string" && parsed.next.startsWith("/")) nextPath = parsed.next;
  } catch {
    // Ignore malformed state
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/settings?oauth_error=missing_code_or_env`);
  }

  try {
    // 1. Exchange authorization code for Google OAuth access token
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

    // 2. Fetch verified Google profile (name, email, picture)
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

    // 3. Upsert user in backend DB & auto-connect viral invite friend if ?ref= was passed
    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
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

    writeDb(db);

    const sessionPayload = Buffer.from(
      JSON.stringify({ id: user.id, name: user.name, email: user.email, handle: user.handle, avatarUrl: user.avatarUrl })
    ).toString("base64url");

    const response = NextResponse.redirect(`${origin}${nextPath}`);
    response.cookies.set("rokda_session", sessionPayload, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch {
    return NextResponse.redirect(`${origin}/settings?oauth_error=unexpected`);
  }
}
