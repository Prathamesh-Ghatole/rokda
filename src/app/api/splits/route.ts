import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || "u_default";
  const db = readDb();
  return NextResponse.json({
    splits: db.splits.filter((s) => s.ownerUserId === userId),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || "u_default");
    const db = readDb();

    if (body.action === "toggle_paid") {
      const split = db.splits.find((s) => s.id === body.splitId);
      if (split) {
        const friend = split.friends.find((f) => f.name === body.friendName);
        if (friend) friend.paid = !friend.paid;
        writeDb(db);
      }
      return NextResponse.json({ splits: db.splits.filter((s) => s.ownerUserId === userId) });
    }

    const title = String(body.title || "Group Bill").slice(0, 48);
    const totalInr = Math.max(1, Math.round(Number(body.totalInr || 0)));
    const friendsInput: { name: string; handle?: string; paid?: boolean }[] = Array.isArray(body.friends)
      ? body.friends
      : [{ name: "You", paid: true }];

    const perHead = Math.round(totalInr / Math.max(1, friendsInput.length));
    const entry = {
      id: `s_${Date.now()}`,
      ownerUserId: userId,
      title,
      totalInr,
      createdAt: new Date().toISOString(),
      friends: friendsInput.map((f, i) => ({
        name: f.name,
        handle: f.handle,
        shareInr: perHead,
        paid: f.paid ?? i === 0,
      })),
    };

    db.splits.unshift(entry);
    writeDb(db);
    return NextResponse.json({
      split: entry,
      splits: db.splits.filter((s) => s.ownerUserId === userId),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Split failed" },
      { status: 500 }
    );
  }
}
