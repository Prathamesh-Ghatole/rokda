"use client";

import { Meet } from "@/components/shell/Meet";
import { TopBar, useShell } from "@/components/shell/Shell";
import { monthKey, parts } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";

/** Coming soon. Until then it shows the money that could have been invested: this month's waste. */
export default function NiveshPage() {
  const { state } = useRokda();
  const { t } = useShell();
  const month = monthKey(new Date());
  const wasted = parts(state.transactions.filter((tx) => monthKey(tx.createdAt) === month)).barbaad;
  return (
    <>
      <TopBar title={t.nav[3]} />
      <Meet number={wasted ? { amount: wasted, cut: "barbaad", label: t.seeWasted, href: "/bkl?mark=barbaad" } : null} line={wasted ? t.ns : t.ns0} wideLine={wasted ? t.barbaad : ""} />
    </>
  );
}
