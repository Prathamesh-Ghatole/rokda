import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || "u_default";
  const db = readDb();
  return NextResponse.json({
    friends: db.friends.filter((f) => f.ownerUserId === userId),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || "u_default");
    const friendName = String(body.friendName || "").trim();
    const friendPhone = String(body.friendPhone || "").trim() || undefined;
    if (!friendName) {
      return NextResponse.json({ error: "Friend name is required" }, { status: 400 });
    }

    const db = readDb();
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
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not add friend" },
      { status: 500 }
    );
  }
}
