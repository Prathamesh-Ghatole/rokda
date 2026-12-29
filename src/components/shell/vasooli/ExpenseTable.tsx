"use client";

import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { tagIndex } from "@/lib/copy";
import { PRIMARY_TAGS } from "@/lib/expense";
import { guessTag } from "@/lib/ledger-view";
import { newId, rupees, shareOut, sharesOf, validPaise, withAmount, YOU, type VasooliEvent, type VasooliExpense } from "@/lib/vasooli";
import { Icon, TagIcon } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { Avatar, Pick, useName } from "./People";

const toPaise = (text: string) => {
  const raw = text.replace(/[₹,\s]/g, "");
  return /^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(raw) ? Math.round(Number(raw) * 100) : 0;
};
const toText = (paise: number) => (paise ? String(paise / 100) : "");
const tagOf = (x: VasooliExpense) => x.tag ?? guessTag(x.name);
const blank = (): VasooliExpense => ({ id: newId("e"), name: "", amountPaise: 0, paidBy: YOU, split: { type: "equal" } });
/** A friend can remove someone who was already picked for the expense being typed. */
const onlyHere = (x: VasooliExpense, people: VasooliEvent["people"]): VasooliExpense => {
  const here = (id: string) => people.some((p) => p.id === id);
  const paidBy = here(x.paidBy) ? x.paidBy : YOU;
  const ids = x.split.type === "some" ? x.split.personIds : x.split.type === "custom" ? x.split.shares.map((s) => s.personId) : [];
  if (ids.every(here)) return paidBy === x.paidBy ? x : { ...x, paidBy };
  const left = ids.filter(here);
  return { ...x, paidBy, split: left.length ? { type: "some", personIds: left } : { type: "equal" } };
};
const NEW_NAME = "new-expense";
/** For the mic's "write instead" button. */
export const focusNewExpense = () => document.getElementById(NEW_NAME)?.focus();

type Cell = "tag" | "payer" | "split";

/**
 * The event as a table. Every cell is edited where it is: words and amounts by typing, the rest by picking.
 * `start` turns on the row for a new expense, filled in with that expense if there is one.
 */
