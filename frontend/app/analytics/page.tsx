"use client";

import Link from "next/link";
import { Fragment, useMemo } from "react";

import { SendStats } from "@/components/SendStats";
import { clearRuns, useRuns, type Run } from "@/lib/runs";

export default function AnalyticsPage() {
  const runs = useRuns();
  const metrics = useMemo(() => computeMetrics(runs), [runs]);
  const weekly = useMemo(() => bucketLastNDays(runs, 7), [runs]);
  const variants = useMemo(() => collectSubjectVariants(runs), [runs]);
  const agentCounts = useMemo(() => countAgents(runs), [runs]);
  const heatmap = useMemo(() => buildHeatmap(runs), [runs]);
  const sources = useMemo(() => groupBySource(runs), [runs]);

  function handleClear() {
    if (runs.length === 0) return;
    if (typeof window !== "undefined" && window.confirm("Clear all run history from this browser?")) {
      clearRuns();
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium uppercase tracking-wider text-neutral-600 shadow-sm">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Your activity · this browser only
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Your generator, measured
        </h1>
        <p className="mt-2 text-base text-neutral-700">
          Live numbers from the runs you've made in this browser. No server, no tracking.
        </p>
      </div>

      <SendStats />

      {runs.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section className="mb-10">
            <div className="grid gap-3 sm:grid-cols-4">
              <Metric label="Emails drafted" value={String(metrics.total)} sub={`${metrics.liveCount} live · ${metrics.demoCount} demo`} />
              <Metric
                label="Follow-ups generated"
                value={String(metrics.followUps)}
                sub={metrics.total ? `${(metrics.followUps / metrics.total).toFixed(1)} per run` : "no runs yet"}
                positive={metrics.followUps > 0}
              />
              <Metric
                label="Avg steps per run"
                value={metrics.avgSteps ? metrics.avgSteps.toFixed(1) : "—"}
                sub="planner + workers"
              />
              <Metric
                label="Avg duration"
                value={metrics.avgDuration ? `${metrics.avgDuration.toFixed(1)}s` : "—"}
                sub="start-to-finish"
                positive={!!metrics.avgDuration}
              />
            </div>
          </section>

          <section className="mb-10">
            <SectionHead
              title="Runs over time"
              subtitle="Last seven days. Each bar is runs per day."
            />
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="flex items-end gap-3" style={{ height: 180 }}>
                {weekly.map((day) => {
                  const h = weekly.max > 0 ? (day.count / weekly.max) * 100 : 0;
                  return (
                    <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={`w-full rounded-t ${
                            day.count > 0
                              ? "bg-gradient-to-t from-emerald-600 to-emerald-400"
                              : "bg-neutral-200"
                          }`}
                          style={{ height: `${Math.max(h, 2)}%` }}
                          title={`${day.count} run${day.count === 1 ? "" : "s"}`}
                        />
                      </div>
                      <div className="text-xs text-neutral-600">{day.label}</div>
                      <div className="text-sm font-semibold text-neutral-900">{day.count}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {variants.length > 0 && (
            <section className="mb-10">
              <SectionHead
                title="Subject variants generated"
                subtitle="Newest five emails with both subject lines. Pick the one that fits the lead."
              />
              <div className="space-y-3">
                {variants.slice(0, 5).map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Variant label="A · Direct" text={v.subject} />
                      <Variant label="B · Question" text={v.subjectAlt || "(none)"} />
                    </div>
                    <div className="mt-3 text-xs text-neutral-600">
                      {hostOf(v.sourceUrl)} · {formatRelative(v.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mb-10 grid gap-6 md:grid-cols-2">
            <div>
              <SectionHead title="Agents used most" subtitle="Count of invocations across all runs." />
              <div className="space-y-2">
                {agentCounts.length === 0 && (
                  <div className="rounded-lg border border-neutral-200 bg-white p-3 text-sm text-neutral-600">
                    No agent activity yet.
                  </div>
                )}
                {agentCounts.map(([agent, count]) => (
                  <div
                    key={agent}
                    className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-neutral-900">{agent}</div>
                      <div className="text-xs text-neutral-600">
                        {count} invocation{count === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div className="text-lg font-bold text-emerald-700">{count}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <SectionHead title="What we filter out" subtitle="Guardrails baked into the draft prompt." />
              <div className="space-y-2">
                {LOSS_PATTERNS.map((w) => (
                  <div
                    key={w.tag}
                    className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50/50 p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-neutral-900">{w.tag}</div>
                      <div className="text-xs text-neutral-600">{w.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mb-10">
            <SectionHead
              title="When you generate"
              subtitle="Runs bucketed by day-of-week and hour. Darker = more runs. Scroll sideways on mobile."
            />
            <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
              <div
                className="grid min-w-[480px] gap-1"
                style={{ gridTemplateColumns: `48px repeat(${HEATMAP_HOURS.length}, minmax(40px, 1fr))` }}
              >
                <div />
                {HEATMAP_HOURS.map((h, i) => (
                  <div key={i} className="text-center text-[11px] text-neutral-600 sm:text-xs">
                    {formatHourLabel(h)}
                  </div>
                ))}
                {HEATMAP_DAYS.map((day, di) => (
                  <Fragment key={day}>
                    <div className="flex items-center text-xs text-neutral-700 sm:text-sm">{day}</div>
                    {HEATMAP_HOURS.map((h, hi) => {
                      const v = heatmap.cells[di][hi];
                      const intensity = heatmap.max > 0 ? v / heatmap.max : 0;
                      const bg = v === 0 ? "#f5f5f5" : `rgba(5, 150, 105, ${0.15 + intensity * 0.7})`;
                      const textColor = intensity > 0.5 ? "text-white" : "text-emerald-900";
                      return (
                        <div
                          key={`${day}-${hi}`}
                          title={`${day} ${formatHourLabel(h)} — ${v} run${v === 1 ? "" : "s"}`}
                          className={`flex h-9 items-center justify-center rounded text-xs font-semibold ${textColor}`}
                          style={{ backgroundColor: bg }}
                        >
                          {v > 0 ? v : ""}
                        </div>
                      );
                    })}
                  </Fragment>
                ))}
              </div>
              <div className="mt-4 text-sm text-neutral-700">
                {heatmap.peak
                  ? (
                    <>
                      Peak:{" "}
                      <span className="font-semibold text-emerald-700">
                        {heatmap.peak.day} {formatHourLabel(heatmap.peak.hour)} ({heatmap.peak.count})
                      </span>
                    </>
                  )
                  : "No runs yet."}
              </div>
            </div>
          </section>

          <section className="mb-10">
            <SectionHead
              title="Leads by source"
              subtitle="Hostnames of the URLs you've submitted."
            />
            <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
              {sources.length === 0 && (
                <div className="p-4 text-sm text-neutral-600">No leads yet.</div>
              )}
              {sources.map((row, i) => {
                const pct = sources[0] ? (row.count / sources[0].count) * 100 : 0;
                return (
                  <div
                    key={row.host}
                    className={`grid items-center gap-4 px-4 py-3 sm:grid-cols-[240px_1fr_80px] ${
                      i === sources.length - 1 ? "" : "border-b border-neutral-200"
                    }`}
                  >
                    <div className="truncate font-mono text-sm text-neutral-900">{row.host}</div>
                    <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-right text-sm font-bold text-neutral-900">{row.count}</div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="mt-10 flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-4">
            <div className="text-sm text-neutral-700">
              All numbers are from runs you generated in this browser.
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Clear history
            </button>
          </div>
        </>
      )}
    </main>
  );
}

const LOSS_PATTERNS = [
  { tag: '"Hope this finds you well"', note: "Blocked by SYSTEM prompt" },
  { tag: "Generic industry claims", note: "Hook must cite a specific research fact" },
  { tag: "3+ CTAs in one email", note: "Single CTA per message" },
  { tag: "Flattery-heavy opener", note: "Hook rules forbid flattery" },
];

const HEATMAP_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HEATMAP_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];

function computeMetrics(runs: Run[]) {
  const total = runs.length;
  const liveCount = runs.filter((r) => r.mode === "live").length;
  const demoCount = runs.filter((r) => r.mode === "demo").length;
  const followUps = runs.reduce((a, r) => a + r.sequence.length, 0);
  const stepCounts = runs.map((r) => r.steps.length).filter((n) => n > 0);
  const avgSteps =
    stepCounts.length > 0 ? stepCounts.reduce((a, b) => a + b, 0) / stepCounts.length : null;
  const durations = runs.map((r) => r.durationMs).filter((d): d is number => typeof d === "number" && d > 0);
  const avgDuration =
    durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length / 1000 : null;
  return { total, liveCount, demoCount, followUps, avgSteps, avgDuration };
}

function bucketLastNDays(runs: Run[], days: number) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const buckets: Array<{ label: string; count: number }> = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    buckets.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), count: 0 });
  }
  const startMs = now.getTime() - (days - 1) * 86400000;
  for (const r of runs) {
    if (r.createdAt < startMs) continue;
    const dayIndex = Math.floor((r.createdAt - startMs) / 86400000);
    if (dayIndex >= 0 && dayIndex < days) buckets[dayIndex].count++;
  }
  const max = buckets.reduce((m, b) => (b.count > m ? b.count : m), 0);
  return Object.assign(buckets, { max });
}

function collectSubjectVariants(runs: Run[]) {
  return runs
    .filter((r) => r.email && r.email.subject)
    .map((r) => ({
      id: r.id,
      subject: r.email!.subject,
      subjectAlt: r.email!.subject_alt ?? "",
      sourceUrl: r.sourceUrl,
      createdAt: r.createdAt,
    }));
}

function countAgents(runs: Run[]): Array<[string, number]> {
  const map = new Map<string, number>();
  for (const r of runs) {
    for (const s of r.steps) {
      const agent = typeof s.agent === "string" ? s.agent : null;
      if (!agent) continue;
      map.set(agent, (map.get(agent) ?? 0) + 1);
    }
  }
  return [...map.entries()].sort(([, a], [, b]) => b - a);
}

function buildHeatmap(runs: Run[]) {
  const cells: number[][] = HEATMAP_DAYS.map(() => HEATMAP_HOURS.map(() => 0));
  for (const r of runs) {
    const d = new Date(r.createdAt);
    const dayIdx = (d.getDay() + 6) % 7; // Mon=0 ... Sun=6
    const hour = d.getHours();
    const hourIdx = HEATMAP_HOURS.indexOf(hour);
    if (hourIdx === -1) continue;
    cells[dayIdx][hourIdx]++;
  }
  let max = 0;
  let peak: { day: string; hour: number; count: number } | null = null;
  for (let di = 0; di < HEATMAP_DAYS.length; di++) {
    for (let hi = 0; hi < HEATMAP_HOURS.length; hi++) {
      const v = cells[di][hi];
      if (v > max) {
        max = v;
        peak = { day: HEATMAP_DAYS[di], hour: HEATMAP_HOURS[hi], count: v };
      }
    }
  }
  return { cells, max, peak };
}

function groupBySource(runs: Run[]) {
  const map = new Map<string, number>();
  for (const r of runs) {
    const host = hostOf(r.sourceUrl);
    map.set(host, (map.get(host) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([host, count]) => ({ host, count }))
    .sort((a, b) => b.count - a.count);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

function formatRelative(ts: number): string {
  const diffMs = Date.now() - ts;
  const m = Math.round(diffMs / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

function formatHourLabel(h: number): string {
  if (h === 0) return "12am";
  if (h === 12) return "12pm";
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-10 text-center shadow-sm">
      <div className="text-lg font-semibold text-neutral-900">No runs yet</div>
      <p className="mt-2 text-sm text-neutral-600">
        Analytics populate as you generate outreach.
      </p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
      >
        Go to the generator →
      </Link>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  positive,
}: {
  label: string;
  value: string;
  sub: string;
  positive?: boolean;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="text-sm text-neutral-600">{label}</div>
      <div className="mt-1 text-2xl font-bold text-neutral-900">{value}</div>
      <div className={`mt-1 text-xs ${positive ? "text-emerald-700" : "text-neutral-600"}`}>
        {sub}
      </div>
    </div>
  );
}

function SectionHead({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
      <p className="text-sm text-neutral-600">{subtitle}</p>
    </div>
  );
}

function Variant({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-md border border-neutral-200 bg-neutral-50 p-3">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-600">
        {label}
      </div>
      <div className="text-sm text-neutral-800">{text}</div>
    </div>
  );
}
