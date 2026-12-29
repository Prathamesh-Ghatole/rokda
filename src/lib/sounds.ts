"use client";

import { getAudioCtx } from "./ringtone";

/** [starts at, frequency, length, loudness, wave, frequency it slides to] */
type Note = [at: number, hz: number, secs: number, vol: number, wave: OscillatorType, to?: number];

/** Short sounds made in code, so there is nothing to download. */
const SOUNDS = {
  coin: [[0, 988, 0.09, 0.1, "triangle"], [0.08, 1319, 0.38, 0.12, "triangle"], [0.08, 2637, 0.25, 0.03, "sine"]], // money saved
  added: [[0, 520, 0.07, 0.12, "sine", 780]], // written down
  tick: [[0, 880, 0.06, 0.1, "sine"]],
  vasool: [[0, 659, 0.1, 0.1, "triangle"], [0.09, 988, 0.24, 0.1, "triangle"]],
  barbaad: [[0, 294, 0.16, 0.13, "triangle", 262], [0.17, 247, 0.34, 0.13, "triangle", 165]], // a small sad slide
  nudge: [[0, 392, 0.12, 0.13, "triangle"], [0.16, 392, 0.2, 0.13, "triangle"]], // a knock on the door
  stamp: [[0, 150, 0.2, 0.4, "sine", 50], [0.01, 420, 0.04, 0.08, "triangle"], [0.2, 988, 0.1, 0.09, "triangle"], [0.29, 1319, 0.34, 0.1, "triangle"]],
} satisfies Record<string, Note[]>;

let on = true;
export const setSounds = (v: boolean) => void (on = v);

/** Browsers block vibration before the first tap and log an error, so it waits for one. */
export const buzz = (pattern: VibratePattern) => {
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern);
};

export function play(name: keyof typeof SOUNDS) {
  const ctx = on ? getAudioCtx() : null;
  if (!ctx) return;
  const run = () => {
    for (const [at, hz, secs, vol, wave, to] of SOUNDS[name] as Note[]) {
      const start = ctx.currentTime + 0.01 + at, end = start + secs;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(hz, start);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  };
  if (ctx.state === "running") run();
  // Before the first tap browsers keep sound off. A late sound is worse than none.
  else void Promise.race([ctx.resume().then(() => true), new Promise((r) => setTimeout(r, 250))]).then((ok) => ok && run(), () => {});
}