export function ExpenseTable({ event, rows, gone = [], start, ways, onAdd, onChange, onDelete }: {
  event: VasooliEvent;
  rows: VasooliExpense[];
  gone?: VasooliExpense[];
  start?: VasooliExpense | "blank";
  ways?: ReactNode;
  onAdd?: (x: VasooliExpense) => void;
  onChange: (x: VasooliExpense) => void;
  onDelete: (x: VasooliExpense) => void;
}) {
  const { t } = useShell();
  const [typed, setFresh] = useState(() => (start && start !== "blank" ? start : blank()));
  const fresh = onlyHere(typed, event.people);
  const [amount, setAmount] = useState(() => toText(fresh.amountPaise));
  const [error, setError] = useState("");
  const [open, setOpen] = useState<{ id: string; cell: Cell } | null>(null);
  const nameRef = useRef<HTMLTextAreaElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const add = () => {
    if (!fresh.name.trim()) {
      setError(t.needItem);
      return nameRef.current?.focus();
    }
    if (!validPaise(fresh.amountPaise)) {
      setError(t.needAmt);
      return amountRef.current?.focus();
    }
    setError("");
    onAdd!({ ...fresh, name: fresh.name.trim() });
    setFresh(blank());
    setAmount("");
    nameRef.current?.focus();
  };
  const picking = open && (open.id === fresh.id ? fresh : rows.find((x) => x.id === open.id));

  return (
    <>
      <table className="khata">
        <thead>
          <tr>
            <th scope="col"><span className="sr">{t.tagpick}</span></th>
            <th scope="col">{t.vCols[0]}</th>
            <th scope="col">{t.vCols[1]}</th>
            <th scope="col">{t.vCols[2]}</th>
            <th scope="col">{t.vCols[3]}</th>
          </tr>
        </thead>
        <tbody>
          {start && (
            <>
              <tr className="fresh">
                <Picks x={fresh} event={event} onOpen={(cell) => setOpen({ id: fresh.id, cell })}>
                  <td>
                    <textarea
                      ref={nameRef}
                      id={NEW_NAME}
                      rows={1}
                      value={fresh.name}
                      onChange={(e) => (setError(""), setFresh({ ...fresh, name: e.target.value.replace(/\n/g, " ") }))}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                        e.preventDefault();
                        if (fresh.name.trim() && fresh.amountPaise) add();
                        else amountRef.current?.focus();
                      }}
                      placeholder={t.vWhat}
                      aria-label={t.item}
                      maxLength={60}
                      enterKeyHint="next"
                      autoComplete="off"
                    />
                  </td>
                  <td>
                    <input
                      ref={amountRef}
                      className="num"
                      value={amount}
                      onChange={(e) => (setError(""), setAmount(e.target.value), setFresh(withAmount(fresh, toPaise(e.target.value))))}
                      onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), add())}
                      placeholder="₹0"
                      aria-label={t.amount}
                      inputMode="decimal"
                      enterKeyHint="done"
                      maxLength={9}
                      autoComplete="off"
                    />
                  </td>
                </Picks>
              </tr>
              <tr className="adds">
                <td colSpan={5}>
                  {error && (
                    <p className="err" role="alert">
                      {error}
                    </p>
                  )}
                  <div>
                    <button type="button" className={fresh.name.trim() || amount ? "btn" : "btn soft"} onClick={add}>
                      + {t.vAdd}
                    </button>
                    {ways}
                  </div>
                </td>
              </tr>
            </>
          )}
          {rows.map((x) => (
            <tr key={x.id}>
              <Picks x={x} event={event} onOpen={(cell) => setOpen({ id: x.id, cell })}>
                <td>
                  <Typed area label={`${t.item}: ${x.name}`} raw={x.name} shown={x.name} onDone={(v) => v.trim() && onChange({ ...x, name: v.trim() })} />
                </td>
                <td>
                  <Typed label={`${t.amount}: ${x.name}`} raw={toText(x.amountPaise)} shown={rupees(x.amountPaise)} onDone={(v) => validPaise(toPaise(v)) && onChange(withAmount(x, toPaise(v)))} />
                </td>
              </Picks>
            </tr>
          ))}
          {gone.map((x) => (
            <tr key={x.id} className="gone">
              <td><TagIcon tag={tagOf(x)} /></td>
              <td><del>{x.name}</del></td>
              <td><del className="num">{rupees(x.amountPaise)}</del></td>
              <td colSpan={2} />
            </tr>
          ))}
        </tbody>
      </table>
      {picking && (
        <CellSheet
          event={event}
          x={picking}
          cell={open.cell}
          onClose={() => setOpen(null)}
          onChange={picking === fresh ? setFresh : onChange}
          onDelete={picking === fresh ? undefined : onDelete}
        />
      )}
    </>
  );
}

/** Looks like plain text until tapped. Leaving it or pressing Enter keeps the change, Escape drops it. */
function Typed({ raw, shown, label, area, onDone }: { raw: string; shown: string; label: string; area?: boolean; onDone: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const dropped = useRef(false);
  const props = {
    value: draft ?? shown,
    "aria-label": label,
    autoComplete: "off",
    onFocus: (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const field = e.currentTarget;
      dropped.current = false;
      setDraft(raw);
      if (!area) requestAnimationFrame(() => field.select()); // a new amount replaces the old one
    },
    onBlur: () => {
      if (!dropped.current && draft !== null && draft !== raw) onDone(draft);
      setDraft(null);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.nativeEvent.isComposing || (e.key !== "Enter" && e.key !== "Escape")) return;
      e.preventDefault();
      dropped.current = e.key === "Escape";
      e.currentTarget.blur();
    },
  };
  return area ? (
    <textarea {...props} rows={1} maxLength={60} enterKeyHint="done" onChange={(e) => setDraft(e.target.value.replace(/\n/g, " "))} />
  ) : (
    <input {...props} className="num" inputMode="decimal" maxLength={12} enterKeyHint="done" onChange={(e) => setDraft(e.target.value)} />
  );
}

