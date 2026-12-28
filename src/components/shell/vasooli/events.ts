"use client";

import { useSyncExternalStore } from "react";
import { YOU, type VasooliEvent, type VasooliPerson } from "@/lib/vasooli";
import type { VasooliQuestion } from "@/lib/vasooli-extract";

/** Shared by the event list and the event screen, so moving between them needs no reload. Null until loaded. */
let events: VasooliEvent[] | null = null;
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
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/vasooli${path}`, {
    method,
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(String(data.error ?? "failed"));
  return data as T;
}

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
/** A demo user starts with one event, once. */
export const loadEvents = (demo: boolean) =>
  (loading ??= (async () => {
    let list = (await call<{ events: VasooliEvent[] }>("")).events;
    if (demo && !list.length && !localStorage.getItem(DEMO_KEY)) {
      list = [(await call<{ event: VasooliEvent }>("", "POST", DEMO)).event];
      localStorage.setItem(DEMO_KEY, "1");
    }
    set(list);
  })().finally(() => (loading = null)));

export async function createEvent(title: string, names: string[]) {
  const { event } = await call<{ event: VasooliEvent }>("", "POST", { title, people: names });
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

/** Shows the change at once and takes it back if the server refuses. */
export async function saveEvent(next: VasooliEvent) {
  const before = events?.find((e) => e.id === next.id);
  swap(next.id, next);
  try {
    await inTurn(() => call(`/${next.id}`, "PUT", next));
  } catch (e) {
    if (before && events?.find((x) => x.id === next.id) === next) swap(next.id, before);
    throw e;
  }
}

export async function removeEvent(id: string) {
  await inTurn(() => call(`/${id}`, "DELETE"));
  set((events ?? []).filter((e) => e.id !== id));
}

export const understand = (text: string, event: VasooliEvent, lang: string) =>
  call<{ event: VasooliEvent; questions: VasooliQuestion[] }>("/understand", "POST", { text, event, lang });

/** "You" is a placeholder until the account has a name. */
export const personName = (p: VasooliPerson, me: string) => (p.id === YOU && p.name === "You" ? me : p.name);
