import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getAdminFirestore } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { sanitizePromptInput } from "@/lib/sanitize";

interface InviteTarget {
  targetUserId: string;
  targetHandle: string;
  shareInr: number;
}

interface InviteBody {
  splitId: string;
  splitTitle: string;
  totalInr: number;
  targets: InviteTarget[];
}

const MAX_TARGETS = 20;

function cleanTargets(raw: unknown): InviteTarget[] {
  if (!Array.isArray(raw)) return [];
  const out: InviteTarget[] = [];
  for (const t of raw) {
    if (!t || typeof t !== "object") continue;
    const rec = t as Record<string, unknown>;
    const targetUserId = typeof rec.targetUserId === "string" ? rec.targetUserId.trim() : "";
    const targetHandle = typeof rec.targetHandle === "string" ? rec.targetHandle.trim() : "";
    const shareInr = Math.max(0, Math.round(Number(rec.shareInr || 0)));
    if (!targetUserId || !targetHandle) continue;
    out.push({ targetUserId, targetHandle: targetHandle.slice(0, 32), shareInr });
    if (out.length >= MAX_TARGETS) break;
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = (await req.json()) as Partial<InviteBody>;

    const splitId = typeof body.splitId === "string" ? body.splitId.trim().slice(0, 64) : "";
    const splitTitle = sanitizePromptInput(body.splitTitle, 80) || "Group Bill";
    const totalInr = Math.max(0, Math.round(Number(body.totalInr || 0)));
    const targets = cleanTargets(body.targets);

    if (!splitId) {
      return NextResponse.json({ error: "splitId_required" }, { status: 400 });
    }
    if (targets.length === 0) {
      return NextResponse.json({ ok: true, inviteIds: [] });
    }
    if (targets.length > MAX_TARGETS) {
      return NextResponse.json({ error: "too_many_targets" }, { status: 400 });
    }

    const fs = getAdminFirestore();

    // Look up inviter name from Firestore mirror; fall back to handle if missing.
    let inviterName = "A friend";
    try {
      const inviterSnap = await fs.collection("users").doc(userId).get();
      const data = inviterSnap.data();
      if (data) {
        inviterName =
          (typeof data.name === "string" && data.name) ||
          (typeof data.handle === "string" && data.handle) ||
          inviterName;
      }
    } catch (err) {
      console.warn("splits/invite inviter lookup failed:", err);
    }

    const batch = fs.batch();
    const invitesCol = fs.collection("splitInvites");
    const inviteIds: string[] = [];

    for (const t of targets) {
      const ref = invitesCol.doc();
      inviteIds.push(ref.id);
      batch.set(ref, {
        splitId,
        splitTitle,
        totalInr,
        inviterUserId: userId,
        inviterName,
        targetUserId: t.targetUserId,
        targetHandle: t.targetHandle,
        shareInr: t.shareInr,
        status: "pending",
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    // Track K: fire FCM push to each invitee in parallel (non-blocking).
    // Reuses Track I's variables (`userId`, `targets`, `splitTitle`, `inviterName`).
    try {
      const { getAdminMessaging } = await import("@/lib/firebase-admin");
      const messaging = getAdminMessaging();
      const pushes = await Promise.allSettled(
        targets.map(async (t) => {
          const userSnap = await fs.collection("users").doc(t.targetUserId).get();
          const tokens = (userSnap.data()?.fcmTokens as string[] | undefined) || [];
          if (tokens.length === 0) return;
          await messaging.sendEachForMulticast({
            tokens,
            notification: {
              title: `${inviterName} ne bulaya`,
              body: `${splitTitle}: teri hissa ₹${t.shareInr}`,
            },
            data: {
              deepLink: "/home?invites=1",
              type: "split_invite",
            },
          });
        })
      );
      console.log(
        "fcm sent:",
        pushes.filter((p) => p.status === "fulfilled").length,
        "/",
        pushes.length
      );
    } catch (err) {
      console.warn("fcm send failed (non-fatal):", err);
    }

    return NextResponse.json({ ok: true, inviteIds });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("splits/invite POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
