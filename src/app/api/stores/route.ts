import { NextResponse } from "next/server";
import { PRIMARY_TAGS, type PrimaryTag } from "@/lib/expense";
import { upsertStore } from "@/lib/firestoreStore";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";

/** Remembers whose UPI ID this is. Real expenses do this when corrected; sample rows live only on the phone. */
export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const upiId = sanitizePromptInput(body.upiId, 120).trim().toLowerCase();
    if (!/^[\w.-]+@[\w.-]+$/.test(upiId) || !PRIMARY_TAGS.includes(body.primaryTag as PrimaryTag)) {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }
    const store = await upsertStore(userId, {
      name: sanitizePromptInput(body.name, 60) || upiId,
      identity: { type: "upi", value: upiId },
      primaryTag: body.primaryTag,
      confirmed: true,
    });
    return NextResponse.json({ store });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("stores POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
