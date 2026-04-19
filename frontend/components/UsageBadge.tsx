"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuthHeaders } from "@/lib/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Snapshot = {
  plan: "free" | "solo" | "team";
  used: number;
  limit: number;
  remaining: number;
  period: string;
  is_anonymous: boolean;
};

type Props = {
  refreshKey?: unknown;
};

const PLAN_LABEL: Record<Snapshot["plan"], string> = {
  free: "Free",
  solo: "Solo",
  team: "Team",
};

export function UsageBadge({ refreshKey }: Props) {
  const getAuthHeaders = useAuthHeaders();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(`${API_BASE}/usage/me`, { headers });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = (await resp.json()) as Snapshot;
        if (!cancelled) {
          setSnap(data);
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [getAuthHeaders, refreshKey]);

  if (error || !snap) return null;

  const pct = snap.limit > 0 ? Math.min(100, Math.round((snap.used / snap.limit) * 100)) : 0;
  const nearLimit = snap.remaining <= Math.max(2, Math.floor(snap.limit * 0.1));
  const overLimit = snap.remaining === 0;

  const tone = overLimit
    ? "border-red-200 bg-red-50 text-red-900"
    : nearLimit
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-neutral-200 bg-white text-neutral-700";

  const barTone = overLimit
    ? "bg-red-500"
    : nearLimit
      ? "bg-amber-500"
      : "bg-neutral-900";

  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-md border px-3 py-2 text-xs ${tone}`}>
      <span className="font-semibold">
        {PLAN_LABEL[snap.plan]} plan
      </span>
      <span aria-hidden="true" className="text-neutral-300">·</span>
      <span>
        {snap.used} / {snap.limit} leads this month
      </span>
      <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-neutral-200">
        <div
          className={`h-full ${barTone} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {(nearLimit || overLimit) && snap.plan !== "team" && (
        <Link
          href="/pricing"
          className="ml-auto rounded bg-neutral-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-neutral-800"
        >
          {overLimit ? "Upgrade now" : "See plans"}
        </Link>
      )}
    </div>
  );
}
