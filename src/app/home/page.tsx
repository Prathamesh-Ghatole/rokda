"use client";

import { Meet } from "@/components/shell/Meet";
import { TopBar, useShell } from "@/components/shell/Shell";
import { homeLine } from "@/lib/ledger-view";
import { useRokda } from "@/lib/store";

export default function HomePage() {
  const { state } = useRokda();
  const { t } = useShell();
  const today = homeLine(state.transactions, t);
  const label = today?.cut === "none" ? t.today : t.homeK;
  return (
    <>
      <TopBar title={t.nav[0]} />
      <Meet number={today && { ...today, label, href: today.amount ? `/bkl?mark=${today.cut}` : "/bkl" }} line={today?.line ?? t.start} wideLine={today ? label : ""} />
    </>
  );
}
