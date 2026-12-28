"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ask } from "@/components/shell/Ask";
import { Face } from "@/components/shell/art";
import { Chains, Gullak } from "@/components/shell/Money";
import { BuySheet, JarSheet } from "@/components/shell/Savings";
import { TopBar, useShell } from "@/components/shell/Shell";
import { isSample } from "@/lib/ledger-sync";
import { homeLine, inr, monthKey } from "@/lib/ledger-view";
import { daysSooner, goalDate, leftover, monthPot, savedIn, weekPot } from "@/lib/plan";
import { play } from "@/lib/sounds";
import { isDemoEmail, useRokda } from "@/lib/store";

export default function HomePage() {
  const { state, save, triggerLivePopup } = useRokda();
  const { t, gmail, wide, say, saying, spoke, talk } = useShell();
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
  const steady = week.spent / week.budget <= week.passed;
  // Right after saving, the smaller number is good news and says so.
  const justSaved = saying?.undo && saying.mood === "happy" && state.jar[0] && Date.now() - Date.parse(state.jar[0].at) < 8000;
  const saved = savedIn(state.jar), target = state.goalAmountInr;
  const done = target > 0 && saved >= target;
  const extra = leftover(txs, state.jar, state.weeklyBudgetInr);
  const by = goalDate(saved, target, state.jar);
  const now = new Date();
  const demo = isDemoEmail(state.userEmail);
  const untried = demo && !spoke && txs.every(isSample);
  const open = txs.find((tx) => tx.status === "needs_review" && monthKey(tx.createdAt) === monthKey(now));
  const line =
    caught ? t.caught(caught)
    : untried ? t.tryMe(t.sampleSay)
    : (today?.line ?? t.start);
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
            <b className={justSaved || steady ? "" : "waste"}>
              {justSaved ? t.kept(inr(state.jar[0].inr)) : steady ? t.onTrack : t.fast}
            </b>
          )}
        </Chains>
        <p className="q rest">
          {!over && <b>{t.perDay(inr(week.perDay))}</b>}
          <span className={month.left < 0 ? "waste" : ""}>{monthly}</span>
        </p>
      </Link>
      <div className="do">
        <button type="button" className="btn line" onClick={() => setSheet("buy")} aria-haspopup="dialog">
          {t.buy}
        </button>
        {demo && !state.nudgesPaused && (
          <button type="button" className="btn line" onClick={tempt} disabled={busy} aria-busy={busy} aria-haspopup="dialog">
            {t.payTry(inr(420))}
          </button>
        )}
      </div>

      {untried ? (
        <button type="button" className="told" onClick={talk}>
          <Face />
          <span>{line}</span>
        </button>
      ) : open && !caught ? (
        <ul>
          <Ask key={open.id} tx={open} />
        </ul>
      ) : (
        // On a wide screen Bhai says this from his own panel.
        (!wide || caught > 0) && (
          <Link className="told" href={caught ? "/bkl" : today?.amount ? `/bkl?mark=${today.cut}` : "/bkl"}>
            <Face />
            <span>{line}</span>
          </Link>
        )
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
                play("coin");
                const sooner = state.goalName ? daysSooner(extra.inr, target, state.jar) : 0;
                say([t.kept(inr(extra.inr)), sooner && t.closer(state.goalName, sooner)].filter(Boolean).join(" "), "happy", undo);
              }}
            >
              {t.keep}
            </button>
          </div>
        )}
      </section>

      {sheet === "jar" && <JarSheet onClose={() => setSheet(null)} />}
      {sheet === "buy" && <BuySheet onClose={() => setSheet(null)} />}
    </div>
  );
}
