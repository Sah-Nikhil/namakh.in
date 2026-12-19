"use client";

import type { ReactNode } from "react";
import { motion, type MotionValue } from "framer-motion";

/**
 * The hero's editorial "saline" backdrop: ink, three drifting glows, the
 * hairline grid and a vignette that seats the wordmark. Shared by the landing
 * hero and the dev bubbles comparison, so both show effects against exactly
 * the same ground.
 *
 * `children` render between the glows and the grid, so an effect placed there
 * is crossed by the grid and dimmed by the vignette like the glows are.
 */
export function HeroBackdrop({
  y,
  children,
}: {
  /** Parallax offset; the landing hero drives it from scroll. */
  y?: MotionValue<number>;
  children?: ReactNode;
}) {
  return (
    <motion.div style={{ y }} className="absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-ink" />
      {/* soft saline glows */}
      <div className="drift-slow absolute -top-1/3 left-1/2 h-[80vh] w-[80vh] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,_rgba(243,185,198,0.16),_transparent_62%)] blur-2xl" />
      <div className="drift-slower absolute top-1/4 -right-32 h-[55vh] w-[55vh] rounded-full bg-[radial-gradient(circle,_rgba(127,178,255,0.12),_transparent_60%)] blur-2xl" />
      <div className="drift-slow absolute bottom-0 -left-24 h-[50vh] w-[50vh] rounded-full bg-[radial-gradient(circle,_rgba(215,219,224,0.08),_transparent_60%)] blur-2xl" />
      {children}
      {/* hairline editorial grid */}
      <div
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-line-soft) 1px, transparent 1px), linear-gradient(90deg, var(--color-line-soft) 1px, transparent 1px)",
          backgroundSize: "88px 88px",
        }}
      />
      {/* vignette to seat the wordmark */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgba(11,11,13,0.85)_100%)]" />
    </motion.div>
  );
}
