"use client";

import React from "react";
import { useCountUp } from "@/lib/countup";
import { useRokda } from "@/lib/store";

interface RupeeProps {
  amount: number;
  leak?: boolean;
  size?: number | string;
  color?: string;
  weight?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The Rokda ₹ Lockup:
 * - ₹ glyph in Bricolage Grotesque 800 with 1px tracking kern
 * - Digits in JetBrains Mono tabular-nums with 400ms easeOutQuart count-up
 * - Optional Devanagari numerals (१,२,३) when enabled in Settings
 * - Optional tiny sindoor red "leak dot" prefix when matched to a repeat-UPI in the ledger
 */
export function Rupee({
  amount,
  leak = false,
  size,
  color,
  weight = 800,
  className = "",
  style,
}: RupeeProps) {
  const animated = useCountUp(Math.round(amount), 400);
  let useDeva = false;
  try {
    const { state } = useRokda();
    useDeva = Boolean(state.devanagariDigits);
  } catch {
    useDeva = false;
  }

  const locale = useDeva ? "hi-IN-u-nu-deva" : "en-IN";
  const formatted = Math.abs(animated).toLocaleString(locale);
  const isNeg = animated < 0;

  return (
    <span
      className={`rokda-rupee ${className}`.trim()}
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        fontSize: size,
        color,
        fontWeight: weight,
        lineHeight: 1.1,
        ...style,
      }}
    >
      {leak && (
        <span
          className="leak-dot"
          title="Repeat UPI leak"
          aria-label="Repeat UPI leak"
        />
      )}
      {isNeg && <span className="rupee-digits">-</span>}
      <span className="rupee-symbol">₹</span>
      <span className="rupee-digits">{formatted}</span>
    </span>
  );
}
