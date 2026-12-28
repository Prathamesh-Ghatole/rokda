import { NextResponse } from "next/server";
import { getAdminFirestore } from "./firebase-admin";
import { AuthError, requireUser } from "./requireUser";
import { BudgetExhaustedError, budgetExhaustedBody } from "./sarvamBudget";
import { VasooliError, type VasooliEvent } from "./vasooli";

const events = (userId: string) => getAdminFirestore().collection("users").doc(userId).collection("vasooli");

// Reads throw instead of returning an empty list: "no events" must never mean "the database failed".
export async function listEvents(userId: string): Promise<VasooliEvent[]> {
  const snap = await events(userId).orderBy("createdAt", "desc").limit(100).get();
  return snap.docs.map((d) => d.data() as VasooliEvent);
}

export async function getEvent(userId: string, id: string): Promise<VasooliEvent | null> {
  const snap = await events(userId).doc(id).get();
  return snap.exists ? (snap.data() as VasooliEvent) : null;
}

export async function createEvent(userId: string, event: VasooliEvent): Promise<void> {
  await events(userId).doc(event.id).create(event);
}

/** Replaces the event's contents. Returns false if it does not exist, so a deleted event cannot come back. */
// ponytail: last write wins, compare updatedAt here if two devices ever edit one event together.
export async function updateEvent(userId: string, event: VasooliEvent): Promise<boolean> {
  const { title, people, expenses, payments = [], updatedAt } = event;
  try {
    await events(userId).doc(event.id).update({ title, people, expenses, payments, updatedAt });
    return true;
  } catch (e) {
    if ((e as { code?: unknown }).code === 5) return false; // gRPC NOT_FOUND
    throw e;
  }
}

export async function deleteEvent(userId: string, id: string): Promise<void> {
  await events(userId).doc(id).delete();
}

export const validEventId = (id: string) => /^[a-z0-9][\w-]{0,79}$/i.test(id);

const MAX_BODY = 200_000; // A full event of 100 custom-split expenses fits.

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length")) > MAX_BODY) throw new VasooliError("bad_event", "This event is too large.");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new VasooliError("bad_event", "This event is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new VasooliError("bad_event", "This event could not be read.");
  return body as Record<string, unknown>;
}

/** Signs the request in and turns errors into the same responses on every Vasooli route. */
export async function withUser(run: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    return await run(await requireUser());
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    if (e instanceof VasooliError) return NextResponse.json({ error: e.code, message: e.message }, { status: 400 });
    if (e instanceof BudgetExhaustedError) return NextResponse.json(budgetExhaustedBody(e), { status: 429 });
    console.error("vasooli error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
