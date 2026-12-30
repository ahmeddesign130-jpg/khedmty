"use client";

import { useEffect, useRef } from "react";

/** Adds a short, quiet confirmation tick to interactive controls across the whole site. */
export function SiteSoundEffects() {
  const contextRef = useRef<AudioContext | null>(null);
  const lastPlayedRef = useRef(0);

  useEffect(() => {
    const play = () => {
      const now = Date.now();
      if (now - lastPlayedRef.current < 75) return;
      lastPlayedRef.current = now;
      try {
        const AudioContextClass = window.AudioContext;
        if (!AudioContextClass) return;
        const context = contextRef.current ?? (contextRef.current = new AudioContextClass());
        if (context.state === "suspended") void context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(620, context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(470, context.currentTime + 0.055);
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.018, context.currentTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.075);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.08);
      } catch {
        // Audio is an enhancement; blocked or unavailable audio must never affect navigation.
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[role="button"],[role="switch"],summary,label[for]');
      if (control) play();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target;
      if (target instanceof Element && target.closest('button:not(:disabled),a[href],[role="button"],[role="switch"],summary')) play();
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      void contextRef.current?.close();
      contextRef.current = null;
    };
  }, []);

  return null;
}
