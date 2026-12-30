"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Ask } from "@/components/shell/Ask";
import { Cross, Icon, TagIcon } from "@/components/shell/art";
import { Amount, BigStroke, Shape, stillMotion, useWidth } from "@/components/shell/Line";
import { MarkPair } from "@/components/shell/Sheets";
import { eventOf, loadEvents, useEvents } from "@/components/shell/vasooli/events";
import { TopBar, useShell } from "@/components/shell/Shell";
import { METHODS, tagIndex } from "@/lib/copy";
import { useCountUp } from "@/lib/countup";
import { PRIMARY_TAGS, type Mark, type PrimaryTag } from "@/lib/expense";
import { isSpend } from "@/lib/ledger-sync";
import { CUTS, dayKey, inr, lineParts, monthKey, parts, type Cut } from "@/lib/ledger-view";
import { merged, twins } from "@/lib/suggest";
import { buzz, play } from "@/lib/sounds";
import { useRokda, type RecentTransaction } from "@/lib/store";

export default function BklPage() {
  const { state, updateTransaction, deleteTransaction, restoreTransaction } = useRokda();
  const { t, say, kick, landed, gmail, edit, wide } = useShell();
  const events = useEvents();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void (events || loadEvents(state.userEmail).catch(() => {})), [state.userEmail]);
  const [eventId, setEventId] = useState("");
  const [notTwins, setNotTwins] = useState<string[]>([]);
  useEffect(() => setNotTwins(JSON.parse(localStorage.getItem(NOT_TWINS) ?? "[]")), []);
  const thisMonth = monthKey(new Date());
  const [month, setMonth] = useState(thisMonth);
  const [mark, setMark] = useState<Cut>();
  const [tag, setTag] = useState<PrimaryTag>();
  const [tray, setTray] = useState(false);
  const [find, setFind] = useState("");
  const searchBtn = useRef<HTMLButtonElement>(null);
  // The row whose choices are open because it was tapped, or because it was just marked.
  const [openId, setOpenId] = useState("");
  const settle = useRef(0);
  const said = useRef(0);

  // Home and Insights link here with a mark already chosen.
  useEffect(() => {
    const asked = new URLSearchParams(location.search);
    if (CUTS.includes(asked.get("mark") as Cut)) setMark(asked.get("mark") as Cut);
    if (PRIMARY_TAGS.includes(asked.get("tag") as PrimaryTag)) setTag(asked.get("tag") as PrimaryTag);
    setEventId(asked.get("event") ?? "");
    return () => window.clearTimeout(settle.current);
  }, []);

  // The address follows the filter, so reload and shared links keep it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const q = new URLSearchParams({ ...(mark && { mark }), ...(tag && { tag }), ...(eventId && { event: eventId }) }).toString();
    history.replaceState(history.state, "", q ? `?${q}` : location.pathname);
  }, [mark, tag, eventId]);

  useEffect(() => {
    if (!landed.length) return;
    setMonth(monthKey(new Date()));
    setMark(undefined);
    setTag(undefined);
    setEventId("");
    setTray(false);
    setFind("");
    setOpenId("");
    return dropBeads(landed, kick);
  }, [landed, kick]);

  const txs = state.transactions;
  const wanted = find.trim().toLowerCase();
  const event = events?.find((e) => e.id === eventId);
  // A search looks through every month, and so does an event.
  const everywhere = !!wanted || !!eventId;
  const inMonth = txs.filter((tx) => !eventId || eventOf(tx, events)?.id === eventId).filter((tx) =>
    !wanted && eventId ? true : wanted ? [tx.label, tx.storeName, tx.merchant, tx.upiId, tx.payee, tx.refId, eventOf(tx, events)?.title, ...(tx.secondaryTags ?? [])].some((s) => s?.toLowerCase().includes(wanted)) : monthKey(tx.createdAt) === month,
  );
  const tagged = inMonth.filter((tx) => !tag || tagIndex(tx.primaryTag) === tagIndex(tag));
  // A row that was just marked stays until its answer has been seen, even if the filter no longer matches.
  const shown = tagged.filter((tx) => !mark || tx.id === openId || (isSpend(tx) && (tx.mark ?? "none") === mark));
  const months = [...new Set([thisMonth, ...txs.map((tx) => monthKey(tx.createdAt))])].sort();
  const older = months.filter((m) => m < month).pop(), newer = months.find((m) => m > month && m <= thisMonth);
  const turn = (m?: string) => m && (setMonth(m), setOpenId(""), window.scrollTo(0, 0));
  // One question at a time, before everything else.
  const question = shown.find((tx) => tx.status === "needs_review");
  const asked = openId || shown.find((tx) => isSpend(tx) && !tx.mark && tx.status !== "needs_review")?.id;
  const usedTags = PRIMARY_TAGS.filter((k) => k === tag || inMonth.some((tx) => tagIndex(tx.primaryTag) === tagIndex(k)));
  const date = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00`).toLocaleDateString(`${t.loc}-u-nu-latn`, o);
  const monthName = date(`${month}-01`, { month: "long" });

  const pick = (tx: RecentTransaction, next?: Mark) => {
    updateTransaction(tx.id, { mark: next });
    buzz(next === "barbaad" ? [14, 40, 24] : 12);
    kick(next === "barbaad" ? -0.9 : 0.25, next === "vasool" ? -13 : next ? 16 : 3);
    const lines = next === "vasool" ? t.okV : t.okB;
    const line = next ? lines[said.current++ % lines.length] : t.cleared;
    play(next ?? "tick");
    say(line, next === "vasool" ? "happy" : next ? "peer" : "cool", () => {
      updateTransaction(tx.id, { mark: tx.mark });
      say(t.undone);
    });
    // Let the answer land before the question moves on to the next row.
    setOpenId(tx.id);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => setOpenId(""), 700);
  };
  const toggleOpen = (id: string) => {
    window.clearTimeout(settle.current);
    setOpenId(openId === id ? "" : id);
  };

  const filter = [event?.title, tag && t.tags[tagIndex(tag)], mark && (mark === "none" ? t.dunno : t[mark])].filter(Boolean).join(", ");
  const clear = () => {
    setMark(undefined);
    setTag(undefined);
    setEventId("");
    setOpenId("");
  };
  const twin = everywhere ? null : twins(txs.slice(0, 200), notTwins);
  const sameOne = () => {
    const { said: mine, message } = twin!;
    const patch = merged(mine, message);
    updateTransaction(message.id, patch);
    deleteTransaction(mine.id);
    play("tick");
    say(t.twinDone, "happy", () => {
      updateTransaction(message.id, Object.fromEntries(Object.keys(patch).map((k) => [k, message[k as keyof typeof message]])));
      restoreTransaction(mine);
      say(t.undone);
    });
  };
  const twoOfThem = () => {
    const next = [...notTwins, twin!.key].slice(-200);
    localStorage.setItem(NOT_TWINS, JSON.stringify(next));
    setNotTwins(next);
  };
  const days = [...new Set(shown.map((tx) => dayKey(tx.createdAt)))];
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 864e5));

  return (
    <>
      <TopBar
        title={t.nav[1]}
        label={
          months.length > 1 && !everywhere ? (
            <span className="mon">
              <button type="button" className="sq" onClick={() => turn(older)} disabled={!older} aria-label={t.prevM}>
                <Icon name="back" />
              </button>
              <span aria-live="polite">{monthName}</span>
              <button type="button" className="sq" onClick={() => turn(newer)} disabled={!newer} aria-label={t.nextM}>
                <Icon name="back" />
              </button>
            </span>
          ) : (
            wanted ? t.find : (event?.title ?? monthName)
          )
        }
      >
        <button type="button" className="sq" onClick={() => edit()} aria-label={t.write} aria-haspopup="dialog">
          <Icon name="pen" />
        </button>
        {txs.length > 0 && (
          <button ref={searchBtn} type="button" className="sq" onClick={() => (setTray(!tray), setFind(""))} aria-label={t.find} aria-expanded={tray}>
            {tray ? <Cross /> : <Icon name="search" />}
          </button>
        )}
      </TopBar>

      {txs.length === 0 ? (
        <>
          <p className="none">{t.start}</p>
          {gmail.offer && (
            <Link href="/email" className="mailrow">
              <Icon name="mail" />
              <span>{t.mailRow}</span>
            </Link>
          )}
        </>
      ) : (
        <>
          {tray && (
            <div
              className="tray"
              onKeyDown={(e) => {
                if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                setTray(false);
                setFind("");
                searchBtn.current?.focus();
              }}
            >
              <input type="search" autoFocus value={find} onChange={(e) => (setFind(e.target.value), setOpenId(""))} aria-label={t.find} placeholder={t.find} maxLength={60} autoComplete="off" enterKeyHint="search" />
              {usedTags.length > 0 && (
                <div className="slide" role="group" aria-label={t.tagpick}>
                  {usedTags.map((k) => (
                    <button key={k} type="button" className="chip" aria-pressed={k === tag} onClick={() => (setTag(k === tag ? undefined : k), setOpenId(""), kick(0.15, 2))}>
                      <TagIcon tag={k} />
                      {t.tags[tagIndex(k)]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <Summary txs={tagged} everywhere={everywhere} mark={mark} onMark={(k) => (setMark(mark === k ? undefined : k), setOpenId(""), kick(0.15, 2))} />
          {filter && (
            <button type="button" className="chip only" onClick={clear} aria-label={`${filter}. ${t.clear}`}>
              {filter}
              <Cross />
            </button>
          )}
          {question && !twin && (
            <ul>
              <Ask key={question.id} tx={question} />
            </ul>
          )}
          {twin && (
            <div className="ask">
              <div className="ask-head">
                <div className="tx">
                  <p>{t.twinQ}</p>
                  <p className="q cut">
                    {twin.said.label}, {twin.message.storeName || twin.message.label}
                  </p>
                </div>
                <span className="num">{inr(twin.message.amountInr)}</span>
              </div>
              <div className="two-up">
                <button type="button" className="btn" onClick={sameOne}>{t.twinYes}</button>
                <button type="button" className="btn soft" onClick={twoOfThem}>{t.twinNo}</button>
              </div>
            </div>
          )}
          {!shown.length && <p className="none">{filter || wanted ? t.empty : t.start}</p>}
          {wide && shown.length > 0 && <Book rows={shown} landed={landed} onPick={pick} />}
          {!wide && days.map((d, i) => {
            const rows = shown.filter((tx) => dayKey(tx.createdAt) === d);
            const total = parts(rows).all;
            return (
              <Fragment key={d}>
              <section className="day">
                <h2>
                  <span>{d === today ? t.today : d === yesterday ? t.yday : date(d, today.slice(0, 7) === d.slice(0, 7) ? { weekday: "long", day: "numeric" } : { day: "numeric", month: "long" })}</span>
                  {total > 0 && <span className="num">{inr(total)}</span>}
                </h2>
                <ul>
                  {rows.map((tx) => (
                    <Row key={tx.id} tx={tx} fresh={landed.includes(tx.id)} asking={asked === tx.id} onPick={pick} onToggle={toggleOpen} />
                  ))}
                </ul>
              </section>
              {/* Whether to offer this is known a moment late, so it goes where nothing important moves. */}
              {i === 0 && gmail.offer && !filter && !wanted && (
                <Link href="/email" className="mailrow">
                  <Icon name="mail" />
                  <span>{t.mailRow}</span>
                </Link>
              )}
              </Fragment>
            );
          })}
          {wide && gmail.offer && !filter && !wanted && (
            <Link href="/email" className="mailrow">
              <Icon name="mail" />
              <span>{t.mailRow}</span>
            </Link>
          )}
          {older && !filter && !everywhere && (
            <button type="button" className="quiet-btn" onClick={() => turn(older)}>
              {date(`${older}-01`, { month: "long" })}
            </button>
          )}
        </>
      )}
    </>
  );
}

const NOT_TWINS = "rokda-not-twins";

/** The whole ledger as a table, where there is room for one. */
function Book({ rows, landed, onPick }: { rows: RecentTransaction[]; landed: string[]; onPick: (tx: RecentTransaction, mark?: Mark) => void }) {
  const { t, edit } = useShell();
  const events = useEvents();
  const loc = `${t.loc}-u-nu-latn`;
  const inEvents = rows.some((tx) => eventOf(tx, events));
  return (
    <table className="book">
      <thead>
        <tr>
          {t.bookCols.map((c, i) => (i !== 3 || inEvents) && <th key={c} scope="col">{c}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((tx) => {
          const at = new Date(tx.createdAt), spend = isSpend(tx);
          const sub = spend ? tx.secondaryTags?.join(", ") : tx.kind === "refund" ? t.refund : t.income;
          const to = tx.upiId || tx.payee;
          return (
            <tr key={tx.id} data-id={tx.id} className={landed.includes(tx.id) ? "fresh" : undefined}>
              <td>
                {at.toLocaleDateString(loc, { day: "numeric", month: "short" })}
                <span className="q num">{at.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" })}</span>
              </td>
              <td>
                <button type="button" onClick={() => edit(tx)} aria-label={`${tx.label}, ${t.tags[tagIndex(tx.primaryTag)]}. ${t.ed}`}>
                  <TagIcon tag={tx.primaryTag} />
                  <span className="tx">
                    <span>{tx.label}</span>
                    <span className="q cut">{[t.tags[tagIndex(tx.primaryTag)], sub].filter(Boolean).join(", ")}</span>
                  </span>
                </button>
              </td>
              <td>
                <span className="cut">{tx.storeName}</span>
                {to && to !== tx.storeName && to !== tx.label && <span className="q cut" title={to}>{to}</span>}
              </td>
              {inEvents && <td>{eventOf(tx, events)?.title}</td>}
              <td>
                {tx.paymentMethod && t.pay[METHODS.indexOf(tx.paymentMethod)]}
                {tx.refId && <span className="q cut num" title={tx.refType && `${t.refs[tx.refType]} ${tx.refId}`}>{tx.refId}</span>}
              </td>
              <td>
                {spend && (
                  <span className="marks">
                    {(["vasool", "barbaad"] as const).map((k) => (
                      <button key={k} type="button" className={k} aria-pressed={tx.mark === k} aria-label={t[k]} title={t[k]} onClick={() => onPick(tx, tx.mark === k ? undefined : k)}>
                        <Shape cut={k} />
                      </button>
                    ))}
                  </span>
                )}
              </td>
              <td>{spend ? <Amount value={tx.amountInr} cut={tx.mark ?? "none"} /> : <span className="num in">+{inr(tx.amountInr)}</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** The month's number over one line, split into vasool, barbaad and undecided. Tap a part to filter. */
function Summary({ txs, everywhere, mark, onMark }: { txs: RecentTransaction[]; everywhere: boolean; mark?: Cut; onMark: (k: Cut) => void }) {
  const { t } = useShell();
  const p = parts(txs);
  const target = p[mark ?? "all"];
  const counted = useCountUp(target, 280); // counts in whole rupees
  const [ref, width] = useWidth<HTMLDivElement>();
  const line = width ? lineParts(p, width) : [];
  const text = inr(counted === Math.round(target) ? target : counted);
  return (
    <section className="sum">
      <p className={`big num ${mark === "barbaad" ? "waste" : ""}`} style={text.length > 9 ? { fontSize: Math.floor(504 / text.length) } : undefined}>
        {text} <span className="q">{everywhere ? t.spentAll : t.spentL}</span>
      </p>
      <div className="split" ref={ref}>
        <svg aria-hidden="true">
          {line.map((s) => (
            <BigStroke key={s.cut} {...s} faded={Boolean(mark) && mark !== s.cut} />
          ))}
        </svg>
        {line.map((s) => (
          <button key={s.cut} type="button" style={{ left: s.x, width: s.w }} aria-pressed={mark === s.cut} aria-label={`${s.cut === "none" ? t.dunno : t[s.cut]}, ${inr(p[s.cut])}`} onClick={() => onMark(s.cut)}>
            {s.cut === "none" ? t.dunno : t[s.cut]}
            <b className="num">{inr(p[s.cut])}</b>
          </button>
        ))}
      </div>
    </section>
  );
}

const ARM = 72; // how far a swipe must travel to count
const EDGE = 24; // the screen edges belong to Android's back gesture

function Row({ tx, fresh, asking, onPick, onToggle }: { tx: RecentTransaction; fresh: boolean; asking: boolean; onPick: (tx: RecentTransaction, mark?: Mark) => void; onToggle: (id: string) => void }) {
  const { t, edit, lean } = useShell();
  const row = useRef<HTMLLIElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; on: boolean } | null>(null);
  const swiped = useRef(0);
  const spend = isSpend(tx);
  const cut = tx.mark ?? "none";

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, far = Math.abs(dx);
    if (!d.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > far) return void (drag.current = null);
      if (far < 9) return;
      d.on = true;
      face.current!.setPointerCapture(d.id);
    }
    d.dx = dx;
    face.current!.style.transform = `translateX(${Math.sign(dx) * (far < ARM ? far : ARM + Math.min(18, (far - ARM) * 0.5))}px)`;
    row.current!.dataset.pull = dx > 0 ? "vasool" : "barbaad";
    const armed = far >= ARM;
    if (armed !== row.current!.hasAttribute("data-armed")) {
      row.current!.toggleAttribute("data-armed", armed);
      if (armed) buzz(8);
    }
    lean(-dx * 0.0025);
  };
  const drop = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.on) return;
    lean(0);
    swiped.current = performance.now();
    const f = face.current!, from = f.style.transform;
    f.style.transform = "";
    const rest = () => {
      delete row.current?.dataset.pull;
      row.current?.removeAttribute("data-armed");
    };
    if (stillMotion()) rest();
    else f.animate([{ transform: from }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.9,.25,1)" }).onfinish = rest;
    if (e.type === "pointerup" && Math.abs(d.dx) >= ARM) onPick(tx, d.dx > 0 ? "vasool" : "barbaad");
  };

  return (
    <li
      ref={row}
      data-id={tx.id}
      className={fresh ? "row fresh" : "row"}
      onClickCapture={(e) => {
        if (performance.now() - swiped.current < 80) e.stopPropagation();
      }}
    >
      <div className="sw">
        <div className="under" aria-hidden="true">
          <span className="vasool"><Shape cut="vasool" />{t.vasool}</span>
          <span className="barbaad"><Shape cut="barbaad" />{t.barbaad}</span>
        </div>
        <div
          ref={face}
          className="face"
          onPointerDown={(e) => {
            if (!spend || e.button || e.clientX < EDGE || e.clientX > innerWidth - EDGE) return;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false };
          }}
          onPointerMove={move}
          onPointerUp={drop}
          onPointerCancel={drop}
        >
          <button type="button" className="open" onClick={() => edit(tx)} aria-label={`${tx.label}, ${t.tags[tagIndex(tx.primaryTag)]}. ${t.ed}`} />
          <TagIcon tag={tx.primaryTag} />
          <div className="tx">
            <p className="cut">{tx.label}</p>
            {(!spend || (tx.storeName && tx.storeName !== tx.label)) && <p className="q cut">{spend ? tx.storeName : tx.kind === "refund" ? t.refund : t.income}</p>}
          </div>
          {spend ? (
            <button type="button" className="mk" onClick={() => onToggle(tx.id)} aria-label={`${inr(tx.amountInr)}, ${tx.mark ? t[tx.mark] : t.dunno}. ${t.change}`}>
              <Amount value={tx.amountInr} cut={cut} />
            </button>
          ) : (
            <span className="num in">+{inr(tx.amountInr)}</span>
          )}
        </div>
      </div>
      {spend && asking && (
        <div className="two">
          <MarkPair mark={tx.mark} onPick={(m) => onPick(tx, m)} />
        </div>
      )}
    </li>
  );
}

/** A gold bead falls from the pendant into each new row. */
function dropBeads(ids: string[], kick: (swing: number, tug: number) => void) {
  if (stillMotion()) return;
  const from = document.querySelector(".mic")?.getBoundingClientRect();
  if (!from) return;
  const x0 = from.left + from.width / 2 - 8, y0 = from.top + 20;
  const root = document.querySelector(".rk")!;
  const timers = ids.map((id, i) => {
    const row = document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const x = (row?.right ?? innerWidth) - 60, y = row ? row.top + 30 : 300;
    const bead = root.appendChild(Object.assign(document.createElement("i"), { className: "bead" }));
    bead.animate(
      [{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${(x0 + x) / 2 + 50}px,${(y0 + y) / 2 - 60}px)`, offset: 0.55 }, { transform: `translate(${x}px,${y}px)` }],
      { duration: 300, delay: i * 150, easing: "ease-in-out", fill: "both" },
    ).onfinish = () => bead.remove();
    return window.setTimeout(() => kick(i % 2 ? 0.3 : -0.3, -7), i * 150);
  });
  return () => timers.forEach(window.clearTimeout);
}
