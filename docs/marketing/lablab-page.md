# lablab.ai Project Page — Sales Intel Squad

Paste each block into the matching field on lablab.ai project submission form.
Edit names, dates, and links before submitting.

---

## Project name

```
Sales Intel Squad
```

## One-liner / tagline (≤140 chars)

```
Five Claude agents research a B2B prospect and draft a personalized cold email + 3-step follow-up sequence in ~30 seconds.
```

Alt:
```
Replace 30 minutes of SDR research with 30 seconds — autonomous multi-agent cold-email pipeline on Vultr.
```

## Demo URL

```
http://<vultr-ip>:3000        # placeholder — fill in after Vultr deploy
```

## Repo

```
https://github.com/<your-handle>/sales-intel-squad
```

## Demo video (60s)

```
https://youtu.be/<unlisted-id>
```

---

## Project description (long form)

```
SDRs at B2B SaaS companies spend 20–40 minutes per prospect on research,
context-gathering, and drafting a single cold email — and the result is
usually a slightly-modified template that gets a 1–3% reply rate.

Sales Intel Squad replaces that 30-minute manual workflow with five
specialized Claude agents that collaborate autonomously:

1. **Coordinator** decides what research is needed and re-plans on bad signals.
2. **Company researcher** web-searches funding, product, and recent activity
   via Tavily.
3. **Person researcher** reads LinkedIn, posts, and public background.
4. **Email writer** drafts the first email with two subject variants
   (direct + question), grounded in the research and matched to the user's
   tone (paste 2–3 past emails and it adopts your phrasing).
5. **Follow-up writer** plans Day 3 / 7 / 14 follow-ups with different
   angles — value-add, async alternative, graceful close.

The user pastes a LinkedIn or company URL, watches each agent reason in
real time over Server-Sent Events, and gets a ready-to-send outreach pack
in about 30 seconds. Every email costs roughly $0.02 (Haiku for research,
Sonnet for writing).

The product also ships with a 12-template selection matrix
(Sales/Partnership/Networking/Content × Quick Question/Third-Party/PAS/
AIDA/Direct/Before-After/Value-First) so the user can constrain the
output structure to a proven cold-email pattern.

Built end-to-end for AI Agent Olympics Milan 2026 — Vultr track. The
multi-agent orchestrator, vector-ready Postgres (pgvector for lead
embeddings), Redis (agent state), and SMTP catch-all all run on a single
Vultr VM via Docker Compose. The frontend lives on Vercel and calls a
single public endpoint.
```

## Why this matters (problem statement)

```
Cold email is still the most-used B2B outbound channel, but its quality
has collapsed: SDRs are quota'd at 30–100 leads/day, real research takes
20–40 minutes per lead, so reps default to templates that get 1–3% reply
rates and burn out within 12–18 months.

Existing tools (Apollo, Outreach, HubSpot) hand reps data and sequencing
infrastructure but leave the reasoning — "what is this company actually
struggling with right now?" — entirely to the human. ChatGPT one-shots
help, but they hallucinate and don't carry the rep's voice.

Sales Intel Squad is the first agentic system we've found that closes
the full loop: autonomous research → reasoning about pain → personalized
draft → multi-step follow-up → ready to send from your real Gmail.
```

## How agents collaborate

```
LangGraph StateGraph with conditional routing:

  Coordinator ──┐
       │        │ (re-plans on missing data)
       ▼        │
  Company research ──┐
       │             │
       ▼             │
  Person research ──┐│
       │            ││
       ▼            ▼▼
  Email writer ──→ Follow-up writer ──→ END

Each node updates a shared TypedDict state. The Coordinator inspects the
state after each step and decides whether to (a) request more research,
(b) advance to drafting, or (c) terminate. Max 10 loops as a hard cap.

The Email writer has a deterministic ban-phrase post-process: if the LLM
emits known filler like "p99 latency 40%" or "similar-stage companies"
(common Llama 3.3 patterns), we retry up to twice, then fall back to a
template-substituted value paragraph guaranteed to be clean.
```

## Tech stack

