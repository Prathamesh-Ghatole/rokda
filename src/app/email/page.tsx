"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Ask } from "@/components/shell/Ask";
import { Icon, TagIcon } from "@/components/shell/art";
import { Amount } from "@/components/shell/Line";
import { Said, TopBar, useShell, type Mood } from "@/components/shell/Shell";
import { Stand } from "@/components/shell/Stand";
import type { Copy } from "@/lib/copy";
import type { Expense } from "@/lib/expense";
import { isSpend } from "@/lib/ledger-sync";
import { inr } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";

type Message = { key: string; from: string; text: string; sample: boolean };
type Result = { id: string } | { said: string };

/** Made-up messages in the wording Indian banks use. They go through the same reader as real email. */
const samples = (): Message[] => {
  const day = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }).replaceAll("/", "-");
  return [
    { key: "upi", from: "HDFC Bank", text: `Rs.125.00 debited from A/c XX4821 to 3946579679@gpay on ${day}. UPI Ref 636219481201.` },
    { key: "card", from: "ICICI Bank", text: `Rs.389.00 spent on Credit Card XX9012 at Swiggy on ${day}.` },
    { key: "otp", from: "Amazon Pay", text: "492811 is your OTP for a payment of Rs.1,500 at Amazon. Do not share it with anyone." },
    { key: "promo", from: "Zomato", text: "Flat 60% off on dinner! Order now with coupon EAT60 and save up to Rs.120." },
    { key: "refund", from: "Axis Bank", text: "Rs.149.00 refunded to your card XX3310 for your order at Zomato." },
  ].map((m) => ({ ...m, sample: true }));
};
const refusal = (reason: string, t: Copy) =>
  reason === "otp" ? t.gotOtp : reason === "promo" ? t.gotPromo : reason === "failed" ? t.gotFailed : reason === "requested" ? t.gotLater : t.gotNone;

