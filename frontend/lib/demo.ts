import type { AgentEvent } from "@/lib/stream";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SCRIPT: Array<{ delay: number; event: AgentEvent }> = [
  {
    delay: 400,
    event: {
      node: "planner",
      steps: [
        {
          agent: "planner",
          decision: { action: "enrich", reason: "No company signal yet — gather it first." },
        },
      ],
    },
  },
  {
    delay: 1100,
    event: {
      node: "enrich",
      company_context:
        "- Series B B2B SaaS, ~120 employees (Sequoia-led $40M in Q1 2026)\n- Launched agent-first developer platform in Feb; 5k daily active teams\n- Hiring Platform Engineers and Developer Advocates aggressively\n- Recent blog: scaling inference cost while supporting multi-tenant agents\n- Likely pain point: observability / guardrails for customer-facing agents",
      steps: [{ agent: "enrich", query: "company funding product", sources: 6, mode: "demo" }],
    },
  },
  {
    delay: 500,
    event: {
      node: "planner",
      steps: [
        {
          agent: "planner",
          decision: { action: "persona", reason: "Company known, need the person." },
        },
      ],
    },
  },
  {
    delay: 1000,
    event: {
      node: "persona",
      persona_context:
        "- Head of Platform Engineering, joined 14 months ago from Stripe\n- Background: distributed systems, previously shipped payments infra\n- Recent public posts on LangChain, LangGraph, agent evals\n- Quoted this month on 'the hard part is not the model, it's the glue'\n- Cares about: reliability, cost per inference, team velocity",
      steps: [{ agent: "persona", query: "role activity", sources: 5, mode: "demo" }],
    },
  },
  {
    delay: 500,
    event: {
      node: "planner",
      steps: [
        {
          agent: "planner",
          decision: { action: "draft", reason: "Enough signal — write the email." },
        },
      ],
    },
  },
  {
    delay: 1300,
    event: {
      node: "draft",
      draft_email: {
        subject: "Observability for your agent platform",
        subject_alt: "How are you tracing multi-step agents?",
        body:
          "Noticed your post about 'the glue being the hard part' — resonated.\n\n" +
          "As you scale past 5k agent teams, the failure modes compound fast: traces fragment, on-call nights pile up, and root-cause takes hours. Most Series B platforms hit this wall in the same quarter.\n\n" +
          "We at Acme Observability helped two similar-stage teams cut agent p99 latency 40% with a tracing layer built for multi-step LLM workflows.\n\n" +
          "Want me to send the 2-page breakdown?\n\n" +
          "— Alex Park\nAcme Observability",
      },
      steps: [
        { agent: "draft", subject: "Observability for your agent platform", mode: "demo" },
      ],
    },
  },
  {
    delay: 500,
    event: {
      node: "planner",
      steps: [
        {
          agent: "planner",
          decision: { action: "sequence", reason: "Add 3-step follow-up." },
        },
      ],
    },
  },
  {
    delay: 1200,
    event: {
      node: "sequencer",
      sequence: [
        {
          day: 3,
          subject: "Quick resource on agent tracing",
          body:
            "Sharing this without agenda — a short case study on how a similar Series B platform cut p99 agent latency 40% after adding structured tracing. Might be useful as you scale.\n\nLink: https://example.com/case-agent-tracing\n\n— Alex Park\nAcme Observability",
        },
        {
          day: 7,
          subject: "Async alternative to the call",
          body:
            "No call needed — if it's easier, I can send over a 2-page technical brief on the patterns we've seen work. Just reply with a 'yes' and it's in your inbox.\n\n— Alex Park\nAcme Observability",
        },
        {
          day: 14,
          subject: "Closing the loop",
          body:
            "Won't keep pinging — assuming timing isn't right. Door's open if observability for your agent platform ever becomes urgent. Best of luck with the Q2 push.\n\n— Alex Park\nAcme Observability",
        },
      ],
      steps: [{ agent: "sequencer", step_count: 3, mode: "demo" }],
    },
  },
  {
    delay: 400,
    event: {
      node: "planner",
      steps: [
        {
          agent: "planner",
          decision: { action: "done", reason: "Outreach pack complete." },
        },
      ],
      done: true,
    },
  },
];

export async function* demoStream(): AsyncGenerator<AgentEvent> {
  for (const step of SCRIPT) {
    await sleep(step.delay);
    yield step.event;
  }
}
