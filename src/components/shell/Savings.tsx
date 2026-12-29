"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { inr } from "@/lib/ledger-view";
import { buyCheck, daysSooner, monthPot, savedIn, weekPot } from "@/lib/plan";
import { play } from "@/lib/sounds";
import { useRokda } from "@/lib/store";
import { Cross } from "./art";
import { BigLine } from "./Line";
import { Chains, Gullak } from "./Money";
import { Said, useShell } from "./Shell";
import { CloseButton, Sheet, sheetGone } from "./Sheets";

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 7);

/** What not buying something saves. Money that was not there to spend cannot be saved either, so that puts nothing in the jar. */
export function useSkip() {
  const { state, save } = useRokda();
  const { t, say } = useShell();
  return (amount: number) => {
    const days = daysSooner(amount, state.goalAmountInr, state.jar);
    const real = amount > 0 && amount <= weekPot(state.transactions, state.weeklyBudgetInr, state.jar).left;
    return {
      real,
      ifSkip: real && state.goalName && days ? t.ifSkip(state.goalName, days) : "",
      skip: () => (play("coin"), real ? say([t.kept(inr(amount)), state.goalName && days ? t.closer(state.goalName, days) : ""].filter(Boolean).join(" "), "happy", save({ inr: amount, why: "skip" })) : say(t.bravo, "happy")),
    };
  };
}

