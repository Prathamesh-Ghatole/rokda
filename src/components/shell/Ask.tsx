"use client";

import { useState } from "react";
import { tagIndex } from "@/lib/copy";
import type { ExpenseDraft, PrimaryTag } from "@/lib/expense";
import { isSample, isSpend } from "@/lib/ledger-sync";
import { guessTag, inr } from "@/lib/ledger-view";
import { play } from "@/lib/sounds";
import { useRokda, type RecentTransaction } from "@/lib/store";
import { Face, Icon, TagIcon } from "./art";
import { Amount } from "./Line";
import { useShell } from "./Shell";

const QUICK: PrimaryTag[] = ["Food & drinks", "Groceries"];

/** Bhai's one question about an entry he could not finish himself. */
export function Ask({ tx }: { tx: RecentTransaction }) {
  const { updateTransaction, deleteTransaction, restoreTransaction } = useRokda();
  const { t, say, kick, listen } = useShell();
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState("");
  const [bad, setBad] = useState(false);
  const needsAmount = !tx.amountInr;
  const spend = isSpend(tx);

  const answer = (patch: Partial<RecentTransaction>) => {
    updateTransaction(tx.id, { ...patch, status: "confirmed", question: undefined });
    kick(0.4, -9);
    play("added");
    // "Other" still gets asked about next time, so only promise when the answer says what it is.
    const known = tx.upiId && (patch.primaryTag ?? "Other") !== "Other";
    if (known && isSample(tx)) void fetch("/api/stores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ upiId: tx.upiId, name: patch.storeName, primaryTag: patch.primaryTag }) }).catch(() => {});
    say(known ? t.rem(patch.storeName) : t.added, "happy", () => {
      const { label, amountInr, primaryTag, storeName, merchant, status, question } = tx;
      updateTransaction(tx.id, { label, amountInr, primaryTag, storeName, merchant, status, question });
      say(t.undone);
    });
  };
  /** "White monster from ramesh kirana store" becomes an item, a shop and a tag. */
  const understand = async (text: string) => {
    const res = await fetch("/api/expenses/understand", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, amountInr: tx.amountInr }) });
    if (!res.ok) throw new Error(`understand ${res.status}`);
    const { item, storeName, primaryTag } = (await res.json()) as Partial<ExpenseDraft>;
    answer({ label: item || storeName || text, primaryTag: primaryTag ?? guessTag(text), ...(storeName && { storeName, merchant: storeName }) });
  };
  const speak = () => listen({ prompt: t.q, write: () => setTyping(true), hear: understand });
  const remove = () => {
    deleteTransaction(tx.id);
    say(t.deleted, "cool", () => {
      restoreTransaction(tx);
      say(t.undone);
    });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (!needsAmount) {
      if (!v || busy) return;
      setBusy(true);
      // Without a network the words are still worth keeping as they are.
      await understand(v).catch(() => answer({ label: v, primaryTag: guessTag(v) }));
      return setBusy(false);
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
            maxLength={needsAmount ? 10 : 160}
            autoComplete="off"
            autoFocus={typing}
          />
          <button className="btn" disabled={busy}>{busy ? "…" : t.ok}</button>
          <button type="button" className="sq" onClick={remove} aria-label={t.del}>
            <Icon name="bin" />
          </button>
        </form>
      ) : (
        <div className="g4">
          {QUICK.map((k) => (
            <button key={k} type="button" className="tg" onClick={() => answer({ primaryTag: k, ...((tx.label === tx.upiId || tx.label === t.purchase) && { label: t.tags[tagIndex(k)] }) })}>
              <TagIcon tag={k} />
              {t.tags[tagIndex(k)].split(" & ")[0]}
            </button>
          ))}
          <button type="button" className="tg" onClick={speak}>
            <Icon name="mic" />
            {t.bolo}
          </button>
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