/** The three tappable cells, around the two typed ones. */
function Picks({ x, event, onOpen, children }: { x: VasooliExpense; event: VasooliEvent; onOpen: (cell: Cell) => void; children: ReactNode }) {
  const { t } = useShell();
  const name = useName(event);
  const tag = t.tags[tagIndex(tagOf(x))];
  const ids = x.split.type === "equal" ? [] : x.split.type === "some" ? x.split.personIds : x.split.shares.map((s) => s.personId);
  const custom = x.split.type === "custom";
  const most = custom || ids.length > 3 ? 2 : 3;
  return (
    <>
      <td>
        <button type="button" onClick={() => onOpen("tag")} aria-label={`${t.tagpick}: ${tag}`} aria-haspopup="dialog">
          {x.name || x.tag ? <TagIcon tag={tagOf(x)} /> : <Icon name="tag" />}
          <span className="wide cut">{x.name || x.tag ? tag : t.tag}</span>
        </button>
      </td>
      {children}
      <td>
        <button type="button" onClick={() => onOpen("payer")} aria-label={`${t.vPaid} ${name(x.paidBy)}`} aria-haspopup="dialog">
          <Avatar people={event.people} id={x.paidBy} small />
          <span className="wide cut">{name(x.paidBy)}</span>
        </button>
      </td>
      <td>
        <button type="button" onClick={() => onOpen("split")} aria-label={`${t.vShare} ${ids.length ? ids.map(name).join(", ") : t.vAll}`} aria-haspopup="dialog">
          {ids.length ? (
            <span className="stack">
              {ids.slice(0, most).map((id) => (
                <Avatar key={id} people={event.people} id={id} small />
              ))}
              {custom ? <span className="q">%</span> : ids.length > most && <span className="q">+{ids.length - most}</span>}
            </span>
          ) : (
            t.vCols[4]
          )}
        </button>
      </td>
    </>
  );
}

function CellSheet({ event, x, cell, onClose, onChange, onDelete }: { event: VasooliEvent; x: VasooliExpense; cell: Cell; onClose: () => void; onChange: (x: VasooliExpense) => void; onDelete?: (x: VasooliExpense) => void }) {
  const { t } = useShell();
  const title = { tag: t.tagpick, payer: t.vPaid, split: t.vShare }[cell];
  return (
    <Sheet label={title} onClose={onClose}>
      {(close) => {
        const pick = (next: VasooliExpense) => {
          close();
          onChange(next);
        };
        return (
          <div className="ed">
            <div className="hd2">
              <h2 className="tx">
                {title}
                {x.name && (
                  <span className="q cut">
                    {x.name} {x.amountPaise > 0 && rupees(x.amountPaise)}
                  </span>
                )}
              </h2>
              {onDelete && (
                <button type="button" className="sq" aria-label={t.del} onClick={() => (close(), onDelete(x))}>
                  <Icon name="bin" />
                </button>
              )}
              <CloseButton onClick={close} />
            </div>
            {cell === "tag" && (
              <div className="g4" role="group" aria-label={title}>
                {PRIMARY_TAGS.map((tag, i) => (
                  <button key={tag} type="button" className="tg" aria-pressed={i === tagIndex(tagOf(x))} onClick={() => pick({ ...x, tag })}>
                    <TagIcon tag={tag} />
                    {t.tags[i]}
                  </button>
                ))}
              </div>
            )}
            {cell === "payer" && <Pick people={event.people} label={title} on={(id) => id === x.paidBy} onTap={(paidBy) => pick({ ...x, paidBy })} />}
            {cell === "split" && <SplitPicker event={event} x={x} onSave={(split) => pick({ ...x, split })} />}
          </div>
        );
      }}
    </Sheet>
  );
}

