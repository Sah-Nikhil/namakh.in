"use client";

import Image from "next/image";
import { motion, useTransform, MotionValue } from "framer-motion";
import { HeroBackdrop } from "@/components/ui/hero-backdrop";
import {
  DropletTrigger,
  HeroBubbles,
  useHeroBubbles,
} from "@/components/bubbles/hero-bubbles";

interface LandingSectionProps {
  scrollY: MotionValue<number>;
}

/**
 * Hero — preserves the loved scroll-driven NAMAKH wordmark slide + bouncing
 * arrow, re-set on an editorial "saline" backdrop instead of the colour blobs.
 *
 * Easter egg: tapping the backdrop droplet rapidly brings the old mouse-following
 * bubbles back behind the type (see components/bubbles/hero-bubbles.tsx). Until
 * then the hero renders exactly as it would without it.
 */
export default function LandingSection({ scrollY }: LandingSectionProps) {
  // Scroll-driven choreography (preserved behaviour)
  const logoScale = useTransform(scrollY, [0, 320], [1, 0.42]);
  const logoY = useTransform(scrollY, [0, 320], [0, -36]);
  const opacity = useTransform(scrollY, [0, 220, 320], [1, 0.6, 0]);
  const dropletVisibility = useTransform(opacity, (value) => (value > 0 ? "visible" : "hidden"));
  const bgY = useTransform(scrollY, [0, 600], [0, 120]);
  const bubbles = useHeroBubbles();

  return (
    <section className="relative h-screen w-full overflow-hidden flex items-center justify-center">
      {/* ---- Editorial saline backdrop (+ hidden bubbles, off by default) ---- */}
      <HeroBackdrop y={bgY}>
        <HeroBubbles variant={bubbles.variant} />
      </HeroBackdrop>

      {/* Droplet. The layer ignores the pointer; only the trigger inside takes it. */}
      <motion.div
        style={{ opacity, visibility: dropletVisibility }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <motion.div style={{ scale: logoScale, y: logoY }}>
          <motion.div
            initial={{ opacity: 0, y: -22, scale: 0.62, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: -40, scale: 1, filter: "blur(0px)" }}
            transition={{
              duration: 1.2,
              ease: [0.22, 1, 0.36, 1],
              opacity: { duration: 0.15 },
            }}
            className="relative"
          >
            <DropletTrigger
              pressed={bubbles.variant !== null}
              onTap={bubbles.onDropletTap}
            />
            <Image
              src="/assets/namakh_logo_droplet.png"
              alt=""
              width={610}
              height={347}
              className="h-auto w-[110vw] max-w-[1000px] opacity-[0.16] peer-focus-visible:opacity-[0.38]"
            />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* ---- Top kicker ---- */}
      <motion.div
        style={{ opacity }}
        className="absolute top-[18vh] left-1/2 -translate-x-1/2 text-center"
      >
        <motion.span
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="kicker inline-block"
        >
          Precision Electrolytes · Engineered · Est. India
        </motion.span>
      </motion.div>

      {/* ---- Wordmark (scroll-driven) ---- */}
      <motion.div style={{ opacity }} className="pointer-events-none relative z-10">
        <motion.div
          style={{ scale: logoScale, y: logoY }}
          className="flex flex-col items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: -22, scale: 0.62, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: -40, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 1.2, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="w-[78vw] max-w-[480px] md:max-w-[760px] lg:max-w-[1180px]"
          >
            <Image
              src="/assets/namakh_logo.png"
              alt="NAMAKH"
              width={1800}
              height={900}
              priority
              className="h-auto w-full select-none"
            />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto -mt-2 max-w-xl px-6 text-center text-base font-light leading-snug text-bone-dim md:text-xl"
          >
            {" "}
            {/* <span className="text-bone italic font-display">Precision electrolytes.</span>{" "} */}
            No nonsense - just the minerals your body actually runs on.
          </motion.p>
        </motion.div>
      </motion.div>

      {/* ---- Bouncing arrow (preserved) ---- */}
      <motion.div
        style={{ opacity }}
        className="absolute bottom-16 left-1/2 -translate-x-1/2"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.75 }}
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="flex flex-col items-center gap-2"
          >
            <span className="kicker !tracking-[0.3em] text-bone-faint">Scroll</span>
            <span className="text-3xl leading-none text-bone">↓</span>
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
}
