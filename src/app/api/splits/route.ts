import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { listSplits, saveSplit, toggleSplitFriendPaid } from "@/lib/firestoreStore";
import type { DbSplit } from "@/lib/db";

export async function GET() {
  try {
    const userId = await requireUser();
    const splits = await listSplits(userId);
    return NextResponse.json({ splits });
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

    if (body.action === "toggle_paid") {
      const splitId = String(body.splitId || "");
      const friendName = String(body.friendName || "");
      if (splitId && friendName) {
        await toggleSplitFriendPaid(userId, splitId, friendName);
      }
      const splits = await listSplits(userId);
      return NextResponse.json({ splits });
    }

    const title = String(body.title || "Group Bill").slice(0, 48);
    const totalInr = Math.max(1, Math.round(Number(body.totalInr || 0)));
    const friendsInput: { name: string; handle?: string; paid?: boolean }[] = Array.isArray(body.friends)
      ? body.friends.slice(0, 50)
      : [{ name: "You", paid: true }];

    const perHead = Math.round(totalInr / Math.max(1, friendsInput.length));
    const entry: DbSplit = {
      id: `s_${crypto.randomBytes(6).toString("hex")}`,
      ownerUserId: userId,
      title,
      totalInr,
      createdAt: new Date().toISOString(),
      friends: friendsInput.map((f, i) => ({
        name: String(f.name || "Friend").slice(0, 40),
        handle: f.handle ? String(f.handle).slice(0, 30) : undefined,
        shareInr: perHead,
        paid: f.paid ?? i === 0,
      })),
    };

    await saveSplit(userId, entry);
    const splits = await listSplits(userId);
    return NextResponse.json({ split: entry, splits });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("splits POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
