import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getAdminFirestore } from "@/lib/firebase-admin";

interface UserHit {
  id: string;
  handle: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

function pickUserFields(doc: FirebaseFirestore.DocumentSnapshot): UserHit | null {
  const d = doc.data();
  if (!d) return null;
  const id = typeof d.id === "string" && d.id ? d.id : doc.id;
  const handle = typeof d.handle === "string" ? d.handle : "";
  const name = typeof d.name === "string" ? d.name : "";
  const email = typeof d.email === "string" ? d.email : "";
  const avatarUrl = typeof d.avatarUrl === "string" ? d.avatarUrl : null;
  return { id, handle, name, email, avatarUrl };
}

export async function GET(req: Request) {
  try {
    const userId = await requireUser();
    const url = new URL(req.url);
    const qRaw = (url.searchParams.get("q") || "").trim();
    if (qRaw.length < 2) {
      return NextResponse.json({ users: [], query: qRaw });
    }

    // Normalize: limit length, strip whitespace, lowercase. Handle allowed chars only.
    const q = qRaw.slice(0, 40);
    const qLower = q.toLowerCase();
    const qHandle = qLower.replace(/[^a-z0-9_]/g, "");

    const fs = getAdminFirestore();
    const col = fs.collection("users");

    const END = "";
    const results = new Map<string, UserHit>();

    // 1. Handle prefix (primary). Firestore range: [q, q+END).
    if (qHandle.length >= 2) {
      try {
        const handleSnap = await col
          .where("handle", ">=", qHandle)
          .where("handle", "<=", qHandle + END)
          .limit(10)
          .get();
        handleSnap.forEach((doc) => {
          const hit = pickUserFields(doc);
          if (hit && hit.id !== userId) results.set(hit.id, hit);
        });
      } catch (err) {
        console.warn("users/search handle query failed:", err);
      }
    }

    // 2. Email prefix (secondary).
    if (results.size < 10 && qLower.length >= 2) {
      try {
        const emailSnap = await col
          .where("email", ">=", qLower)
          .where("email", "<=", qLower + END)
          .limit(10)
          .get();
        emailSnap.forEach((doc) => {
          const hit = pickUserFields(doc);
          if (hit && hit.id !== userId && !results.has(hit.id)) results.set(hit.id, hit);
        });
      } catch (err) {
        console.warn("users/search email query failed:", err);
      }
    }

    // 3. Name prefix (tertiary). Names are not lowercased in Firestore, so we try original casing.
    if (results.size < 10) {
      try {
        const nameSnap = await col
          .where("name", ">=", q)
          .where("name", "<=", q + END)
          .limit(10)
          .get();
        nameSnap.forEach((doc) => {
          const hit = pickUserFields(doc);
          if (hit && hit.id !== userId && !results.has(hit.id)) results.set(hit.id, hit);
        });
      } catch (err) {
        console.warn("users/search name query failed:", err);
      }
    }

    const users = Array.from(results.values()).slice(0, 10);
    return NextResponse.json({ users, query: qRaw });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("users/search GET error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
