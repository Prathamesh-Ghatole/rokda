"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Bhai, Icon, Pendant, TagIcon } from "@/components/shell/art";
import { createChain, type Chain, type ChainState } from "@/components/shell/chain";
import { Amount, BigLine, BigStroke, Shape, stillMotion, useWidth } from "@/components/shell/Line";
import { FONTS, onViewport, type Mood } from "@/components/shell/Shell";
import { Stand } from "@/components/shell/Stand";
import { getCopy, LANGS, type Copy } from "@/lib/copy";
import { inr, lineParts, parts, type Cut } from "@/lib/ledger-view";
import { startPhoneRingtone, stopPhoneRingtone } from "@/lib/ringtone";
import { useRokda } from "@/lib/store";
import { landingCopy } from "./copy";
import "./landing.css";

const LEDGER_KEY = "rokda_fin_v1"; // written by lib/store
const useMedia = (query: string) => useSyncExternalStore(onViewport, () => matchMedia(query).matches, () => false);

export function useWords() {
  const { state } = useRokda();
  return { t: getCopy(state.appLang), l: landingCopy(state.appLang) };
}

/** Starts the demo the way the app's own first screen does, keeping the language picked here. */
function useDemo() {
  const { state, loginAsJohnDoe, setAppLang, setPersonaId } = useRokda();
  return () => {
    loginAsJohnDoe();
    setAppLang(state.appLang);
    setPersonaId(state.appLang === "kn-IN" ? "macha" : "vasooli");
  };
}

