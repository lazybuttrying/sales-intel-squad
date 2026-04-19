"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback } from "react";

/**
 * Returns a function that produces fetch headers identifying the caller to
 * the backend. When signed in we send a short-lived Clerk session JWT in the
 * `Authorization: Bearer ...` header. The backend verifies the signature
 * against Clerk's JWKS and trusts the `sub` and `email` claims.
 *
 * For signed-out users we send no auth header — the backend buckets quota
 * by IP+UA.
 */
export function useAuthHeaders() {
  const { getToken, isSignedIn } = useAuth();

  return useCallback(async (): Promise<Record<string, string>> => {
    if (!isSignedIn) return {};
    const token = await getToken();
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }, [getToken, isSignedIn]);
}
