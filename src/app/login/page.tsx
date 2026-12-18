import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { SignInPanel, SignInSkeleton } from "@/components/sign-in-panel";

export const metadata: Metadata = { title: "Sign in · CrystalGrowSync" };

/** Standalone sign-in page (protected pages redirect here). Same panel as the landing page. */
export default function LoginPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-ink-900 px-4 py-12">
      <div className="bg-facets absolute inset-0" />
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-glacier-500/20 blur-3xl" />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex justify-center" aria-label="Back to home">
          <Wordmark tone="light" />
        </Link>
        <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
          <Suspense fallback={<SignInSkeleton />}>
            <SignInPanel />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-frost-200/70">
          <Link href="/" className="hover:text-white">
            ← Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}
