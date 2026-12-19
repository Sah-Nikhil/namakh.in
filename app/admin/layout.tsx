"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";

/**
 * The admin panel is the only part of the site that authenticates, so the
 * Convex client is mounted here rather than in the root layout. The storefront
 * keeps talking to Convex from the server only.
 */
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!convex) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-5 font-sans">
        <div className="text-center">
          <h1 className="font-display text-2xl text-bone">Order panel unavailable</h1>
          <p className="mt-2 text-sm text-bone-dim">Set a Convex URL for this deployment to enable sign-in.</p>
        </div>
      </main>
    );
  }

  return <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>;
}