/** The savings jar opened up: put money in, or take a wrong entry out. */
export function JarSheet({ onClose }: { onClose: () => void }) {
  const { state, save, unsave } = useRokda();
  const { t, say, saying } = useShell();
  const status = useRef<HTMLDivElement>(null);
  const tookAt = useRef(0);
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [all, setAll] = useState(false);
  const saved = savedIn(state.jar), target = state.goalAmountInr;
  const date = (at: string) => new Date(at).toLocaleDateString(`${t.loc}-u-nu-latn`, { day: "numeric", month: "short" });
  return (
    <Sheet label={state.goalName || t.savings} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2">
            {/* What was just done, and its undo: Bhai's own line is behind this sheet. */}
            <div ref={status} className="hd2 tx" role="status" tabIndex={-1}>
              {saying ? <Said saying={saying} /> : <h2 className="cut">{state.goalName || t.savings}</h2>}
            </div>
            <CloseButton onClick={close} />
          </div>
          <div className="jar">
            <Gullak share={target ? saved / target : 0.5} beat={state.jar.length} />
            <p>
              <span className="num">{inr(saved)}</span>
              {target > 0 && <span className="q">{t.of(inr(target))}</span>}
            </p>
          </div>
          <form
            className="hd2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!Number(draft)) return;
              play("coin");
              const undo = save({ inr: Number(draft), why: "own" });
              setDraft("");
              say(t.kept(inr(Number(draft))), "happy", () => {
                undo();
                say(t.undone);
              });
            }}
          >
            <input type="text" inputMode="numeric" value={draft} onChange={(e) => setDraft(digits(e.target.value))} aria-label={t.addMoney} placeholder={`₹ ${t.addMoney}`} />
            <button className="btn" disabled={!Number(draft)}>
              {t.add}
            </button>
          </form>
          {state.jar.length > 0 && (
            <ul className="puts">
              {state.jar.slice(0, all ? undefined : 4).map((e) => (
                <li key={e.at}>
                  <span className="tx">
                    {t.why[e.why]}
                    <span className="q">{date(e.at)}</span>
                  </span>
                  <span className="in num">{inr(e.inr)}</span>
                  <button type="button" className="sq" onClick={(tap) => {
                      if (tap.timeStamp - tookAt.current < 600) return; // a double tap lands on the next row
                      tookAt.current = tap.timeStamp;
                      const undo = unsave(e.at);
                      say(t.deleted, "cool", () => {
                        undo();
                        say(t.undone);
                        status.current?.focus();
                      });
                      status.current?.focus(); // this row, and its button, are gone now
                    }}
                    aria-label={`${t.takeOut}: ${t.why[e.why]}, ${inr(e.inr)}`}>
                    <Cross />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="two-up">
            {!all && state.jar.length > 4 && (
              <button type="button" className="btn soft" onClick={() => setAll(true)}>
                {t.clear}
              </button>
            )}
            <button
              type="button"
              className="btn soft"
              onClick={async () => {
                close();
                await sheetGone();
                router.push("/plan?edit=goal");
              }}
            >
              {t.newGoal}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** "Should I buy it?": type a price and see what it does to the week, before paying. */
export function BuySheet({ onClose }: { onClose: () => void }) {
  const { state, addExpenses, deleteTransaction } = useRokda();
  const { t, say } = useShell();
  const skipping = useSkip();
  const [draft, setDraft] = useState("");
  const amount = Number(draft);
  const week = weekPot(state.transactions, state.weeklyBudgetInr, state.jar), month = monthPot(state.transactions, state.monthlyBudgetInr, state.jar);
  const { ifSkip, skip } = skipping(amount);
  const typed = amount ? amount.toLocaleString("en-IN") : "";
  const commas = typed.match(/,/g)?.length ?? 0;
  const check = buyCheck(amount, week, month);
  const after = (p: typeof week) => ({ ...p, spent: p.spent + amount, left: p.left - amount, gone: Math.min(1, (p.spent + p.saved + amount) / p.budget) });
  const verdict = !amount ? t.buyAsk : check.answer === "yes" ? t.buyYes : check.answer === "tight" ? t.buyTight : t.buyNo;
  return (
    <Sheet label={t.buy} onClose={onClose}>
      {(close) => (
        <div className="ed buy">
          <div className="hd2">
            <h2>{t.buy}</h2>
            <CloseButton onClick={close} />
          </div>
          <Chains week={after(week)} month={after(month)} loc={t.loc} label={amount ? `${verdict} ${t.perDay(inr(check.perDay))}` : t.left(inr(week.left))}>
            <label className={`big num ${amount && check.answer === "no" ? "waste" : ""}`} style={typed.length > 5 ? { fontSize: 40 } : undefined}>
              <span aria-hidden="true">₹</span>
              <input data-first="" type="text" inputMode="numeric" value={typed} onChange={(e) => setDraft(digits(e.target.value))} placeholder="0" aria-label={t.amount} style={{ width: `${Math.max(1, typed.length - commas) * 0.56 + commas * 0.26 + 0.1}em` }} />
              <BigLine cut={amount && check.answer === "no" ? "barbaad" : "vasool"} />
            </label>
          </Chains>
          <div className="verdict" aria-live="polite">
            <p>{verdict}</p>
            {amount > 0 && check.answer !== "no" && <p className="q">{check.answer === "tight" ? t.becomes(inr(week.perDay), inr(check.perDay)) : t.rest7(inr(check.perDay))}</p>}
            {amount > 0 && check.answer === "no" && <p className="q">{t.tooMuch(inr(amount - Math.max(0, Math.min(week.left, month.left))))}</p>}
            {ifSkip && <p className="q">{ifSkip}</p>}
          </div>
          {/* The dark button is the one Bhai would press. */}
          <div className="two-up">
            <button
              type="button"
              className={check.answer === "yes" ? "btn soft" : "btn"}
              disabled={!amount}
              onClick={() => {
                skip();
                close();
              }}
            >
              {t.skipNone}
            </button>
            <button
              type="button"
              className={check.answer === "yes" ? "btn" : "btn soft"}
              disabled={!amount}
              onClick={() => {
                play("added");
                // Logged at once, with the question of what it was still open.
                const [tx] = addExpenses([{ item: t.purchase, amountInr: amount, primaryTag: "Other", secondaryTags: [], status: "needs_review", question: t.q }], "manual");
                say(t.added, "peer", () => {
                  deleteTransaction(tx.id);
                  say(t.undone);
                });
                close();
              }}
            >
              {t.bought}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
