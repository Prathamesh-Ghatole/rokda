"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Anek_Devanagari, Anek_Kannada, Anek_Latin } from "next/font/google";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IncomingCallOverlay } from "@/components/IncomingCallOverlay";
import { InviteBell } from "@/components/InviteBell";
import { useVoiceLog } from "@/components/VoiceCapture";
import { getCopy, type Copy } from "@/lib/copy";
import { homeLine } from "@/lib/ledger-view";
import { unlockRingtoneAudio } from "@/lib/ringtone";
import { play, setSounds } from "@/lib/sounds";
import { useRokda, type RecentTransaction } from "@/lib/store";
import { Bhai, Icon, Pendant, type IconName } from "./art";
import { useGmail, type Gmail } from "./gmail";
import { useSms, type Sms } from "./sms";
import { createChain, type Chain, type ChainState } from "./chain";
import { Nudge } from "./Nudge";
import { ExpenseSheet, LanguageSheet } from "./Sheets";

const latin = Anek_Latin({ axes: ["wdth"], subsets: ["latin"], variable: "--anek-latin", preload: false });
const devanagari = Anek_Devanagari({ axes: ["wdth"], subsets: ["devanagari"], variable: "--anek-deva", preload: false });
const kannada = Anek_Kannada({ axes: ["wdth"], subsets: ["kannada"], variable: "--anek-knda", preload: false });
export const FONTS = `${latin.variable} ${devanagari.variable} ${kannada.variable}`;

export type Mood = "cool" | "happy" | "peer" | "listen" | "think";
type Saying = { text: string; mood: Mood; undo?: () => void };
/** Extra room above the chest: what was heard, or what went wrong and how to fix it. */
type Strip = { text: string; retry?: "again" | "resend"; heard?: boolean; quote?: string; blocked?: boolean; keep?: boolean };

interface ShellApi {
  t: Copy;
  wide: boolean;
  /** Bhai's current line, if he is saying something. */
  saying: Saying | null;
  say: (text: string, mood?: Mood, undo?: () => void) => void;
  kick: (swing: number, tug: number) => void;
  lean: (v: number) => void;
  /** Opens the expense sheet. No expense means a new one. */
  edit: (tx?: RecentTransaction) => void;
  openLanguages: () => void;
  /** Expenses that just came in by voice, so the ledger can show them landing. */
  landed: string[];
  gmail: Gmail;
  sms: Sms;
  takeOver: (t: TakeOver | null) => void;
  /** Starts the mic for one answer, then gives it back. */
  listen: (t: TakeOver) => void;
  /** Logs typed words the way spoken ones are. */
  tell: (text: string) => void;
  /** The same as tapping the coin. */
  talk: () => void;
  /** Whether this person has logged anything by voice yet. */
  spoke: boolean;
}

/** A screen that uses the mic and the write button for itself. */
interface TakeOver {
  prompt: string;
  write: () => void;
  hear: (text: string) => Promise<void>;
}

const Ctx = createContext<ShellApi | null>(null);
export const useShell = () => {
  const api = useContext(Ctx);
  if (!api) throw new Error("useShell must be used inside Shell");
  return api;
};

/** Points the mic and the write button at this screen while it is open. */
export function useTakeOver(mine: TakeOver) {
  const { takeOver } = useShell();
  const latest = useRef(mine);
  latest.current = mine;
  const { prompt } = mine;
  useEffect(() => {
    takeOver({ prompt, write: () => latest.current.write(), hear: (text) => latest.current.hear(text) });
    return () => takeOver(null);
  }, [prompt, takeOver]);
}

const WIDE = "(min-width: 900px)";
export const onViewport = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
/** How big Bhai can be in his own panel on a wide screen. */
const bhaiScale = () => Math.max(0.8, Math.min(1.35, (innerHeight - 400) / 330));

const TABS: { href: string; icon: IconName }[] = [
  { href: "/home", icon: "home" },
  { href: "/bkl", icon: "bkl" },
  { href: "/vasooli", icon: "vasooli" },
  { href: "/insights", icon: "insights" },
];
const SPOKE_KEY = "rokda-spoke";

