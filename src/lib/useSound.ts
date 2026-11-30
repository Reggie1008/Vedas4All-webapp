"use client";

import { useEffect, useRef, useState } from "react";

// Only one sound plays at a time across the page; starting another stops
// the one before it.
let current: HTMLAudioElement | null = null;

/**
 * Plays one recorded sound on demand. The file is fetched only when the
 * student first taps — never on page load — so a lesson full of sounds
 * costs nothing on a phone until a sound is actually wanted.
 */
export function useSound(src?: string) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      ref.current?.pause();
      if (current === ref.current) current = null;
    },
    []
  );

  function toggle() {
    if (!src) return;
    if (playing) {
      ref.current?.pause();
      return;
    }
    current?.pause();
    if (!ref.current) {
      const el = new Audio(src);
      el.addEventListener("pause", () => setPlaying(false));
      el.addEventListener("ended", () => setPlaying(false));
      ref.current = el;
    }
    const el = ref.current;
    el.currentTime = 0;
    current = el;
    setPlaying(true);
    el.play().catch(() => setPlaying(false));
  }

  return { playing, toggle };
}
