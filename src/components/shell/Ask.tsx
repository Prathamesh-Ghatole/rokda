"use client";

import { useState } from "react";
import { tagIndex } from "@/lib/copy";
import type { PrimaryTag } from "@/lib/expense";
import { isSample, isSpend } from "@/lib/ledger-sync";
import { guessTag, inr } from "@/lib/ledger-view";
import { useRokda, type RecentTransaction } from "@/lib/store";
import { Face, Icon, TagIcon } from "./art";
import { Amount } from "./Line";
import { useShell } from "./Shell";

const QUICK: PrimaryTag[] = ["Food & drinks", "Groceries", "Shopping"];

/** Bhai's one question about an entry he could not finish himself. */
export function Ask({ tx }: { tx: RecentTransaction }) {
  const { updateTransaction } = useRokda();
  const { t, say, kick } = useShell();
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState("");
  const [store, setStore] = useState("");
  const [bad, setBad] = useState(false);
  const needsAmount = !tx.amountInr;
  const spend = isSpend(tx);
  // An unknown UPI ID stands in for the shop's name until the user gives one.
  const newStore = !tx.storeName || tx.storeName === tx.upiId;

  const answer = (patch: Partial<RecentTransaction>) => {
    updateTransaction(tx.id, { ...patch, status: "confirmed", question: undefined });
    kick(0.4, -9);
    // "Other" still gets asked about next time, so only promise when the answer says what it is.
    const known = tx.upiId && !isSample(tx) && (patch.primaryTag ?? "Other") !== "Other";
    say(known ? t.rem : t.added, "happy", () => {
      const { label, amountInr, primaryTag, storeName, merchant, status, question } = tx;
      updateTransaction(tx.id, { label, amountInr, primaryTag, storeName, merchant, status, question });
      say(t.undone);
    });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    const shop = store.trim();
    if (!needsAmount) {
      if (v || shop) answer({ label: v || shop, primaryTag: guessTag(`${v} ${shop}`), ...(shop && { storeName: shop, merchant: shop }) });
      return;
    }
    const n = Math.round(Number(v.replace(/[₹,\s]/g, "")) * 100) / 100;
    if (n > 0 && n <= 1e7) answer({ amountInr: n });
    else setBad(true);
  };
  const question = needsAmount ? t.howmuch : t.q;

  return (
    <li className="ask" data-id={tx.id}>
      <div className="ask-head">
        <span className="who"><Face /></span>
        <div className="tx">
          <p>{question}</p>
          <p className="q cut">{needsAmount ? tx.label : tx.storeName || tx.upiId || tx.label}</p>
        </div>
        {!needsAmount && (spend ? <Amount value={tx.amountInr} cut="none" /> : <span className="num in">+{inr(tx.amountInr)}</span>)}
      </div>
      {needsAmount || typing ? (
        <form className="tell" onSubmit={submit} noValidate>
          <input
            type="text"
            value={value}
            onChange={(e) => (setValue(e.target.value), setBad(false))}
            aria-label={question}
            aria-invalid={bad}
            placeholder={needsAmount ? "₹" : t.ph}
            inputMode={needsAmount ? "decimal" : "text"}
            maxLength={needsAmount ? 10 : 60}
            autoComplete="off"
            autoFocus={typing}
          />
          {!needsAmount && newStore && <input type="text" value={store} onChange={(e) => setStore(e.target.value)} aria-label={t.store} placeholder={t.store} maxLength={60} autoComplete="off" />}
          <button className="btn">{t.ok}</button>
        </form>
      ) : (
        <div className="g4">
          {QUICK.map((k) => (
            <button key={k} type="button" className="tg" onClick={() => answer({ primaryTag: k })}>
              <TagIcon tag={k} />
              {t.tags[tagIndex(k)].split(" & ")[0]}
            </button>
          ))}
          <button type="button" className="tg" onClick={() => setTyping(true)}>
            <Icon name="pen" />
            {t.other}
          </button>
        </div>
      )}
      {bad && <p className="err" role="alert">{t.needAmt}</p>}
    </li>
  );
}
