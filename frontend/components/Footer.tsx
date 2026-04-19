import Link from "next/link";

import { WaitlistForm } from "@/components/WaitlistForm";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[2fr,1fr]">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Want early access to paid plans?
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Drop your email. First 100 get FIRST100 — 50% off Solo for life.
            </p>
            <div className="mt-3 max-w-md">
              <WaitlistForm source="footer" variant="inline" />
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm text-neutral-600 md:items-end">
            <Link href="/about" className="hover:text-neutral-900">
              What this is
            </Link>
            <Link href="/tutorial" className="hover:text-neutral-900">
              How to use it
            </Link>
            <Link href="/pricing" className="hover:text-neutral-900">
              Pricing
            </Link>
            <Link href="/" className="hover:text-neutral-900">
              Try it
            </Link>
          </nav>
        </div>
        <div className="mt-8 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
          Sales Intel Squad — AI Agent Olympics · Milan 2026
        </div>
      </div>
    </footer>
  );
}