/** Hand Bhai a message and watch it become a ledger entry, or get turned away. */
export default function EmailPage() {
  const { state, refreshExpenses, deleteTransaction } = useRokda();
  const { t, saying, say, gmail } = useShell();
  const [mails, setMails] = useState(samples);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState("");
  const [talk, setTalk] = useState<{ text: string; mood: Mood } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const pasted = useRef(0);
  // The next message interrupts whatever Bhai was still saying about the last one.
  const [cutOff, setCutOff] = useState<typeof saying>(null);
  useEffect(() => {
    if (saying) setTalk(null);
  }, [saying]);

  // Once he knows whose UPI ID it is, a second payment there shows that he remembers.
  const first = results.upi;
  const learned = first && "id" in first && state.transactions.some((tx) => tx.id === first.id && tx.status === "confirmed");
  useEffect(() => {
    if (!learned) return;
    setMails((all) => {
      const i = all.findIndex((m) => m.key === "upi");
      return all.some((m) => m.key === "upi2") ? all : all.slice(0, i + 1).concat({ ...all[i], key: "upi2", text: all[i].text.replace("125.00", "60.00").replace("9481201", "9517734") }, all.slice(i + 1));
    });
  }, [learned]);

  const give = async (m: Message) => {
    if (busy) return;
    setBusy(m.key);
    setCutOff(saying);
    const settle = (result: Result | null, text: string, mood: Mood) => {
      if (result) setResults((r) => ({ ...r, [m.key]: result }));
      setTalk({ text, mood });
    };
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "email", messages: [{ id: `try_${crypto.randomUUID()}`, sender: m.from, text: m.text, receivedAt: new Date().toISOString() }] }),
      });
      if (!res.ok) return settle(null, res.status === 401 ? t.signin : t.failed, "peer");
      const data = (await res.json()) as { expenses: Expense[]; mergedCount: number; ignored: { reason: string }[] };
      gmail.tried();
      const e = data.expenses[0];
      if (e) {
        await refreshExpenses();
        const text = e.kind === "refund" ? t.gotRefund : e.kind === "income" ? t.gotIncome : e.status === "needs_review" ? t.gotAsk(inr(e.amountInr)) : t.gotIt(inr(e.amountInr));
        navigator.vibrate?.(12);
        setResults((r) => ({ ...r, [m.key]: { id: e.id } }));
        // The entry is real, even from a sample, so it can be taken back.
        say(text, e.status === "needs_review" ? "peer" : "happy", () => {
          deleteTransaction(e.id);
          say(t.undone);
        });
        return;
      }
      const said = data.mergedCount ? t.gotTwice : refusal(data.ignored[0]?.reason ?? "", t);
      settle({ said }, said, "cool");
    } catch {
      settle(null, t.offline, "peer");
    } finally {
      setBusy("");
    }
  };

  const now = saying === cutOff ? null : saying;
  const line = busy ? t.work : (now?.text ?? talk?.text ?? t.tapMail);
  const mood = busy ? "think" : (now?.mood ?? talk?.mood ?? "cool");
  return (
    <div className="mails">
      <TopBar title={t.mailTry} back="/bkl" />
      <div className="line" aria-live="polite">
        <div className="hd2">{now && !busy ? <Said saying={now} /> : line}</div>
      </div>
      <Stand mood={mood} scale={0.56} beat={line}>
        <ul className="pile">
          {mails.map((m) => (
            <Mail key={m.key} mail={m} result={results[m.key]} busy={busy === m.key} onGive={() => give(m)} />
          ))}
          <li className="card">
            {draft === null ? (
              <button type="button" onClick={() => setDraft("")}>
                <Icon name="pen" />
                {t.own}
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = draft.trim();
                  if (!text || busy) return;
                  const mine = { key: `own${pasted.current++}`, from: "", text, sample: false };
                  setMails((all) => [mine, ...all]);
                  setDraft(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  void give(mine);
                }}
              >
                <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={t.own} placeholder={t.ownPh} maxLength={2000} />
                <button className="btn">{t.read}</button>
              </form>
            )}
          </li>
        </ul>
        {Object.values(results).some((r) => "id" in r) && (
          <Link href="/bkl" className="btn">
            {t.openBook}
          </Link>
        )}
      </Stand>
    </div>
  );
}

function Mail({ mail, result, busy, onGive }: { mail: Message; result?: Result; busy: boolean; onGive: () => void }) {
  const { state } = useRokda();
  const { t } = useShell();
  const tx = result && "id" in result ? state.transactions.find((x) => x.id === result.id) : undefined;
  if (tx?.status === "needs_review")
    return (
      <div className="card" role="listitem">
        <ul>
          <Ask tx={tx} />
        </ul>
      </div>
    );
  if (tx)
    return (
      <li className="card">
        <div className="got">
          <TagIcon tag={tx.primaryTag} />
          <div className="tx">
            <p className="cut">{tx.label}</p>
            {isSpend(tx) ? tx.storeName && tx.storeName !== tx.label && <p className="q cut">{tx.storeName}</p> : <p className="q">{tx.kind === "refund" ? t.refund : t.income}</p>}
          </div>
          {isSpend(tx) ? <Amount value={tx.amountInr} cut={tx.mark ?? "none"} /> : <span className="num in">+{inr(tx.amountInr)}</span>}
        </div>
      </li>
    );
  if (result && "said" in result)
    return (
      <li className="card">
        <div className="no">
          <p className="txt">{mail.text}</p>
          <p>{result.said}</p>
        </div>
      </li>
    );
  return (
    <li className="card" data-busy={busy || undefined}>
      <button type="button" onClick={onGive} disabled={busy}>
        <Icon name="mail" />
        <span className="tx">
          {mail.sample && (
            <span className="q">
              <span>{mail.from}</span>
              <span>{t.sample}</span>
            </span>
          )}
          <span className="txt" lang="en">
            {mail.text}
          </span>
        </span>
      </button>
    </li>
  );
}
