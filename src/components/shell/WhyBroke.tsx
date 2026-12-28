"use client";

import { useRef, useState } from "react";
import { isSpend } from "@/lib/ledger-sync";
import { monthKey, parts } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";
import { Face } from "./art";
import { Amount } from "./Line";
import { useShell } from "./Shell";

/** "Why am I broke?": Bhai reads the ledger and gives one verdict. */
export function WhyBroke() {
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
