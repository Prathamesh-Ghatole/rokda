import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { findUserByHandle, listFriends, saveFriend } from "@/lib/firestoreStore";
import type { DbFriend } from "@/lib/db";

const MAX_FRIENDS_PER_USER = 500;

export async function GET() {
  try {
    const userId = await requireUser();
    const friends = await listFriends(userId);
    return NextResponse.json({ friends });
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
    const friendName = String(body.friendName || "").trim().slice(0, 48);
    const friendPhone = String(body.friendPhone || "").trim().slice(0, 20) || undefined;
    if (!friendName) {
      return NextResponse.json({ error: "Friend name is required" }, { status: 400 });
    }

    const currentFriends = await listFriends(userId);
    if (currentFriends.length >= MAX_FRIENDS_PER_USER) {
      return NextResponse.json({ error: "friends_cap_reached" }, { status: 400 });
    }

    const handle =
      String(body.friendHandle || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "") ||
      friendName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14);

    const existing = currentFriends.find(
      (f) => f.friendName.toLowerCase() === friendName.toLowerCase()
    );
    if (existing) {
      return NextResponse.json({ friend: existing, friends: currentFriends });
    }

    const matchedUser = await findUserByHandle(handle);
    const entry: DbFriend = {
      id: `f_${crypto.randomBytes(6).toString("hex")}`,
      ownerUserId: userId,
      friendName,
      friendHandle: handle,
      friendPhone,
      joined: Boolean(matchedUser),
      createdAt: new Date().toISOString(),
    };
    await saveFriend(userId, entry);
    const friends = await listFriends(userId);

    return NextResponse.json({ friend: entry, friends });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("friends POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
