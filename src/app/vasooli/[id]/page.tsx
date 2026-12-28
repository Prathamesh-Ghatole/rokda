"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Icon } from "@/components/shell/art";
import { TopBar, useShell, useTakeOver } from "@/components/shell/Shell";
import { sheetGone } from "@/components/shell/Sheets";
import { AddSheet, LedgerSheet, type Scanned } from "@/components/shell/vasooli/AddSheet";
import { ApiError, createEvent, loadEvents, removeEvent, saveEvent, understand, useEvents } from "@/components/shell/vasooli/events";
import { ExpenseEditor } from "@/components/shell/vasooli/ExpenseEditor";
import { Avatar, useName } from "@/components/shell/vasooli/People";
import { PeopleSheet } from "@/components/shell/vasooli/PeopleSheet";
import { Question } from "@/components/shell/vasooli/Question";
import { SettleSheet } from "@/components/shell/vasooli/SettleSheet";
import { useRokda } from "@/lib/store";
import { balances, fromLedger, newId, rupees, sameName, settle, validPaise, YOU, type VasooliEvent, type VasooliExpense } from "@/lib/vasooli";
import { answerQuestion, type VasooliAnswer, type VasooliQuestion } from "@/lib/vasooli-extract";

/** What Rokda understood, before it is saved. */
interface Draft {
  event: VasooliEvent;
  questions: VasooliQuestion[];
  /** Lines of a scanned bill, while they can still be split separately. */
  bill?: { id: string; items: { name: string; paise: number }[] };
}
type Open = { sheet: "add" | "ledger" | "people" | "settle" } | { sheet: "expense"; expense?: VasooliExpense };

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state } = useRokda();
  const { t, say, kick } = useShell();
  const events = useEvents();
  const event = events?.find((e) => e.id === id);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setFailed(false);
    loadEvents(state.userEmail).catch(() => setFailed(true));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void (events || load()), []);

  // "Dosto mein baato" on a ledger expense lands here, ready to split.
  const ready = !!event;
  useEffect(() => {
    const from = ready && new URLSearchParams(location.search).get("split");
    if (!from) return;
    history.replaceState(history.state, "", location.pathname);
    const [tx] = fromLedger(state.transactions.filter((x) => x.id === from), new Date(0), new Date(8.64e15));
    if (tx) setOpen({ sheet: "expense", expense: event!.expenses.find((e) => e.id === tx.id) ?? tx });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const now = draft?.event ?? event;
  const excuse = (e: unknown) => say(e instanceof ApiError ? t.failed : t.offline, "peer");

  /** Saves with an undo, or changes the draft while one is open. */
  const apply = (next: VasooliEvent, line: string = t.saved) => {
    if (draft) return setDraft({ ...draft, event: next, bill: undefined });
    const before = event!;
    kick(0.25, -10);
    say(line, "happy", () => {
      saveEvent(before).then(() => say(t.undone), excuse);
    });
    saveEvent(next).catch(excuse);
  };

  /** Throws on failure, so the mic can offer to send the recording again. */
  const listen = async (text: string, base: VasooliEvent, waiting: VasooliQuestion[] = []) => {
    const result = await understand(text, base, state.appLang);
    const asks = result.questions.filter((q) => q.code !== "nothing");
    const changed = differs(result.event, event!);
    if (!asks.length && JSON.stringify(result.event.expenses) === JSON.stringify(base.expenses)) {
      say(result.questions[0]?.text ?? t.nohear, "peer");
      if (!changed && !waiting.length) return;
    }
    setDraft({ event: result.event, questions: [...asks, ...waiting] });
    window.scrollTo(0, 0);
  };
  const [question, ...waiting] = draft?.questions ?? [];

  /** Taps are applied as they are. Only words that need reading go back to the model. */
  const answer = async (a: VasooliAnswer) => {
    const done = answerQuestion(question, a, now!, state.appLang);
    if (done) return setDraft({ event: done.event, questions: [...done.questions, ...waiting] });
    await reread(`${question.said}. ${inWords(question, a, now!)}`);
  };
  const reread = async (text: string, base = now!, rest = waiting) => {
    setBusy(true);
    try {
      await listen(text, base, rest);
    } catch (e) {
      excuse(e);
    }
    setBusy(false);
  };
  /** Settles everything said about an unknown name: as a new person, or as someone here whose name was misheard. */
  const settleName = (name: string, id?: string) => {
    const mine = (q: VasooliQuestion) => q.code === "unknown_person" && sameName(q.person ?? "", name);
    const about = draft!.questions.filter(mine);
    const rest = draft!.questions.filter((q) => !mine(q));
    const person = id ?? newId("p");
    const base = id ? now! : { ...now!, people: [...now!.people, { id: person, name }] };
    const done = about.reduce<{ event: VasooliEvent; questions: VasooliQuestion[] } | null>((sofar, q) => {
      const next = sofar && answerQuestion(q, { person }, sofar.event, state.appLang);
      return next && { event: next.event, questions: [...sofar.questions, ...next.questions] };
    }, { event: base, questions: [] });
    if (done) return setDraft({ event: done.event, questions: [...done.questions, ...rest] });
    const said = [...new Set(about.map((q) => q.said))].join(". ");
    setDraft({ ...draft!, event: base });
    // The name can be in another script than the words, so then it is explained instead.
    const real = id && now!.people.find((p) => p.id === id)!.name;
    return reread(!real ? said : said.includes(name) ? said.replaceAll(name, real) : `${said}. By ${name} I mean ${real}`, base, rest);
  };

  useTakeOver({
    prompt: t.vMic,
    write: () => setOpen({ sheet: "add" }),
    hear: async (text) => {
      if (!now) return;
      await (question ? listen(`${question.said}. ${text}`, now, waiting) : listen(text, now));
    },
  });

  if (!now || !event) {
    return (
      <>
        <TopBar title={t.nav[2]} back="/vasooli" />
        {(failed || events) && (
          <div className="none">
            <p>{failed ? t.failed : t.vGone}</p>
            {failed && (
              <button type="button" className="quiet-btn" onClick={load}>
                {t.resend}
              </button>
            )}
          </div>
        )}
      </>
    );
  }

  const rows = balances(event);
  const net = rows.find((b) => b.personId === YOU)!.netPaise;
  const moves = settle(rows);
  const put = (x: VasooliExpense) => ({
    ...now,
    expenses: now.expenses.some((e) => e.id === x.id) ? now.expenses.map((e) => (e.id === x.id ? x : e)) : [...now.expenses, x],
  });
  const scanned = ({ title, items, totalPaise }: Scanned) => {
    const bill = { id: newId("e"), name: title, amountPaise: totalPaise, paidBy: YOU, split: { type: "equal" as const } };
    const apart = items.length > 1 && items.every((i) => validPaise(i.paise)) && items.reduce((n, i) => n + i.paise, 0) === totalPaise;
    setDraft({ event: put(bill), questions: draft?.questions ?? [], bill: apart ? { id: bill.id, items } : undefined });
    window.scrollTo(0, 0);
  };
  const saveDraft = async () => {
    setBusy(true);
    try {
      const before = event;
      await saveEvent(draft!.event);
      setDraft(null);
      kick(0.25, -10);
      say(draft!.event.expenses.length > before.expenses.length ? t.added : t.saved, "happy", () => {
        saveEvent(before).then(() => say(t.undone), excuse);
      });
    } catch (e) {
      excuse(e);
    }
    setBusy(false);
  };
  const erase = () => {
    const { title, people, expenses } = event;
    Promise.all([removeEvent(id), sheetGone()]).then(() => {
      router.replace("/vasooli");
      // After the screen change, which clears whatever Bhai was saying.
      window.setTimeout(() => say(t.deleted, "cool", () => void createEvent({ title, people, expenses }).then(() => say(t.undone), excuse)), 400);
    }, excuse);
  };

  const was = new Map(event.expenses.map((e) => [e.id, JSON.stringify(e)]));
  const fresh = draft?.event.expenses.filter((e) => was.get(e.id) !== JSON.stringify(e)) ?? [];
  const gone = draft ? event.expenses.filter((e) => !draft.event.expenses.some((x) => x.id === e.id)) : [];

  return (
    <>
      <TopBar title={event.title} back="/vasooli">
        <button type="button" className="sq" onClick={() => setOpen({ sheet: "people" })} aria-label={t.vPeople} aria-haspopup="dialog" disabled={!!draft}>
          <Icon name="people" />
        </button>
      </TopBar>

      {draft ? (
        <section className="check" aria-label={t.vRight} aria-busy={busy}>
          {question ? (
            <Question key={question.code + question.said + draft.questions.length} question={question} event={now} busy={busy} onAnswer={(a) => void answer(a)} onName={(n, id) => void settleName(n, id)} />
          ) : (
            <h2 className="hero small">{t.vRight}</h2>
          )}
          <ul className="exps" hidden={!fresh.length && !gone.length}>
            {fresh.map((x) => (
              <Row key={x.id} x={x} event={now} onOpen={() => setOpen({ sheet: "expense", expense: x })} />
            ))}
            {gone.map((x) => (
              <Row key={x.id} x={x} event={event} gone />
            ))}
          </ul>
          {draft.bill && (
            <button
              type="button"
              className="quiet-btn"
              onClick={() => {
                const whole = now.expenses.find((e) => e.id === draft.bill!.id)!;
                const parts = draft.bill!.items.map((i) => ({ ...whole, id: newId("e"), name: i.name, amountPaise: i.paise }));
                setDraft({ ...draft, bill: undefined, event: { ...now, expenses: now.expenses.flatMap((e) => (e === whole ? parts : [e])) } });
              }}
            >
              {t.vItems(draft.bill.items.length)}
            </button>
          )}
          <div className="act two-up">
            {/* During a question this skips only that question. Saving waits, so an unanswered expense is never lost unnoticed. */}
            <button type="button" className="btn soft" onClick={() => setDraft(question && (waiting.length || differs(draft.event, event)) ? { ...draft, questions: waiting } : null)} disabled={busy}>
              {t.vNo}
            </button>
            {!question && differs(draft.event, event) && (
              <button type="button" className="btn" onClick={() => void saveDraft()} disabled={busy}>
                {t.ok}
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {event.expenses.length ? (
            <div className="sum">
              <p className="q">{net > 0 ? t.vGet : net < 0 ? t.vOwe : t.vEven}</p>
              <p className="big num">{rupees(Math.abs(net))}</p>
            </div>
          ) : (
            <p className="hero small">{t.vMic}</p>
          )}
          <Faces event={event} />
          {moves.length > 0 && (
            <div className="act">
              <button type="button" className="btn" onClick={() => setOpen({ sheet: "settle" })}>
                {t.vSettle}
              </button>
            </div>
          )}
          <ul className="exps">
            {[...event.expenses].reverse().map((x) => (
              <Row key={x.id} x={x} event={event} onOpen={() => setOpen({ sheet: "expense", expense: x })} />
            ))}
          </ul>
        </>
      )}

      {open?.sheet === "add" && <AddSheet onClose={() => setOpen(null)} onType={() => void sheetGone().then(() => setOpen({ sheet: "expense" }))} onLedger={() => void sheetGone().then(() => setOpen({ sheet: "ledger" }))} onScan={scanned} />}
      {open?.sheet === "ledger" && <LedgerSheet event={now} onClose={() => setOpen(null)} onAdd={(list) => apply({ ...now, expenses: [...now.expenses, ...list] }, t.added)} />}
      {open?.sheet === "people" && <PeopleSheet event={event} onClose={() => setOpen(null)} onSave={(next) => apply(next)} onDelete={erase} />}
      {open?.sheet === "settle" && <SettleSheet event={event} onClose={() => setOpen(null)} />}
      {open?.sheet === "expense" && (
        <ExpenseEditor
          event={now}
          expense={open.expense}
          onClose={() => setOpen(null)}
          onSave={(x) => apply(put(x), now.expenses.some((e) => e.id === x.id) ? t.saved : t.added)}
          onDelete={(x) => apply({ ...now, expenses: now.expenses.filter((e) => e.id !== x.id) }, t.deleted)}
        />
      )}
    </>
  );
}

/** A tapped answer in plain words, for the rare case the model has to read it. */
function inWords(q: VasooliQuestion, a: VasooliAnswer, event: VasooliEvent) {
  const what = q.expense || "It";
  const called = (id: string) => (id === YOU ? "me" : event.people.find((p) => p.id === id)!.name);
  if ("amount" in a) return `${what} cost ${a.amount} rupees`;
  if ("payer" in a) return a.payer === YOU ? `I paid for ${what}` : `${called(a.payer)} paid for ${what}`;
  if ("sharers" in a) return a.sharers === "everyone" ? `Split ${what} equally among everyone` : `Split ${what} only among ${a.sharers.map(called).join(", ")}`;
  if ("expense" in a) return `I mean ${event.expenses.find((e) => e.id === a.expense)!.name}`;
  return `I mean ${called(a.person)}`;
}

const differs = (a: VasooliEvent, b: VasooliEvent) => JSON.stringify([a.people, a.expenses]) !== JSON.stringify([b.people, b.expenses]);

/** Everyone in the event with what they get back (+) or owe (−). */
function Faces({ event }: { event: VasooliEvent }) {
  const name = useName(event);
  return (
    <ul className="faces">
      {balances(event).map((b) => (
        <li key={b.personId}>
          <Avatar people={event.people} id={b.personId} />
          <span className="cut">{name(b.personId)}</span>
          {/* Whole rupees here; the settle-up bill has the exact amounts. */}
          <span className="q num">{b.netPaise ? `${b.netPaise > 0 ? "+" : "−"}${rupees(Math.round(Math.abs(b.netPaise) / 100) * 100)}` : "₹0"}</span>
        </li>
      ))}
    </ul>
  );
}

/** Who paid, for what, and the faces who share it when that is not everyone. */
function Row({ x, event, gone, onOpen }: { x: VasooliExpense; event: VasooliEvent; gone?: boolean; onOpen?: () => void }) {
  const { t } = useShell();
  const name = useName(event);
  const { split } = x;
  const ids = split.type === "equal" ? [] : split.type === "some" ? split.personIds : split.shares.map((s) => s.personId);
  const inside = (
    <>
      <Avatar people={event.people} id={x.paidBy} />
      <span className="tx">
        <span className="cut">{x.name}</span>
        {ids.length > 0 ? (
          <span className="stack">
            {ids.slice(0, 6).map((p) => (
              <Avatar key={p} people={event.people} id={p} small />
            ))}
            {ids.length > 6 && <span className="q">+{ids.length - 6}</span>}
          </span>
        ) : (
          <span className="q">{t.vAll}</span>
        )}
        <span className="sr">
          {t.vPaid} {name(x.paidBy)}. {ids.map(name).join(", ")}
        </span>
      </span>
      <span className="num">{rupees(x.amountPaise)}</span>
    </>
  );
  return <li>{gone ? <del>{inside}</del> : <button type="button" onClick={onOpen}>{inside}</button>}</li>;
}
