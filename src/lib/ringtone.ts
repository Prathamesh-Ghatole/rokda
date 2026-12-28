"use client";

let sharedCtx: AudioContext | null = null;
let ringInterval: number | null = null;

export function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    sharedCtx = new Ctx();
  }
  return sharedCtx;
}

/** Call on any pointerdown/keydown so Chrome unlocks AudioContext before scroll-triggered calls. */
export function unlockRingtoneAudio(): void {
  const ctx = getAudioCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

function playRingPhrase(ctx: AudioContext): void {
  // Recognizable classic phone ringtone chime pattern (warm bell + harmonic overtone)
  const notes = [
    { t: 0.0, f: 659.25, d: 0.14 },  // E5
    { t: 0.16, f: 783.99, d: 0.14 }, // G5
    { t: 0.32, f: 1046.5, d: 0.22 }, // C6
    { t: 0.62, f: 659.25, d: 0.14 }, // E5
    { t: 0.78, f: 783.99, d: 0.14 }, // G5
    { t: 0.94, f: 987.77, d: 0.24 }, // B5
  ];

  const base = ctx.currentTime + 0.02;
  for (const n of notes) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    overtone.type = "sine";
    osc.frequency.setValueAtTime(n.f, base + n.t);
    overtone.frequency.setValueAtTime(n.f * 2, base + n.t);

    gain.gain.setValueAtTime(0.0001, base + n.t);
    gain.gain.exponentialRampToValueAtTime(0.18, base + n.t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, base + n.t + n.d);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(ctx.destination);

    osc.start(base + n.t);
    overtone.start(base + n.t);
    osc.stop(base + n.t + n.d + 0.02);
    overtone.stop(base + n.t + n.d + 0.02);
  }
}

/** Starts looping phone ringtone. Returns true if audio is running, false if browser blocked autoplay. */
export function startPhoneRingtone(): boolean {
  stopPhoneRingtone();
  const ctx = getAudioCtx();
  if (!ctx) return false;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const fire = () => {
    if (!sharedCtx || sharedCtx.state === "closed") return;
    if (sharedCtx.state === "suspended") {
      sharedCtx.resume().catch(() => {});
    }
    if (sharedCtx.state === "running") {
      playRingPhrase(sharedCtx);
    }
  };

  fire();
  ringInterval = window.setInterval(fire, 2100);
  return ctx.state === "running";
}

export function stopPhoneRingtone(): void {
  if (ringInterval !== null) {
    window.clearInterval(ringInterval);
    ringInterval = null;
  }
}
