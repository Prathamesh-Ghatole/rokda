import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "./firebase-admin";
import type { DbFriend, DbSplit, DbUser } from "./db";
import type { GoalKind, JarEntry } from "./plan";
import type { Expense, Store, StoreIdentity, VoiceCallerKey } from "./expense";

export interface GmailTokenRecord {
  refreshToken?: string;
  accessToken?: string;
  expiryDateMs?: number;
  email?: string;
  lastSyncedAt?: string;
  updatedAt: string;
}

function userDoc(userId: string) {
  return getAdminFirestore().collection("users").doc(userId);
}

// ---------- User Profile ----------

export async function getUserProfile(userId: string): Promise<(DbUser & {
  isDemo?: boolean;
  clonedVoices?: Partial<Record<VoiceCallerKey, string>>;
  gmailConnected?: boolean;
}) | null> {
  try {
    const snap = await userDoc(userId).get();
    if (!snap.exists) return null;
    const d = snap.data() as DbUser & {
      isDemo?: boolean;
      clonedVoices?: Partial<Record<VoiceCallerKey, string>>;
      gmailConnected?: boolean;
    };
    return { ...d, id: d.id || snap.id };
  } catch (err) {
    console.warn("firestore getUserProfile failed:", err);
    return null;
  }
}

export async function saveUserProfile(
  user: DbUser & { isDemo?: boolean; clonedVoices?: Partial<Record<VoiceCallerKey, string>> }
): Promise<void> {
  try {
    const clean = Object.fromEntries(
      Object.entries(user).filter(([, v]) => v !== undefined)
    );
    await userDoc(user.id).set(clean, { merge: true });
  } catch (err) {
    console.warn("firestore saveUserProfile failed:", err);
  }
}

/** Throws when it cannot save, so the app knows to send it again. */
export async function savePlan(userId: string, plan: { monthlyBudgetInr: number; goalKind: GoalKind; goalName: string; goalAmountInr: number; jar: JarEntry[] }): Promise<void> {
  await userDoc(userId).set({ plan }, { merge: true });
}

export async function findUserByHandle(handle: string): Promise<DbUser | null> {
  const h = handle.trim().toLowerCase();
  if (!h) return null;
  try {
    const snap = await getAdminFirestore()
      .collection("users")
      .where("handle", "==", h)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { ...(doc.data() as DbUser), id: (doc.data()?.id as string) || doc.id };
  } catch (err) {
    console.warn("firestore findUserByHandle failed:", err);
    return null;
  }
}

// ---------- Cloned Voices (per caller: mummy, papa, dadi, partner, friend) ----------

