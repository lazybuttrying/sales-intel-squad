"use client";

import { useCallback, useEffect, useState } from "react";

import { useAuthHeaders } from "@/lib/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Series = { date: string; sent: number; opens: number; replies: number };
type Reply = {
  thread_id: string | null;
  from: string | null;
  lead_url: string | null;
  ts: string | null;
};
type Stats = {
  totals: {
    sent: number;
    opened: number;
    replied: number;
    open_rate: number;
    reply_rate: number;
    positive_replies: number;
    positive_rate: number;
  };
  label_counts: Partial<Record<"positive" | "question" | "negative" | "oof" | "neutral", number>>;
  series_14d: Series[];
  recent_replies: Reply[];
};

export function SendStats() {
  const getAuthHeaders = useAuthHeaders();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      if (!Object.keys(headers).length) {
        setError("Sign in to see send & reply analytics.");
        setStats(null);
        return;
      }
      const resp = await fetch(`${API_BASE}/analytics/me`, { headers });
      if (resp.status === 401) {
        setError("Sign in to see send & reply analytics.");
        setStats(null);
        return;
      }
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as Stats;
      setStats(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function pollNow() {
    setPolling(true);
    try {
      const headers = await getAuthHeaders();
      await fetch(`${API_BASE}/gmail/poll-replies`, { method: "POST", headers });
      setRefreshKey((k) => k + 1);
    } catch {
      // swallow — load() will surface fetch errors
    } finally {
      setPolling(false);
    }
  }

  if (error) {
    return (
      <section className="mb-10 rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">Send & reply performance</h2>
        <p className="mt-1 text-sm text-neutral-600">{error}</p>
      </section>
    );
  }

  if (!stats) {
    return (
      <section className="mb-10 rounded-xl border border-neutral-200 bg-white p-5">
        <p className="text-sm text-neutral-500">Loading send analytics…</p>
      </section>
    );
  }

  const { totals, series_14d, recent_replies, label_counts } = stats;
  const max = Math.max(1, ...series_14d.map((d) => Math.max(d.sent, d.opens, d.replies)));

  return (
    <section className="mb-10">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium uppercase tracking-wider text-emerald-800 shadow-sm">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Real send data · last 14 days
          </div>
          <h2 className="mt-2 text-xl font-bold text-neutral-900">Send & reply performance</h2>
          <p className="mt-0.5 text-sm text-neutral-600">
            From emails sent through your connected Gmail. Use this number on the landing page.
          </p>
        </div>
        <button
          type="button"
          onClick={pollNow}
          disabled={polling}
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
        >
          {polling ? "Polling…" : "Poll Gmail for new replies"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Sent" value={String(totals.sent)} />
        <Stat
          label="Opened"
          value={String(totals.opened)}
          sub={totals.sent ? `${pct(totals.open_rate)} open rate` : "—"}
        />
        <Stat
          label="Replied"
          value={String(totals.replied)}
          sub={totals.sent ? `${pct(totals.reply_rate)} reply rate` : "—"}
        />
        <Stat
          label="Positive"
          value={String(totals.positive_replies)}
          sub={totals.sent ? `${pct(totals.positive_rate)} of sends` : "—"}
          highlight
        />
      </div>

      {totals.replied > 0 && (
        <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-neutral-900">Reply breakdown</h3>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <LabelChip color="emerald" label="Positive" count={label_counts.positive ?? 0} />
            <LabelChip color="blue" label="Question" count={label_counts.question ?? 0} />
            <LabelChip color="red" label="Negative" count={label_counts.negative ?? 0} />
            <LabelChip color="amber" label="Out-of-office" count={label_counts.oof ?? 0} />
            <LabelChip color="neutral" label="Neutral" count={label_counts.neutral ?? 0} />
          </div>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">Sent · Opens · Replies (14d)</h3>
          <Legend />
        </div>
        <div className="flex h-32 items-end gap-1.5">
          {series_14d.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-0.5">
              <div className="flex w-full items-end gap-0.5">
                <Bar height={(d.sent / max) * 100} className="bg-neutral-900" title={`${d.date} · sent ${d.sent}`} />
                <Bar height={(d.opens / max) * 100} className="bg-blue-500" title={`${d.date} · opens ${d.opens}`} />
                <Bar height={(d.replies / max) * 100} className="bg-emerald-500" title={`${d.date} · replies ${d.replies}`} />
              </div>
              <div className="text-[10px] text-neutral-400">{d.date.slice(5)}</div>
            </div>
          ))}
        </div>
      </div>

      {recent_replies.length > 0 && (
        <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-neutral-900">Latest replies</h3>
          <ul className="mt-2 divide-y divide-neutral-100">
            {recent_replies.map((r) => (
              <li key={`${r.thread_id}-${r.ts}`} className="py-2 text-sm">
                <div className="font-medium text-neutral-900">{r.from || "(unknown)"}</div>
                <div className="text-xs text-neutral-500">
                  {r.ts && new Date(r.ts).toLocaleString()}
                  {r.lead_url && (
                    <>
                      {" · "}
                      <a href={r.lead_url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {r.lead_url}
                      </a>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function pct(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}

function Stat({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight ? "border-emerald-300 bg-emerald-50" : "border-neutral-200 bg-white"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold text-neutral-900">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-neutral-600">{sub}</div>}
    </div>
  );
}

function Bar({ height, className, title }: { height: number; className: string; title: string }) {
  return (
    <div
      title={title}
      className={`flex-1 rounded-sm ${className}`}
      style={{ height: `${Math.max(2, height)}%` }}
    />
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-3 text-[11px] text-neutral-600">
      <LegendDot className="bg-neutral-900" label="Sent" />
      <LegendDot className="bg-blue-500" label="Opens" />
      <LegendDot className="bg-emerald-500" label="Replies" />
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-hidden="true" className={`h-2 w-2 rounded-sm ${className}`} />
      {label}
    </span>
  );
}

function LabelChip({
  color,
  label,
  count,
}: {
  color: "emerald" | "blue" | "red" | "amber" | "neutral";
  label: string;
  count: number;
}) {
  const tone =
    color === "emerald"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
      : color === "blue"
        ? "border-blue-300 bg-blue-50 text-blue-900"
        : color === "red"
          ? "border-red-300 bg-red-50 text-red-900"
          : color === "amber"
            ? "border-amber-300 bg-amber-50 text-amber-900"
            : "border-neutral-300 bg-neutral-50 text-neutral-800";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${tone}`}>
      <span className="font-semibold">{label}</span>
      <span>{count}</span>
    </span>
  );
}
