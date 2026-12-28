"use client";

import { useEffect, useRef } from "react";
import { Bhai, Pendant } from "./art";
import { createChain, type Chain } from "./chain";
import type { Mood } from "./Shell";

/** Bhai in person, with whatever you can tap laid out on his shirt. The chain swings each time `beat` changes. */
export function Stand({ mood, scale, beat, children }: { mood: Mood; scale: number; beat?: string; children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pendant = useRef<HTMLSpanElement>(null);
  const chain = useRef<Chain | null>(null);
  const size = useRef(scale);
  size.current = scale;
  useEffect(() => {
    const c = (chain.current = createChain(canvas.current!, pendant.current!, () => ({ voice: "idle", big: true, scale: size.current })));
    return () => c.stop();
  }, []);
  useEffect(() => chain.current?.kick(0.5, 8), [beat]);
  useEffect(() => chain.current?.wake(), [scale]);
  return (
    <div className="stand" style={{ "--s": scale } as React.CSSProperties}>
      <div className="bhai" data-mood={mood} aria-hidden="true">
        <Bhai />
      </div>
      <div className="shirt">
        <canvas ref={canvas} className="chain" aria-hidden="true" />
        <span ref={pendant} className="pend" aria-hidden="true">
          <Pendant />
        </span>
        <div className="on">{children}</div>
      </div>
    </div>
  );
}
