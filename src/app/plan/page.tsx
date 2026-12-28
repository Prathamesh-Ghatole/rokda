"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Face, Icon, type IconName } from "@/components/shell/art";
import { Gullak } from "@/components/shell/Money";
import { useShell } from "@/components/shell/Shell";
import { inr } from "@/lib/ledger-view";
import { GOALS, monthPot, weeklyOf, type GoalKind } from "@/lib/plan";
import { useRokda } from "@/lib/store";

const BUDGETS = [10_000, 15_000, 25_000, 50_000];
const AMOUNTS: Record<GoalKind, number[]> = {
  trip: [10_000, 15_000, 30_000, 60_000],
  phone: [15_000, 30_000, 60_000, 1_00_000],
  ride: [20_000, 50_000, 1_00_000, 2_00_000],
  home: [10_000, 25_000, 50_000, 1_00_000],
  wedding: [50_000, 1_00_000, 3_00_000, 5_00_000],
  safety: [10_000, 25_000, 50_000, 1_00_000],
  other: [5_000, 10_000, 25_000, 50_000],
};

function Money({ label, value, onChange, picks }: { label: string; value: number; onChange: (n: number) => void; picks: number[] }) {
  const text = value ? value.toLocaleString("en-IN") : "";
  return (
    <>
      <label className="big num ask-n">
        <span aria-hidden="true">₹</span>
        <input type="text" inputMode="numeric" value={text} placeholder="0" aria-label={label} style={{ width: `${Math.max(1, text.replace(/,/g, "").length) * 0.5 + (text.match(/,/g)?.length ?? 0) * 0.24 + 0.04}em` }} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 8)))} />
      </label>
      <div className="g4 sums">
        {picks.map((n) => (
          <button key={n} type="button" className="chip num" aria-pressed={value === n} onClick={() => onChange(n)}>
            {n >= 1_00_000 ? `₹${n / 1_00_000}L` : `₹${n / 1000}k`}
          </button>
        ))}
      </div>
    </>
  );
}

/** Budget and goal. A new account answers all three questions; Home and Settings open one part with ?edit=. */
export default function PlanPage() {
  const { state, setPlan } = useRokda();
  const { t, say } = useShell();
  const router = useRouter();
  const [edit, setEdit] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [budget, setBudget] = useState(state.planned ? state.monthlyBudgetInr : 25_000);
  const [kind, setKind] = useState<GoalKind | null>(state.goalName ? state.goalKind : null);
  const [name, setName] = useState(state.goalName);
  const [amount, setAmount] = useState(state.goalAmountInr);
  useEffect(() => {
    const part = new URLSearchParams(location.search).get("edit");
    setEdit(part);
    if (part === "goal") setStep(1);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0); // newer browsers return a promise here, so it must not be the effect's own result
  }, [step]);

  const finish = (goal: boolean) => {
    setPlan({
      ...(edit !== "goal" && { monthlyBudgetInr: budget }),
      ...(edit !== "budget" && (goal && kind ? { goalKind: kind, goalName: name.trim() || t.goals[GOALS.indexOf(kind)], goalAmountInr: amount } : { goalKind: "other" as const, goalName: "", goalAmountInr: 0 })),
    });
    router.push("/home");
    if (!edit) window.setTimeout(() => say(t.start, "happy"), 600);
  };
  const back = () => (step === 0 || (edit && step === 1) ? router.push("/home") : setStep(step - 1));
  const chooseKind = (k: GoalKind) => {
    if (k !== kind) {
      setName(k === "other" ? "" : t.goals[GOALS.indexOf(k)]);
      setAmount(AMOUNTS[k][1]);
    }
    setKind(k);
    setStep(2);
  };

  // The shortest time that asks for at most a third of the week's budget.
  const aWeek = (m: number) => Math.ceil(amount / (m * 4.35) / 10) * 10;
  const months = [3, 6, 12, 24, 36].find((m) => aWeek(m) <= weeklyOf(budget) / 3) ?? 60;
  const month = monthPot(state.transactions, budget, state.jar);
  const ask = [t.pBudget, t.goal, t.goalAmt][step];
  return (
    <div className="plan">
      <header className="top">
        {(step > 0 || edit) && (
          <button type="button" className="sq back" onClick={back} aria-label={t.back}>
            <Icon name="back" />
          </button>
        )}
        {!edit && (
          <div className="steps" role="img" aria-label={`${step + 1} / 3`}>
            {[0, 1, 2].map((i) => (
              <i key={i} data-on={i <= step ? "" : undefined} />
            ))}
          </div>
        )}
      </header>
      <div className="asker">
        <Face />
      </div>
      <h1 className="hero">{ask}</h1>

      {step === 0 && (
        <>
          <Money label={ask} value={budget} onChange={setBudget} picks={BUDGETS} />
          {edit && <p>{t.split3(inr(month.spent), inr(month.saved), inr(month.left))}</p>}
          <p className="q">{budget >= 500 ? t.aWeek(inr(weeklyOf(budget))) : t.pHint}</p>
          <button type="button" className="btn" disabled={budget < 500} onClick={() => (edit ? finish(true) : setStep(1))}>
            {edit ? t.ok : t.next}
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <div className="kinds">
            {GOALS.map((k, i) => (
              <button key={k} type="button" className="tg" aria-pressed={kind === k} onClick={() => chooseKind(k)}>
                <Icon name={`g-${k}` as IconName} />
                {t.goals[i]}
              </button>
            ))}
          </div>
          <button type="button" className="quiet-btn" onClick={() => finish(false)}>
            {t.noGoal}
          </button>
        </>
      )}

      {step === 2 && kind && (
        <>
          <Gullak share={0.12} beat={amount} />
          <input className="name" type="text" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} aria-label={t.goalName} placeholder={t.goalName} />
          <Money label={ask} value={amount} onChange={setAmount} picks={AMOUNTS[kind]} />
          <p className="q">{amount >= 100 ? t.inMonths(inr(aWeek(months)), months) : ""}</p>
          <button type="button" className="btn" disabled={amount < 100} onClick={() => finish(true)}>
            {edit ? t.ok : t.begin}
          </button>
        </>
      )}
    </div>
  );
}