/** Faces first. Exact amounts or percentages only when asked for: change one person and the others share what is left. */
function SplitPicker({ event, x, onSave }: { event: VasooliEvent; x: VasooliExpense; onSave: (split: VasooliExpense["split"]) => void }) {
  const { t } = useShell();
  const { people } = event;
  const callName = useName(event);
  const total = x.amountPaise;
  const everyone = people.map((p) => p.id);
  const before = new Map((total || x.split.type === "custom" ? sharesOf(x, people) : []).map((s) => [s.personId, s.paise]));
  const [sharers, setSharers] = useState(() => (x.split.type === "equal" ? everyone : x.split.type === "some" ? x.split.personIds : [...before.keys()]));
  const [exact, setExact] = useState<{ percent: boolean; from: Map<string, number>; typed: Record<string, string> } | null>(() =>
    x.split.type === "custom" ? { percent: true, from: before, typed: {} } : null,
  );
  const [error, setError] = useState("");

  const plain: VasooliExpense["split"] = sharers.length === everyone.length ? { type: "equal" } : { type: "some", personIds: everyone.filter((id) => sharers.includes(id)) };
  const even = new Map(total && sharers.length ? sharesOf({ ...x, split: plain }, people).map((s) => [s.personId, s.paise]) : []);

  // What was typed stands. Everyone else keeps their proportion of the rest.
  const shares = new Map<string, number>();
  let gap = 0;
  if (exact) {
    for (const [id, text] of Object.entries(exact.typed)) shares.set(id, exact.percent ? Math.round((toPaise(text) / 100 / 100) * total) : toPaise(text));
    const left = total - [...shares.values()].reduce((n, p) => n + p, 0);
    const others = everyone.filter((id) => !shares.has(id) && exact.from.get(id));
    if (left >= 0 && others.length) shareOut(left, others.map((personId) => ({ personId, paise: exact.from.get(personId)! }))).forEach((s) => shares.set(s.personId, s.paise));
    else if (exact.percent && shares.size && Math.abs(left) <= total * 0.001) {
      const [id, most] = [...shares].reduce((a, b) => (b[1] > a[1] ? b : a)); // 33.33% three times is everything
      shares.set(id, most + left);
    } else gap = left;
  }
  const show = (paise: number) => (exact?.percent ? `${Math.round((Math.abs(paise) / total) * 1000) / 10}%` : rupees(Math.abs(paise)));
  const gapText = gap > 0 ? t.vShort(show(gap)) : gap < 0 ? t.vOver(show(gap)) : "";

  const save = () => {
    if (exact ? gap : !sharers.length) return setError(exact ? gapText : t.vPick);
    const changed = exact && (Object.keys(exact.typed).length || x.split.type === "custom");
    onSave(changed ? { type: "custom", shares: everyone.map((personId) => ({ personId, paise: shares.get(personId) ?? 0 })).filter((s) => s.paise) } : plain);
  };

  return (
    <form
      className="parts"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {exact ? (
        <>
          <div className="two-up" role="group" aria-label={t.vCustom}>
            {[true, false].map((percent) => (
              <button key={String(percent)} type="button" className="chip" aria-pressed={exact.percent === percent} aria-label={percent ? "%" : "₹"} onClick={() => exact.percent !== percent && !gap && setExact({ percent, from: new Map(shares), typed: {} })}>
                {percent ? "%" : "₹"}
              </button>
            ))}
          </div>
          <div className="shares">
            {everyone.map((id) => {
              const paise = shares.get(id) ?? 0;
              return (
                <label key={id}>
                  <Avatar people={people} id={id} />
                  <span className="cut">{callName(id)}</span>
                  {exact.percent && <span className="q num">{rupees(paise)}</span>}
                  <input
                    type="text"
                    className="num"
                    inputMode="decimal"
                    value={exact.typed[id] ?? (exact.percent ? String(Math.round((paise / total) * 1000) / 10) : toText(paise) || "0")}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => (setError(""), setExact({ ...exact, typed: { ...exact.typed, [id]: e.target.value } }))}
                    maxLength={10}
                    autoComplete="off"
                  />
                  <span className="q" aria-hidden="true">{exact.percent ? "%" : "₹"}</span>
                </label>
              );
            })}
          </div>
        </>
      ) : (
        <Pick
          people={people}
          label={t.vShare}
          on={(id) => sharers.includes(id)}
          onTap={(id) => (setError(""), setSharers(sharers.includes(id) ? sharers.filter((s) => s !== id) : [...sharers, id]))}
          note={total ? (id) => (even.has(id) ? rupees(even.get(id)!) : "") : undefined}
        />
      )}
      {(error || gapText) && (
        <p className={error ? "err" : "q"} role={error ? "alert" : "status"}>
          {error || gapText}
        </p>
      )}
      {/* Shares need a total to be shares of. */}
      {total > 0 && (
        <button type="button" className="more" onClick={() => (setError(""), exact ? (setExact(null), setSharers(everyone)) : sharers.length ? setExact({ percent: true, from: even, typed: {} }) : setError(t.vPick))}>
          {exact ? t.vSame : t.vCustom}
        </button>
      )}
      <button className="btn">{t.ok}</button>
    </form>
  );
}
