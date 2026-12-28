"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Face } from "@/components/shell/art";
import { Bars, Chains, Gullak } from "@/components/shell/Money";
import { BuySheet, JarSheet } from "@/components/shell/Savings";
import { TopBar, useShell } from "@/components/shell/Shell";
import { isSpend } from "@/lib/ledger-sync";
import { homeLine, inr } from "@/lib/ledger-view";
import { addDays, bars, goalDate, leftover, monthPot, savedIn, weekPot } from "@/lib/plan";
import { useRokda } from "@/lib/store";

export default function HomePage() {
  const { state, save, triggerLivePopup } = useRokda();
  const { t, gmail, wide, say } = useShell();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<"jar" | "buy" | null>(null);
  useEffect(() => {
    if (!state.planned) router.replace("/plan");
  }, [state.planned, router]);
  if (!state.planned) return null;

  const txs = state.transactions;
  const week = weekPot(txs, state.weeklyBudgetInr, state.jar), month = monthPot(txs, state.monthlyBudgetInr, state.jar);
  const today = homeLine(txs, t);
  const caught = gmail.caught.length;
  const over = week.left < 0;
  const saved = savedIn(state.jar), target = state.goalAmountInr;
  const done = target > 0 && saved >= target;
  const extra = leftover(txs, state.jar, state.weeklyBudgetInr);
  const by = goalDate(saved, target, state.jar);
  const now = new Date(), tomorrow = addDays(now, 1);
  const days = bars(txs, addDays(tomorrow, -7), tomorrow);
  const monthName = now.toLocaleDateString(t.loc, { month: "long" });
  const monthly = month.left < 0 ? t.monthOver(inr(-month.left), monthName) : t.monthLeft(inr(month.left), monthName);
  const tempt = async () => {
    setBusy(true);
    await triggerLivePopup("meme");
    setBusy(false);
  };

  return (
    <div className="hm">
      <TopBar title={t.nav[0]} />
      <Link href="/plan?edit=budget" className="tap">
        <Chains week={week} month={month} loc={t.loc} label={`${over ? t.over(inr(-week.left)) : t.left(inr(week.left))}. ${monthly}`}>
          <span className={`big num ${over ? "waste" : ""}`}>{inr(Math.abs(week.left))}</span>
          <span>{over ? t.weekOverL : t.weekLeftL}</span>
          {!over && (
            <span className="q">
              {week.spent / week.budget <= week.passed ? t.onTrack : t.fast}
            </span>
          )}
        </Chains>
        <p className={`q ${month.left < 0 ? "waste" : ""}`}>{over ? monthly : `${t.perDay(inr(week.perDay))}, ${monthly}`}</p>
      </Link>
      <div className="do">
        <button type="button" className="btn soft" onClick={() => setSheet("buy")} aria-haspopup="dialog">
          {t.buy}
        </button>
      </div>

      {/* On a wide screen Bhai says this from his own panel. */}
      {(!wide || caught > 0) && (
        <Link className="told" href={caught ? "/bkl" : today?.amount ? `/bkl?mark=${today.cut}` : "/bkl"}>
          <Face />
          <span>{caught ? t.caught(caught) : (today?.line ?? t.start)}</span>
        </Link>
      )}

      <section className="goal">
        {target > 0 || saved > 0 ? (
          <button type="button" onClick={() => setSheet("jar")} aria-haspopup="dialog">
            <Gullak share={target ? saved / target : 0.5} beat={state.jar.length} />
            <span className="tx">
              <strong className="cut">{state.goalName || t.savings}</strong>
              <span>
                <b className="num">{inr(saved)}</b> {target > 0 && <span className="q">{t.of(inr(target))}</span>}
              </span>
              {(done || by) && <span className="q">{done ? t.goalDone : t.thereBy(by!.toLocaleDateString(`${t.loc}-u-nu-latn`, { day: "numeric", month: "short", ...(by!.getFullYear() > now.getFullYear() + 1 && { year: "numeric" }) }))}</span>}
            </span>
          </button>
        ) : (
          <Link href="/plan?edit=goal">
            <Gullak share={0} />
            <strong className="tx">{t.goal}</strong>
          </Link>
        )}
        {extra && !done && (
          <div className="extra">
            <span>{t.extra(inr(extra.inr))}</span>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const undo = save({ inr: extra.inr, why: "week", week: extra.week });
                navigator.vibrate?.(12);
                say(t.kept(inr(extra.inr)), "happy", undo);
              }}
            >
              {t.keep}
            </button>
          </div>
        )}
      </section>

      {txs.some(isSpend) && (
        <Link href="/insights" className="tap wk">
          <span className="hd3">
            <span>{t.last7}</span>
            <b className="num">{inr(days.reduce((n, d) => n + d.all, 0))}</b>
          </span>
          <Bars days={days} line={state.weeklyBudgetInr / 7} loc={t.loc} />
        </Link>
      )}

      {!state.nudgesPaused && (
        <button type="button" className="quiet-btn" onClick={tempt} disabled={busy}>
          {busy ? t.work : t.tempt}
        </button>
      )}
      {sheet === "jar" && <JarSheet onClose={() => setSheet(null)} />}
      {sheet === "buy" && <BuySheet onClose={() => setSheet(null)} />}
    </div>
  );
}
