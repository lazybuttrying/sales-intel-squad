"use client";

import { useState } from "react";

import type { SenderProfile } from "@/components/LeadForm";
import { parseToneSamples } from "@/components/ToneStudio";
import { demoStream } from "@/lib/demo";
import { useAuthHeaders } from "@/lib/identity";
import { saveRun } from "@/lib/runs";
import { QuotaExceededError, streamLead, type AgentEvent } from "@/lib/stream";

export type Email = { subject: string; subject_alt?: string; body: string };
export type SequenceStep = { day: number; subject: string; body: string };

export type LeadRunState = {
  running: boolean;
  mode: "idle" | "live" | "demo";
  error: string | null;
  steps: Array<Record<string, unknown>>;
  company: string;
  persona: string;
  email: Email | null;
  sequence: SequenceStep[];
  submittedUrl: string;
  startedAt: number | null;
  finishedAt: number | null;
};

type RunResult = {
  error: boolean;
  steps: Array<Record<string, unknown>>;
  company: string;
  persona: string;
  email: Email | null;
  sequence: SequenceStep[];
};

const DEMO_SENDER: SenderProfile = {
  name: "Alex Park",
  company: "Acme Observability",
  offer: "",
};

const DEMO_URL = "https://linkedin.com/in/sample-lead";

export function useLeadRun(apiBase: string, toneText: string, templateId: string = "") {
  const [state, setState] = useState<LeadRunState>(initialState);
  const getAuthHeaders = useAuthHeaders();

  function reset() {
    setState(initialState);
  }

  async function runStream(source: AsyncGenerator<AgentEvent>): Promise<RunResult> {
    const acc: RunResult = {
      error: false,
      steps: [],
      company: "",
      persona: "",
      email: null,
      sequence: [],
    };
    for await (const event of source) {
      if (event.node === "error") {
        acc.error = true;
        setState((s) => ({
          ...s,
          error: "Something went wrong while generating your outreach. Please try again.",
        }));
        return acc;
      }
      if (event.steps?.length) {
        acc.steps = [...acc.steps, ...event.steps];
        const newSteps = event.steps;
        setState((s) => ({ ...s, steps: [...s.steps, ...newSteps] }));
      }
      if (event.company_context) {
        acc.company = event.company_context;
        setState((s) => ({ ...s, company: event.company_context! }));
      }
      if (event.persona_context) {
        acc.persona = event.persona_context;
        setState((s) => ({ ...s, persona: event.persona_context! }));
      }
      if (event.draft_email) {
        acc.email = event.draft_email;
        setState((s) => ({ ...s, email: event.draft_email! }));
      }
      if (event.sequence) {
        acc.sequence = event.sequence;
        setState((s) => ({ ...s, sequence: event.sequence! }));
      }
    }
    return acc;
  }

  function persist(
    url: string,
    mode: "live" | "demo",
    sender: SenderProfile,
    toneSampleCount: number,
    started: number,
    finished: number,
    result: RunResult,
  ) {
    if (result.error) return;
    if (!result.email && result.sequence.length === 0) return;
    saveRun({
      durationMs: finished - started,
      sourceUrl: url,
      mode,
      sender,
      toneSampleCount,
      companyContext: result.company,
      personaContext: result.persona,
      email: result.email,
      sequence: result.sequence,
      steps: result.steps,
    });
  }

  async function submit(url: string, sender: SenderProfile) {
    const started = Date.now();
    setState({ ...initialState, running: true, mode: "live", submittedUrl: url, startedAt: started });
    const toneSamples = parseToneSamples(toneText);
    let result: RunResult | null = null;
    try {
      const authHeaders = await getAuthHeaders();
      result = await runStream(
        streamLead(apiBase, url, toneSamples, sender, authHeaders, templateId),
      );
    } catch (err) {
      if (err instanceof QuotaExceededError) {
        const limit = err.detail.limit ?? "?";
        const plan = err.detail.plan ?? "your";
        setState((s) => ({
          ...s,
          error: `You've used all ${limit} lead generations on the ${plan} plan this month. Upgrade at /pricing.`,
        }));
      } else {
        setState((s) => ({
          ...s,
          error: "Couldn't reach the service. Try the sample result while we investigate.",
        }));
      }
    } finally {
      const finished = Date.now();
      setState((s) => ({ ...s, running: false, finishedAt: finished }));
      if (result) persist(url, "live", sender, toneSamples.length, started, finished, result);
    }
  }

  async function runDemo() {
    const started = Date.now();
    setState({
      ...initialState,
      running: true,
      mode: "demo",
      submittedUrl: DEMO_URL,
      startedAt: started,
    });
    let result: RunResult | null = null;
    try {
      result = await runStream(demoStream());
    } finally {
      const finished = Date.now();
      setState((s) => ({ ...s, running: false, finishedAt: finished }));
      if (result) persist(DEMO_URL, "demo", DEMO_SENDER, 0, started, finished, result);
    }
  }

  return { state, submit, runDemo, reset };
}

const initialState: LeadRunState = {
  running: false,
  mode: "idle",
  error: null,
  steps: [],
  company: "",
  persona: "",
  email: null,
  sequence: [],
  submittedUrl: "",
  startedAt: null,
  finishedAt: null,
};
