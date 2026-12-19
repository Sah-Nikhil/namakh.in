"use client";

import { useCallback, useRef } from "react";

/** How many activations unlock (or re-lock) the bubbles… */
export const RAPID_TAP_COUNT = 3;
/** …and the window, from first to last activation, they must land in. */
export const RAPID_TAP_WINDOW_MS = 1200;

/**
 * Returns a handler to call on every activation (click, tap, Enter/Space).
 * `onTrigger` fires once `count` activations land within `windowMs` of each
 * other, then the count starts over.
 */
export function useRapidTaps({
  onTrigger,
  count = RAPID_TAP_COUNT,
  windowMs = RAPID_TAP_WINDOW_MS,
}: {
  onTrigger: () => void;
  count?: number;
  windowMs?: number;
}) {
  const taps = useRef<number[]>([]);

  return useCallback(() => {
    const now = performance.now();
    const recent = taps.current.filter((t) => now - t <= windowMs);
    recent.push(now);

    if (recent.length >= count) {
      taps.current = [];
      onTrigger();
    } else {
      taps.current = recent;
    }
  }, [count, windowMs, onTrigger]);
}
