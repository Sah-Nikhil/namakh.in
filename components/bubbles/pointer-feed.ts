"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Where the visitor's pointer is, normalised to 0..1 across the box an effect
 * fills. Effects read it inside their own animation frame instead of reacting
 * to every DOM event, so a burst of pointer events costs one frame of work.
 *
 * One feed can drive several effects: the dev comparison page hands the same
 * feed to all previews so each effect receives identical input.
 */
export interface PointerFeed {
  x: number;
  y: number;
  /** `performance.now()` of the last real input; -Infinity before any. */
  lastInput: number;
  push(x: number, y: number): void;
  /** Called after every `push`. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

export function createPointerFeed(): PointerFeed {
  const listeners = new Set<() => void>();
  return {
    x: 0.5,
    y: 0.5,
    lastInput: Number.NEGATIVE_INFINITY,
    push(x, y) {
      this.x = x;
      this.y = y;
      this.lastInput = performance.now();
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Normalises a client-space point to `rect` and pushes it into `feed`. */
export function pushClientPoint(
  feed: PointerFeed,
  rect: DOMRect,
  clientX: number,
  clientY: number,
) {
  if (rect.width === 0 || rect.height === 0) return;
  feed.push(
    (clientX - rect.left) / rect.width,
    (clientY - rect.top) / rect.height,
  );
}

/**
 * A feed tracking the pointer anywhere in the window, relative to `ref`'s box.
 * Listeners run while the visible effect follows input. The box is measured
 * once per frame even when the browser sends multiple pointer events.
 *
 * Mouse and pen come from pointer events. Touch comes from passive touch events,
 * because the browser cancels a touch pointer as soon as the finger starts
 * scrolling the page, while `touchmove` keeps reporting.
 */
export function useWindowPointerFeed(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
): PointerFeed {
  const [feed] = useState(createPointerFeed);

  useEffect(() => {
    if (!enabled) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const flush = () => {
      frame = 0;
      const el = ref.current;
      if (el) pushClientPoint(feed, el.getBoundingClientRect(), x, y);
    };
    const push = (clientX: number, clientY: number) => {
      x = clientX;
      y = clientY;
      if (!frame) frame = requestAnimationFrame(flush);
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "touch") push(event.clientX, event.clientY);
    };
    const onTouch = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) push(touch.clientX, touch.clientY);
    };

    const passive = { passive: true } as const;
    window.addEventListener("pointermove", onPointer, passive);
    window.addEventListener("pointerdown", onPointer, passive);
    window.addEventListener("touchstart", onTouch, passive);
    window.addEventListener("touchmove", onTouch, passive);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
    };
  }, [enabled, feed, ref]);

  return feed;
}
