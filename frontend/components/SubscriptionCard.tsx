"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuthHeaders } from "@/lib/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Usage = {
  plan: "free" | "solo" | "team";
  used: number;
  limit: number;
  remaining: number;
  period: string;
  is_anonymous: boolean;
  email: string | null;
};

type State =
  | { kind: "loading" }
  | { kind: "ok"; usage: Usage }
  | { kind: "error"; message: string };

const PLAN_LABEL: Record<Usage["plan"], string> = {
  free: "Free",
  solo: "Solo",
  team: "Team",
};

export function SubscriptionCard() {
  const getAuthHeaders = useAuthHeaders();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(`${API_BASE}/usage/me`, { headers });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const usage = (await resp.json()) as Usage;
        if (!cancelled) setState({ kind: "ok", usage });
      } catch (err) {
        if (!cancelled) {
          setState({
            kind: "error",
            message: err instanceof Error ? err.message : "Failed to load",
          });
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [getAuthHeaders]);

  return (
    <section className="mb-8 rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-600">
            Subscription & usage
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Resets on the 1st of every month. Quota blocks new lead generations when exceeded.
          </p>
        </div>
        <Link
          href="/pricing"
          className="shrink-0 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          View plans →
        </Link>
      </div>

      <div className="mt-4">
        {state.kind === "loading" && (
          <div className="text-sm text-neutral-600">Loading…</div>
        )}

        {state.kind === "error" && (
          <div role="alert" className="text-sm text-red-700">
            {state.message}
          </div>
        )}

        {state.kind === "ok" && <UsageRow usage={state.usage} />}
      </div>
    </section>
  );
}

function UsageRow({ usage }: { usage: Usage }) {
  const percent = usage.limit > 0 ? Math.min(100, (usage.used / usage.limit) * 100) : 0;
  const barColor = percent > 90 ? "bg-red-500" : percent > 60 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-semibold text-neutral-900">
            {PLAN_LABEL[usage.plan]} plan
          </span>
          {usage.plan === "free" && (
            <Link href="/pricing" className="text-xs text-blue-700 underline-offset-2 hover:underline">
              Upgrade
            </Link>
          )}
        </div>
        <div className="text-sm text-neutral-700">
          <span className="font-semibold">{usage.used}</span>
          <span className="text-neutral-500"> / {usage.limit} leads</span>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
        <div
          className={`h-full ${barColor} transition-all`}
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>Period {formatPeriod(usage.period)}</span>
        <span>{usage.remaining} remaining</span>
      </div>
    </div>
  );
}

function formatPeriod(yyyymm: string): string {
  if (yyyymm.length !== 6) return yyyymm;
  const y = yyyymm.slice(0, 4);
  const m = yyyymm.slice(4, 6);
  return `${y}-${m}`;
}
