"use client";

import { useState } from "react";
import type { VasooliEvent } from "@/lib/vasooli";
import type { VasooliAnswer, VasooliQuestion } from "@/lib/vasooli-extract";
import { Face } from "../art";
import { useShell } from "../Shell";
import { Pick } from "./People";

/** One thing Rokda could not work out, answered with a tap (or by talking to the mic). */
export function Question({ question: q, event, busy, onAnswer, onName }: { question: VasooliQuestion; event: VasooliEvent; busy: boolean; onAnswer: (answer: VasooliAnswer) => void; onName: (name: string, id?: string) => void }) {
  const { t } = useShell();
  const [amount, setAmount] = useState("");
  const [some, setSome] = useState<string[]>([]);
  const toggle = (id: string) => setSome(some.includes(id) ? some.filter((x) => x !== id) : [...some, id]);

  return (
    <div className="ask">
      <div className="ask-head">
        <span className="who">
          <Face />
        </span>
        <p role="status">{q.text}</p>
      </div>
      <fieldset disabled={busy}>
        {q.code === "amount" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(amount.replace(/[₹,\s]/g, ""));
              if (n > 0) onAnswer({ amount: n });
            }}
          >
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="₹" aria-label={t.amount} maxLength={10} autoComplete="off" />
            <button className="btn">{t.ok}</button>
          </form>
        )}
        {q.code === "payer" && <Pick people={event.people} label={q.text} on={() => false} onTap={(id) => onAnswer({ payer: id })} />}
        {q.code === "unknown_person" && q.person && (
          <>
            <Pick people={event.people} label={q.text} on={() => false} onTap={(id) => onName(q.person!, id)} />
            <button type="button" className="btn wide" onClick={() => onName(q.person!)}>
              {t.vJoin(q.person)}
            </button>
          </>
        )}
        {q.code === "split" && (
          <>
            <Pick people={event.people} label={q.text} on={(id) => some.includes(id)} onTap={toggle} />
            <button
              type="button"
              className="btn wide"
              onClick={() => onAnswer({ sharers: some.length && some.length < event.people.length ? some : "everyone" })}
            >
              {some.length && some.length < event.people.length ? t.ok : t.vAll}
            </button>
          </>
        )}
        {q.code === "which_expense" && (
          <div className="wrap">
            {event.expenses.slice(-8).map((x) => (
              <button key={x.id} type="button" className="chip" onClick={() => onAnswer({ expense: x.id })}>
                {x.name}
              </button>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
}
