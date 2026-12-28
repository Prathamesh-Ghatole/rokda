"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Cut } from "@/lib/ledger-view";
import { inr } from "@/lib/ledger-view";

/* One line under an amount, three states: straight = vasool, wavy = barbaad, dotted = undecided. */

export const stillMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A wave from x0 to x1. Amplitude 0 is a straight line. */
function wave(x0: number, x1: number, amp: number, y: number, len: number) {
  const n = Math.max(1, Math.round((x1 - x0) / (len / 2)));
  const s = (x1 - x0) / n;
  return Array.from({ length: n }).reduce<string>((d, _, i) => `${d}q${s / 2} ${(i % 2 ? -2 : 2) * amp} ${s} 0`, `M${x0} ${y}`);
}

/** Width of an element, kept current as fonts load and text changes. */
export function useWidth<T extends HTMLElement | SVGElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const seen = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  return [ref, width] as const;
}

export const Shape = ({ cut }: { cut: Cut }) => (
  <svg className="shp" viewBox="0 0 48 14" aria-hidden="true">
    <path d={cut === "barbaad" ? wave(3, 45, 3.6, 7, 14) : "M3 7H45"} />
  </svg>
);

export const BigStroke = ({ cut, x, w, faded }: { cut: Cut; x: number; w: number; faded?: boolean }) =>
  w > 6 ? <path className={`stroke big-stroke ${cut}`} opacity={faded ? 0.2 : 1} d={wave(x + 3, x + w - 3, cut === "barbaad" ? 5 : 0, 8, 18)} /> : null;

/** The big line under a single number. */
export function BigLine({ cut }: { cut: Cut }) {
  const [ref, w] = useWidth<SVGSVGElement>();
  return (
    <svg ref={ref} className="under-big" aria-hidden="true">
      <BigStroke cut={cut} x={0} w={w} />
    </svg>
  );
}

/** A row's amount with its line. Changing the mark plucks the line and bounces the digits. */
export function Amount({ value, cut }: { value: number; cut: Cut }) {
  const [text, w] = useWidth<HTMLSpanElement>();
  const path = useRef<SVGPathElement>(null);
  const last = useRef(cut);

  useLayoutEffect(() => {
    const p = path.current;
    if (!p || w < 4) return;
    const end = cut === "barbaad" ? 2.6 : 0;
    const rest = () => p.setAttribute("d", wave(1.5, w - 1.5, end, 5, 11));
    const changed = last.current !== cut;
    last.current = cut;
    rest();
    if (!changed || cut === "none" || stillMotion()) return;

    [...text.current!.children].forEach((digit, i) =>
      digit.animate(
        cut === "barbaad"
          ? [
              { transform: "none" },
              { transform: `translateY(${5 + (i % 2) * 3}px) rotate(${i % 2 ? 16 : -13}deg)`, offset: 0.35 },
              { transform: `translateY(4px) rotate(${i % 2 ? 9 : -8}deg)`, offset: 0.65 },
              { transform: "none" },
            ]
          : [{ transform: "none" }, { transform: "translateY(-7px) scale(1.16)", offset: 0.35 }, { transform: "none" }],
        cut === "barbaad" ? { duration: 440, delay: i * 28, easing: "ease-out" } : { duration: 260, delay: i * 26, easing: "cubic-bezier(.3,1.5,.5,1)" },
      ),
    );
    const t0 = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const k = (now - t0) / 480;
      if (k >= 1) return rest();
      if (cut === "vasool") p.setAttribute("d", `M1.5 5Q${w / 2} ${5 + 12 * Math.cos(k * 22) * Math.exp(-k * 4.5)} ${w - 1.5} 5`);
      else p.setAttribute("d", wave(1.5, w - 1.5, end * (1 + 1.8 * Math.sin(k * 9) * Math.exp(-k * 3)) * Math.min(1, k * 5), 5, 11));
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [w, cut, text]);

  return (
    <span className="amt num">
      <span ref={text}>
        {[...inr(value)].map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </span>
      <svg width={w} aria-hidden="true">
        <path ref={path} className={`stroke ${cut}`} />
      </svg>
    </span>
  );
}
