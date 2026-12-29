import { randomBytes } from "node:crypto";
import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdminFirestore } from "./firebase-admin";
import { AuthError, requireUser } from "./requireUser";
import { BudgetExhaustedError, budgetExhaustedBody } from "./sarvamBudget";
import { getUserProfile } from "./firestoreStore";
import { newId, parseEvent, sameName, VasooliError, YOU, type VasooliEvent, type VasooliPerson } from "./vasooli";
import { OWNER, seenBy, storedBy } from "./vasooli-share";

/**
 * An event lives with whoever made it. Friends who join get a pointer to it, and `members` on the event says which
 * person in it they are. Everyone reads and writes that one event.
 */
type Stored = VasooliEvent & { share?: string; members?: Record<string, string> };
const user = (id: string) => getAdminFirestore().collection("users").doc(id);
const events = (userId: string) => user(userId).collection("vasooli");
const joined = (userId: string) => user(userId).collection("vasooliJoined");
const links = () => getAdminFirestore().collection("vasooliLinks");

/** Only what the screens need, with `me` as "You". Account ids and the link's token stay on the server. */
function view(doc: Stored, me: string): VasooliEvent {
  const { id, title, people, expenses, payments = [], createdAt, updatedAt, share, members = {} } = doc;
  const others = Object.values(members).filter((p) => p !== me);
  return {
    ...seenBy({ id, title, people, expenses, payments, createdAt, updatedAt }, me),
    ...(share && { link: true }),
    ...(me !== YOU && { guest: true }),
    ...((others.length > 0 || me !== YOU) && { joined: [...others, ...(me === YOU ? [] : [OWNER])] }),
  };
}

/** The event and who `userId` is in it: their own, or one they joined. */
async function find(userId: string, id: string) {
  const own = events(userId).doc(id);
  const [mine, pointer] = await Promise.all([own.get(), joined(userId).doc(id).get()]);
  if (mine.exists) return { ref: own, doc: mine.data() as Stored, me: YOU };
  const owner = pointer.data()?.owner as string | undefined;
  if (!owner) return null;
  const ref = events(owner).doc(id);
  const doc = (await ref.get()).data() as Stored | undefined;
  const me = doc?.members?.[userId];
  return doc && me ? { ref, doc, me } : null;
}

// Reads throw instead of returning an empty list: "no events" must never mean "the database failed".
export async function listEvents(userId: string): Promise<VasooliEvent[]> {
  const [own, pointers] = await Promise.all([events(userId).orderBy("createdAt", "desc").limit(100).get(), joined(userId).limit(100).get()]);
  const refs = pointers.docs.map((d) => events(d.data().owner as string).doc(d.id));
  const theirs = refs.length ? await getAdminFirestore().getAll(...refs) : [];
  return [
    ...own.docs.map((d) => view(d.data() as Stored, YOU)),
    ...theirs.flatMap((d) => {
      const doc = d.data() as Stored | undefined, me = doc?.members?.[userId];
      return doc && me ? [view(doc, me)] : []; // deleted by its owner
    }),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function getEvent(userId: string, id: string): Promise<VasooliEvent | null> {
  const found = await find(userId, id);
  return found && view(found.doc, found.me);
}

export async function createEvent(userId: string, event: VasooliEvent): Promise<void> {
  await events(userId).doc(event.id).create(storedBy(event, YOU));
}

/** Always later than the last one, because phones compare it to see whether someone else changed the event. */
const after = (doc: Stored) => new Date(Math.max(Date.now(), Date.parse(doc.updatedAt) + 1)).toISOString();

/**
 * Replaces the event's contents. `seen` is the version the change was made on: if someone changed the event since,
 * nothing is saved and the newer event comes back as `newer`, for the phone to merge. Null if the event is gone.
 */
export async function updateEvent(userId: string, event: VasooliEvent, seen?: string): Promise<{ event: VasooliEvent } | { newer: VasooliEvent } | null> {
  const found = await find(userId, event.id);
  if (!found) return null;
  return getAdminFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(found.ref)).data() as Stored | undefined;
    const me = found.me === YOU ? YOU : doc?.members?.[userId];
    if (!doc || !me) return null;
    if (seen && seen !== doc.updatedAt) return { newer: view(doc, me) };
    // Checked again after renaming, so a made-up id can't turn into someone else.
    const { title, people, expenses, payments = [] } = parseEvent(storedBy(event, me));
    const linked = [YOU, ...Object.values(doc.members ?? {})];
    if ((me !== YOU && !event.people.some((p) => p.id === OWNER)) || !linked.every((id) => people.some((p) => p.id === id))) {
      throw new VasooliError("bad_person", "Someone who joined this event can't be removed.");
    }
    const next = { title, people, expenses, payments, updatedAt: after(doc) };
    tx.update(found.ref, next);
    return { event: view({ ...doc, ...next }, me) };
  });
}

