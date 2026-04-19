"use client";

import { useState } from "react";

import { AgentStep } from "@/components/AgentStep";
import { ContextCard } from "@/components/ContextCard";
import { EmailPreview } from "@/components/EmailPreview";
import { Explainer } from "@/components/Explainer";
import { ExportBar } from "@/components/ExportBar";
import { LeadForm } from "@/components/LeadForm";
import { ProgressStepper } from "@/components/ProgressStepper";
import { SequenceTimeline } from "@/components/SequenceTimeline";
import { ReplyRateBadge } from "@/components/ReplyRateBadge";
import { TemplateSelector } from "@/components/TemplateSelector";
import { ToneStudio } from "@/components/ToneStudio";
import { UsageBadge } from "@/components/UsageBadge";
import { useLeadRun } from "@/lib/useLeadRun";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export default function Home() {
  const [toneText, setToneText] = useState("");
  const [templateId, setTemplateId] = useState("");
  const { state, submit, runDemo, reset } = useLeadRun(API_BASE, toneText, templateId);

  const { running, mode, error, steps, company, persona, email, sequence, submittedUrl, startedAt, finishedAt } = state;
  const hasResults = steps.length > 0 || !!email || sequence.length > 0;
  const elapsedSeconds =
    startedAt && finishedAt ? ((finishedAt - startedAt) / 1000).toFixed(1) : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-600 shadow-sm">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          AI Agent Olympics · Milan 2026
        </div>
        <h1 className="text-3xl font-bold tracking-tight leading-tight text-neutral-900 sm:text-4xl">
          The cold email <br className="hidden sm:block" />
          your best SDR would write.
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-neutral-700">
          Five Claude agents research the prospect and draft outreach in your voice — a first
          email plus three follow-ups, in about 30 seconds. Built for teams who stopped getting
          replies from templates.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
          <span>⚡ 30s vs 30min per lead</span>
          <span aria-hidden="true" className="text-neutral-300">·</span>
          <span>💸 ~$0.02 per lead</span>
          <span aria-hidden="true" className="text-neutral-300">·</span>
          <span>🎯 Tone-matched to your past emails</span>
        </div>
        <ReplyRateBadge />
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <a href="/about" className="text-neutral-700 underline-offset-4 hover:text-neutral-900 hover:underline">
            New here? Start with what this is →
          </a>
          <a href="/tutorial" className="text-neutral-700 underline-offset-4 hover:text-neutral-900 hover:underline">
            How to use it →
          </a>
          <a href="/pricing" className="text-neutral-700 underline-offset-4 hover:text-neutral-900 hover:underline">
            Pricing →
          </a>
        </div>
      </header>

      {!hasResults && !running && (
        <div className="mb-6">
          <Explainer />
        </div>
      )}

      <div className="mb-4">
        <TemplateSelector onSelect={(t) => setTemplateId(t?.id ?? "")} />
      </div>

      <div className="mb-4">
        <ToneStudio value={toneText} onChange={setToneText} disabled={running} />
      </div>

      <div className="mb-3">
        <UsageBadge refreshKey={finishedAt} />
      </div>

      <LeadForm disabled={running} onSubmit={submit} onDemo={runDemo} />

      {(running || steps.length > 0) && (
        <div className="mt-5">
          <ProgressStepper steps={steps} running={running} />
        </div>
      )}

      {!running && hasResults && (
        <div
          role="status"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          <span>
            <span aria-hidden="true">✓</span> Outreach pack ready
            {elapsedSeconds && ` — generated in ${elapsedSeconds}s`}
          </span>
          <button
            type="button"
            onClick={reset}
            className="rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            ↻ Try another lead
          </button>
        </div>
      )}

      {mode === "demo" && !running && hasResults && (
        <div className="mt-3 rounded-md border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
          This is a sample with made-up data. Paste a real link above to generate outreach for
          your own lead.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      {email && (
        <Section
          title="Your email"
          subtitle="Personalized to this lead. Open directly in Gmail or copy and paste."
        >
          <EmailPreview email={email} sourceUrl={submittedUrl} />
        </Section>
      )}

      {sequence.length > 0 && (
        <Section
          title="Your follow-ups"
          subtitle="Three more emails to send if they don't reply."
        >
          <SequenceTimeline steps={sequence} />
        </Section>
      )}

      {(company || persona) && (
        <Section
          title="What we learned about this lead"
          subtitle="The details we used to personalize your outreach."
        >
          <div className="grid gap-3 md:grid-cols-2">
            {company && <ContextCard agent="enrich" content={company} />}
            {persona && <ContextCard agent="persona" content={persona} />}
          </div>
        </Section>
      )}

      {email && sequence.length > 0 && (
        <Section
          title="Save it to your CRM"
          subtitle="One file with everything — research, email, and follow-ups."
        >
          <ExportBar
            sourceUrl={submittedUrl}
            company={company}
            persona={persona}
            email={email}
            sequence={sequence}
          />
        </Section>
      )}

      {steps.length > 0 && (
        <Section
          title="How we wrote it"
          subtitle="The AI team's steps, from research to sending-ready."
        >
          <ol className="space-y-2">
            {steps.map((step, i) => (
              <AgentStep key={i} index={i} step={step} />
            ))}
          </ol>
        </Section>
      )}
    </main>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
      {subtitle && <p className="mt-0.5 mb-4 text-sm text-neutral-600">{subtitle}</p>}
      {!subtitle && <div className="mb-4" />}
      {children}
    </section>
  );
}
