import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, type DbUser } from "@/lib/db";
import { CURATED_CONTENT_BANK } from "@/lib/content-bank";
import { createSession, readSession } from "@/lib/session";
import {
  findUserByHandle,
  getUserProfile,
  listExpenses,
  listFriends,
  listSplits,
  saveFriend,
  saveUserProfile,
} from "@/lib/firestoreStore";
import { isOpen } from "@/lib/access";
import { sanitizePromptInput } from "@/lib/sanitize";

export async function GET() {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }); // a normal answer: every page asks this before sign-in
  }

  const db = readDb();
  const fsUser = await getUserProfile(session.userId);
  const memUser = db.users.find((u) => u.id === session.userId);
  const user = fsUser ?? memUser;

  if (!user) {
    return NextResponse.json({ authenticated: false });
  }

  const [friends, expenses, splits] = await Promise.all([
    listFriends(user.id),
    listExpenses(user.id, { limit: 40 }),
    listSplits(user.id),
  ]);

  const transactions =
    expenses.length > 0
      ? expenses.map((e) => ({
          id: e.id,
          userId: user.id,
          upiId: e.upiId || "merchant@upi",
          merchant: e.storeName || e.item || "UPI Payment",
          label: e.item || e.primaryTag || "Spend",
          amountInr: e.amountInr,
          source: e.source,
          createdAt: e.occurredAt || e.createdAt,
        }))
      : db.transactions.filter((t) => t.userId === user.id).slice(0, 30);

  return NextResponse.json({
    authenticated: true,
    googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    user,
    friends: friends.length > 0 ? friends : db.friends.filter((f) => f.ownerUserId === user.id),
    transactions,
    expenses,
    splits: splits.length > 0 ? splits : db.splits.filter((s) => s.ownerUserId === user.id),
    clonedVoices: fsUser?.clonedVoices ?? {},
    gmailConnected: Boolean(fsUser?.gmailConnected),
    contentBankCount: CURATED_CONTENT_BANK.length + db.contentBank.length,
    lastMemeScrapeAt: db.lastMemeScrapeAt ?? null,
  });
}

/**
 * Demo-only login endpoint.
 * SECURITY: Real accounts are ONLY created via /api/auth/google/callback.
 * Any email sent by the client is ignored; the server always mints a fresh random demo user
 * so nobody can hijack an existing account.
 */
export async function POST(req: Request) {
  if (!isOpen()) return NextResponse.json({ error: "closed" }, { status: 403 });
  try {
    const body = await req.json().catch(() => ({}));
    const rawName = sanitizePromptInput(body.name, 40) || "John Doe";
    const refHandle = String(body.refHandle || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");

    const rand = crypto.randomBytes(6).toString("hex");
    const now = new Date().toISOString();
    const user: DbUser & { isDemo: boolean } = {
      id: `demo_${rand}`,
      handle: `demo_${rand.slice(0, 8)}`,
      name: rawName,
      email: `demo_${rand.slice(0, 8)}@demo.rokda.invalid`,
      ageGroup: body.ageGroup === "23-28" || body.ageGroup === "29+" ? body.ageGroup : "18-22",
      profession: sanitizePromptInput(body.profession, 60),
      city: sanitizePromptInput(body.city, 30) || "Mumbai",
      personaId: "vasooli",
      appLang: "hinglish",
      watchedApps: ["GPay", "PhonePe", "Swiggy", "Zepto", "Amazon", "Flipkart"],
      nudgesPaused: false,
      savedInr: 0,
      streakDays: 0,
      createdAt: now,
      isDemo: true,
    };

    await saveUserProfile(user);

    let invitedBy: string | null = null;
    if (refHandle) {
      const sender = await findUserByHandle(refHandle);
      if (sender && sender.id !== user.id) {
        invitedBy = sender.name;
        await saveFriend(user.id, {
          id: `f_${Date.now()}_r`,
          ownerUserId: user.id,
          friendName: sender.name,
          friendHandle: sender.handle,
          joined: true,
          createdAt: now,
        });
      }
    }

    await createSession(user);
    const friends = await listFriends(user.id);

    return NextResponse.json({
      user,
      isDemo: true,
      invitedBy,
      friends,
    });
  } catch (err) {
    console.error("auth POST error:", err);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
