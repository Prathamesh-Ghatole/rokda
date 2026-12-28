/* Rokda bhai's gold chain on a canvas. The links hang, swing when tugged, stretch into the live
   waveform while he listens, and gather into three groups while he works. It only draws while moving. */

export type ChainState = { voice: "idle" | "listening" | "working" | "error"; big: boolean; scale: number };
export type Chain = ReturnType<typeof createChain>;

const HEIGHT = 150;
const TOP = 50; // the canvas starts this far above the shirt

export function createChain(canvas: HTMLCanvasElement, pendant: HTMLElement, state: () => ChainState) {
  const g = canvas.getContext("2d")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  // a: swing, b: bob, and how far the chain is into each shape: m voice, k around his neck, g grouped
  const S = { a: 0, va: 0, b: 0, vb: 0, m: 0, k: 0, g: 0 };
  const history = new Array<number>(40).fill(0);
  let raf = 0, last = 0, width = 0, lean = 0, level = 0, stepped = 0;

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    const { voice, big } = state();
    const tm = voice === "listening" || voice === "working" ? 1 : 0;
    const tk = big && !tm ? 1 : 0;
    const tg = voice === "working" ? 1 : 0;
    if (reduced.matches) Object.assign(S, { a: 0, b: 0, va: 0, vb: 0, m: tm, k: tk, g: tg });
    else {
      S.va += (-(S.a - lean) * 95 - S.va * 6.5) * dt;
      S.a = Math.max(-0.21, Math.min(0.21, S.a + S.va * dt));
      S.vb += (-S.b * 230 - S.vb * 11) * dt;
      S.b = Math.max(-14, Math.min(16, S.b + S.vb * dt));
      const e = 1 - Math.exp(-dt * 15);
      S.m += (tm - S.m) * e;
      S.k += (tk - S.k) * e;
      S.g += (tg - S.g) * (1 - Math.exp(-dt * 7));
    }
    if (voice === "listening" && now - stepped > (reduced.matches ? 400 : 42)) {
      stepped = now;
      history.unshift(level);
      history.pop();
    } else if (!tm) history.fill(0);
    draw(now);
    const swinging = Math.abs(S.a - lean) + Math.abs(S.va) + Math.abs(S.b) / 9 + Math.abs(S.vb) / 30 > 0.004;
    if (tm || lean || swinging || Math.abs(S.m - tm) + Math.abs(S.k - tk) + Math.abs(S.g - tg) > 0.003) raf = requestAnimationFrame(tick);
  }

  function draw(now: number) {
    const { voice, scale } = state();
    g.clearRect(0, 0, width, HEIGHT);
    const c = width / 2, px = c - Math.sin(S.a) * 14, py = TOP + 16 + S.b;
    pendant.style.transform = `translate(${(px - c).toFixed(2)}px,${S.b.toFixed(2)}px) rotate(${S.a.toFixed(3)}rad)`;
    const spread = c + 6, ex = spread + (50 * scale - spread) * S.k, ey = TOP + 2 - S.k * 27 * scale;
    const n = Math.max(24, Math.round(c / 7.2)), sag = 13 * (1 - S.k * 0.6);
    const stride = Math.max(1, Math.round(7 / (Math.hypot(c + ex - px, ey - py) / n)));
    g.lineCap = "round";
    for (const side of [-1, 1])
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1); // 0 at the pendant, 1 at the shoulder
        const hx = px + (c + side * ex - px) * u, hy = py + (ey - py) * u + Math.sin(u * Math.PI) * sag;
        let wx = c + side * (30 + (c - 34) * ((i + 0.5) / n)), wy = TOP + 48;
        const h = voice === "listening" ? history[Math.min(39, i)] * (1 - u * 0.55) * 66 : 0;
        if (S.g > 0.01) {
          const group = ((i + (side > 0 ? 1 : 0)) % 3) - 1, r = Math.floor(i / 1.5), turn = now / 420 + i * 0.9 + side;
          const ox = c + group * width * 0.27 + (reduced.matches ? ((r % 6) - 2.5) * 9 : Math.cos(turn) * (8 + (r % 7) * 3));
          const oy = TOP + 48 + (reduced.matches ? ((r % 3) - 1) * 9 : Math.sin(turn) * (6 + (r % 5) * 3));
          wx += (ox - wx) * S.g;
          wy += (oy - wy) * S.g;
        }
        const x = hx + (wx - hx) * S.m, y = hy + (wy - hy) * S.m;
        if (S.m > 0.5 || S.g > 0.01) {
          g.strokeStyle = i % 3 ? "#ffbf1f" : "#ffd768";
          g.lineWidth = (i % 3 ? 2.7 : 3.7) * (1 - S.m * (1 - S.g) * 0.36) * 2;
          g.beginPath();
          g.moveTo(x, y - h / 2);
          g.lineTo(x, y + h / 2 + 0.01);
          g.stroke();
          continue;
        }
        // Interlocked links: an open ring, then the same ring seen edge-on.
        if (i % stride) continue;
        const edge = 1 - S.m * 2;
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(ey - py + Math.PI * Math.cos(u * Math.PI) * sag, c + side * ex - px));
        g.beginPath();
        if ((i / stride) % 2) {
          g.strokeStyle = "#ffbf1f";
          g.lineWidth = 2.6;
          g.moveTo(-4.6 * edge, 0);
          g.lineTo(4.6 * edge, 0);
        } else {
          g.strokeStyle = "#ffd768";
          g.lineWidth = 2;
          g.ellipse(0, 0, 5.4 * edge + 0.1, 3.4, 0, 0, 7);
        }
        g.stroke();
        g.restore();
      }
  }

  const resize = new ResizeObserver(([e]) => {
    const d = Math.min(3, devicePixelRatio || 1);
    width = e.contentRect.width;
    canvas.width = width * d;
    canvas.height = HEIGHT * d;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${HEIGHT}px`;
    g.setTransform(d, 0, 0, d, 0, 0);
    wake();
  });
  resize.observe(canvas.parentElement!);
  reduced.addEventListener("change", wake);

  return {
    wake,
    /** Sideways push and downward tug. */
    kick(a: number, b: number) {
      if (reduced.matches) return;
      S.va += a * 7;
      S.vb += b * 13;
      wake();
    },
    /** The pendant leans with a row while it is being swiped. */
    lean(v: number) {
      lean = reduced.matches ? 0 : Math.max(-0.2, Math.min(0.2, v));
      wake();
    },
    level(v: number) {
      level = v;
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = -1; // nothing can wake it again
      resize.disconnect();
      reduced.removeEventListener("change", wake);
    },
  };
}
