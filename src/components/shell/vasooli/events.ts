"use client";

import { useSyncExternalStore } from "react";
import { YOU, type VasooliEvent, type VasooliExpense, type VasooliPerson, type VasooliTransfer } from "@/lib/vasooli";
import type { VasooliQuestion } from "@/lib/vasooli-extract";
import { merge } from "@/lib/vasooli-share";

/** Shared by the event list and the event screen, so moving between them needs no reload. Null until loaded. */
let events: VasooliEvent[] | null = null;
/** Each event as the server last had it. A save puts only what changed on top of this. */
const known = new Map<string, VasooliEvent>();
/** Goes up with every change made here, so an answer that was asked for before it is not trusted. */
let edits = 0;
const listeners = new Set<() => void>();
const set = (next: VasooliEvent[] | null) => {
  events = next;
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useEvents = () => useSyncExternalStore(subscribe, () => events, () => null);

/** `code` is the API's error code; the screens put it in their own words. */
export class ApiError extends Error {
  code: string;
  newer?: VasooliEvent;
  constructor(code: string, newer?: VasooliEvent) {
    super(code);
    this.code = code;
    this.newer = newer;
  }
}

async function call<T>(path: string, method = "GET", body?: unknown, tries = 5): Promise<T> {
  const res = await fetch(`/api/vasooli${path}`, {
    method,
    keepalive: method === "PUT", // a change made just before leaving the page still arrives
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  // The demo opens before its sign-in has reached the server, so an early tap waits for the session.
  if (res.status === 401 && tries > 1) {
    await new Promise((r) => setTimeout(r, 1000));
    return call(path, method, body, tries - 1);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(String(data.error ?? "failed"), data.newer);
  return data as T;
}

export const DEMO_USER = /^(john\.doe[+@]|demo_)/;
const DEMO_KEY = "rokda-vasooli-demo";
const DEMO = {
  title: "Saturday Night Out",
  people: [
    { id: YOU, name: "Prathamesh" },
    { id: "pratham", name: "Pratham" },
    { id: "laxmikant", name: "Laxmikant" },
    { id: "rishabh", name: "Rishabh" },
    { id: "monalisa", name: "Monalisa" },
  ],
  expenses: [
    { name: "Dinner", amountPaise: 480000, paidBy: YOU, split: { type: "equal" } },
    { name: "Drinks", amountPaise: 320000, paidBy: "pratham", split: { type: "some", personIds: [YOU, "pratham", "laxmikant", "rishabh"] } },
    { name: "Bowling", amountPaise: 150000, paidBy: "monalisa", split: { type: "equal" } },
    { name: "Cab", amountPaise: 64000, paidBy: "rishabh", split: { type: "equal" } },
  ],
};

let loading: Promise<void> | null = null;
let owner = "";
/** A demo user starts with one event, once. */
export const loadEvents = (email: string) => {
  if (owner !== email) {
    owner = email;
    loading = null;
    set(null);
  }
  return (loading ??= (async () => {
    let list: VasooliEvent[], at: number;
    do {
      at = edits;
      await queue;
      list = (await call<{ events: VasooliEvent[] }>("")).events;
    } while (at !== edits);
    if (DEMO_USER.test(email) && !list.length && !localStorage.getItem(DEMO_KEY)) {
      list = [(await call<{ event: VasooliEvent }>("", "POST", DEMO)).event];
      localStorage.setItem(DEMO_KEY, "1");
    }
    if (owner !== email) return;
    list.forEach((e) => known.set(e.id, e));
    set(list);
  })().finally(() => (loading = null)));
};

export async function createEvent(body: { title: string; people: (string | VasooliPerson)[]; expenses?: VasooliExpense[]; payments?: VasooliTransfer[] }) {
  const { event } = await call<{ event: VasooliEvent }>("", "POST", body);
  known.set(event.id, event);
  set([event, ...(events ?? [])]);
  return event;
}

// Saves run one after another, so an older version can never overwrite a newer one.
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(run: () => Promise<T>) => {
  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
};
const swap = (id: string, event: VasooliEvent) => set((events ?? []).map((e) => (e.id === id ? event : e)));

const latest = (id: string) => events?.find((e) => e.id === id);

/** Changes that have not been sent yet, per event. They all go in one save, so quick taps don't queue up behind each other. */
const waiting = new Map<string, { steps: [from: VasooliEvent, next: VasooliEvent][]; done: Promise<void> }>();

async function send(id: string) {
  const { steps } = waiting.get(id)!;
  waiting.delete(id);
  try {
    for (let tries = 4; ; tries--) {
      const theirs = known.get(id)!;
      try {
        const body = steps.reduce((event, [from, next]) => merge(from, next, event), theirs);
        known.set(id, (await call<{ event: VasooliEvent }>(`/${id}`, "PUT", { ...body, seen: theirs.updatedAt })).event);
        return;
      } catch (e) {
        if (!(e instanceof ApiError && e.newer) || tries <= 1) throw e;
        known.set(id, e.newer);
      }
    }
  } finally {
    if (!waiting.has(id)) swap(id, known.get(id)!); // otherwise the next save brings this along
  }
}

/**
 * Shows the change at once and takes it back if the server refuses. Only the difference between `from` and `next` is
 * saved, on top of whatever friends changed meanwhile. To undo a change, swap the two.
 */
export function saveEvent(next: VasooliEvent, from = latest(next.id)!): Promise<void> {
  const { id } = next;
  edits++;
  swap(id, merge(from, next, latest(id)!));
  const batch = waiting.get(id);
  if (batch) {
    batch.steps.push([from, next]);
    return batch.done;
  }
  const mine = { steps: [[from, next]] as [VasooliEvent, VasooliEvent][], done: Promise.resolve() };
  waiting.set(id, mine);
  return (mine.done = inTurn(() => send(id)));
}

/** Picks up what friends changed. Does nothing while a change made here is still being saved. */
export async function refreshEvent(id: string) {
  const at = edits;
  await queue;
  try {
    const { event } = await call<{ event: VasooliEvent }>(`/${id}`, "GET", undefined, 1);
    if (at !== edits || event.updatedAt === latest(id)?.updatedAt) return;
    known.set(id, event);
    swap(id, event);
  } catch (e) {
    if (e instanceof ApiError && e.code === "not_found" && at === edits) set((events ?? []).filter((x) => x.id !== id));
  }
}

/** The event an expense belongs to: the one picked for it, or the one it was added to for splitting. */
export const eventOf = (tx: { id: string; eventId?: string }, all: VasooliEvent[] | null) =>
  all?.find((e) => e.id === tx.eventId) ?? all?.find((e) => e.expenses.some((x) => x.id === `l_${tx.id}`));
/** An event with only you in it: a trip or a wedding to add up, with nothing to split. */
export const justMe = (event: VasooliEvent) => event.people.length === 1;

/** The token of the event's invite link. */
export async function linkFor(id: string) {
  const { token } = await inTurn(() => call<{ token: string }>(`/${id}/share`, "POST"));
  const now = latest(id);
  if (now) swap(id, { ...now, link: true });
  return token;
}
export async function linkOff(id: string) {
  await inTurn(() => call(`/${id}/share`, "DELETE"));
  const now = latest(id);
  if (now) swap(id, { ...now, link: undefined });
}

export async function removeEvent(id: string) {
  await inTurn(() => call(`/${id}`, "DELETE"));
  edits++;
  set((events ?? []).filter((e) => e.id !== id));
}

export const understand = (text: string, event: VasooliEvent, lang: string) =>
  call<{ event: VasooliEvent; questions: VasooliQuestion[] }>("/understand", "POST", { text, event, lang });

/** On this phone the user is always "You"; what friends receive carries the real name (`sharedName`). */
export const personName = (p: VasooliPerson, me: string) => (p.id === YOU ? me : p.name);

export const whatsapp = (text: string) => void window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
