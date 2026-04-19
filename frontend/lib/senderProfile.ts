"use client";

import { useUser } from "@clerk/nextjs";
import { useCallback, useEffect, useRef } from "react";

import { useStoredValue } from "./storage";

export type SenderProfile = {
  name: string;
  company: string;
  offer: string;
};

export const EMPTY_SENDER: SenderProfile = { name: "", company: "", offer: "" };
const STORAGE_KEY = "sales-intel/sender-profile";
const DEBOUNCE_MS = 800;

function readFromClerk(user: { unsafeMetadata?: Record<string, unknown> } | null | undefined): SenderProfile | null {
  const raw = user?.unsafeMetadata?.senderProfile;
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<SenderProfile>;
  return {
    name: typeof r.name === "string" ? r.name : "",
    company: typeof r.company === "string" ? r.company : "",
    offer: typeof r.offer === "string" ? r.offer : "",
  };
}

/**
 * Sender profile reader/writer. Source of truth:
 * - signed in  → Clerk unsafeMetadata.senderProfile (synced on first load, debounced on write)
 * - signed out → localStorage
 *
 * localStorage is always written as a cache so the form fills instantly even when Clerk is still loading.
 */
export function useSenderProfile(): [SenderProfile, (next: SenderProfile | ((prev: SenderProfile) => SenderProfile)) => void, boolean] {
  const { user, isLoaded } = useUser();
  const [local, setLocal, hydrated] = useStoredValue<SenderProfile>(STORAGE_KEY, EMPTY_SENDER);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One-time hydrate: if signed in and Clerk has a saved profile, overwrite local.
  const hydratedFromClerk = useRef(false);
  useEffect(() => {
    if (!isLoaded || hydratedFromClerk.current) return;
    if (user) {
      const fromClerk = readFromClerk(user);
      if (fromClerk) setLocal(fromClerk);
    }
    hydratedFromClerk.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, user?.id]);

  const update = useCallback(
    (next: SenderProfile | ((prev: SenderProfile) => SenderProfile)) => {
      setLocal((prev) => {
        const resolved = typeof next === "function" ? (next as (p: SenderProfile) => SenderProfile)(prev) : next;
        if (user) {
          if (pushTimer.current) clearTimeout(pushTimer.current);
          pushTimer.current = setTimeout(() => {
            user
              .update({
                unsafeMetadata: { ...(user.unsafeMetadata ?? {}), senderProfile: resolved },
              })
              .catch(() => {
                // network/offline — localStorage still holds the value, will re-sync next edit
              });
          }, DEBOUNCE_MS);
        }
        return resolved;
      });
    },
    [user, setLocal],
  );

  return [local, update, hydrated];
}
