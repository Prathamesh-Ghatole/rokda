import { NextResponse } from "next/server";
import { readDb, writeDb, type DbUser } from "@/lib/db";
import { CURATED_CONTENT_BANK } from "@/lib/content-bank";
import { createSession, readSession } from "@/lib/session";

export async function GET() {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const friends = db.friends.filter((f) => f.ownerUserId === user.id);
  const transactions = db.transactions.filter((t) => t.userId === user.id).slice(0, 30);
  const splits = db.splits.filter((s) => s.ownerUserId === user.id);

  return NextResponse.json({
    authenticated: true,
    googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    user,
    friends,
    transactions,
    splits,
    contentBankCount: CURATED_CONTENT_BANK.length + db.contentBank.length,
    lastMemeScrapeAt: db.lastMemeScrapeAt ?? null,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const refHandle = String(body.refHandle || "").trim().toLowerCase();

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid name and email are required" }, { status: 400 });
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    const now = new Date().toISOString();

    if (!user) {
      const baseHandle = email.split("@")[0].replace(/[^a-z0-9]/g, "").slice(0, 16) || "user";
      user = {
        id: `u_${Date.now()}`,
        handle: baseHandle,
        name,
        email,
        avatarUrl: body.avatarUrl || undefined,
        ageGroup: body.ageGroup || "18-22",
        profession: String(body.profession || "").slice(0, 60),
        city: String(body.city || "Mumbai"),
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
      if (body.profession !== undefined) user.profession = String(body.profession).slice(0, 60);
      if (body.city) user.city = String(body.city);
    }

    let invitedBy: string | null = null;
    if (refHandle) {
      const sender = db.users.find((u) => u.handle.toLowerCase() === refHandle);
      if (sender && sender.id !== user.id) {
        invitedBy = sender.name;
        const alreadyOnReceiver = db.friends.some(
          (f) => f.ownerUserId === user!.id && f.friendHandle.toLowerCase() === sender.handle.toLowerCase()
        );
        if (!alreadyOnReceiver) {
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
    await createSession(user.id);

    return NextResponse.json({
      user: user as DbUser,
      invitedBy,
      friends: db.friends.filter((f) => f.ownerUserId === user!.id),
    });
  } catch (err) {
    console.error("auth error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
