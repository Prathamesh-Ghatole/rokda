import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { AuthError, requireUser } from "@/lib/requireUser";

const MAX_FRIENDS_PER_USER = 500;

export async function GET() {
  try {
    const userId = await requireUser();
    const db = readDb();
    return NextResponse.json({
      friends: db.friends.filter((f) => f.ownerUserId === userId),
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("friends GET error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const friendName = String(body.friendName || "").trim();
    const friendPhone = String(body.friendPhone || "").trim() || undefined;
    if (!friendName) {
      return NextResponse.json({ error: "Friend name is required" }, { status: 400 });
    }

    const db = readDb();
    const current = db.friends.filter((f) => f.ownerUserId === userId).length;
    if (current >= MAX_FRIENDS_PER_USER) {
      return NextResponse.json({ error: "friends_cap_reached" }, { status: 400 });
    }

    const handle =
      String(body.friendHandle || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "") ||
      friendName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14);

    const existing = db.friends.find(
      (f) => f.ownerUserId === userId && f.friendName.toLowerCase() === friendName.toLowerCase()
    );
    if (existing) {
      return NextResponse.json({ friend: existing, friends: db.friends.filter((f) => f.ownerUserId === userId) });
    }

    const matchedUser = db.users.find((u) => u.handle.toLowerCase() === handle);
    const entry = {
      id: `f_${Date.now()}`,
      ownerUserId: userId,
      friendName,
      friendHandle: handle,
      friendPhone,
      joined: Boolean(matchedUser),
      createdAt: new Date().toISOString(),
    };
    db.friends.unshift(entry);
    writeDb(db);

    return NextResponse.json({
      friend: entry,
      friends: db.friends.filter((f) => f.ownerUserId === userId),
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("friends POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