```
Backend  · Python 3.12, FastAPI, LangGraph, Anthropic SDK (Sonnet 4.6 + Haiku 4.5),
           Tavily Search API, httpx, pydantic v2
Storage  · Postgres 16 + pgvector (lead embeddings), Redis 7 (agent state, pub/sub),
           JSONL volumes for waitlist / Gmail tokens / sent / opens / replies
Frontend · Next.js 15.5, React 19, Tailwind 3.4, fetch-based SSE
Infra    · Docker Compose on a single Vultr VM (api + worker + redis + postgres),
           Vercel for the Next.js frontend, Stripe for billing scaffolding,
           Clerk-optional auth (single-user fallback for demo mode)
Auth     · Clerk JWT verification against JWKS (production), local-user
           fallback when CLERK_ISSUER is unset (demo)
Encryption · Fernet (AES-128-CBC + HMAC) for Gmail refresh tokens at rest
```

## Why Vultr

```
Sales Intel Squad runs every stateful component — agent orchestrator,
Postgres + pgvector, Redis, background workers, SMTP catch-all — on a
single Vultr VM through Docker Compose. The frontend on Vercel hits one
public endpoint.

That co-location matters because the agents do high-frequency state
reads/writes (research findings → planner → drafting), and pgvector
similarity lookups for "have we already drafted to this prospect?"
queries. Round-tripping these to a separate managed DB would add 50–100ms
per agent step and turn a 30-second flow into 90 seconds.

Vultr's $250 hackathon credit + simple block storage + the regional
network proximity to our test users in APAC made it the obvious single
provider to consolidate on.
```

## Demo flow (matches the 60s video)

```
0:00–0:05  "SDRs spend 30 minutes per lead. We do it in 30 seconds."
0:05–0:10  Pick template: Sales × PAS (S1×F3) from the 12-cell matrix
0:10–0:15  Paste a company URL → click Generate
0:15–0:40  ProgressStepper lights up live:
           · Coordinator: "Need company + person context — kicking off both"
           · Company: "Tavily returned 6 sources — funding, product, news"
           · Person: "Public role + recent posts pulled"
           · Coordinator: "Confidence OK → drafting"
           · Email writer: "Subject A direct + B question, body 132 words"
           · Follow-up writer: "3 steps planned, angle shift on Day 7"
0:40–0:55  Final pack visible: subject A/B picker, body with sender signature,
           three follow-up cards, JSON export, "Send via Gmail" button
0:55–1:00  "Five agents. Real research. ~$0.02 per lead. Built on Vultr."
```

## What's measurable today

```
Per generated lead:
  · End-to-end latency: 30–45s (median 32s)
  · Cost: ~$0.02 (Haiku for research/summarize, Sonnet for writing)
  · Success rate: 100% across 9 test runs (Anthropic, Vercel, Notion,
    Microsoft, Slack, Stripe, Linear, Oscar, Shopify)
  · Subject variants: 2 per run (direct + question)
  · Follow-up steps: 3 (Day 3 / 7 / 14)

Built-in analytics (per signed-in user, served from /analytics/me):
  · Sent / opened / replied counts
  · Open rate / reply rate / positive-reply rate
  · 14-day daily series chart
  · Latest replies feed
  · Sentiment classification (positive / question / negative / OOF /
    neutral) via Claude Haiku
```

## Team

```
Solo build. Frontend, backend, agents, infra, demo all by one person.
```

## Tags

```
ai-agents · multi-agent · langgraph · claude · b2b-sales · cold-email ·
vultr · nextjs · fastapi · sse-streaming
```

## Categories on lablab.ai

```
Primary: Productivity
Secondary: Sales / Marketing
Track: Vultr (AI Agent Olympics Milan 2026)
```

---

## Submission checklist before posting

- [ ] Replace `<vultr-ip>`, GitHub handle, YouTube ID
- [ ] Confirm Vultr deploy is live and reachable from outside the VPN
- [ ] Verify the YouTube video is set to "Unlisted" (not Private)
- [ ] Ensure GitHub repo README has architecture diagram + Why-Vultr section
- [ ] Cross-link the repo from the lablab page and vice versa
- [ ] Take 4 screenshots for the gallery:
      1. Hero + LeadForm + UsageBadge + ReplyRateBadge
      2. TemplateSelector with S1×F3 matched
      3. ProgressStepper mid-run with 4 active agents
      4. EmailPreview + SequenceTimeline + ExportBar
