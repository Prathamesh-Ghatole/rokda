"use client";

import { useState } from "react";
import Link from "next/link";
import { Shape } from "@/components/shell/Line";
import { Icon, TagIcon } from "@/components/shell/art";
import { Bars } from "@/components/shell/Money";
import { BuySheet } from "@/components/shell/Savings";
import { WhyBroke } from "@/components/shell/WhyBroke";
import { TopBar, useShell } from "@/components/shell/Shell";
import { tagIndex } from "@/lib/copy";
import { inr } from "@/lib/ledger-view";
import { addDays, bars, byTag, habits, period, spendsBetween, type Habit } from "@/lib/plan";
import { regulars } from "@/lib/suggest";
import { useRokda } from "@/lib/store";

export default function InsightsPage() {
  const { state } = useRokda();
  const { t } = useShell();
  const [kind, setKind] = useState<"week" | "month">("month");
  const [day, setDay] = useState<number>();
  const [buying, setBuying] = useState(false);
  const txs = state.transactions;
  const p = period(kind);
  const total = (from: Date, to: Date) => Math.round(spendsBetween(txs, from, to).reduce((n, tx) => n + tx.amountInr, 0));
  const days = bars(txs, p.from, p.to);
  const spent = total(p.from, p.to), before = total(...p.before);
  const diff = spent - before;
  // Payments nobody has explained yet are not a category.
  const unsorted = spendsBetween(txs, p.from, p.to).filter((tx) => tx.status === "needs_review");
  const tags = byTag(txs.filter((tx) => tx.status !== "needs_review"), p);
  const found = habits(txs);
  const monthly = regulars(txs);
  const at = day === undefined ? undefined : days[day];
  const weekly = kind === "week";

  const say = (h: Habit): { what: string; money?: string; so?: string } =>
    h.kind === "repeat" ? { what: t.hRepeat(h.name, h.times), money: inr(h.inr), so: t.hTip(inr(Math.round(h.inr / h.times / 10) * 10)) }
    : h.kind === "late" ? { what: t.hLate(h.times), money: inr(h.inr) }
    : h.kind === "waste" ? { what: t.hWaste, money: inr(h.inr) }
    : { what: t.hWeekend(h.ratio) };

  return (
    <div className="ins">
      <TopBar title={t.nav[3]} label={t.nav[3]} />
      <div className="sum">
        <div className="pair" role="group" aria-label={t.nav[3]}>
          {(["week", "month"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => (setKind(k), setDay(undefined))}>
              {t[k]}
            </button>
          ))}
        </div>
        <div className="head" aria-live="polite">
          <span className="big num">{inr(at ? at.all : spent)}</span>
          <p>
            {at ? (
              at.at.toLocaleDateString(`${t.loc}-u-nu-latn`, { weekday: "long", day: "numeric", month: "long" })
            ) : before ? (
              t.cmp(inr(Math.abs(diff)), diff <= 0, weekly)
            ) : (
              t.spent
            )}
          </p>
        </div>
        <Bars days={days} was={weekly ? bars(txs, addDays(p.from, -7), p.from) : undefined} line={(weekly ? state.weeklyBudgetInr / 7 : state.monthlyBudgetInr / days.length)} loc={t.loc} picked={day} onPick={setDay} />
        <p className="key q">
          <span>
            <i className="k-sum" />
            {weekly ? t.thisWk : t.spent}
          </span>
          <span>
            <i className="k-waste" />
            {t.barbaad}
          </span>
          {weekly && (
            <span>
              <i className="k-was" />
              {t.lastWk}
            </span>
          )}
          <span>
            <i className="k-line" />
            {t.dayBudget}
          </span>
        </p>
      </div>

      {(tags.length > 0 || unsorted.length > 0) && (
        <section>
          <h2>{t.where}</h2>
          <ul className="cats">
            {tags.map((r) => (
              <li key={r.tag}>
                <Link href={`/bkl?tag=${encodeURIComponent(r.tag)}`}>
                  <TagIcon tag={r.tag} />
                  <span className="tx">
                    <span className="hd3">
                      <span className="cut">{t.tags[tagIndex(r.tag)]}</span>
                      <b className="num">{inr(r.inr)}</b>
                    </span>
                    <i style={{ width: `${(r.inr / spent) * 100}%` }} />
                  </span>
                </Link>
              </li>
            ))}
            {unsorted.length > 0 && (
              <li>
                <Link href="/bkl">
                  <Icon name="tag" />
                  <span className="tx hd3">
                    <span>{t.toSort(unsorted.length)}</span>
                    <b className="num">{inr(unsorted.reduce((n, tx) => n + tx.amountInr, 0))}</b>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      {monthly.length > 0 && (
        <section>
          <h2 className="hd3">
            <span>{t.regs}</span>
            <span className="num">{inr(monthly.reduce((n, r) => n + r.inr, 0))}</span>
          </h2>
          <ul className="habits">
            {monthly.map((r) => (
              <li key={r.name}>
                <div>
                  <span className="tx">
                    <span>{r.name}</span>
                    <span className="q">{t.regNext(r.next.toLocaleDateString(`${t.loc}-u-nu-latn`, { day: "numeric", month: "short" }))}</span>
                  </span>
                  <span className="num">{inr(r.inr)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>{t.notice}</h2>
        {found.length ? (
          <ul className="habits">
            {found.map((h) => {
              const { what, money, so } = say(h);
              return (
                <li key={what}>
                  <div>
                    <span className="tx">
                      <span>{what}</span>
                      {so && <span className="q">{so}</span>}
                    </span>
                    {money && (
                      <span className={`num ${h.kind === "waste" ? "waste" : ""}`}>
                        {money}
                        {h.kind === "waste" && <Shape cut="barbaad" />}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="q sum">{t.notYet}</p>
        )}
      </section>

      {txs.length > 0 && <WhyBroke />}
      <div className="do">
        <button type="button" className="btn line" onClick={() => setBuying(true)} aria-haspopup="dialog">
          {t.buy}
        </button>
        <p className="q">{t.ns0}</p>
      </div>
      {buying && <BuySheet onClose={() => setBuying(false)} />}
    </div>
  );
}
