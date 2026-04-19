"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Product" },
  { href: "/team", label: "Team" },
  { href: "/analytics", label: "Analytics" },
  { href: "/about", label: "About" },
  { href: "/tutorial", label: "Tutorial" },
  { href: "/pricing", label: "Pricing" },
];

export function Nav() {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span aria-hidden="true" className="text-base">
            ✉️
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-neutral-900 sm:inline">
            Sales Intel Squad
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-900 sm:hidden">
            SIS
          </span>
        </Link>
        <nav aria-label="Primary" className="min-w-0 flex-1">
          <ul className="flex items-center justify-end gap-0.5 overflow-x-auto text-sm sm:gap-1 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none" }}>
            {ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded px-2 py-1.5 transition sm:px-2.5 ${
                      active
                        ? "bg-neutral-100 font-semibold text-neutral-900"
                        : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            {isSignedIn && (
              <li className="shrink-0">
                <Link
                  href="/settings"
                  aria-current={pathname.startsWith("/settings") ? "page" : undefined}
                  className={`block rounded px-2 py-1.5 transition sm:px-2.5 ${
                    pathname.startsWith("/settings")
                      ? "bg-neutral-100 font-semibold text-neutral-900"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  Settings
                </Link>
              </li>
            )}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {isLoaded && !isSignedIn && (
            <>
              <Link
                href="/sign-in"
                className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                Sign up
              </Link>
            </>
          )}
          {isSignedIn && <UserButton />}
        </div>
      </div>
    </header>
  );
}
