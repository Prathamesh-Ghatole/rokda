"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Ask } from "@/components/shell/Ask";
import { Cross, Face, Icon, TagIcon } from "@/components/shell/art";
import { Amount, BigStroke, Shape, stillMotion, useWidth } from "@/components/shell/Line";
import { MarkPair } from "@/components/shell/Sheets";
import { TopBar, useShell } from "@/components/shell/Shell";
import { tagIndex } from "@/lib/copy";
import { useCountUp } from "@/lib/countup";
import { PRIMARY_TAGS, type Mark, type PrimaryTag } from "@/lib/expense";
import { isSpend } from "@/lib/ledger-sync";
import { CUTS, dayKey, inr, lineParts, monthKey, parts, type Cut } from "@/lib/ledger-view";
import { useSpeech } from "@/components/shell/speech";
import { useRokda, type RecentTransaction } from "@/lib/store";

export default function BklPage() {
  const { state, updateTransaction } = useRokda();
  const { t, say, kick, landed, gmail } = useShell();
  const { speak } = useSpeech();
  const thisMonth = monthKey(new Date());
  const [month, setMonth] = useState(thisMonth);
  const [mark, setMark] = useState<Cut>();
  const [tag, setTag] = useState<PrimaryTag>();
  const [tray, setTray] = useState(false);
  // The row whose choices are open because it was tapped, or because it was just marked.
  const [openId, setOpenId] = useState("");
  const settle = useRef(0);
  const said = useRef(0);

  // Home and Nivesh link here with a mark already chosen.
  useEffect(() => {
    const asked = new URLSearchParams(location.search);
    if (CUTS.includes(asked.get("mark") as Cut)) setMark(asked.get("mark") as Cut);
    if (PRIMARY_TAGS.includes(asked.get("tag") as PrimaryTag)) setTag(asked.get("tag") as PrimaryTag);
    return () => window.clearTimeout(settle.current);
  }, []);

  // The address follows the filter, so reload and shared links keep it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const q = new URLSearchParams({ ...(mark && { mark }), ...(tag && { tag }) }).toString();
    history.replaceState(history.state, "", q ? `?${q}` : location.pathname);
  }, [mark, tag]);

  useEffect(() => {
    if (!landed.length) return;
    setMonth(monthKey(new Date()));
    setMark(undefined);
    setTag(undefined);
    setTray(false);
    setOpenId("");
    return dropBeads(landed, kick);
  }, [landed, kick]);

  const txs = state.transactions;
  const inMonth = txs.filter((tx) => monthKey(tx.createdAt) === month);
  const tagged = inMonth.filter((tx) => !tag || tagIndex(tx.primaryTag) === tagIndex(tag));
  // A row that was just marked stays until its answer has been seen, even if the filter no longer matches.
  const shown = tagged.filter((tx) => !mark || tx.id === openId || (isSpend(tx) && (tx.mark ?? "none") === mark));
  const older = txs.map((tx) => monthKey(tx.createdAt)).filter((m) => m < month).sort().pop();
  const asked = openId || shown.find((tx) => isSpend(tx) && !tx.mark && tx.status !== "needs_review")?.id;
  const usedTags = PRIMARY_TAGS.filter((k) => k === tag || inMonth.some((tx) => tagIndex(tx.primaryTag) === tagIndex(k)));
  const date = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00`).toLocaleDateString(`${t.loc}-u-nu-latn`, o);
  const monthName = date(`${month}-01`, { month: "long" });

  const pick = (tx: RecentTransaction, next?: Mark) => {
    updateTransaction(tx.id, { mark: next });
    navigator.vibrate?.(next === "barbaad" ? [14, 40, 24] : 12);
    kick(next === "barbaad" ? -0.9 : 0.25, next === "vasool" ? -13 : next ? 16 : 3);
    const lines = next === "vasool" ? t.okV : t.okB;
    const line = next ? lines[said.current++ % lines.length] : t.cleared;
    if (next === "barbaad" && state.voiceRoastsEnabled) speak(line, t.loc === "en-IN" ? "hi-IN" : t.loc);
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

  const filter = [tag && t.tags[tagIndex(tag)], mark && (mark === "none" ? t.dunno : t[mark]), month !== thisMonth && monthName].filter(Boolean).join(", ");
  const clear = () => {
    setMark(undefined);
    setTag(undefined);
    setMonth(thisMonth);
    setOpenId("");
  };
  const days = [...new Set(shown.map((tx) => dayKey(tx.createdAt)))];
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 864e5));

  return (
    <>
      <TopBar
        title={t.nav[1]}
        label={
          filter ? (
            <button type="button" onClick={clear} aria-label={`${filter}. ${t.clear}`}>
              {tag && <TagIcon tag={tag} />}
              <span className="cut">{filter}</span>
              <Cross />
            </button>
          ) : (
            monthName
          )
        }
      >
        {txs.length > 0 && (
          <button type="button" className="sq" onClick={() => setTray(!tray)} aria-label={t.tagpick} aria-expanded={tray}>
            <Icon name="tag" />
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
          <Summary txs={tagged} mark={mark} onMark={(k) => (setMark(mark === k ? undefined : k), setOpenId(""), kick(0.15, 2))} />
          {tray && (
            <div className="tray g4" role="group" aria-label={t.tagpick}>
              {usedTags.map((k) => (
                <button key={k} type="button" className="tg" aria-pressed={k === tag} onClick={() => (setTag(k === tag ? undefined : k), setTray(false), setOpenId(""), kick(0.15, 2))}>
                  <TagIcon tag={k} />
                  {t.tags[tagIndex(k)]}
                </button>
              ))}
            </div>
          )}
          {gmail.offer && !filter && (
            <Link href="/email" className="mailrow">
              <Icon name="mail" />
              <span>{t.mailRow}</span>
            </Link>
          )}
          {!shown.length && <p className="none">{filter ? t.empty : t.start}</p>}
          {days.map((d) => {
            const rows = shown.filter((tx) => dayKey(tx.createdAt) === d);
            const total = parts(rows).all;
            return (
              <section key={d} className="day">
                <h2>
                  <span>{d === today ? t.today : d === yesterday ? t.yday : date(d, today.slice(0, 7) === d.slice(0, 7) ? { weekday: "long", day: "numeric" } : { day: "numeric", month: "long" })}</span>
                  {total > 0 && <span className="num">{inr(total)}</span>}
                </h2>
                <ul>
                  {rows.map((tx) =>
                    tx.status === "needs_review" ? (
                      <Ask key={tx.id} tx={tx} />
                    ) : (
                      <Row key={tx.id} tx={tx} fresh={landed.includes(tx.id)} asking={asked === tx.id} onPick={pick} onToggle={toggleOpen} />
                    ),
                  )}
                </ul>
              </section>
            );
          })}
          {older && !mark && !tag && (
            <button type="button" className="quiet-btn" onClick={() => (setMonth(older), setOpenId(""), window.scrollTo(0, 0))}>
              {date(`${older}-01`, { month: "long" })}
            </button>
          )}
          <WhyBroke />
        </>
      )}
    </>
  );
}

/** The month's number over one line, split into vasool, barbaad and undecided. Tap a part to filter. */
function Summary({ txs, mark, onMark }: { txs: RecentTransaction[]; mark?: Cut; onMark: (k: Cut) => void }) {
  const { t } = useShell();
  const p = parts(txs);
  const target = p[mark ?? "all"];
  const counted = useCountUp(target, 280); // counts in whole rupees
  const [ref, width] = useWidth<HTMLDivElement>();
  const line = width ? lineParts(p, width) : [];
  const text = inr(counted === Math.round(target) ? target : counted);
  return (
    <section className="sum">
      <p className={`big num ${mark === "barbaad" ? "waste" : ""}`} style={text.length > 9 ? { fontSize: Math.floor(648 / text.length) } : undefined}>
        {text}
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
      if (armed) navigator.vibrate?.(8);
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

/** "Why am I broke?": Bhai reads the ledger and gives one verdict. */
function WhyBroke() {
  const { state, persona } = useRokda();
  const { t } = useShell();
  const [verdict, setVerdict] = useState("");
  const [busy, setBusy] = useState(false);
  const recent = useRef<string[]>([]);
  const wasted = state.transactions.filter((tx) => isSpend(tx) && tx.mark !== "vasool" && monthKey(tx.createdAt) === monthKey(new Date()));
  const leaks = wasted.sort((a, b) => Number(b.mark === "barbaad") - Number(a.mark === "barbaad") || b.amountInr - a.amountInr).slice(0, 3);
  const ask = async () => {
    setBusy(true);
    try {
      // Money well spent is not where it "went".
      const spends = state.transactions.filter((tx) => isSpend(tx) && tx.mark !== "vasool").slice(0, 60);
      const res = await fetch("/api/why-broke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactions: spends.map(({ label, merchant, amountInr, createdAt }) => ({ label, merchant, amountInr, createdAt })),
          habits: state.habits,
          totalSpent: parts(spends).all,
          weeklyBudgetInr: state.weeklyBudgetInr,
          ageGroup: state.ageGroup,
          profession: state.profession,
          slang: persona.slangKey,
          recentVerdicts: recent.current,
        }),
      });
      const line = res.ok ? String((await res.json()).verdict ?? "") : "";
      if (line) recent.current = [line, ...recent.current].slice(0, 5);
      setVerdict(line || t.failed);
    } catch {
      setVerdict(t.offline);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="broke">
      <button type="button" className="quiet-btn" onClick={ask} disabled={busy}>
        <span className="who"><Face /></span>
        {busy ? t.work : t.broke}
      </button>
      {verdict && !busy && (
        <div role="status">
          {leaks.map((l) => (
            <p key={l.id} className="leak">
              <span className="cut">{l.label}</span>
              <Amount value={l.amountInr} cut={l.mark ?? "none"} />
            </p>
          ))}
          <p>{verdict}</p>
        </div>
      )}
    </div>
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
