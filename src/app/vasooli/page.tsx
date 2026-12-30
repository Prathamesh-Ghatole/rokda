"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TopBar, useShell } from "@/components/shell/Shell";
import { eventOf, justMe, loadEvents, useEvents, whatsapp } from "@/components/shell/vasooli/events";
import { NewEvent } from "@/components/shell/vasooli/NewEvent";
import { Avatar } from "@/components/shell/vasooli/People";
import { inr, parts } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";
import { balances, dues, isSettled, rupees, YOU, type VasooliEvent } from "@/lib/vasooli";

const FACES = 5;
const DEBTS = 5;

/** Every shared event with the faces in it and one number: what comes back to you, or what you owe. */
export default function VasooliPage() {
  const { state } = useRokda();
  const { t } = useShell();
  const events = useEvents();
  const [failed, setFailed] = useState(false);
  const [making, setMaking] = useState(false);
  // Set when a ledger expense is on its way into one of these events.
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(location.search), []);

  const load = () => {
    setFailed(false);
    loadEvents(state.userEmail).catch(() => setFailed(true));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [state.userEmail]);

  const rows = (events ?? []).map((event) => ({ event, net: balances(event).find((b) => b.personId === YOU)!.netPaise, done: !justMe(event) && isSettled(event) }));
  const live = rows.filter((r) => !r.done), done = rows.filter((r) => r.done);
  // Everyone who owes you, and everyone you owe, largest first.
  const people = live
    .flatMap(({ event }) => dues(event).filter((d) => !d.paid && (d.from === YOU || d.to === YOU)).map((d) => ({ ...d, event, who: event.people.find((p) => p.id === (d.from === YOU ? d.to : d.from))! })))
    .sort((a, b) => b.paise - a.paise)
    .slice(0, DEBTS);
  const total = rows.reduce((n, r) => n + r.net, 0);

  return (
    <>
      <TopBar title={t.nav[2]} label={query ? t.vWhich : live.length ? (total > 0 ? t.vGet : total < 0 ? t.vOwe : t.vEven) : t.nav[2]} />
      {failed && !events ? (
        <div className="none">
          <p>{t.failed}</p>
          <button type="button" className="quiet-btn" onClick={load}>
            {t.resend}
          </button>
        </div>
      ) : (
        !events ? (
          <div className="ghosts" aria-busy="true" aria-label={t.nav[2]} role="status">
            <i /><i /><i /><i />
          </div>
        ) : (
          <>
            {!query && live.length > 0 && <p className="big num sum">{rupees(Math.abs(total))}</p>}
            {!query && people.length > 0 && (
              <ul className="debts">
                {people.map(({ event, who, from, paise }) => (
                  <li key={event.id + who.id}>
                    <Avatar people={event.people} id={who.id} />
                    <span className="tx">
                      <span className="cut">{who.name}</span>
                      <span className="q cut">{from === YOU ? t.vOwe : event.title}</span>
                    </span>
                    <b className={`num ${from === YOU ? "waste" : ""}`}>{rupees(paise)}</b>
                    {from === YOU ? (
                      <Link className="chip" href={`/vasooli/${event.id}`}>
                        {t.vSettle}
                      </Link>
                    ) : (
                      <button type="button" className="chip" onClick={() => whatsapp(t.vRemindText(who.name, rupees(paise), event.title))} aria-label={`${t.vRemind} ${who.name}`}>
                        {t.vRemind}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!events.length && <p className="none">{t.vNone}</p>}
            <div className="hd3 evs">
              {events.length > 0 && <h2>{t.vEvents}</h2>}
              <button type="button" className="btn" onClick={() => setMaking(true)} aria-haspopup="dialog">
                + {t.vNew}
              </button>
            </div>
            <ul className="events">
              {live.map((r) => (
                <Item key={r.event.id} {...r} query={query} spent={justMe(r.event) ? parts(state.transactions.filter((tx) => eventOf(tx, events)?.id === r.event.id)).all : undefined} />
              ))}
            </ul>
            {done.length > 0 && (
              <details className="old">
                <summary>{t.vSettled(done.length)}</summary>
                <ul className="events">
                  {done.map((r) => (
                    <Item key={r.event.id} {...r} query={query} />
                  ))}
                </ul>
              </details>
            )}
          </>
        )
      )}
      {making && <NewEvent query={query} onClose={() => setMaking(false)} />}
    </>
  );
}

function Item({ event, net, query, spent }: { event: VasooliEvent; net: number; query: string; spent?: number }) {
  const { t } = useShell();
  const { updateTransaction } = useRokda();
  const alone = spent !== undefined, tx = new URLSearchParams(query).get("split");
  return (
    <li>
      <Link href={alone ? `/bkl?event=${event.id}` : `/vasooli/${event.id}${query}`} replace={!!query} onClick={() => alone && tx && updateTransaction(tx, { eventId: event.id })}>
        <span className="tx">
          <span className="cut">{event.title}</span>
          <span className="stack">
            {event.people.slice(0, FACES).map((p) => (
              <Avatar key={p.id} people={event.people} id={p.id} small />
            ))}
            {event.people.length > FACES && <span className="q">+{event.people.length - FACES}</span>}
          </span>
        </span>
        <span className="net">
          {alone ? (
            <span className="num">{inr(spent)}</span>
          ) : net ? (
            <span className={`num ${net < 0 ? "waste" : ""}`} aria-label={`${net > 0 ? t.vGet : t.vOwe} ${rupees(Math.abs(net))}`}>
              {net > 0 ? "+" : "−"}
              {rupees(Math.abs(net))}
            </span>
          ) : (
            <span>{event.expenses.length ? t.vEven : ""}</span>
          )}
          <span className="q">{new Date(event.createdAt).toLocaleDateString(`${t.loc}-u-nu-latn`, { day: "numeric", month: "short" })}</span>
        </span>
      </Link>
    </li>
  );
}
