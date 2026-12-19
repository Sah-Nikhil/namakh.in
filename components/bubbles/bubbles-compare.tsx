"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type PointerEvent } from "react";
import { HeroBackdrop } from "@/components/ui/hero-backdrop";
import { BubblesEffect, type BubblesVariant } from "./bubbles-effect";
import { createPointerFeed, pushClientPoint } from "./pointer-feed";
import { RAPID_TAP_COUNT } from "./use-rapid-taps";

const PANELS: { variant: BubblesVariant; label: string; note: string }[] = [
  { variant: "classic", label: "Classic", note: "Drifting blue glows" },
  { variant: "enhanced", label: "Enhanced", note: "Silver and salt bubble trail" },
  { variant: "hybrid", label: "Hybrid", note: "The salt trail nudges drifting blue glows" },
];

/**
 * Dev-only comparison of the hero bubble effects. All previews read one
 * pointer feed, normalised to whichever panel the pointer is over, so moving
 * across any preview sends the same input to each effect. Each shows the hero
 * backdrop, faint droplet and wordmark to show how the effects sit under type.
 */
export default function BubblesCompare() {
  const [feed] = useState(createPointerFeed);

  const track = (event: PointerEvent<HTMLDivElement>) =>
    pushClientPoint(
      feed,
      event.currentTarget.getBoundingClientRect(),
      event.clientX,
      event.clientY,
    );

  return (
    <main className="min-h-screen bg-ink px-4 py-6 text-bone md:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-medium">Compare hero bubbles</h1>
          <p className="mt-1 text-sm text-bone-dim">Move or drag over any preview to drive all three effects.</p>
        </div>
        <div className="text-sm text-bone-dim">
          <p>Tap the droplet {RAPID_TAP_COUNT} times quickly on the full hero.</p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {PANELS.map(({ variant, label }) => (
              <Link key={variant} href={`/?bubbles=${variant}`} className="text-bone underline underline-offset-4">
                {label} hero
              </Link>
            ))}
          </div>
        </div>
      </header>

      <div className="grid gap-3 md:gap-5 lg:grid-cols-3">
        {PANELS.map(({ variant, label, note }) => (
          <section
            key={variant}
            onPointerMove={track}
            onPointerDown={track}
            className="relative isolate h-[52svh] min-h-64 min-w-0 touch-pan-y touch-pinch-zoom overflow-hidden rounded-card border border-line lg:h-[78vh]"
          >
            <HeroBackdrop>
              <div className="pointer-events-none absolute inset-0">
                <BubblesEffect variant={variant} feed={feed} />
              </div>
            </HeroBackdrop>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <Image
                src="/assets/namakh_logo_droplet.png"
                alt=""
                width={610}
                height={347}
                className="absolute h-auto w-[160%] max-w-none opacity-[0.16]"
              />
              <Image
                src="/assets/namakh_logo.png"
                alt="NAMAKH"
                width={1887}
                height={408}
                className="relative h-auto w-[78%] select-none"
              />
            </div>

            <div className="pointer-events-none absolute inset-x-4 top-4">
              <h2 className="text-sm font-medium text-bone">{label}</h2>
              <p className="mt-1 text-xs text-bone-dim">{note}</p>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
