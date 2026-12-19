"use client";

import dynamic from "next/dynamic";
import type { PointerFeed } from "./pointer-feed";

export type BubblesVariant = "classic" | "enhanced" | "hybrid";

/**
 * The effects load on unlock or when the comparison page opens.
 */
const BubblesClassic = dynamic(() => import("./bubbles-classic"), { ssr: false });
const BubblesEnhanced = dynamic(() => import("./bubbles-enhanced"), { ssr: false });
const BubblesHybrid = dynamic(() => import("./bubbles-hybrid"), { ssr: false });

/** Fills its positioned parent; never takes pointer events. */
export function BubblesEffect({
  variant,
  feed,
}: {
  variant: BubblesVariant;
  feed: PointerFeed;
}) {
  if (variant === "hybrid") return <BubblesHybrid feed={feed} />;
  if (variant === "enhanced") return <BubblesEnhanced feed={feed} />;
  return <BubblesClassic feed={feed} />;
}
