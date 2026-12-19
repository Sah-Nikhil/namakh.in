"use client";

import { useEffect, useRef } from "react";
import type { PointerFeed } from "./pointer-feed";
import { observeSize, useLayerActivity } from "./use-layer-activity";
import { useReducedMotion } from "./use-reduced-motion";

/**
 * Enhanced — the Classic idea redrawn in the brand palette: a tapered trail of
 * saline bubbles that follows the pointer quickly, sheds a little fizz when it
 * moves fast, and rests as a soft silver glow when it doesn't. Three large,
 * dim orbs drift behind it and shift against the pointer at different rates
 * for depth. The trail blends at low opacity beneath the hero grid and vignette.
 *
 * One <canvas>, drawn at half resolution (it is all soft light), from
 * pre-rendered radial sprites, so a frame is a few dozen `drawImage` calls.
 * The loop only runs while the layer is on screen in a visible tab. With
 * reduced motion it paints a single still frame and never animates.
 *
 * On touch screens, or when the pointer goes quiet, the trail wanders slowly
 * around the droplet by itself so the effect never looks dead.
 */

type Rgb = readonly [number, number, number];

// Brand accents from globals.css (`--color-silver`, `--color-salt`,
// `--color-hydration`, `--color-bone`). Canvas cannot read CSS tokens cheaply
// per frame, so they are mirrored here once.
const SILVER: Rgb = [215, 219, 224];
const SALT: Rgb = [243, 185, 198];
const HYDRATION: Rgb = [127, 178, 255];
const BONE: Rgb = [243, 239, 230];

/** Canvas pixels per CSS pixel, before devicePixelRatio. */
const RESOLUTION = 0.5;
/** Points in the trail, head included. */
const TRAIL = 22;
/** Per-60fps-frame easing: head toward pointer, each point toward the one ahead. */
const HEAD_FOLLOW = 0.2;
const TRAIL_FOLLOW = 0.42;
/** After this long without input the trail wanders on its own. */
const IDLE_MS = 2500;
const MAX_FIZZ = 48;

interface Orb {
  color: Rgb;
  /** Rest position and drift amplitude, as fractions of the layer. */
  x: number;
  y: number;
  ax: number;
  ay: number;
  /** Drift speeds (radians per ms) and phase. */
  sx: number;
  sy: number;
  phase: number;
  /** Radius as a fraction of the layer's shorter side. */
  r: number;
  alpha: number;
  /** How far the orb slides against the pointer; larger = nearer. */
  depth: number;
}

const ORBS: Orb[] = [
  { color: SALT, x: 0.5, y: 0.3, ax: 0.07, ay: 0.05, sx: 0.00011, sy: 0.00014, phase: 0, r: 0.8, alpha: 0.09, depth: 0.03 },
  { color: HYDRATION, x: 0.78, y: 0.62, ax: 0.06, ay: 0.07, sx: 0.00009, sy: 0.00012, phase: 2.1, r: 0.62, alpha: 0.08, depth: 0.06 },
  { color: SILVER, x: 0.24, y: 0.72, ax: 0.08, ay: 0.04, sx: 0.00013, sy: 0.0001, phase: 4.2, r: 0.55, alpha: 0.07, depth: 0.1 },
];

