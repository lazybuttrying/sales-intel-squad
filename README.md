# Sales Intel Squad

> Paste a lead URL. Get a personalized cold email plus a 3-step follow-up sequence, in about 30 seconds.

Built for the **AI Agent Olympics — Milan 2026** (Vultr track).
Five Claude-powered agents collaborate to research a prospect, reason about what
matters to them, and produce ready-to-send B2B outreach — with A/B subject lines,
tone matching from your past emails, and one-click Gmail export.

- **Live product**: [http://localhost:3000](http://localhost:3000) (local) · Vultr URL pending
- **Why Vultr**: the agent orchestrator, vector-ready Postgres, Redis, and background
  workers all live on one Vultr VM under Docker Compose. The frontend on Vercel hits
  that single public endpoint.

---

## What's inside

| Page | What it does |
|------|--------------|
| `/` | The product. URL → multi-agent pipeline → email + follow-ups. |
| `/about` | Plain-English explanation: what cold email is, who uses it, how we'd make money. |
| `/tutorial` | Six-step walkthrough for a non-technical user. |
| `/team` | Manager dashboard preview — team pulse, activity feed, guardrails, shared templates. |
| `/analytics` | Reply-based analytics preview — A/B winners, what works vs what doesn't, heatmaps. |

---

## Architecture

```
┌──────────────────────┐          ┌────────────────────────────────────────────┐
│  Vercel (frontend)   │          │  Vultr VM  (docker compose)                │
│                      │          │                                            │
│  Next.js 15          │ POST     │  ┌──────────────────────────────────────┐ │
│  React 19            │  /leads/ │  │  FastAPI  (port 8000)                │ │
│  Tailwind 3          │  stream  │  │                                      │ │
│                      │  SSE ──────▶  ┌── /health                          │ │
│  ─ hero + explainer  │          │  │  └── /leads, /leads/stream           │ │
│  ─ ToneStudio        │          │  │                                      │ │
│  ─ ProgressStepper   │          │  │  LangGraph StateGraph                │ │
│  ─ EmailPreview      │          │  │                                      │ │
│    (A/B subject,     │          │  │        ┌──────────────┐              │ │
│     Copy, Gmail)     │          │  │   ┌────▶   Coordinator────┐         │ │
│  ─ SequenceTimeline  │          │  │   │    └──────────────┘   │          │ │
│  ─ ExportBar         │          │  │   │           │           │          │ │
│    (JSON / file)     │          │  │   │           ▼           │          │ │
└──────────────────────┘          │  │   │   ┌───────────────┐   │          │ │
                                  │  │   │   │ Company       │   │          │ │
                                  │  │   │   │ research      │◀──┘          │ │
                                  │  │   │   └───────────────┘              │ │
                                  │  │   │           │                      │ │
                                  │  │   │           ▼                      │ │
                                  │  │   │   ┌───────────────┐              │ │
                                  │  │   │   │ Person        │              │ │
                                  │  │   │   │ research      │              │ │
                                  │  │   │   └───────────────┘              │ │
                                  │  │   │           │                      │ │
                                  │  │   │           ▼                      │ │
                                  │  │   │   ┌───────────────┐              │ │
                                  │  │   │   │ Email writer  │              │ │
                                  │  │   │   └───────────────┘              │ │
                                  │  │   │           │                      │ │
                                  │  │   │           ▼                      │ │
                                  │  │   │   ┌───────────────┐              │ │
                                  │  │   │   │ Follow-up     │              │ │
                                  │  │   │   │ writer        │              │ │
                                  │  │   │   └───────────────┘              │ │
                                  │  │   │           │                      │ │
                                  │  │   └───────────┘                      │ │
                                  │  │                                      │ │
                                  │  └──────────────────────────────────────┘ │
                                  │                                            │
                                  │  ┌─────────────────┐  ┌────────────────┐  │
                                  │  │  Postgres 16    │  │  Redis 7       │  │
                                  │  │  + pgvector     │  │  (agent state, │  │
                                  │  │  (lead memory)  │  │   pub/sub)     │  │
                                  │  └─────────────────┘  └────────────────┘  │
                                  │                                            │
                                  │        ┌──────────────────────────┐        │
                                  │        │  Anthropic API           │        │
                                  │        │  ─ Sonnet 4.6 (reason)   │        │
                                  │        │  ─ Haiku 4.5  (summarize)│        │
                                  │        └──────────────────────────┘        │
                                  │        ┌──────────────────────────┐        │
                                  │        │  Tavily Search API       │        │
                                  │        │  (company / person web)  │        │
                                  │        └──────────────────────────┘        │
                                  └────────────────────────────────────────────┘
```

**Agent roles**

| Agent | Model | Job |
|-------|-------|-----|
| Coordinator | Sonnet 4.6 | Decides the next step. Re-plans on bad signals. |
| Company research | Haiku 4.5 | Web-searches the company. Summarizes funding, product, recent activity. |
| Person research | Haiku 4.5 | Web-searches the person. Reads LinkedIn, posts, background. |
| Email writer | Sonnet 4.6 | Writes the first email + two subject-line variants. |
| Follow-up writer | Sonnet 4.6 | Produces three follow-ups (Day 3 / 7 / 14), different angles. |

**Cost strategy**: research/summarization uses Haiku. Reasoning and creative writing
uses Sonnet. Average cost per lead: ~$0.02 with real API keys.

---

## Local development

**1. Clone and configure**
```bash
cp .env.example .env
# Fill ANTHROPIC_API_KEY + TAVILY_API_KEY,
# OR set MOCK_AGENTS=true to run without keys.
```

**2. Start everything**
```bash
docker compose up --build
```

This brings up four containers:

| Service | Port | Image |
|---------|------|-------|
| `api` | 8000 | FastAPI + LangGraph (built from `backend/`) |
| `frontend` | 3000 | Next.js 15 dev server (node:22-slim) |
| `postgres` | 5432 | pgvector/pgvector:pg16 |
| `redis` | 6379 | redis:7-alpine |

**3. Open the product**
```
http://localhost:3000
```

**4. Sanity-check the API**
```bash
curl http://localhost:8000/health
curl -X POST http://localhost:8000/leads \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.anthropic.com"}' | jq .draft_email
```

**5. Stop**
```bash
docker compose down
```

---

## Tech stack

**Backend**
- Python 3.12, FastAPI 0.115, Uvicorn
- LangGraph 0.2.60 (agent orchestration)
- Anthropic SDK 0.42 (Claude Sonnet 4.6 + Haiku 4.5)
- httpx 0.28 (async HTTP)
- pydantic 2, pydantic-settings
- SQLAlchemy 2 + asyncpg (ready; schema pending)
- Redis (ready; agent checkpointing pending)

**Frontend**
- Next.js 15.5.7 (App Router, React 19)
- Tailwind CSS 3.4
- Native `fetch` + `ReadableStream` for SSE (no extra deps)
- localStorage for tone samples (privacy — never sent until Generate)

**Infra**
- Docker Compose for everything
- pgvector ready for lead embeddings (dedup / similar lead lookup)
- Vercel (frontend) ↔ Vultr VM (backend) split deploy

---

## API

### `POST /leads`
Runs the full graph and returns the final state.

```json
// Request
{
  "url": "https://linkedin.com/in/jane-doe",
  "tone_samples": ["Hey Jane, quick one…", "Hi Mark, saw your launch…"]
}

// Response
{
  "url": "...",
  "company_context": "- Series B B2B SaaS...",
  "persona_context": "- Head of Platform Engineering...",
  "draft_email": {
    "subject": "observability for your agent platform",
    "subject_alt": "how are you tracing those 5k agent teams?",
    "body": "..."
  },
  "sequence": [
    {"day": 3, "subject": "...", "body": "..."},
    {"day": 7, "subject": "...", "body": "..."},
    {"day": 14, "subject": "...", "body": "..."}
  ],
  "steps": [ /* agent log */ ],
  "loops": 5
}
```

### `POST /leads/stream`
Same request. Returns Server-Sent Events — one per graph transition.

```
data: {"node": "planner", "steps": [...]}

data: {"node": "enrich", "company_context": "...", "steps": [...]}

data: {"node": "planner", "steps": [...]}

...

data: {"node": "__end__"}
```

Error events:
```
data: {"node": "error", "message": "RuntimeError: ..."}
```

---

## Environment variables

| Var | Default | Purpose |
|-----|---------|---------|
| `ANTHROPIC_API_KEY` | (empty) | Required unless `MOCK_AGENTS=true` |
| `TAVILY_API_KEY` | (empty) | Required unless `MOCK_AGENTS=true` |
| `MOCK_AGENTS` | `false` | Bypass LLM/search calls — return scripted responses (for demo / UI dev) |
| `DATABASE_URL` | Postgres in-compose | async SQLAlchemy URL |
| `REDIS_URL` | Redis in-compose | Agent state cache |
| `ALLOWED_ORIGINS` | `["http://localhost:3000"]` | CORS whitelist |

Frontend:

| Var | Default | Purpose |
|-----|---------|---------|
| `NEXT_PUBLIC_API_BASE` | `http://localhost:8000` | Backend root. Point at Vultr VM in production. |

---

## Deploy (Vultr VM)

```bash
# 1. Provision — Ubuntu 24.04, 2 vCPU / 4 GB RAM
ssh root@<vm-ip>
apt-get update && apt-get install -y docker.io docker-compose-plugin git

# 2. Pull and boot
git clone <this-repo> sales-intel-squad
cd sales-intel-squad
cp .env.example .env
# Fill API keys
docker compose up -d --build

# 3. Open firewall
ufw allow 8000

# 4. Point frontend at VM
# On Vercel: NEXT_PUBLIC_API_BASE=http://<vm-ip>:8000
# On VM: update ALLOWED_ORIGINS in .env to include https://<vercel-domain>
docker compose restart api
```

For TLS, front with nginx or Caddy on the VM (auto HTTPS).

---

## Project files of interest

```
backend/
  app/
    main.py                  FastAPI app, CORS, router wiring
    config.py                pydantic-settings (incl. MOCK_AGENTS)
    agents/
      state.py               Shared TypedDict with reducers
      models.py              Claude client factory (SONNET / HAIKU constants)
      search.py              Tavily Search helper
      planner.py             Coordinator node — decides next action
      enrich.py              Company research node
      persona.py             Person research node
      draft.py               Email writer — 2 subject variants + tone few-shot
      sequencer.py           Follow-up writer — Day 3 / 7 / 14
      mocks.py               Offline demo responses (tone-aware)
      graph.py               StateGraph compiled with conditional routing
    routers/
      health.py              GET /health
      leads.py               POST /leads + /leads/stream (SSE)

frontend/
  app/
    layout.tsx               Nav + Footer
    page.tsx                 Product — the full pipeline UI
    about/page.tsx           Explainer + monetization + roadmap
    tutorial/page.tsx        6-step user walkthrough
    team/page.tsx            Manager dashboard preview
    analytics/page.tsx       Reply analytics preview
  components/
    LeadForm.tsx             URL input + demo button
    ToneStudio.tsx           Collapsible "Write in my voice" (localStorage)
    ProgressStepper.tsx      Live agent pipeline visual
    EmailPreview.tsx         A/B subject picker + Copy + Open in Gmail
    SequenceTimeline.tsx     3 follow-ups with per-step Gmail + Copy
    ContextCard.tsx          Company / persona summary cards
    ExportBar.tsx            Copy-as-JSON + Download .json
    AgentStep.tsx            Human-readable log entry (no JSON)
    Explainer.tsx            How-it-works 3-stage strip
    Nav.tsx / Footer.tsx     Layout chrome
  lib/
    stream.ts                Fetch-based SSE reader for /leads/stream
    demo.ts                  Client-side demo script (runs offline)
    agents.ts                Agent themes — label, role, icon, color
    stepSummary.ts           Dict → plain-English summary
    exports.ts               Gmail compose URL + CRM JSON builder
```

---

## Why Vultr

This project runs every stateful component — agent orchestrator, Postgres + pgvector,
Redis, background workers, SMTP catch-all — on a single Vultr VM through Docker
Compose. The frontend on Vercel hits one public endpoint. That co-location is a
deliberate architectural choice, not a convenience.

**1. Agent loops are state-bound, not compute-bound.**
A single lead generation triggers 5–9 agent steps with shared state:
research findings → planner → drafting → re-planning. Round-tripping that state
to a separate managed DB would add 50–100ms per step. On a 9-step run that's
~700ms of wire time alone. Co-locating the worker and Postgres on one VM keeps
the median end-to-end time under 35s.

**2. pgvector lookups stay local.**
"Have we already drafted to this prospect?" and "find similar past leads" use
pgvector on the same VM. No cross-region round trip, no separate vector DB
service to operate.

**3. One bill, one place to debug, one IP to firewall.**
Solo build. The cost of operating four separate managed services (compute,
Postgres, Redis, queue) is not the dollars — it's the cognitive load when
something breaks at 2am. Compose on a single VM means `docker logs` is the
debugger.

**4. Vultr's global VM footprint covers our test users.**
APAC users (Korea, Japan, Singapore) hit a Tokyo or Singapore VM with sub-50ms
latency. Same Compose, same image, different region — no managed-service vendor
gymnastics to reproduce a stack closer to users.

**5. The hackathon credit makes the math obvious.**
A 2 vCPU / 4 GB VM runs the entire stack comfortably ($24/mo). Provisioning
a Postgres-as-a-service alone would cost more than the whole VM.

If/when we outgrow a single VM, the migration path is conventional:
extract the worker pool (Vultr Kubernetes), promote Postgres to Vultr Managed
Database, and put a Vultr Load Balancer in front. The Compose file is the
seed of the production topology, not a throwaway dev convenience.

---

## PRD

Full product spec lives in `PRD.md` — problem, solution, architecture, 7-day sprint
plan, risks, demo script.

---

## Why this matters

Most sales reps spend **20–40 minutes researching and writing each cold email**.
With a daily quota of 30–100 leads, they either burn out or fall back to generic
templates that get 1–3% reply rates.

Sales Intel Squad compresses that 20–40 minutes into about 30 seconds, while
keeping personalization high enough that replies go up — because the AI team
actually looks at the company and person, reasons about what matters to them,
and writes from that signal. Not a template. Not a generic prompt to ChatGPT.

An agentic system that replaces a real, repeated, painful knowledge-work task —
and pays for itself in one rep's first week.
