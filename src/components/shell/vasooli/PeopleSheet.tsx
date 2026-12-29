"use client";

import { useState } from "react";
import { MAX_PEOPLE, newId, YOU, type VasooliEvent } from "@/lib/vasooli";
import { Cross, Icon } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet, SureButton } from "../Sheets";
import { linkOff } from "./events";
import { NameField } from "./NewEvent";
import { useInvite, useName } from "./People";

/** The event's name and who is in it. People already in an expense stay. */
export function PeopleSheet({ event: live, onClose, onSave, onDelete }: { event: VasooliEvent; onClose: () => void; onSave: (next: VasooliEvent, from: VasooliEvent) => void; onDelete: () => void }) {
  const { t, say } = useShell();
  const [event] = useState(live); // someone a friend adds while this is open is not someone removed here
  const invite = useInvite(event);
  const [title, setTitle] = useState(event.title);
  const [people, setPeople] = useState(event.people);
  const name = useName({ people });
  const shared = event.guest || !!event.joined?.length;
  const used = new Set([
    ...(event.joined ?? []),
    ...(event.payments ?? []).flatMap((p) => [p.from, p.to]),
    ...event.expenses.flatMap(({ paidBy, split }) => [paidBy, ...(split.type === "some" ? split.personIds : split.type === "custom" ? split.shares.map((s) => s.personId) : [])]),
  ]);
  return (
    <Sheet label={t.vPeople} onClose={onClose}>
      {(close) => (
        <form
          className="ed"
          onSubmit={(e) => {
            e.preventDefault();
            close();
            const next = { ...event, title: title.trim() || event.title, people };
            if (JSON.stringify(next) !== JSON.stringify(event)) onSave(next, event);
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
          {(event.link || !event.guest) && (
            <button
              type="button"
              className="more mid-text"
              onClick={() => {
                close();
                void invite();
              }}
            >
              {t.vInvite}
            </button>
          )}
          {event.link && !event.guest && (
            <button
              type="button"
              className="more mid-text"
              onClick={() => {
                close();
                linkOff(event.id).then(() => say(t.vLinkIsOff, "cool"), () => say(t.offline, "peer"));
              }}
            >
              {t.vLinkOff}
            </button>
          )}
          {/* With friends in it there is no undo, so this asks first. */}
          {shared && (
            <SureButton
              label={event.guest ? t.vLeave : t.vDelete}
              sure={event.guest ? t.vLeaveSure : t.vDeleteSure}
              onSure={() => {
                close();
                onDelete();
              }}
            />
          )}
          <div className="ft">
            {!shared && (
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
            )}
            <button className="btn">{t.ok}</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
