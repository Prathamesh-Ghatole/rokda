import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json().catch(() => ({}));
    const inviteId = typeof body.inviteId === "string" ? body.inviteId.trim() : "";
    const action = body.action === "accept" || body.action === "decline" ? body.action : null;

    if (!inviteId || !action) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const fs = getAdminFirestore();
    const ref = fs.collection("splitInvites").doc(inviteId);
    const snap = await ref.get();

    if (!snap.exists) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const data = snap.data() || {};
    if (data.targetUserId !== userId) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    if (data.status !== "pending") {
      return NextResponse.json({ error: "already_responded" }, { status: 409 });
    }

    const newStatus = action === "accept" ? "accepted" : "declined";
    await ref.update({
      status: newStatus,
      respondedAt: FieldValue.serverTimestamp(),
    });

    if (action === "accept" && typeof data.splitId === "string" && data.splitId) {
      // Best-effort: mark user as joined on the split doc if it exists in Firestore.
      try {
        const splitRef = fs.collection("splits").doc(data.splitId);
        const splitSnap = await splitRef.get();
        if (splitSnap.exists) {
          const splitData = splitSnap.data() || {};
          const participants: Array<Record<string, unknown>> = Array.isArray(splitData.participants)
            ? [...splitData.participants]
            : [];
          const existingIdx = participants.findIndex((p) => p && p.userId === userId);
          const joinedAt = new Date().toISOString();
          if (existingIdx >= 0) {
            participants[existingIdx] = {
              ...participants[existingIdx],
              joinedAt,
            };
          } else {
            participants.push({
              userId,
              handle: data.targetHandle ?? "",
              name: data.targetHandle ?? "",
              shareInr: Number(data.shareInr ?? 0),
              paid: false,
              joinedAt,
            });
          }
          await splitRef.update({ participants });
        }
      } catch (err) {
        console.warn("invite/respond: split update skipped:", err);
      }
    }

    return NextResponse.json({ ok: true, action });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("invite/respond error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
