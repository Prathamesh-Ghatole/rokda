"use client";

import { useRef, useState } from "react";
import { newId, rupees, sharesOf, validPaise, YOU, type VasooliEvent, type VasooliExpense } from "@/lib/vasooli";
import { Icon } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { Avatar, Pick, useName } from "./People";

const toPaise = (text: string) => {
  const raw = text.replace(/[₹,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(raw) ? Math.round(Number(raw) * 100) : 0;
};
const toText = (paise: number) => (paise ? String(paise / 100) : "");

/** One shared expense: what, how much, whose face paid, and whose faces share it. */
export function ExpenseEditor({ event, expense, onClose, onSave, onDelete }: { event: VasooliEvent; expense?: VasooliExpense; onClose: () => void; onSave: (x: VasooliExpense) => void; onDelete: (x: VasooliExpense) => void }) {
  const { t } = useShell();
  const { people } = event;
  const callName = useName(event);
  const saved = event.expenses.some((e) => e.id === expense?.id); // one from the ledger is filled in but not saved yet
  const everyone = people.map((p) => p.id);
  const [name, setName] = useState(expense?.name ?? "");
  const [amount, setAmount] = useState(toText(expense?.amountPaise ?? 0));
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? YOU);
  const [sharers, setSharers] = useState(() => (expense ? sharesOf(expense, people).map((s) => s.personId) : everyone));
  const [custom, setCustom] = useState<Record<string, string> | null>(() =>
    expense?.split.type === "custom" ? Object.fromEntries(expense.split.shares.map((s) => [s.personId, toText(s.paise)])) : null,
  );
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const paise = toPaise(amount);
  const all = sharers.length === everyone.length;
  const split: VasooliExpense["split"] = all ? { type: "equal" } : { type: "some", personIds: sharers };
  const even = new Map(paise && sharers.length ? sharesOf({ id: "", name, amountPaise: paise, paidBy, split }, people).map((s) => [s.personId, s.paise]) : []);
  const gap = custom ? paise - everyone.reduce((n, id) => n + toPaise(custom[id] ?? ""), 0) : 0;
  const gapText = gap > 0 ? t.vShort(rupees(gap)) : gap < 0 ? t.vOver(rupees(-gap)) : "";

  const save = (close: () => void) => {
    if (!name.trim()) {
      setError(t.needItem);
      return nameRef.current?.focus();
    }
    if (!validPaise(paise)) {
      setError(t.needAmt);
      return amountRef.current?.focus();
    }
    if (custom ? gap : !sharers.length) return setError(custom ? gapText : t.vPick);
    close();
    onSave({
      id: expense?.id ?? newId("e"),
      name: name.trim(),
      amountPaise: paise,
      paidBy,
      split: custom ? { type: "custom", shares: everyone.map((personId) => ({ personId, paise: toPaise(custom[personId] ?? "") })).filter((s) => s.paise) } : split,
    });
  };

  return (
    <Sheet label={expense ? t.ed : t.nw} onClose={onClose}>
      {(close) => (
        <form
          className="ed"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(close);
          }}
        >
          <div className="hd2">
            <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)} aria-label={t.item} placeholder={t.item} maxLength={60} autoComplete="off" data-first={expense ? undefined : ""} />
            <CloseButton onClick={close} />
          </div>
          <div className="money big num">
            <span aria-hidden="true">₹</span>
            <input
              ref={amountRef}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: `${Math.max(1, amount.length * 0.52 + 0.12)}em` }}
              aria-label={t.amount}
              inputMode="decimal"
              placeholder="0"
              maxLength={9}
              autoComplete="off"
            />
          </div>
          <div>
            <p className="q">{t.vPaid}</p>
            <Pick people={people} label={t.vPaid} on={(id) => id === paidBy} onTap={setPaidBy} />
          </div>
          <div>
            <p className="q">{t.vShare}</p>
            {custom ? (
              <div className="shares">
                {everyone.map((id) => (
                  <label key={id}>
                    <Avatar people={people} id={id} />
                    <span className="cut">{callName(id)}</span>
                    <input type="text" inputMode="decimal" value={custom[id] ?? ""} onChange={(e) => setCustom({ ...custom, [id]: e.target.value })} placeholder="₹0" maxLength={10} autoComplete="off" />
                  </label>
                ))}
                {gapText && !error && <p className="q" role="status">{gapText}</p>}
              </div>
            ) : (
              <Pick
                people={people}
                label={t.vShare}
                on={(id) => sharers.includes(id)}
                onTap={(id) => setSharers(sharers.includes(id) ? sharers.filter((x) => x !== id) : [...sharers, id])}
                note={(id) => (even.has(id) ? rupees(even.get(id)!) : "")}
              />
            )}
            <button type="button" className="more" onClick={() => (setError(""), setCustom(custom ? null : Object.fromEntries([...even].map(([id, p]) => [id, toText(p)]))))}>
              {custom ? t.vSame : t.vCustom}
            </button>
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <div className="ft">
            {expense && saved && (
              <button
                type="button"
                className="sq"
                aria-label={t.del}
                onClick={() => {
                  close();
                  onDelete(expense);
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
