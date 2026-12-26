"use client";

import { useEffect, useRef, useState } from "react";

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/**
 * Animates a numeric value from previous to target over durationMs via requestAnimationFrame.
 * Honors prefers-reduced-motion by snapping immediately.
 */
export function useCountUp(target: number, durationMs = 400): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = target;

    if (startVal === target) {
      setDisplay(target);
      return;
    }

    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = easeOutQuart(progress);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

/** Pure helper: round-up delta to nearest ₹10 (e.g. ₹18 -> ₹2, ₹125 -> ₹5, ₹20 -> ₹0) */
export function calcRoundUpDelta(amountInr: number): number {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return 0;
  const rem = Math.round(amountInr) % 10;
  return rem === 0 ? 0 : 10 - rem;
}
