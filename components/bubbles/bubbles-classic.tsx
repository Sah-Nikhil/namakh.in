"use client";

import { useEffect, useId, useRef, type CSSProperties, type Ref } from "react";
import { cn } from "@/lib/utils";
import type { PointerFeed } from "./pointer-feed";
import { observeSize, useLayerActivity } from "./use-layer-activity";
import { useReducedMotion } from "./use-reduced-motion";

/**
 * Classic — the original hero's colour blobs and the faded bubble that trails
 * the mouse, restored as the Easter egg. A port of the retired
 * `components/ui/background-gradient-animation.tsx` with its defaults
 * (palette, 80% blobs, hard-light blend, gooey blur) kept verbatim so it reads
 * as the same effect. A lower layer opacity keeps the current hero copy legible.
 *
 * - CSS variables are scoped to the layer instead of written onto <body>.
 * - The filter id is unique, so two copies can share a page.
 * - The pointer bubble eases on requestAnimationFrame from a shared pointer
 *   feed (the original re-rendered React state on every mousemove and only
 *   tracked moves over its own box), and the loop sleeps once it settles.
 * - Blob animations pause while the layer is off screen or the tab is hidden.
 * - With reduced motion the blobs hold still and the bubble
 *   rests at the centre instead of chasing the pointer.
 *
 * It paints no background: the hero backdrop underneath provides the ink.
 */

const VARS = {
  "--second-color": "155, 190, 255",
  "--third-color": "180, 205, 255",
  "--fourth-color": "210, 225, 255",
  "--fifth-color": "100, 150, 230",
  "--pointer-color": "103, 100, 255",
  "--size": "80%",
  "--blending-value": "hard-light",
} as CSSProperties;

/** Share of the remaining distance the bubble covers per 60 fps frame. */
const FOLLOW = 0.05;

const BLOB =
  "absolute [mix-blend-mode:var(--blending-value)] w-[var(--size)] h-[var(--size)] top-[calc(50%-var(--size)/2)] left-[calc(50%-var(--size)/2)] motion-reduce:animate-none";

const BLOBS = [
  "[background:radial-gradient(circle_at_center,_rgba(var(--second-color),_0.8)_0,_rgba(var(--second-color),_0)_50%)_no-repeat] [transform-origin:calc(50%-400px)] animate-second opacity-100",
  "[background:radial-gradient(circle_at_center,_rgba(var(--third-color),_0.8)_0,_rgba(var(--third-color),_0)_50%)_no-repeat] [transform-origin:calc(50%+400px)] animate-third opacity-100",
  "[background:radial-gradient(circle_at_center,_rgba(var(--fourth-color),_0.8)_0,_rgba(var(--fourth-color),_0)_50%)_no-repeat] [transform-origin:calc(50%-200px)] animate-fourth opacity-70",
  "[background:radial-gradient(circle_at_center,_rgba(var(--fifth-color),_0.8)_0,_rgba(var(--fifth-color),_0)_50%)_no-repeat] [transform-origin:calc(50%-800px)_calc(50%+800px)] animate-fifth opacity-100",
];

// The original swapped the SVG goo filter for a plain blur on Safari, which
// renders url() filters on animated layers poorly.
const IS_SAFARI =
  typeof navigator !== "undefined" &&
  /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

export default function BubblesClassic({
  feed,
  pointerBubble = true,
  glowFieldRef,
}: {
  feed: PointerFeed;
  pointerBubble?: boolean;
  glowFieldRef?: Ref<HTMLDivElement>;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const active = useLayerActivity(rootRef);
  const reduced = useReducedMotion();
  const filterId = `classic-goo-${useId().replace(/[^\w-]/g, "")}`;

  useEffect(() => {
    const root = rootRef.current;
    const bubble = bubbleRef.current;
    if (!root || !bubble || !active) return;

    const size = { w: root.clientWidth, h: root.clientHeight };
    const target = () =>
      reduced
        ? { x: size.w / 2, y: size.h / 2 }
        : { x: feed.x * size.w, y: feed.y * size.h };
    const cur = target();
    const place = () => {
      bubble.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
    };
    place();

    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const k = 1 - Math.pow(1 - FOLLOW, dt / (1000 / 60));
      const t = target();
      cur.x += (t.x - cur.x) * k;
      cur.y += (t.y - cur.y) * k;
      place();
      raf =
        Math.abs(t.x - cur.x) + Math.abs(t.y - cur.y) > 0.5
          ? requestAnimationFrame(step)
          : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const stopSize = observeSize(root, size, () => {
      if (reduced) Object.assign(cur, target());
      place();
      if (!reduced) wake();
    });
    const unsubscribe = reduced ? () => {} : feed.subscribe(wake);
    if (!reduced) wake();

    return () => {
      stopSize();
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, [active, reduced, feed]);

  const playState = { animationPlayState: active ? "running" : "paused" };

  return (
    <div
      ref={rootRef}
      style={VARS}
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.52]"
    >
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>
      <div
        ref={glowFieldRef}
        className={cn("h-full w-full", IS_SAFARI ? "blur-2xl" : "blur-lg")}
        style={IS_SAFARI ? undefined : { filter: `url(#${filterId}) blur(40px)` }}
      >
        {BLOBS.map((blob) => (
          <div
            key={blob}
            data-bubble-glow={glowFieldRef ? "" : undefined}
            className={cn(
              BLOB,
              blob,
              glowFieldRef && active && !reduced && "transition-[translate] duration-200 ease-out",
            )}
            style={playState}
          />
        ))}
        {pointerBubble && (
          <div
            ref={bubbleRef}
            className="absolute -left-1/2 -top-1/2 h-full w-full opacity-70 [mix-blend-mode:var(--blending-value)] [background:radial-gradient(circle_at_center,_rgba(var(--pointer-color),_0.8)_0,_rgba(var(--pointer-color),_0)_50%)_no-repeat]"
          />
        )}
      </div>
    </div>
  );
}
