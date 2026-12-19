"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BubblesEffect, type BubblesVariant } from "./bubbles-effect";
import { useWindowPointerFeed } from "./pointer-feed";
import { useLayerActivity } from "./use-layer-activity";
import { RAPID_TAP_COUNT, useRapidTaps } from "./use-rapid-taps";
import { useReducedMotion } from "./use-reduced-motion";

/** What the hero Easter egg shows by default. */
const DEFAULT_VARIANT: BubblesVariant = "classic";

/**
 * The `bubbles` query parameter picks which effect the droplet unlocks.
 * Read it at unlock time so the hero can render without a Suspense boundary.
 */
function resolveVariant(): BubblesVariant {
  const requested = new URLSearchParams(window.location.search).get("bubbles");
  if (requested === "classic" || requested === "enhanced" || requested === "hybrid") return requested;
  return DEFAULT_VARIANT;
}

/**
 * State for the hero's hidden bubbles: off until the droplet is activated
 * RAPID_TAP_COUNT times within RAPID_TAP_WINDOW_MS; the same sequence turns
 * them off again. Nothing persists — a reload starts with them off.
 */
export function useHeroBubbles() {
  const [variant, setVariant] = useState<BubblesVariant | null>(null);

  const onDropletTap = useRapidTaps({
    onTrigger: () => {
      const requested = resolveVariant();
      setVariant((current) => (current ? null : requested));
    },
  });

  return { variant, onDropletTap };
}

/** The effect layer, fading in and out. Renders nothing while off. */
export function HeroBubbles({ variant }: { variant: BubblesVariant | null }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {variant && (
        <motion.div
          key={variant}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.8, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0"
        >
          <WindowTrackedBubbles variant={variant} reduced={reduced} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function WindowTrackedBubbles({ variant, reduced }: { variant: BubblesVariant; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const active = useLayerActivity(ref);
  const feed = useWindowPointerFeed(ref, active && !reduced);
  return (
    <div ref={ref} className="absolute inset-0">
      <BubblesEffect variant={variant} feed={feed} />
    </div>
  );
}

/**
 * Silhouette of the droplet in `namakh_logo_droplet.png`, as percentages of
 * the trigger's box, to keep the hit area close to the artwork.
 */
const DROPLET_CLIP =
  "polygon(47% 0%, 51% 3%, 67% 26%, 93% 50%, 99% 68%, 96% 86%, 80% 96%, 51% 100%, 23% 96%, 5% 86%, 0% 68%, 7% 53%, 23% 35%, 40% 11%)";

/**
 * The hidden trigger: an invisible button laid exactly over the droplet,
 * inside the droplet's own (scaling, scroll-driven) wrapper. It sits beneath
 * the hero copy so visitors can still select the text. The button supports
 * touch, Enter and Space. The artwork brightens for keyboard focus.
 */
export function DropletTrigger({
  pressed,
  onTap,
}: {
  pressed: boolean;
  onTap: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onTap}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
      aria-pressed={pressed}
      aria-label={`Droplet. Press ${RAPID_TAP_COUNT} times quickly to toggle the bubbles.`}
      style={{ clipPath: DROPLET_CLIP }}
      className="peer pointer-events-auto absolute left-[31.8%] top-[1%] h-[96%] w-[36.1%] cursor-default touch-manipulation select-none bg-transparent outline-none [-webkit-tap-highlight-color:transparent]"
    />
  );
}
