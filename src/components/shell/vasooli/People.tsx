"use client";

import { YOU, type VasooliEvent, type VasooliPerson } from "@/lib/vasooli";
import { useShell } from "../Shell";
import { personName } from "./events";

const COLOURS = ["#9c1458", "#1f5f8b", "#8a5a00", "#2d6a4f", "#5b3fa0", "#a03e2c", "#3c4a6b", "#0f6b6b"];
export const colourOf = (people: VasooliPerson[], id: string) => COLOURS[Math.max(0, people.findIndex((p) => p.id === id)) % COLOURS.length];
export const initialOf = (name: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name.trim())][0]?.segment.toUpperCase() ?? "?";

export function Avatar({ people, id, small }: { people: VasooliPerson[]; id: string; small?: boolean }) {
  const { t } = useShell();
  const p = people.find((x) => x.id === id);
  return (
    <span className={small ? "av small" : "av"} data-you={id === YOU || undefined} style={{ background: colourOf(people, id) }} aria-hidden="true">
      {initialOf(p ? personName(p, t.vMe) : "?")}
    </span>
  );
}

export function useName(event: Pick<VasooliEvent, "people">) {
  const { t } = useShell();
  return (id: string) => {
    const p = event.people.find((x) => x.id === id);
    return p ? personName(p, t.vMe) : "";
  };
}

/** Faces to tap. `note` is the small line under a name, such as that person's share. */
export function Pick({ people, on, onTap, label, note }: { people: VasooliPerson[]; on: (id: string) => boolean; onTap: (id: string) => void; label: string; note?: (id: string) => string }) {
  const name = useName({ people });
  return (
    <div className="picks" role="group" aria-label={label}>
      {people.map((p) => (
        <button key={p.id} type="button" aria-pressed={on(p.id)} onClick={() => onTap(p.id)}>
          <Avatar people={people} id={p.id} />
          <span className="cut">{name(p.id)}</span>
          {note && <span className="q num">{note(p.id) || "–"}</span>}
        </button>
      ))}
    </div>
  );
}
