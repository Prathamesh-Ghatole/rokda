"use client";

import { useState } from "react";
import Link from "next/link";
import { Meet } from "@/components/shell/Meet";
import { TopBar, useShell } from "@/components/shell/Shell";
import { weekSpendInr } from "@/lib/ledger-sync";
import { homeLine, inr } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";

export default function HomePage() {
  const { state, triggerLivePopup } = useRokda();
  const [busy, setBusy] = useState(false);
  const { t, gmail } = useShell();
  const caught = gmail.caught.length;
  const today = homeLine(state.transactions, t);
  const label = today?.cut === "none" ? t.today : t.homeK;
  const left = Math.round(state.weeklyBudgetInr - weekSpendInr(state.transactions));
  const tempt = async () => {
    setBusy(true);
    await triggerLivePopup("meme");
    setBusy(false);
  };
  return (
    <>
      <TopBar title={t.nav[0]} />
      <Meet number={today && { ...today, label, href: today.amount ? `/bkl?mark=${today.cut}` : "/bkl" }} line={caught ? <Link href="/bkl">{t.caught(caught)}</Link> : (today?.line ?? t.start)} wideLine={caught ? <Link href="/bkl">{t.caught(caught)}</Link> : ""}>
        {today && state.weeklyBudgetInr > 0 && (
          <Link href="/settings" className={left < 0 ? "over" : undefined}>
            {left < 0 ? t.over(inr(-left)) : t.left(inr(left))}
          </Link>
        )}
        {!state.nudgesPaused && (
          <button type="button" className="chip" onClick={tempt} disabled={busy}>
            {busy ? t.work : t.tempt}
          </button>
        )}
      </Meet>
    </>
  );
}
