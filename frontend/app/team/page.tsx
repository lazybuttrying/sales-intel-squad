"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { AgentStep } from "@/components/AgentStep";
import { clearRuns, useRuns, type Run } from "@/lib/runs";
import { useSenderProfile } from "@/lib/senderProfile";

export default function TeamPage() {
  const runs = useRuns();
  const [sender] = useSenderProfile();
  const [expanded, setExpanded] = useState<string | null>(null);

  const metrics = useMemo(() => computeMetrics(runs), [runs]);
  const agentCounts = useMemo(() => countAgents(runs), [runs]);
  const subjectCounts = useMemo(() => countSubjects(runs), [runs]);

  function handleClear() {
    if (runs.length === 0) return;
    if (typeof window !== "undefined" && window.confirm("Clear all run history from this browser?")) {
      clearRuns();
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col items-start justify-between gap-3 sm:flex-row sm:gap-4">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-600 shadow-sm">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Your workspace · this browser only
          </div>
          <h1 className="break-words text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            {sender.company || sender.name || "Your outreach workspace"}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {sender.name
              ? `Signed-in sender: ${sender.name}${sender.company ? ` · ${sender.company}` : ""}`
              : "No sender profile yet — set one on the home page."}
          </p>
        </div>
        <Link
          href="/about"
          className="shrink-0 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          About this feature
        </Link>
      </div>

      {runs.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section className="mb-10">
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Emails drafted · all time" value={String(metrics.total)} sub="runs saved locally" />
              <Metric
                label="Unique leads"
                value={String(metrics.uniqueLeads)}
                sub={`${metrics.liveCount} live · ${metrics.demoCount} demo`}
              />
              <Metric
                label="Avg generation time"
                value={metrics.avgDuration ? `${metrics.avgDuration.toFixed(1)}s` : "—"}
                sub={metrics.avgDuration ? "measured locally" : "no timing data yet"}
                positive={!!metrics.avgDuration}
              />
            </div>
          </section>

          <section className="mb-10">
            <SectionHead
              title="Recent activity"
              subtitle="Every generation you've run, newest first. Click to expand."
            />
            <ol className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
              {runs.slice(0, 10).map((r) => (
                <ActivityRow
                  key={r.id}
                  run={r}
                  expanded={expanded === r.id}
                  onToggle={() => setExpanded((prev) => (prev === r.id ? null : r.id))}
                />
              ))}
            </ol>
          </section>

          {agentCounts.length > 0 && (
            <section className="mb-10">
              <SectionHead
                title="Agents at work"
                subtitle="Which pipeline nodes have run across your history."
              />
              <ol className="space-y-2">
                {agentCounts.map(([agent, count], i) => (
                  <AgentStep
                    key={agent}
                    index={i}
                    step={{
                      agent,
                      summary: `${count} invocation${count === 1 ? "" : "s"} across ${runs.length} run${runs.length === 1 ? "" : "s"}`,
                    }}
                  />
                ))}
              </ol>
            </section>
          )}

          <section className="mb-10">
            <SectionHead
              title="Shared voice & guardrails"
              subtitle="Rules the AI applies to every email you generate."
            />
            <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
              <Rule label="Tone" value="Conversational, direct, no fluff" note="Matches the sender profile you saved." />
              <Rule
                label="Always include"
                value="Specific hook from prospect's research"
                note="Generic openers are blocked at the draft step."
              />
              <Rule
                label="Never include"
                value="Fake urgency, 'hope this finds you well', flattery"
                note="Filtered out by the SYSTEM prompt."
              />
              <Rule label="Voice ratio" value="2:1 you/your to I/we/our" note="Salesforce cold-email guideline." last />
            </div>
          </section>

          {subjectCounts.length > 0 && (
            <section className="mb-10">
              <SectionHead
                title="Your recent subjects"
                subtitle="Subjects you've generated, de-duplicated. Most-used first."
              />
              <div className="space-y-2">
                {subjectCounts.slice(0, 6).map(([subject, count]) => (
                  <div
                    key={subject}
                    className="flex flex-col gap-1 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 truncate text-sm text-neutral-900">{subject}</div>
                    <div className="shrink-0 text-xs text-neutral-600">
                      {count === 1 ? "used once" : `used ${count} times`}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-4">
            <div className="text-sm text-neutral-700">
              Activity is saved in this browser only — no server, no account.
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

function computeMetrics(runs: Run[]) {
  const total = runs.length;
  const uniqueLeads = new Set(runs.map((r) => r.sourceUrl)).size;
  const liveCount = runs.filter((r) => r.mode === "live").length;
  const demoCount = runs.filter((r) => r.mode === "demo").length;
  const durations = runs.map((r) => r.durationMs).filter((d): d is number => typeof d === "number" && d > 0);
  const avgDuration =
    durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length / 1000 : null;
  return { total, uniqueLeads, liveCount, demoCount, avgDuration };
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

function countSubjects(runs: Run[]): Array<[string, number]> {
  const map = new Map<string, number>();
  for (const r of runs) {
    const subject = r.email?.subject?.trim();
    if (!subject) continue;
    map.set(subject, (map.get(subject) ?? 0) + 1);
  }
  return [...map.entries()].sort(([, a], [, b]) => b - a);
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-10 text-center shadow-sm">
      <div className="text-lg font-semibold text-neutral-900">No runs yet</div>
      <p className="mt-2 text-sm text-neutral-600">
        Generate outreach for a lead to populate this page.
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

function Rule({
  label,
  value,
  note,
  last,
}: {
  label: string;
  value: string;
  note: string;
  last?: boolean;
}) {
  return (
    <div
      className={`grid gap-1 py-3 sm:grid-cols-[140px_1fr] sm:gap-4 ${
        last ? "" : "border-b border-neutral-200"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">{label}</div>
      <div>
        <div className="text-sm font-semibold text-neutral-900">{value}</div>
        {note && <div className="mt-0.5 text-sm text-neutral-600">{note}</div>}
      </div>
    </div>
  );
}

function ActivityRow({
  run,
  expanded,
  onToggle,
}: {
  run: Run;
  expanded: boolean;
  onToggle: () => void;
}) {
  const subject = run.email?.subject ?? "(no email produced)";
  const domain = hostOf(run.sourceUrl);
  const duration = run.durationMs ? `${(run.durationMs / 1000).toFixed(1)}s` : "—";
  const modeStyle =
    run.mode === "demo"
      ? "bg-violet-50 text-violet-900 border border-violet-200"
      : "bg-emerald-50 text-emerald-900 border border-emerald-200";

  return (
    <li className="bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-bold text-neutral-700"
        >
          {domain.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="truncate font-mono">{domain}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelative(run.createdAt)}</span>
          </div>
          <div className="mt-0.5 truncate text-sm font-medium text-neutral-900">{subject}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className={`rounded px-2 py-0.5 text-xs font-semibold uppercase ${modeStyle}`}>
            {run.mode}
          </span>
          <span className="text-xs text-neutral-600">{duration}</span>
        </div>
      </button>
      {expanded && (
        <div className="border-t border-neutral-200 bg-neutral-50 px-4 py-3 text-sm">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Source
          </div>
          <div className="mb-3 break-all font-mono text-xs text-neutral-700">{run.sourceUrl}</div>
          {run.email && (
            <>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-600">
                Email body
              </div>
              <pre className="whitespace-pre-wrap rounded border border-neutral-200 bg-white p-3 text-xs text-neutral-800">
                {run.email.body}
              </pre>
            </>
          )}
          {run.sequence.length > 0 && (
            <div className="mt-3 text-xs text-neutral-600">
              {run.sequence.length} follow-up{run.sequence.length === 1 ? "" : "s"} generated
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 24);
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
