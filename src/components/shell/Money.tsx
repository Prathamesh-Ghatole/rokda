"use client";

import { useId } from "react";
import { inr } from "@/lib/ledger-view";
import type { Bar, Pot } from "@/lib/plan";

/* The three pictures of money: chains for budgets, a clay pot for savings, bars for days. */

const CX = 171, TOP = 12;
/** Points at even distances along the lower half of an ellipse, left to right. */
function along(rx: number, ry: number, count: number) {
  const steps = 400, pts: [number, number][] = [], len = [0];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * (1 - i / steps);
    pts.push([CX + rx * Math.cos(a), TOP + ry * Math.sin(a)]);
    if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const at = (share: number) => pts[Math.max(0, len.findIndex((l) => l >= share * len[steps] - 1e-6))];
  return { at, beads: Array.from({ length: count }, (_, i) => at((i + 0.5) / count)) };
}
// Rounded so the server and the browser write the same markup.
const px = (n: number) => Math.round(n * 10) / 10;
const RINGS = { week: along(140, 134, 30), month: along(163, 158, 62) };

function Beads({ kind, pot, mark }: { kind: "week" | "month"; pot: Pot; mark: string }) {
  const { at, beads } = RINGS[kind];
  const big = kind === "week";
  // A bead goes only when all of its share is spent, and the first one as soon as anything is.
  const gone = pot.left <= 0 ? beads.length : Math.min(beads.length - 1, Math.max(pot.gone ? 1 : 0, Math.floor(pot.gone * beads.length)));
  // Saved beads turn the pot's colour: that money left the chain, but it was not spent.
  const kept = pot.left <= 0 || !pot.budget ? 0 : Math.min(gone, Math.round((pot.saved / pot.budget) * beads.length));
  const [x, y] = at(Math.min(1, pot.passed - (big ? 0.5 / 7 : 0)));
  return (
    <g className={kind} data-over={pot.left < 0 ? "" : undefined}>
      {beads.map(([bx, by], i) => (
        <circle key={i} cx={px(bx)} cy={px(by)} r={big ? 5.5 : 2.6} className={i < gone - kept ? "gone" : i < gone ? "kept" : "gold"} />
      ))}
      <rect x={px(x - (big ? 19 : 11))} y={px(y - 11)} width={big ? 38 : 22} height="22" rx="11" className="now" />
      <text x={px(x)} y={px(y)} dy=".36em" fontSize={!big ? 12 : /[\u0c80-\u0cff]/.test(mark) ? 10 : 13}>
        {mark}
      </text>
    </g>
  );
}

/** Two gold chains: the thick one is the week, the fine one the month. A bead empties when its share is spent, and turns the pot's colour when it is saved. The dark tag is today: gold reaching past it means money in hand. */
export function Chains({ week, month, loc, label, children }: { week: Pot; month: Pot; loc: string; label: string; children: React.ReactNode }) {
  const now = new Date();
  return (
    <div className="chains">
      <svg viewBox="0 0 342 182" role="img" aria-label={label}>
        <Beads kind="month" pot={month} mark={String(now.getDate())} />
        <Beads kind="week" pot={week} mark={now.toLocaleDateString(loc, { weekday: "short" })} />
      </svg>
      <div className="bowl">{children}</div>
    </div>
  );
}

const POT = "M36 23C9 31 3 55 9 74 14 91 29 98 50 98S86 91 91 74C97 55 91 31 64 23Z";
/** A gullak, the clay pot Indian kids save in. `share` is how full it is; a coin drops in when `beat` changes. */
export function Gullak({ share, beat }: { share: number; beat?: number }) {
  const id = useId();
  const full = Math.max(0, Math.min(1, share));
  const top = 98 - 72 * full;
  return (
    <svg className="gullak" viewBox="0 -14 100 114" aria-hidden="true">
      <clipPath id={id}>
        <path d={POT} />
      </clipPath>
      <path d="M41 24C41 14 45 13 50 13S59 14 59 24Z" className="neck" />
      <circle cx="50" cy="9" r="6" className="neck" />
      <path d={POT} className="clay" />
      <g clipPath={`url(#${id})`}>
        {full > 0 && (
          <g className="fill" style={{ transform: `translateY(${px(top)}px)` }}>
            <rect y="0" width="100" height="100" />
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse key={i} cx={2 + i * 12} cy={i % 2 ? 0 : 2} rx="8" ry="4" />
            ))}
          </g>
        )}
      </g>
      <rect x="36" y="33" width="28" height="5" rx="2.5" className="slot" />
      {beat ? <circle key={beat} cx="50" cy="35" r="8" className="coin" /> : null}
    </svg>
  );
}

/** Spending per day. The wavy-line orange is what was marked barbaad; a pale bar behind is the same day a week ago. */
export function Bars({ days, was, line, loc, picked, onPick }: { days: Bar[]; was?: Bar[]; line?: number; loc: string; picked?: number; onPick?: (i: number) => void }) {
  const top = Math.max(line ?? 0, 1, ...days.map((d) => d.all), ...(was ?? []).map((d) => d.all));
  const h = (n: number) => `${(n / top) * 100}%`;
  const thin = days.length > 7;
  const Cell = onPick ? "button" : "span";
  return (
    <div
      className="bars"
      data-thin={thin || undefined}
      onPointerMove={(e) => {
        // Thirty bars are too thin to hit one by one, so sliding along them picks the nearest day.
        const box = e.currentTarget.getBoundingClientRect();
        const i = Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - box.left) / box.width) * days.length)));
        if (onPick && i !== picked && !days[i].future) onPick(i);
      }}
    >
      {line ? <i className="limit" style={{ bottom: `calc(24px + (100% - 24px) * ${line / top})` }} /> : null}
      {days.map((d, i) => (
        <Cell
          key={i}
          className="bar"
          data-today={d.today || undefined}
          {...(onPick && {
            type: "button" as const,
            disabled: d.future,
            "aria-pressed": picked === i,
            "aria-label": `${d.at.toLocaleDateString(`${loc}-u-nu-latn`, { weekday: "long", day: "numeric", month: "long" })}, ${inr(d.all)}`,
            onClick: () => onPick(i),
          })}
        >
          <span className="col">
            {was && <i className="was" style={{ height: h(was[i]?.all ?? 0) }} />}
            {d.all > 0 && (
              <i className="sum" style={{ height: h(d.all) }}>
                {d.barbaad > 0 && <b style={{ height: `${(d.barbaad / d.all) * 100}%` }} />}
              </i>
            )}
          </span>
          <span className="day-l">{!thin ? d.at.toLocaleDateString(loc, { weekday: "narrow" }) : d.at.getDate() % 7 === 1 ? d.at.getDate() : ""}</span>
        </Cell>
      ))}
    </div>
  );
}
