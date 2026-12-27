import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { AuthError, requireUser } from "@/lib/requireUser";

export async function GET() {
  try {
    const userId = await requireUser();
    const db = readDb();
    return NextResponse.json({
      splits: db.splits.filter((s) => s.ownerUserId === userId),
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("splits GET error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const db = readDb();

    if (body.action === "toggle_paid") {
      const split = db.splits.find((s) => s.id === body.splitId);
      if (split) {
        if (split.ownerUserId !== userId) {
          return NextResponse.json({ error: "forbidden" }, { status: 403 });
        }
        const friend = split.friends.find((f) => f.name === body.friendName);
        if (friend) friend.paid = !friend.paid;
        writeDb(db);
      }
      return NextResponse.json({ splits: db.splits.filter((s) => s.ownerUserId === userId) });
    }

    const title = String(body.title || "Group Bill").slice(0, 48);
    const totalInr = Math.max(1, Math.round(Number(body.totalInr || 0)));
    const friendsInput: { name: string; handle?: string; paid?: boolean }[] = Array.isArray(body.friends)
      ? body.friends.slice(0, 50)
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
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("splits POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
