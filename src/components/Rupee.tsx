"use client";

import React from "react";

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
 * - Digits in JetBrains Mono tabular-nums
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
  const formatted = Math.abs(Math.round(amount)).toLocaleString("en-IN");
  const isNeg = amount < 0;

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