export async function saveUserClonedVoice(
  userId: string,
  caller: VoiceCallerKey,
  voiceId: string
): Promise<Partial<Record<VoiceCallerKey, string>>> {
  const ref = userDoc(userId);
  await ref.set(
    {
      clonedVoices: { [caller]: voiceId },
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  return getUserClonedVoices(userId);
}

export async function removeUserClonedVoice(userId: string, caller: VoiceCallerKey): Promise<void> {
  await userDoc(userId).set(
    { clonedVoices: { [caller]: FieldValue.delete() }, clonedVoiceId: FieldValue.delete(), updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function getUserClonedVoices(
  userId: string
): Promise<Partial<Record<VoiceCallerKey, string>>> {
  try {
    const snap = await userDoc(userId).get();
    const d = snap.data();
    const map = (d?.clonedVoices ?? {}) as Partial<Record<VoiceCallerKey, string>>;
    return map;
  } catch (err) {
    console.warn("firestore getUserClonedVoices failed:", err);
    return {};
  }
}

export async function getUserClonedVoice(
  userId: string,
  caller: VoiceCallerKey
): Promise<string | null> {
  try {
    const snap = await userDoc(userId).get();
    const d = snap.data();
    const voices = (d?.clonedVoices ?? {}) as Partial<Record<VoiceCallerKey, string>>;
    return voices[caller] || null; // never another caller's voice
  } catch (err) {
    console.warn("firestore getUserClonedVoice failed:", err);
    return null;
  }
}

// ---------- Private Gmail OAuth Tokens (server-only subdoc) ----------

export async function saveGmailTokens(
  userId: string,
  record: GmailTokenRecord
): Promise<void> {
  const clean = Object.fromEntries(
    Object.entries(record).filter(([, v]) => v !== undefined && v !== "")
  );
  await userDoc(userId).collection("private").doc("gmail").set(clean, { merge: true });
  await userDoc(userId).set({ gmailConnected: true }, { merge: true });
}

export async function markGmailDisconnected(userId: string): Promise<void> {
  await Promise.all([
    userDoc(userId).set({ gmailConnected: false }, { merge: true }),
    userDoc(userId)
      .collection("private")
      .doc("gmail")
      .set(
        {
          accessToken: FieldValue.delete(),
          expiryDateMs: FieldValue.delete(),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      ),
  ]);
}

export async function getGmailTokens(userId: string): Promise<GmailTokenRecord | null> {
  try {
    const snap = await userDoc(userId).collection("private").doc("gmail").get();
    if (!snap.exists) return null;
    return snap.data() as GmailTokenRecord;
  } catch (err) {
    console.warn("firestore getGmailTokens failed:", err);
    return null;
  }
}

/** Forgets the Gmail login and which emails were read. Expenses already in the ledger stay. */
export async function deleteGmail(userId: string): Promise<void> {
  await Promise.all([
    userDoc(userId).set({ gmailConnected: false }, { merge: true }),
    userDoc(userId).collection("private").doc("gmail").delete(),
    seenMail(userId).delete(),
  ]);
}

/** Emails already dealt with, so none is read or paid for twice. */
const seenMail = (userId: string) => userDoc(userId).collection("private").doc("seenMail");
const MAX_SEEN = 2000; // well over a month of what the Gmail search returns
export async function listSeenMail(userId: string): Promise<string[]> {
  return ((await seenMail(userId).get()).data()?.ids as string[] | undefined) ?? [];
}
export async function addSeenMail(userId: string, before: string[], ids: string[]): Promise<void> {
  if (ids.length) await seenMail(userId).set({ ids: [...new Set([...before, ...ids])].slice(-MAX_SEEN) });
}

// ---------- Stores (Merchant Memory) ----------

export async function listStores(userId: string): Promise<Store[]> {
  try {
    const snap = await userDoc(userId).collection("stores").limit(300).get();
    return snap.docs.map((doc) => ({ ...(doc.data() as Store), id: doc.id }));
  } catch (err) {
    console.warn("firestore listStores failed:", err);
    return [];
  }
}

export async function upsertStore(
  userId: string,
  input: {
    name: string;
    identity?: StoreIdentity;
    primaryTag?: string;
    confirmed?: boolean;
  }
): Promise<Store> {
  const cleanName = input.name.trim().slice(0, 60);
  const existing = await listStores(userId);
  const normIdVal = input.identity?.value.trim().toLowerCase();

  let matched = existing.find((s) => {
    if (normIdVal && s.identities.some((id) => id.value.toLowerCase() === normIdVal)) {
      return true;
    }
    return s.name.toLowerCase() === cleanName.toLowerCase();
  });

  const now = new Date().toISOString();
  if (matched) {
    const nextIdentities = [...matched.identities];
    if (
      input.identity &&
      !nextIdentities.some(
        (id) =>
          id.type === input.identity!.type &&
          id.value.toLowerCase() === input.identity!.value.toLowerCase()
      )
    ) {
      nextIdentities.push({
        type: input.identity.type,
        value: input.identity.value.trim().toLowerCase(),
      });
    }
    matched = {
      ...matched,
      name: cleanName || matched.name,
      identities: nextIdentities,
      primaryTag: input.primaryTag ?? matched.primaryTag,
      ...(input.confirmed ? { confirmed: true } : {}),
      updatedAt: now,
    };
  } else {
    matched = {
      id: `st_${crypto.randomBytes(6).toString("hex")}`,
      name: cleanName || normIdVal || "Unknown Store",
      identities: input.identity
        ? [{ type: input.identity.type, value: input.identity.value.trim().toLowerCase() }]
        : [],
      primaryTag: input.primaryTag,
      confirmed: input.confirmed || undefined,
      updatedAt: now,
    };
  }

  const clean = Object.fromEntries(
    Object.entries(matched).filter(([, v]) => v !== undefined)
  );
  await userDoc(userId).collection("stores").doc(matched.id).set(clean, { merge: true });
  return matched;
}

// ---------- Expenses ----------

export async function listExpenses(
  userId: string,
  opts?: { from?: string; to?: string; limit?: number }
): Promise<Expense[]> {
  try {
    let q: FirebaseFirestore.Query = userDoc(userId)
      .collection("expenses")
      .orderBy("occurredAt", "desc");
    if (opts?.from) q = q.where("occurredAt", ">=", opts.from);
    if (opts?.to) q = q.where("occurredAt", "<=", opts.to);
    q = q.limit(opts?.limit ?? 100);
    const snap = await q.get();
    return snap.docs.map((doc) => ({ ...(doc.data() as Expense), id: doc.id }));
  } catch (err) {
    console.warn("firestore listExpenses failed:", err);
    return [];
  }
}

export async function saveExpenses(userId: string, expenses: Expense[]): Promise<Expense[]> {
  if (expenses.length === 0) return [];
  const fs = getAdminFirestore();
  const batch = fs.batch();
  const col = userDoc(userId).collection("expenses");
  for (const exp of expenses) {
    const clean = Object.fromEntries(
      Object.entries(exp).filter(([, v]) => v !== undefined)
    );
    batch.set(col.doc(exp.id), clean, { merge: true });
  }
  await batch.commit();
  return expenses;
}

export async function getExpenseById(userId: string, id: string): Promise<Expense | null> {
  const snap = await userDoc(userId).collection("expenses").doc(id).get();
  if (!snap.exists) return null;
  return { ...(snap.data() as Expense), id: snap.id };
}

export async function updateExpense(
  userId: string,
  id: string,
  patch: Partial<Expense>
): Promise<Expense | null> {
  const ref = userDoc(userId).collection("expenses").doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const cleanPatch = Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined)
  );
  await ref.set(cleanPatch, { merge: true });
  const updated = await ref.get();
  return { ...(updated.data() as Expense), id: updated.id };
}

export async function deleteExpense(userId: string, id: string): Promise<boolean> {
  const ref = userDoc(userId).collection("expenses").doc(id);
  const snap = await ref.get();
  if (!snap.exists) return false;
  // Gmail/SMS may be read again on future syncs, so remember which message IDs the user deleted.
  const messageId = (snap.data() as Expense).sourceMessageId;
  if (messageId) {
    await deletedMessages(userId).set({ ids: FieldValue.arrayUnion(messageId) }, { merge: true });
  }
  await ref.delete();
  return true;
}

const deletedMessages = (userId: string) => userDoc(userId).collection("private").doc("deletedMessages");

export async function listDeletedMessages(userId: string): Promise<Set<string>> {
  const snap = await deletedMessages(userId).get();
  return new Set((snap.data()?.ids as string[] | undefined) ?? []);
}

// ---------- Splits ----------

export async function listSplits(userId: string): Promise<DbSplit[]> {
  try {
    const snap = await userDoc(userId)
      .collection("splits")
      .orderBy("createdAt", "desc")
      .limit(60)
      .get();
    return snap.docs.map((doc) => ({ ...(doc.data() as DbSplit), id: doc.id }));
  } catch (err) {
    console.warn("firestore listSplits failed:", err);
    return [];
  }
}

export async function saveSplit(userId: string, split: DbSplit): Promise<DbSplit> {
  await userDoc(userId).collection("splits").doc(split.id).set(split, { merge: true });
  return split;
}

export async function toggleSplitFriendPaid(
  userId: string,
  splitId: string,
  friendName: string
): Promise<DbSplit | null> {
  const ref = userDoc(userId).collection("splits").doc(splitId);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const split = { ...(snap.data() as DbSplit), id: snap.id };
  const nextFriends = split.friends.map((f) =>
    f.name === friendName ? { ...f, paid: !f.paid } : f
  );
  const updated: DbSplit = { ...split, friends: nextFriends };
  await ref.set(updated, { merge: true });
  return updated;
}

// ---------- Friends ----------

export async function listFriends(userId: string): Promise<DbFriend[]> {
  try {
    const snap = await userDoc(userId)
      .collection("friends")
      .orderBy("createdAt", "desc")
      .limit(500)
      .get();
    return snap.docs.map((doc) => ({ ...(doc.data() as DbFriend), id: doc.id }));
  } catch (err) {
    console.warn("firestore listFriends failed:", err);
    return [];
  }
}

export async function saveFriend(userId: string, friend: DbFriend): Promise<DbFriend> {
  const clean = Object.fromEntries(
    Object.entries(friend).filter(([, v]) => v !== undefined)
  );
  await userDoc(userId).collection("friends").doc(friend.id).set(clean, { merge: true });
  return friend;
}