/** The owner deletes the event for everyone. A friend only leaves it; what they paid stays. */
export async function deleteEvent(userId: string, id: string): Promise<void> {
  const found = await find(userId, id);
  if (!found) return;
  await getAdminFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(found.ref)).data() as Stored | undefined;
    if (found.me !== YOU) {
      if (doc) tx.update(found.ref, new FieldPath("members", userId), FieldValue.delete(), "updatedAt", after(doc));
      tx.delete(joined(userId).doc(id));
    } else if (doc) {
      tx.delete(found.ref);
      if (doc.share) tx.delete(links().doc(doc.share));
      for (const uid of Object.keys(doc.members ?? {})) tx.delete(joined(uid).doc(id));
    }
  });
}

/** What friends see the owner as: never "You", and never the same as someone else in the event. */
export function ownerName(people: VasooliPerson[], full = ""): string {
  const first = full.trim().split(/\s+/)[0].slice(0, 30) || "Host";
  return [first, full.trim().slice(0, 40), `${first} (host)`].find((n) => n && !people.some((p) => p.id !== YOU && sameName(p.name, n))) ?? `${first} (made this)`;
}

/** The token friends join with. Only the owner can turn sharing on; after that anyone in the event can pass it on. */
export async function shareEvent(userId: string, id: string): Promise<string | null> {
  const [found, profile] = await Promise.all([find(userId, id), getUserProfile(userId)]);
  if (!found) return null;
  return getAdminFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(found.ref)).data() as Stored | undefined;
    if (!doc) return null;
    if (doc.share) return doc.share;
    if (found.me !== YOU) return null;
    const share = randomBytes(16).toString("base64url");
    const people = doc.people.map((p) => (p.id === YOU && p.name === "You" ? { ...p, name: ownerName(doc.people, profile?.name) } : p));
    tx.create(links().doc(share), { owner: found.ref.parent.parent!.id, event: id });
    tx.update(found.ref, { share, people, updatedAt: after(doc) });
    return share;
  });
}

/** Only the owner can turn the link off. People who already joined stay. */
export async function unshareEvent(userId: string, id: string): Promise<boolean> {
  const ref = events(userId).doc(id);
  return getAdminFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(ref)).data() as Stored | undefined;
    if (!doc) return false;
    if (doc.share) {
      tx.delete(links().doc(doc.share));
      tx.update(ref, { share: FieldValue.delete(), updatedAt: after(doc) });
    }
    return true;
  });
}

const validToken = (v: unknown): v is string => typeof v === "string" && /^[\w-]{22}$/.test(v);

async function linked(token: unknown) {
  const link = validToken(token) ? (await links().doc(token).get()).data() : undefined;
  return link ? { owner: link.owner as string, ref: events(link.owner as string).doc(link.event as string), token: token as string } : null;
}

/** What someone holding the link sees before joining: names only, no money. `mine` is set when they are already in. */
export async function previewEvent(token: unknown, userId?: string): Promise<{ title: string; by: string; people: VasooliPerson[]; mine?: string } | null> {
  const link = await linked(token);
  const doc = (await link?.ref.get())?.data() as Stored | undefined;
  if (!link || !doc || doc.share !== link.token) return null;
  const taken = new Set([YOU, ...Object.values(doc.members ?? {})]);
  return {
    title: doc.title,
    by: doc.people.find((p) => p.id === YOU)!.name,
    people: doc.people.filter((p) => !taken.has(p.id)).map(({ id, name }) => ({ id, name })),
    ...(userId && (userId === link.owner || doc.members?.[userId]) && { mine: doc.id }),
  };
}

/** Joins as someone already on the list, or as a new person called `name`. Returns the event's id. */
export async function joinEvent(userId: string, token: unknown, as: { person?: unknown; name?: unknown }): Promise<string | null> {
  const link = await linked(token);
  if (!link) return null;
  return getAdminFirestore().runTransaction(async (tx) => {
    const doc = (await tx.get(link.ref)).data() as Stored | undefined;
    if (!doc || doc.share !== link.token) return null;
    const members = doc.members ?? {};
    if (userId === link.owner || members[userId]) return doc.id;
    let { people } = doc;
    let me = people.find((p) => p.id === as.person)?.id;
    if (me ? me === YOU || Object.values(members).includes(me) : as.person !== undefined) throw new VasooliError("bad_person", "Someone else has already joined as this person.");
    if (!me) {
      me = newId("p");
      people = parseEvent({ ...doc, people: [...people, { id: me, name: as.name }] }).people;
    }
    tx.update(link.ref, { people, updatedAt: after(doc), [`members.${userId}`]: me });
    tx.set(joined(userId).doc(doc.id), { owner: link.owner });
    return doc.id;
  });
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
