import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BubblesCompare from "@/components/bubbles/bubbles-compare";

export const metadata: Metadata = {
  title: "Hero bubbles (dev)",
  robots: { index: false, follow: false },
};

/**
 * Development-only comparison of the hero Easter egg's bubble effects.
 * Production builds answer 404, so this is never reachable on namakh.in.
 */
export default function DevBubblesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <BubblesCompare />;
}