interface Fizz {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

/** A soft radial dot in one colour, drawn once and scaled per use. */
function makeSprite(rgb: Rgb): HTMLCanvasElement {
  const s = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const [r, g, b] = rgb;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  // Roughly Gaussian falloff: no visible edge at any scale.
  [1, 0.82, 0.5, 0.22, 0.06, 0].forEach((a, i, all) =>
    grad.addColorStop(i / (all.length - 1), `rgba(${r},${g},${b},${a})`),
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  return canvas;
}

/** Slow Lissajous path around the droplet, in layer fractions. */
function wander(now: number) {
  return {
    x: 0.5 + 0.2 * Math.sin(now * 0.00031),
    y: 0.52 + 0.14 * Math.sin(now * 0.00047 + 1.3),
  };
}

const smooth = (k: number, dt: number) => 1 - Math.pow(1 - k, dt / (1000 / 60));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export type TrailHead = Readonly<{ x: number; y: number }>;

export default function BubblesEnhanced({
  feed,
  showOrbs = true,
  onTrailFrame,
}: {
  feed: PointerFeed;
  showOrbs?: boolean;
  /** Head in CSS pixels, or null when the animation stops. */
  onTrailFrame?: (head: TrailHead | null, now: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useLayerActivity(canvasRef);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sprites = {
      silver: makeSprite(SILVER),
      salt: makeSprite(SALT),
      hydration: makeSprite(HYDRATION),
      bone: makeSprite(BONE),
    };
    const spriteFor = (rgb: Rgb) =>
      rgb === SALT ? sprites.salt : rgb === HYDRATION ? sprites.hydration : sprites.silver;

    const size = { w: canvas.clientWidth, h: canvas.clientHeight };
    let scale = 1;
    const fit = () => {
      scale = RESOLUTION * Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(size.w * scale));
      canvas.height = Math.max(1, Math.round(size.h * scale));
    };

    // State lives in CSS pixels of the layer; drawing applies `scale`.
    const start = reduced ? { x: 0.5, y: 0.5 } : targetAt(performance.now());
    const trail = Array.from({ length: TRAIL }, () => ({
      x: start.x * size.w,
      y: start.y * size.h,
    }));
    const samples = Array.from({ length: TRAIL - 1 }, () => ({ x: 0, y: 0 }));
    const fizz: Fizz[] = [];
    let energy = 0;
    let fizzDebt = 0;

    function targetAt(now: number) {
      return now - feed.lastInput > IDLE_MS
        ? wander(now)
        : { x: clamp01(feed.x), y: clamp01(feed.y) };
    }

    const blot = (sprite: HTMLCanvasElement, x: number, y: number, r: number, alpha: number) => {
      if (alpha <= 0.002 || r <= 0) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(sprite, (x - r) * scale, (y - r) * scale, 2 * r * scale, 2 * r * scale);
    };

    const drawTrail = (head: TrailHead, headR: number) => {
      if (headR <= 0) return;

      // The eased points can be far apart after a fast sweep. Sample their path
      // at a fixed distance to keep the glow continuous at any pointer speed.
      const spacing = headR * 0.22;
      const maxLength = spacing * samples.length;
      let length = 0;
      let count = 0;
      for (let i = 1; i < trail.length && length < maxLength; i++) {
        const from = trail[i - 1]!;
        const to = trail[i]!;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const segmentLength = Math.hypot(dx, dy);
        if (segmentLength === 0) continue;

        const end = length + segmentLength;
        while (count < samples.length && (count + 1) * spacing <= end) {
          const fraction = ((count + 1) * spacing - length) / segmentLength;
          const sample = samples[count]!;
          sample.x = from.x + dx * fraction;
          sample.y = from.y + dy * fraction;
          count++;
        }
        length = end;
      }

      // Normal blending keeps the trail from whitening where it doubles back.
      ctx.globalCompositeOperation = "source-over";
      const visibleLength = Math.min(length, maxLength);
      for (let i = count - 1; i >= 0; i--) {
        const sample = samples[i]!;
        const t = (i + 1) * spacing / visibleLength;
        const radius = headR * (1 - t * 0.82);
        const distanceFromHead = Math.hypot(sample.x - head.x, sample.y - head.y);
        const opacity = 0.3 * Math.pow(1 - t, 1.3) * clamp01(distanceFromHead / (headR * 0.6));
        const [a, b, mix] = t < 0.5 ? [sprites.silver, sprites.salt, t / 0.5] : [sprites.salt, sprites.hydration, (t - 0.5) / 0.5];
        blot(a, sample.x, sample.y, radius, opacity * (1 - mix));
        blot(b, sample.x, sample.y, radius, opacity * mix);
      }
    };

    const draw = (now: number) => {
      const { w, h } = size;
      const m = Math.min(w, h);
      const head = trail[0]!;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";

      // Depth: big dim orbs, sliding against the pointer by their depth.
      if (showOrbs) {
        const px = head.x / (w || 1) - 0.5;
        const py = head.y / (h || 1) - 0.5;
        for (const orb of ORBS) {
          const t = reduced ? 0 : now;
          const x = (orb.x + orb.ax * Math.sin(t * orb.sx + orb.phase) - px * orb.depth) * w;
          const y = (orb.y + orb.ay * Math.cos(t * orb.sy + orb.phase) - py * orb.depth) * h;
          blot(spriteFor(orb.color), x, y, orb.r * m, orb.alpha);
        }
      }

      const headR = m * (0.12 + 0.03 * energy);
      drawTrail(head, headR);
      ctx.globalCompositeOperation = "lighter";
      blot(sprites.salt, head.x, head.y, headR * 1.9, 0.09 + 0.07 * energy);
      blot(sprites.silver, head.x, head.y, headR, 0.32 + 0.16 * energy);
      blot(sprites.bone, head.x, head.y, headR * 0.3, 0.14 + 0.14 * energy);

      for (const f of fizz) {
        const life = f.age / f.life;
        const alpha = 0.4 * Math.sin(Math.PI * life);
        blot(sprites.bone, f.x, f.y, f.r, alpha);
      }
    };

    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(Math.max(0, now - last), 64);
      last = now;
      const { w, h } = size;
      const head = trail[0]!;
      const target = targetAt(now);
      const prevX = head.x;
      const prevY = head.y;
      const kHead = smooth(HEAD_FOLLOW, dt);
      head.x += (target.x * w - head.x) * kHead;
      head.y += (target.y * h - head.y) * kHead;
      const kTrail = smooth(TRAIL_FOLLOW, dt);
      for (let i = 1; i < TRAIL; i++) {
        const p = trail[i]!;
        const ahead = trail[i - 1]!;
        p.x += (ahead.x - p.x) * kTrail;
        p.y += (ahead.y - p.y) * kTrail;
      }

      // Energy: head speed in layer-widths per second, smoothed.
      const speed = Math.hypot(head.x - prevX, head.y - prevY) / Math.max(Math.min(w, h), 1) / (dt / 1000 || 1);
      energy += (clamp01(speed / 1.4) - energy) * smooth(0.08, dt);

      // Fizz: small bubbles shed from the head in proportion to speed, rising.
      fizzDebt += energy * dt * 0.03;
      while (fizzDebt >= 1 && fizz.length < MAX_FIZZ) {
        fizzDebt -= 1;
        const m = Math.min(w, h);
        fizz.push({
          x: head.x + (Math.random() - 0.5) * m * 0.08,
          y: head.y + (Math.random() - 0.5) * m * 0.08,
          vx: (Math.random() - 0.5) * 14,
          vy: -18 - Math.random() * 26,
          r: m * (0.004 + Math.random() * 0.008),
          age: 0,
          life: 1100 + Math.random() * 900,
        });
      }
      fizzDebt = Math.min(fizzDebt, 1);
      for (let i = fizz.length - 1; i >= 0; i--) {
        const f = fizz[i]!;
        f.age += dt;
        f.x += (f.vx * dt) / 1000;
        f.y += (f.vy * dt) / 1000;
        if (f.age >= f.life) fizz.splice(i, 1);
      }

      onTrailFrame?.(head, now);
      draw(now);
      raf = requestAnimationFrame(step);
    };

    const stopSize = observeSize(canvas, size, () => {
      fit();
      if (reduced) {
        for (const p of trail) {
          p.x = size.w / 2;
          p.y = size.h / 2;
        }
        draw(0);
      }
    });
    fit();
    if (reduced) draw(0);
    else raf = requestAnimationFrame(step);

    return () => {
      stopSize();
      cancelAnimationFrame(raf);
      if (!reduced) onTrailFrame?.(null, 0);
    };
  }, [active, reduced, feed, showOrbs, onTrailFrame]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
