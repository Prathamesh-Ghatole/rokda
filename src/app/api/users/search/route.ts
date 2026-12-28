import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getAdminFirestore } from "@/lib/firebase-admin";

interface UserHit {
  id: string;
  handle: string;
  name: string;
  avatarUrl?: string | null;
}

function pickPublicUserFields(doc: FirebaseFirestore.DocumentSnapshot): UserHit | null {
  const d = doc.data();
  if (!d) return null;
  const id = typeof d.id === "string" && d.id ? d.id : doc.id;
  const handle = typeof d.handle === "string" ? d.handle : "";
  const name = typeof d.name === "string" ? d.name : "";
  const avatarUrl = typeof d.avatarUrl === "string" ? d.avatarUrl : null;
  return { id, handle, name, avatarUrl };
}

export async function GET(req: Request) {
  try {
    const userId = await requireUser();
    const url = new URL(req.url);
    const qRaw = (url.searchParams.get("q") || "").trim();
    if (qRaw.length < 2) {
      return NextResponse.json({ users: [], query: qRaw });
    }

    const q = qRaw.slice(0, 40);
    const qHandle = q.toLowerCase().replace(/[^a-z0-9_]/g, "");

    const fs = getAdminFirestore();
    const col = fs.collection("users");
    const END = "\uf8ff";
    const results = new Map<string, UserHit>();

    // 1. Handle prefix (primary)
    if (qHandle.length >= 2) {
      try {
        const handleSnap = await col
          .where("handle", ">=", qHandle)
          .where("handle", "<=", qHandle + END)
          .limit(10)
          .get();
        handleSnap.forEach((doc) => {
          const hit = pickPublicUserFields(doc);
          if (hit && hit.id !== userId) results.set(hit.id, hit);
        });
      } catch (err) {
        console.warn("users/search handle query failed:", err);
      }
    }

    // 2. Name prefix (secondary — never expose or enumerate email addresses)
    if (results.size < 10) {
      try {
        const nameSnap = await col
          .where("name", ">=", q)
          .where("name", "<=", q + END)
          .limit(10)
          .get();
        nameSnap.forEach((doc) => {
          const hit = pickPublicUserFields(doc);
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
