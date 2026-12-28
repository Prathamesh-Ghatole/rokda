"use client";

import Link from "next/link";
import { TopBar, useShell } from "@/components/shell/Shell";

export default function NotFound() {
  const { t } = useShell();
  return (
    <>
      <TopBar title="Rokda" back="/home" />
      <p className="none">{t.lost}</p>
      <p className="none">
        <Link className="btn" href="/home">
          {t.nav[0]}
        </Link>
      </p>
    </>
  );
}
