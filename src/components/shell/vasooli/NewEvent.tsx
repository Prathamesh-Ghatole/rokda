"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRokda } from "@/lib/store";
import { sameName, YOU } from "@/lib/vasooli";
import { Cross } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet, sheetGone } from "../Sheets";
import { ApiError, createEvent, justMe, useEvents } from "./events";

const has = (names: string[], name: string) => names.some((n) => sameName(n, name));

/** A field that turns typed names into chips. Commas add several at once. */
export function NameField({ taken, onAdd }: { taken: string[]; onAdd: (names: string[]) => void }) {
  const { t } = useShell();
  const [draft, setDraft] = useState("");
  const add = (text: string) => {
    const fresh = text.split(/[,\n]/).map((n) => n.trim().slice(0, 40)).filter(Boolean).filter((n, i, all) => !has(taken, n) && !has(all.slice(0, i), n));
    if (fresh.length) onAdd(fresh);
    setDraft("");
  };
  return (
    <div className="hd2">
      <input
        type="text"
        value={draft}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          add(draft);
        }}
        onBlur={() => add(draft)}
        aria-label={t.vWho}
        placeholder={t.vWhoPh}
        maxLength={200}
        autoComplete="off"
        autoCapitalize="words"
      />
      <button type="button" className="sq tint" onClick={() => add(draft)} aria-label={t.add}>
        +
      </button>
    </div>
  );
}

/** `query` is passed on to the new event's page. */
export function NewEvent({ query, onClose }: { query: string; onClose: () => void }) {
  const { t } = useShell();
  const { state, updateTransaction } = useRokda();
  const router = useRouter();
  const events = useEvents() ?? [];
  const [title, setTitle] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const mine = [state.userName, ...events.map((e) => e.people[0].name)];
  // People from earlier events first, then saved friends.
  const known = [...events.flatMap((e) => e.people.filter((p) => p.id !== YOU).map((p) => p.name)), ...state.friends.map((f) => f.friendName)]
    .filter((n, i, all) => n && !has(all.slice(0, i), n) && !has(mine, n))
    .slice(0, 10);
  const toggle = (n: string) => setNames(has(names, n) ? names.filter((x) => !sameName(x, n)) : [...names, n]);

  const make = async (close: () => void) => {
    setBusy(true);
    setError("");
    try {
      const event = await createEvent({ title: title.trim() || t.vNames[0], people: names });
      close();
      await sheetGone();
      // On your own there is nothing to split: its expenses are ledger entries with the event's name on them.
      const tx = new URLSearchParams(query).get("split");
      if (justMe(event) && tx) updateTransaction(tx, { eventId: event.id });
      router[query ? "replace" : "push"](justMe(event) ? `/bkl?event=${event.id}` : `/vasooli/${event.id}${query}`);
    } catch (e) {
      setError(e instanceof ApiError ? (e.code === "duplicate_person" ? t.vTwice : t.failed) : t.offline);
      setBusy(false);
    }
  };

  return (
    <Sheet label={t.vNew} onClose={onClose}>
      {(close) => (
        <form
          className="ed"
          onSubmit={(e) => {
            e.preventDefault();
            void make(close);
          }}
        >
          <div className="hd2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} aria-label={t.vTitle} placeholder={t.vTitle} maxLength={60} autoComplete="off" />
            <CloseButton onClick={close} />
          </div>
          <div className="wrap">
            {t.vNames.map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={title === n} onClick={() => setTitle(n)}>
                {n}
              </button>
            ))}
          </div>
          <div className="deep">
            <p className="q">{t.vWho} {t.evAlone}</p>
            <div className="wrap">
              {[...known, ...names.filter((n) => !has(known, n))].map((n) => (
                <button key={n} type="button" className="chip" aria-pressed={has(names, n)} onClick={() => toggle(n)}>
                  {n}
                  {has(names, n) && <Cross />}
                </button>
              ))}
            </div>
            <NameField taken={names} onAdd={(fresh) => setNames((all) => [...all, ...fresh])} />
          </div>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" disabled={busy || (!names.length && !title.trim())}>
            {t.vMake}
          </button>
        </form>
      )}
    </Sheet>
  );
}
