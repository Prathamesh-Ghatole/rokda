"use client";

import { useState } from "react";
import { shareInvite } from "@/lib/invite";
import { useRokda } from "@/lib/store";
import { MAX_PEOPLE, newId, YOU, type VasooliEvent } from "@/lib/vasooli";
import { Cross, Icon } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { NameField } from "./NewEvent";
import { useName } from "./People";

/** The event's name and who is in it. People already in an expense stay. */
export function PeopleSheet({ event, onClose, onSave, onDelete }: { event: VasooliEvent; onClose: () => void; onSave: (next: VasooliEvent) => void; onDelete: () => void }) {
  const { t, say } = useShell();
  const { state } = useRokda();
  const [title, setTitle] = useState(event.title);
  const [people, setPeople] = useState(event.people);
  const name = useName({ people });
  const used = new Set([
    ...(event.payments ?? []).flatMap((p) => [p.from, p.to]),
    ...event.expenses.flatMap(({ paidBy, split }) => [paidBy, ...(split.type === "some" ? split.personIds : split.type === "custom" ? split.shares.map((s) => s.personId) : [])]),
  ]);
  const invite = async (close: () => void) => {
    const result = await shareInvite(state.userHandle);
    if (!result) return;
    close();
    say(result === "copied" ? t.copied : result, "happy");
  };
  return (
    <Sheet label={t.vPeople} onClose={onClose}>
      {(close) => (
        <form
          className="ed"
          onSubmit={(e) => {
            e.preventDefault();
            close();
            const next = { ...event, title: title.trim() || event.title, people };
            if (JSON.stringify(next) !== JSON.stringify(event)) onSave(next);
          }}
        >
          <div className="hd2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} aria-label={t.vTitle} maxLength={60} autoComplete="off" />
            <CloseButton onClick={close} />
          </div>
          <div className="wrap">
            {people.map((p) =>
              p.id === YOU || used.has(p.id) ? (
                <span key={p.id} className="chip">
                  {name(p.id)}
                </span>
              ) : (
                <button key={p.id} type="button" className="chip" aria-label={`${p.name} ×`} onClick={() => setPeople(people.filter((x) => x !== p))}>
                  {p.name}
                  <Cross />
                </button>
              ),
            )}
          </div>
          {people.length < MAX_PEOPLE && (
            <NameField taken={people.map((p) => p.name)} onAdd={(names) => setPeople((all) => [...all, ...names.map((n) => ({ id: newId("p"), name: n }))].slice(0, MAX_PEOPLE))} />
          )}
          <button type="button" className="more mid-text" onClick={() => void invite(close)}>
            {t.invite}
          </button>
          <div className="ft">
            <button
              type="button"
              className="sq"
              aria-label={t.vDelete}
              onClick={() => {
                close();
                onDelete();
              }}
            >
              <Icon name="bin" />
            </button>
            <button className="btn">{t.ok}</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
