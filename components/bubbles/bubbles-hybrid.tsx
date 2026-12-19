"use client";

import { useCallback, useRef } from "react";
import BubblesClassic from "./bubbles-classic";
import BubblesEnhanced, { type TrailHead } from "./bubbles-enhanced";
import type { PointerFeed } from "./pointer-feed";

const SAMPLE_INTERVAL_MS = 80;

export default function BubblesHybrid({ feed }: { feed: PointerFeed }) {
  const glowFieldRef = useRef<HTMLDivElement>(null);
  const lastSample = useRef(-Infinity);

  const pushGlows = useCallback((head: TrailHead | null, now: number) => {
    const field = glowFieldRef.current;
    if (!field || (head && now - lastSample.current < SAMPLE_INTERVAL_MS)) return;

    const glows = field.querySelectorAll<HTMLDivElement>("[data-bubble-glow]");
    if (!head) {
      lastSample.current = -Infinity;
      glows.forEach((glow) => glow.style.removeProperty("translate"));
      return;
    }

    lastSample.current = now;
    const { left, top, width, height } = field.getBoundingClientRect();
    const shortSide = Math.min(width, height);
    const radius = Math.min(300, shortSide * 0.65);
    const maxPush = Math.min(32, shortSide * 0.07);

    // Sample the animated centres together before writing any offsets. CSS
    // eases the independent translates while the original transforms drift.
    const offsets = Array.from(glows, (glow) => {
      const rect = glow.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - left - head.x;
      const dy = rect.top + rect.height / 2 - top - head.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= radius) return "";

      const strength = (1 - distance / radius) ** 2;
      const push = maxPush * strength / Math.max(distance, 1);
      return `${(dx * push).toFixed(1)}px ${(dy * push).toFixed(1)}px`;
    });

    glows.forEach((glow, index) => {
      const offset = offsets[index]!;
      if (glow.style.translate !== offset) glow.style.translate = offset;
    });
  }, []);

  return (
    <>
      <BubblesClassic feed={feed} pointerBubble={false} glowFieldRef={glowFieldRef} />
      <BubblesEnhanced feed={feed} showOrbs={false} onTrailFrame={pushGlows} />
    </>
  );
}
