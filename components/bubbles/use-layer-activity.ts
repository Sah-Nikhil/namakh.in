"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True while `ref` is on screen and the tab is visible. Effects stop their
 * animation loops (and pause CSS animations) whenever this is false, so a hero
 * scrolled out of view or a background tab costs nothing.
 */
export function useLayerActivity(ref: RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setInView(entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const sync = () => setTabVisible(!document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return inView && tabVisible;
}

/** Keeps `size` in step with the element's CSS box; calls `onResize` after. */
export function observeSize(
  el: HTMLElement,
  size: { w: number; h: number },
  onResize: () => void,
): () => void {
  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    size.w = entry.contentRect.width;
    size.h = entry.contentRect.height;
    onResize();
  });
  observer.observe(el);
  return () => observer.disconnect();
}
