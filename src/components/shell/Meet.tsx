"use client";

import Link from "next/link";
import type { Cut } from "@/lib/ledger-view";
import { inr } from "@/lib/ledger-view";
import { BigLine } from "./Line";
import { Said, useShell } from "./Shell";

/** One number and one line from Bhai, who stands below. Home and Nivesh both use it. */
export function Meet({ number, line, wideLine = "" }: { number?: { amount: number; cut: Cut; label: string; href: string } | null; line: React.ReactNode; wideLine?: React.ReactNode }) {
  const { saying, wide } = useShell();
  return (
    <div className="meet">
      {number && (
        <Link href={number.href} className={`big num ${number.cut === "barbaad" ? "waste" : ""}`}>
          <span className="sr">{number.label} </span>
          {inr(number.amount)}
          <BigLine cut={number.cut} />
        </Link>
      )}
      {/* On a wide screen Bhai talks from his own panel, so the page only names the number. */}
      <p className="line">{wide ? wideLine : saying ? <Said saying={saying} /> : line}</p>
    </div>
  );
}
