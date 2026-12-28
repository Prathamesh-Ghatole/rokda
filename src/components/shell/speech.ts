"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

/** Says one line aloud through Sarvam. A new line, stop() or leaving the screen cuts off the last one. */
export function useSpeech() {
  const now = useRef<{ request: AbortController; audio?: HTMLAudioElement } | null>(null);
  const stop = useCallback(() => {
    now.current?.request.abort();
    now.current?.audio?.pause();
    now.current = null;
  }, []);
  const speak = useCallback(
    async (text: string, langCode: string) => {
      stop();
      const mine: NonNullable<typeof now.current> = { request: new AbortController() };
      now.current = mine;
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: mine.request.signal,
          body: JSON.stringify({ text, langCode }),
        });
        const data = res.ok ? await res.json() : null;
        if (!data?.audioBase64 || now.current !== mine) return;
        mine.audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
        await mine.audio.play();
      } catch {
        // The line is on screen too, so silence is fine.
      }
    },
    [stop],
  );
  useEffect(() => stop, [stop]);
  return useMemo(() => ({ speak, stop }), [speak, stop]);
}