export function Shell({ children }: { children: React.ReactNode }) {
  const { state, deleteTransaction } = useRokda();
  const path = usePathname();
  const router = useRouter();
  const t = getCopy(state.appLang);
  const wide = useSyncExternalStore(onViewport, () => matchMedia(WIDE).matches, () => false);
  const scale = useSyncExternalStore(onViewport, bhaiScale, () => 1);
  const tab = TABS.findIndex((x) => path === x.href || path.startsWith(`${x.href}/`));

  const [saying, setSaying] = useState<Saying | null>(null);
  const [strip, setStrip] = useState<Strip | null>(null);
  const [landed, setLanded] = useState<string[]>([]);
  const [sheet, setSheet] = useState<{ tx?: RecentTransaction } | "languages" | null>(null);
  const [spoke, setSpoke] = useState(true);
  useEffect(() => setSpoke(Boolean(localStorage.getItem(SPOKE_KEY))), []);

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pendant = useRef<HTMLSpanElement>(null);
  const gmail = useGmail();
  const sms = useSms();
  const [taken, takeOver] = useState<TakeOver | null>(null);
  const once = useRef(false);
  const [asked, setAsked] = useState(false);
  const chain = useRef<Chain | null>(null);
  const chainState = useRef<ChainState>({ voice: "idle", big: false, scale: 1 });

  const kick = useCallback((swing: number, tug: number) => chain.current?.kick(swing, tug), []);
  const lean = useCallback((v: number) => chain.current?.lean(v), []);

  const hushTimer = useRef(0);
  const followed = useRef(false);
  const say = useCallback((text: string, mood: Mood = "cool", undo?: () => void) => {
    window.clearTimeout(hushTimer.current);
    setSaying({ text, mood, undo });
    const hush = () => {
      // Someone reaching Undo by keyboard gets more time.
      if (document.activeElement?.matches(".undo:focus-visible")) hushTimer.current = window.setTimeout(hush, 2000);
      else {
        setSaying(null);
        setStrip((s) => (s?.heard ? null : s));
      }
    };
    hushTimer.current = window.setTimeout(hush, undo ? 5000 : 2400);
  }, []);
  useEffect(() => () => window.clearTimeout(hushTimer.current), []);

  const voice = useVoiceLog(
    (level) => {
      chain.current?.level(level);
      root.current?.style.setProperty("--lv", level.toFixed(2));
    },
    (r) => {
      const unsent = r.kind === "offline" || r.kind === "failed";
      if (once.current && !unsent) giveBack();
      if (r.kind === "silent") return say(t.nohear, "peer");
      if (r.kind === "blocked") setStrip({ text: t.blocked, retry: "again", blocked: true });
      else if (r.kind === "signin") setStrip({ text: t.signin });
      else if (r.kind === "offline") setStrip({ text: t.offline, retry: "resend", keep: !taken });
      else if (r.kind === "failed") setStrip({ text: t.failed, retry: "resend", keep: !taken });
      else if (r.kind === "nothing") setStrip({ text: t.noexp, retry: "again", quote: /\S\s+\S/.test(r.heard) ? r.heard : undefined }); // one lone word is usually noise
      else if (r.kind === "handled") return kick(0.3, -7);
      if (r.kind !== "saved") return kick(0.6, 14);

      localStorage.setItem(SPOKE_KEY, "1");
      setSpoke(true);
      play("added");
      setLanded(r.saved.map((tx) => tx.id));
      if (path !== "/bkl") {
        followed.current = true;
        router.push("/bkl");
      }
      window.scrollTo(0, 0);
      setStrip({ text: r.heard, heard: true });
      say(r.saved.length === 1 ? t.done1 : t.done(r.saved.length), "happy", () => {
        r.saved.forEach((tx) => deleteTransaction(tx.id));
        setStrip(null);
        say(t.undone);
      });
    },
    taken?.hear,
  );
  const live = voice.status === "listening" ? "listening" : voice.status === "thinking" ? "working" : strip && !strip.heard ? "error" : "idle";
  const micTap = () => {
    if (voice.status === "listening") return voice.finish();
    if (voice.status !== "idle") return;
    setSaying(null);
    setStrip(null);
    navigator.vibrate?.(10);
    voice.start();
  };

  const tapRef = useRef(micTap);
  tapRef.current = micTap;
  const tellRef = useRef(voice.tell);
  tellRef.current = voice.tell;
  const tell = useCallback((text: string) => {
    setSaying(null);
    setStrip(null);
    tellRef.current(text);
  }, []);

  const talk = useCallback(() => tapRef.current(), []);

  const giveBack = () => {
    if (!once.current) return;
    once.current = false;
    takeOver(null);
  };
  const listen = useCallback((question: TakeOver) => {
    once.current = true;
    takeOver(question);
    setAsked(true);
  }, []);
  // The recorder reads who it is for when it starts, so it starts one render after the question is set.
  useEffect(() => {
    if (!asked) return;
    setAsked(false);
    tapRef.current();
  }, [asked]);
  useEffect(() => void (document.documentElement.lang = t.html), [t]);
  useEffect(() => setSounds(state.voiceRoastsEnabled), [state.voiceRoastsEnabled]);
  // Phones allow sound only once a tap has switched it on.
  useEffect(() => {
    window.addEventListener("pointerup", unlockRingtoneAudio);
    return () => window.removeEventListener("pointerup", unlockRingtoneAudio);
  }, []);

  const cancelVoice = useRef(voice.cancel);
  cancelVoice.current = () => (voice.cancel(), giveBack());
  // Changing screens ends whatever Bhai was saying, unless saving a voice entry is what changed it.
  useEffect(() => {
    kick(0.4, 3);
    if (followed.current) return void (followed.current = false);
    window.clearTimeout(hushTimer.current);
    setSaying(null);
    setStrip((s) => (s?.keep ? s : null)); // an unsent recording waits on every tab
    if (once.current) {
      once.current = false;
      takeOver(null);
    }
  }, [path, kick]);

  // Email expenses wait here until the ledger is open, then land like spoken ones do.
  const { caught, clearCaught } = gmail;
  useEffect(() => {
    if (path !== "/bkl" || !caught.length) return;
    clearCaught();
    setLanded(caught);
    say(t.caught(caught.length), "happy");
  }, [path, caught, clearCaught, say, t]);

  useEffect(() => {
    if (!landed.length) return;
    const id = window.setTimeout(() => setLanded([]), 3000);
    return () => window.clearTimeout(id);
  }, [landed]);

  useEffect(() => {
    if (live === "idle") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      cancelVoice.current();
      setStrip(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  const big = wide;
  const today = homeLine(state.transactions, t);
  chainState.current = { voice: live, big, scale };
  useEffect(() => chain.current?.wake(), [live, big, scale]);

  const docked = tab >= 0;
  useEffect(() => {
    if (!docked) return;
    const c = (chain.current = createChain(canvas.current!, pendant.current!, () => chainState.current));
    let y = scrollY;
    const onScroll = () => {
      const d = scrollY - y;
      y = scrollY;
      if (Math.abs(d) > 6) c.kick(0, Math.max(-1.1, Math.min(1.1, -d * 0.04)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      c.stop();
      chain.current = null;
    };
  }, [docked]);

  const mood: Mood =
    live === "listening" ? "listen"
    : live === "working" ? "think"
    : live === "error" ? "peer"
    : saying ? saying.mood
    : !big ? "cool"
    : today && today.cut !== "vasool" ? "peer" : "happy";

  const api = useMemo<ShellApi>(
    () => ({ t, wide, saying, say, kick, lean, landed, gmail, sms, takeOver, listen, tell, talk, spoke, edit: (tx) => setSheet({ tx }), openLanguages: () => setSheet("languages") }),
    [t, wide, saying, say, kick, lean, landed, gmail, sms, listen, tell, talk, spoke],
  );
  const type = () => {
    setStrip(null);
    if (taken) taken.write();
    else setSheet({});
  };

  return (
    <Ctx.Provider value={api}>
      <div
        ref={root}
        lang={t.html}
        className={`rk ${FONTS}`}
        data-voice={live}
        data-blocked={strip?.blocked || undefined}
        data-dock={docked || undefined}
        data-big={big || undefined}
        data-up={big || saying || live !== "idle" ? "" : undefined}
        data-busy={live !== "idle" || (saying && !big) ? "" : undefined}
        style={{ "--s": big ? scale : undefined } as React.CSSProperties}
      >
        <main>{children}</main>

        {docked && (
          <footer className="dock">
            <div className="bhai" data-mood={mood} aria-hidden="true">
              <Bhai />
            </div>
            <div className="veil">
              <div className="say">
                {saying ? <Said saying={saying} /> : wide && live === "idle" && <span>{taken?.prompt ?? today?.line ?? t.start}</span>}
              </div>
              {path === "/home" && (
                <button type="button" className="likho" onClick={type} aria-label={t.write}>
                  <Icon name="pen" />
                </button>
              )}
            </div>
            <div className="shirt">
              <div className="strip" data-open={strip || live === "listening" || live === "working" ? "" : undefined}>
                <div>
                  <div className={strip?.heard ? "heard quiet" : "heard"}>
                    {live === "error" && strip?.quote && <p className="quote">{strip.quote}</p>}
                    <p>{live === "listening" ? (taken?.prompt ?? t.speak) : live === "working" ? t.work : strip?.text}</p>
                    {live === "error" && (
                      <div className="acts">
                        {strip?.retry && (
                          <button type="button" onClick={strip.retry === "resend" ? () => (setStrip(null), voice.resend()) : micTap}>
                            {strip.retry === "resend" ? t.resend : t.retry}
                          </button>
                        )}
                        <button type="button" onClick={type}>
                          {t.write}
                        </button>
                        {strip?.blocked && !taken && (
                          <button type="button" onClick={() => tell(t.sampleSay)}>
                            {t.example}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="chest">
                <canvas ref={canvas} className="chain" aria-hidden="true" />
                <nav className="tabs">
                  {TABS.map((x, i) => (
                    <Link key={x.href} href={x.href} aria-current={i === tab ? "page" : undefined}>
                      <Icon name={x.icon} />
                      {t.nav[i]}
                    </Link>
                  ))}
                </nav>
                <button type="button" className="mic" onClick={micTap} aria-label={live === "listening" ? `${t.recStop}. ${t.stop}` : (taken?.prompt ?? t.mic)}>
                  <span ref={pendant} className="pend">
                    <Pendant />
                  </span>
                  {(!spoke || live === "listening") && (
                    <span className="bolo" aria-hidden="true">
                      {live === "listening" ? t.recStop : t.bolo}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </footer>
        )}

        <div className="sr" aria-live="polite">
          {live === "listening" ? t.speak : live === "working" ? t.work : live === "error" ? strip?.text : saying?.text}
        </div>
        {sheet === "languages" && <LanguageSheet onClose={() => setSheet(null)} />}
        {sheet && sheet !== "languages" && <ExpenseSheet tx={sheet.tx} onClose={() => setSheet(null)} />}
        <Nudge />
        <IncomingCallOverlay />
      </div>
    </Ctx.Provider>
  );
}

/** Bhai's line, with an undo arrow when there is something to take back. */
export function Said({ saying }: { saying: Saying }) {
  const { t } = useShell();
  return (
    <>
      <span>{saying.text}</span>
      {saying.undo && (
        <button type="button" className="sq undo" aria-label={t.undo} onClick={saying.undo}>
          <Icon name="undo" />
        </button>
      )}
    </>
  );
}

export function TopBar({ title, label, back, children }: { title: string; label?: React.ReactNode; back?: string; children?: React.ReactNode }) {
  const { t, openLanguages } = useShell();
  const { state } = useRokda();
  const path = usePathname();
  return (
    <header className="top">
      {back && (
        <Link href={back} className="sq back" aria-label={t.back}>
          <Icon name="back" />
        </Link>
      )}
      <h1 className={back ? "lab cut" : "sr"}>{title}</h1>
      {!back && <div className="lab">{label}</div>}
      {children}
      {(path === "/home" || path === "/vasooli") && <InviteBell />}
      {path === "/home" && (
          <Link href="/settings" className="sq" aria-label={t.settings}>
            <span className="me">
              {state.userAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={state.userAvatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                state.userName.trim().charAt(0).toUpperCase() || "₹"
              )}
            </span>
          </Link>
      )}
      {path === "/home" && (
        <button type="button" className="sq" onClick={openLanguages} aria-label={`अಅ ${t.lang}`} aria-haspopup="dialog">
          <span aria-hidden="true">अಅ</span>
        </button>
      )}
    </header>
  );
}