/** A link into the app. Newcomers land inside the demo instead of on the sign-in screen. */
function AppLink({ to = "/home", ...rest }: { to?: string } & Omit<React.ComponentProps<"a">, "href">) {
  const { state, hydrated } = useRokda();
  const router = useRouter();
  const demo = useDemo();
  return (
    <a
      {...rest}
      href={to}
      onClick={(e) => {
        // People already in get a full page load, which also picks up whatever they did in the phone above.
        if (!hydrated || state.onboarded || state.signedIn || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        demo();
        router.push(to);
      }}
    />
  );
}

/** True once most of an element has been on screen. */
function useSeen<T extends HTMLElement>(threshold = 0.5) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

export function Landing() {
  const { state, setAppLang } = useRokda();
  const { t, l } = useWords();
  const frame = useRef<HTMLIFrameElement>(null);

  const pickLang = (code: (typeof LANGS)[number]["code"]) => {
    // This page saves its own copy of the ledger when the language changes. Keep what was logged in the phone.
    const ledger = localStorage.getItem(LEDGER_KEY);
    setAppLang(code);
    if (frame.current)
      setTimeout(() => {
        if (ledger) localStorage.setItem(LEDGER_KEY, ledger);
        frame.current?.contentWindow?.location.reload();
      });
  };

  return (
    <div className={`rk ld ${FONTS}`} lang={t.html} data-voice="idle">
      <a className="skip" href="#rokda">{l.skip}</a>
      <header className="top">
        <span className="lab">Rokda</span>
        {LANGS.map((x) => (
          <button key={x.code} type="button" className="lng" lang={x.lang} aria-pressed={getCopy(x.code) === t} onClick={() => pickLang(x.code)}>
            {x.name}
          </button>
        ))}
      </header>
      <main id="rokda">
        <Hero frame={frame} key={state.appLang === "en" ? "hinglish" : state.appLang} />
        <Voice />
        <Messages />
        <Stop />
        <Split />
        <Brain />
      </main>
    </div>
  );
}

/** Two halves of one sentence, one per line. */
export const Lines = ({ text }: { text: string }) => text.split("\n").map((s, i) => <span key={i}>{s} </span>);

/** Room left for Bhai's head once the words and buttons have theirs. */
const heroScale = () =>
  matchMedia("(min-width: 1000px)").matches
    ? Math.max(0.9, Math.min(2.1, (innerHeight - 512) / 217, innerWidth / 640))
    : Math.max(0.7, Math.min(1.7, innerWidth / 230, (innerHeight - 556) / 217));

function Hero({ frame }: { frame: React.RefObject<HTMLIFrameElement | null> }) {
  const { state, hydrated } = useRokda();
  const { t, l } = useWords();
  const demo = useDemo();
  const scale = useSyncExternalStore(onViewport, heroScale, () => 1);
  const phone = useMedia("(min-width: 1000px)");
  const [mood, setMood] = useState<Mood>("cool");
  const inside = state.onboarded || state.signedIn;
  const guest = !state.signedIn || /demo|john\.doe/.test(state.userEmail);

  // The phone runs the real app, which needs a demo account. Only screens that show the phone make one.
  useEffect(() => {
    if (!phone || !hydrated || inside) return;
    let left = false;
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => !left && !d?.authenticated && demo());
    return () => {
      left = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, hydrated, inside]);

  // Bhai looks over his shades once, then settles.
  useEffect(() => {
    const ids = [setTimeout(() => setMood("peer"), 900), setTimeout(() => setMood("happy"), 2600)];
    return () => ids.forEach(clearTimeout);
  }, []);

  const [first, second] = t.hello.split("\n");
  return (
    <section className="hero-s">
      <div className="pitch">
        <h1>
          <span className="wob">
            {first}
            <BigLine cut="barbaad" />
          </span>{" "}
          <span>
            {second}
            <BigLine cut="vasool" />
          </span>
        </h1>
        <p>{l.sub}</p>
      </div>
      <Stand mood={mood} scale={scale} beat={mood}>
        <AppLink className="btn" onPointerEnter={() => setMood("peer")} onPointerLeave={() => setMood("happy")} onFocus={() => setMood("peer")} onBlur={() => setMood("happy")}>
          {inside ? l.open : t.demo}
        </AppLink>
        <p className="also">
          {guest && (
            <a className="quiet" href="/api/auth/google?next=%2Fhome">
              {t.google}
            </a>
          )}
          <a className="quiet" href="/install">
            {l.app}
          </a>
        </p>
      </Stand>
      {phone && (
        <div className="phone">
          <p>{l.live}</p>
          <div>{inside && <iframe ref={frame} src="/bkl" title={l.frame} allow="microphone; camera" />}</div>
        </div>
      )}
    </section>
  );
}

/* One breath, three languages. A word with a row number is where that expense lands. */
const SAID: { text: string; lang: string; row?: number }[] = [
  { text: "Subah", lang: "hi-Latn" },
  { text: "auto", lang: "hi-Latn" },
  { text: "₹80,", lang: "hi-Latn", row: 0 },
  { text: "ಮಧ್ಯಾಹ್ನ", lang: "kn" },
  { text: "ದೋಸೆ", lang: "kn" },
  { text: "₹140,", lang: "kn", row: 1 },
  { text: "और", lang: "hi" },
  { text: "रात", lang: "hi" },
  { text: "को", lang: "hi" },
  { text: "मोमो", lang: "hi" },
  { text: "₹90", lang: "hi", row: 2 },
];
const SPENT = [
  { amount: 80, tag: "Travel" },
  { amount: 140, tag: "Food & drinks" },
  { amount: 90, tag: "Food & drinks" },
];

function Voice() {
  const { t, l } = useWords();
  const [box, seen] = useSeen<HTMLUListElement>(0.15);
  const [words, setWords] = useState(SAID.length);
  const [marks, setMarks] = useState<Cut[]>(["none", "none", "none"]);
  const [line, w] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pendant = useRef<HTMLSpanElement>(null);
  const chain = useRef<Chain | null>(null);
  const chainState = useRef<ChainState>({ voice: "idle", big: false, scale: 1 });
  const talking = words < SAID.length;

  useEffect(() => {
    const c = (chain.current = createChain(canvas.current!, pendant.current!, () => chainState.current));
    if (!stillMotion()) setWords(0);
    return () => c.stop();
  }, []);

  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!seen || (stillMotion() && !run)) return;
    let n = 0;
    setWords(0);
    setMarks(["none", "none", "none"]);
    chainState.current.voice = "listening";
    chain.current?.wake();
    const level = setInterval(() => chain.current?.level(0.25 + Math.random() * 0.75), 90);
    const stop = () => {
      clearInterval(level);
      clearInterval(speak);
      chainState.current.voice = "idle";
      chain.current?.level(0);
      chain.current?.kick(0.4, 9);
    };
    const speak = setInterval(() => {
      setWords(++n);
      if (n >= SAID.length) stop();
    }, 330);
    return stop;
  }, [seen, run]);

  const landed = SAID.filter((s, i) => s.row !== undefined && i < words).length;
  const mark = (i: number, cut: Cut) => {
    setMarks((m) => m.map((x, j) => (j === i ? cut : x)));
    chain.current?.kick(cut === "vasool" ? 0.25 : -0.5, 6);
  };
  const next = talking ? -1 : marks.indexOf("none");
  const sum = parts(SPENT.map((s, i) => ({ id: String(i), amountInr: s.amount, mark: marks[i] === "none" ? undefined : marks[i], kind: "expense" }) as never));

  return (
    <section className="voice-s" aria-labelledby="h-voice">
      <div className="shirt">
        <h2 id="h-voice">
          <Lines text={l.voice} />
        </h2>
        <p className="spoken" aria-label={SAID.map((s) => s.text).join(" ")}>
          {SAID.map((s, i) => (
            <span key={i} lang={s.lang} data-on={i < words || undefined} className={s.row === undefined ? "" : "num"} aria-hidden="true">
              {s.text}{" "}
            </span>
          ))}
        </p>
        <div className="neck" data-talking={talking || undefined}>
          <canvas ref={canvas} className="chain" aria-hidden="true" />
          <button type="button" className="mic" aria-label={l.play} onClick={() => setRun((n) => n + 1)}>
            <span ref={pendant} className="pend">
              <Pendant />
            </span>
          </button>
        </div>
        <p className="eg">{l.voiceEg}</p>
      </div>
      <div className="book">
        <ul ref={box}>
          {SPENT.map((s, i) => (
            <li key={i} className={i < landed ? "row fresh" : "row out"}>
              <div className="face">
                <TagIcon tag={s.tag} />
                <span className="tx">{l.rows[i]}</span>
                <button type="button" className="mk" aria-label={`${l.rows[i]} ${inr(s.amount)}, ${marks[i] === "none" ? t.dunno : t[marks[i]]}. ${t.change}`} onClick={() => mark(i, marks[i] === "vasool" ? "barbaad" : "vasool")}>
                  <Amount value={s.amount} cut={marks[i]} />
                </button>
              </div>
              {i === next && (
                <div className="two">
                  <div className="pair">
                    {(["vasool", "barbaad"] as const).map((cut) => (
                      <button key={cut} type="button" className={cut} onClick={() => mark(i, cut)}>
                        <Shape cut={cut} />
                        {t[cut]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="sum-line" ref={line} data-on={(!talking && next < 0) || undefined}>
          <svg aria-hidden="true">
            {lineParts(sum, w).map((p) => (
              <BigStroke key={p.cut} {...p} />
            ))}
          </svg>
          {lineParts(sum, w).map((p) => (
            <span key={p.cut} style={{ left: p.x }}>
              {p.cut !== "none" && t[p.cut]} <b className="num">{inr(sum[p.cut])}</b>
            </span>
          ))}
        </div>
        <AppLink className="go">{l.voiceTry}</AppLink>
      </div>
    </section>
  );
}

const MAILS = [
  { from: "ICICI Bank", before: "Rs.", amount: 389, hit: "389.00", after: " spent on Credit Card XX9012 at Swiggy.", say: (t: Copy) => t.gotIt("₹389") },
  { from: "Amazon Pay", before: "492811 is your OTP for a payment of Rs.1,500. Do not share it.", amount: 0, hit: "", after: "", say: (t: Copy) => t.gotOtp },
  { from: "HDFC Bank", before: "Rs.", amount: 125, hit: "125.00", after: " debited from A/c XX4821 to 3946579679@gpay.", say: (t: Copy) => t.gotAsk("₹125") },
];

function Messages() {
  const { t, l } = useWords();
  const [box, seen] = useSeen<HTMLUListElement>(0.5);
  const [read, setRead] = useState<boolean[]>([false, false, false]);
  const give = (i: number) => setRead((r) => r.map((x, j) => x || j === i));
  // He does the first one himself, so it is clear what a tap does.
  useEffect(() => {
    if (!seen) return;
    const id = setTimeout(() => give(0), 700);
    return () => clearTimeout(id);
  }, [seen]);
  return (
    <section className="mail-s" aria-labelledby="h-mail">
      <div className="intro">
        <h2 id="h-mail">
          <Lines text={l.mail} />
        </h2>
        <p>{l.mailEg}</p>
        <AppLink to="/email" className="go">
          {l.mailTry}
        </AppLink>
      </div>
      <ul ref={box}>
        {MAILS.map((m, i) => (
          <li key={m.from} data-read={read[i] ? (m.amount ? "kept" : "left") : undefined}>
            <button type="button" onClick={() => give(i)} aria-disabled={read[i] || undefined}>
              <span className="q">{m.from}</span>
              <span className="msg" lang="en">
                <span>
                  {m.before}
                  {m.hit && <mark>{m.hit}</mark>}
                  {m.after}
                </span>
              </span>
            </button>
            <p aria-live="polite">
              {read[i] && (
                <>
                  <span>{m.say(t)}</span>
                  {m.amount > 0 && <Amount value={m.amount} cut="none" />}
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const stopScale = () => Math.max(0.9, Math.min(1.7, innerWidth / 330, innerHeight / 560));

function Stop() {
  const { l } = useWords();
  const scale = useSyncExternalStore(onViewport, stopScale, () => 1);
  const [step, setStep] = useState<0 | 1 | "call" | "after" | "kept">(0);
  const kept = step === "kept";
  const line = kept ? `₹389 ${l.kept}` : step === "after" ? l.after : l.lines[step === 0 ? 0 : 1];
  return (
    <section className="stop-s" aria-labelledby="h-stop">
      <h2 id="h-stop">
        <Lines text={l.nudge} />
      </h2>
      <div className="scene">
        <div className="big num wob" data-step={step}>
          ₹389
          <BigLine cut={kept ? "vasool" : "barbaad"} />
        </div>
        <p className="says" aria-live="polite">
          {line}
        </p>
        <Stand mood={kept ? "happy" : "peer"} scale={scale} beat={String(step)}>
          <button type="button" className="btn" onClick={() => setStep(kept ? 0 : "kept")} hidden={kept}>
            {l.back}
          </button>
          <button
            type="button"
            className="btn deep-btn"
            onClick={() => {
              navigator.vibrate?.(30);
              setStep(step === 0 || kept ? 1 : "call");
            }}
          >
            {l.pay}
          </button>
        </Stand>
      </div>
      {step === "call" && <Call onEnd={() => setStep("after")} />}
    </section>
  );
}

function Call({ onEnd }: { onEnd: () => void }) {
  const { t, l } = useWords();
  const [up, setUp] = useState(false);
  const [sound, setSound] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const end = useRef(onEnd);
  end.current = onEnd;

  useLayoutEffect(() => {
    const d = dialog.current!;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>(".pick")?.focus();
    startPhoneRingtone();
    return () => {
      stopPhoneRingtone();
      d.close();
      back?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="call"
      aria-label={`${l.mummy}. ${t.notReal}`}
      onCancel={(e) => {
        e.preventDefault();
        end.current();
      }}
    >
      <p>{up ? t.sample : t.callIn}</p>
      <h2 className="hero">{l.mummy}</h2>
      <div className="ring" data-ringing={!up || undefined} data-quiet={!sound || undefined} aria-hidden="true">
        {[...new Intl.Segmenter().segment(l.mummy)][0].segment}
      </div>
      <p className="said" lang={l.heard.startsWith("Arre") ? "hi-Latn" : undefined}>
        {up && l.heard}
      </p>
      <audio ref={audio} src="/audio/landing-mummy-call.mp3" preload="auto" muted={!sound} onEnded={() => end.current()} />
      <div className="keys">
        {up ? (
          <button type="button" onClick={() => setSound(!sound)} aria-label={sound ? t.mute : t.unmute}>
            <Icon name={sound ? "sound" : "silent"} />
          </button>
        ) : (
          <button
            type="button"
            className="pick"
            aria-label={t.accept}
            onClick={() => {
              stopPhoneRingtone();
              setUp(true);
              // If the browser refuses, her words are still on screen.
              audio.current?.play().catch(() => {});
            }}
          >
            <Icon name="phone" />
          </button>
        )}
        <button type="button" className="hang" onClick={() => end.current()} aria-label={t.decline}>
          <Icon name="phone" />
        </button>
      </div>
      <p className="q">{l.own}</p>
    </dialog>
  );
}

const BILL = 4800;

function Split() {
  const { l } = useWords();
  const names = [l.you, "Rishabh", "Monalisa", "Pratham", "Laxmi"];
  const [out, setOut] = useState<number[]>([]);
  const share = BILL / (names.length - out.length);
  return (
    <section className="split-s" aria-labelledby="h-split">
      <div className="intro">
        <h2 id="h-split">
          <Lines text={l.split} />
        </h2>
        <p>{l.splitEg}</p>
      </div>
      <div className="sums">
        <p>
          <span>{l.night}</span>
          <b className="big num">{inr(BILL)}</b>
        </p>
        <p aria-live="polite">
          <span>{l.each}</span>
          <b className="big num">{inr(share)}</b>
        </p>
      </div>
      <ul>
        {names.map((n, i) => {
          const gone = out.includes(i);
          const who = (
            <>
              <Friend i={i} />
              <Share gone={gone} />
              <b>{n}</b>
              <span className="num">{gone ? l.absent : i ? inr(share) : l.paid}</span>
            </>
          );
          return (
            <li key={i} data-gone={gone || undefined}>
              {/* Whoever paid was there. */}
              {i ? (
                <button type="button" aria-pressed={!gone} onClick={() => setOut((o) => (gone ? o.filter((x) => x !== i) : [...o, i]))}>
                  {who}
                </button>
              ) : (
                <div>{who}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const HAIR = [
  "M24 40C20 14 40 8 54 9 72 9 80 22 76 40 74 30 68 26 60 26 46 28 34 24 30 28 27 32 26 36 24 40Z",
  "M23 44C16 24 28 6 50 6S84 24 77 44C75 30 70 22 64 20 56 30 36 30 28 28 25 34 24 38 23 44Z",
  "M20 74C14 30 22 6 50 6S86 30 80 74H70C76 50 74 30 58 22 48 32 34 34 28 34 26 48 26 60 30 74Z",
  "M24 38C22 28 26 20 32 18 34 8 46 10 50 7 58 4 64 10 68 14 78 18 78 30 76 38 72 28 62 24 50 24S28 28 24 38Z",
  "M26 42C22 20 34 10 50 10S78 20 74 42C72 32 64 24 50 20 36 24 28 32 26 42ZM50 12A11 11 0 1 1 50-10 11 11 0 0 1 50 12Z",
];
const LOOKS = [["#c07a49", "#141c33"], ["#a9643b", "#ffbf1f"], ["#c98a5a", "#9c1458"], ["#9c5a34", "#7d89a3"], ["#c07a49", "#760b41"]];

/** Someone at the table. Marked absent, they duck under the line. */
const Friend = ({ i }: { i: number }) => (
  <span className="friend" aria-hidden="true">
    <svg viewBox="0 -12 100 112">
      <path d="M2 100C6 78 28 76 50 76S94 78 98 100Z" fill={LOOKS[i][1]} />
      <path d="M41 62h18v16q-9 9-18 0Z" fill={LOOKS[i][0]} />
      <path d="M26 34Q26 14 50 14T74 34V48Q74 72 50 72T26 48Z" fill={LOOKS[i][0]} />
      <path d={HAIR[i]} fill="#141c33" />
      <circle cx="40" cy="45" r="3" fill="#141c33" />
      <circle cx="60" cy="45" r="3" fill="#141c33" />
      <path d="M42 57Q50 64 58 57" fill="none" stroke="#5c2a17" strokeWidth="3" strokeLinecap="round" />
    </svg>
  </span>
);

function Share({ gone }: { gone: boolean }) {
  const [ref, w] = useWidth<SVGSVGElement>();
  return (
    <svg ref={ref} aria-hidden="true">
      <BigStroke cut={gone ? "none" : "vasool"} x={0} w={w} />
    </svg>
  );
}

const MOODS: Mood[] = ["listen", "think", "happy", "peer", "cool"]; // one for each thing he does

function Brain() {
  const { state } = useRokda();
  const { t, l } = useWords();
  const [box, seen] = useSeen<HTMLDListElement>(0.4);
  const [now, setNow] = useState(-1);
  // He acts out each one once, then answers to the pointer.
  useEffect(() => {
    if (!seen || stillMotion()) return;
    let i = -1;
    const id = setInterval(() => {
      setNow(++i < MOODS.length ? i : -1);
      if (i >= MOODS.length) clearInterval(id);
    }, 1300);
    return () => clearInterval(id);
  }, [seen]);
  return (
    <section className="brain-s shirt" aria-labelledby="h-brain">
      <h2 id="h-brain">
        <Lines text={l.brain} />
      </h2>
      <div className="bhai" data-mood={MOODS[now] ?? "happy"} aria-hidden="true">
        <Bhai />
      </div>
      <dl ref={box}>
        {l.does.map((d, i) => (
          <div key={d} data-now={i === now || undefined} onPointerEnter={() => setNow(i)} onPointerLeave={() => setNow(-1)}>
            <dt>{d}</dt>
            <dd lang="en">{l.uses[i]}</dd>
          </div>
        ))}
      </dl>
      <AppLink className="end-link">
        <span className="pend" aria-hidden="true">
          <Pendant />
        </span>
        <span>{state.onboarded ? l.open : t.demo}</span>
      </AppLink>
      <footer>
        Rokda. Made for the <a href="https://www.sarvam.ai/year-end-hackathon">Sarvam Year-End Hackathon</a>.
      </footer>
    </section>
  );
}
