"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TopBar, useShell } from "@/components/shell/Shell";
import { loadEvents, useEvents } from "@/components/shell/vasooli/events";
import { NewEvent } from "@/components/shell/vasooli/NewEvent";
import { Avatar } from "@/components/shell/vasooli/People";
import { shareInvite } from "@/lib/invite";
import { useRokda } from "@/lib/store";
import { balances, rupees, YOU } from "@/lib/vasooli";

const FACES = 5;

/** Every shared event with the faces in it and one number: what comes back to you, or what you owe. */
export default function VasooliPage() {
  const { state } = useRokda();
  const { t, say } = useShell();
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

  const invite = async () => {
    const result = await shareInvite(state.userHandle);
    if (result) say(result === "copied" ? t.copied : result, "happy");
  };

  const rows = (events ?? []).map((event) => ({ event, net: balances(event).find((b) => b.personId === YOU)!.netPaise }));
  const total = rows.reduce((n, r) => n + r.net, 0);

  return (
    <>
      <TopBar title={t.nav[2]} label={query ? t.vWhich : events?.length ? (total > 0 ? t.vGet : total < 0 ? t.vOwe : t.vEven) : t.nav[2]} />
      {failed && !events ? (
        <div className="none">
          <p>{t.failed}</p>
          <button type="button" className="quiet-btn" onClick={load}>
            {t.resend}
          </button>
        </div>
      ) : (
        events && (
          <>
            {events.length ? (
              <>
                {!query && <p className="big num sum">{rupees(Math.abs(total))}</p>}
                <ul className="events">
                  {rows.map(({ event, net }) => (
                    <li key={event.id}>
                      <Link href={`/vasooli/${event.id}${query}`} replace={!!query}>
                        <span className="tx">
                          <span className="cut">{event.title}</span>
                          <span className="stack">
                            {event.people.slice(0, FACES).map((p) => (
                              <Avatar key={p.id} people={event.people} id={p.id} small />
                            ))}
                            {event.people.length > FACES && <span className="q">+{event.people.length - FACES}</span>}
                          </span>
                        </span>
                        <Net paise={net} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="none">{t.vNone}</p>
            )}
            <div className="act">
              <button type="button" className="btn" onClick={() => setMaking(true)}>
                {t.vNew}
              </button>
              <button type="button" className="quiet-btn" onClick={invite}>
                {t.invite}
              </button>
            </div>
          </>
        )
      )}
      {making && <NewEvent query={query} onClose={() => setMaking(false)} />}
    </>
  );
}

function Net({ paise }: { paise: number }) {
  const { t } = useShell();
  return (
    <span className="net">
      {paise ? <span className="num">{rupees(Math.abs(paise))}</span> : null}
      <span className="q">{paise > 0 ? t.vGet : paise < 0 ? t.vOwe : t.vEven}</span>
    </span>
  );
}
