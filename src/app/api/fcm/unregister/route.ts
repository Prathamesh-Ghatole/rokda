import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getAdminFirestore } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

interface UnregisterBody {
  token?: string;
}

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = (await req.json()) as UnregisterBody;
    const token = typeof body.token === "string" ? body.token.trim() : "";

    if (!token || token.length < 20) {
      return NextResponse.json({ error: "invalid_token" }, { status: 400 });
    }

    const fs = getAdminFirestore();
    await fs.collection("users").doc(userId).set(
      {
        fcmTokens: FieldValue.arrayRemove(token),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("fcm/unregister POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
