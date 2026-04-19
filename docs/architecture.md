# Sales Intel Squad — System Architecture

> AI Agent Olympics Milan 2026 · Vultr Track
> Last updated: 2026-04-19

## 1. High-level Architecture

```mermaid
flowchart TB
    subgraph CLIENT["Client (Browser)"]
        USER(["SDR / User"])
    end

    subgraph VERCEL["Frontend — Vercel"]
        NEXT["Next.js 15 App Router<br/>React 19 + shadcn/ui"]
        UICOMP["Components<br/>LeadForm · AgentStep<br/>EmailPreview · SequenceTimeline"]
    end

    subgraph VULTR["Backend — Vultr VM (Docker Compose)"]
        API["FastAPI<br/>/leads · /send · /health"]
        WORKER["Agent Worker<br/>(LangGraph runtime)"]
        REDIS[("Redis<br/>state cache · pub/sub")]
        PG[("PostgreSQL + pgvector<br/>leads · steps · drafts · embeddings")]
    end

    subgraph AGENTS["LangGraph Agent Mesh"]
        PLAN["Planner<br/>(replanning · max_steps=10)"]
        RES["Research"]
        ENR["Enrich"]
        PER["Persona"]
        DRAFT["Draft"]
        SEQ["Sequencer"]
    end

    subgraph EXT["External Services"]
        CLAUDE["Anthropic Claude<br/>Sonnet 4.6 · Haiku 4.5"]
        TAVILY["Tavily / Serper<br/>Search API"]
        PW["Playwright<br/>(dynamic scrape)"]
    end

    USER -->|HTTPS| NEXT
    NEXT --- UICOMP
    NEXT -->|REST POST /leads| API
    NEXT <-.SSE / WebSocket.-> API

    API --> WORKER
    WORKER <--> REDIS
    WORKER <--> PG

    WORKER --> PLAN
    PLAN -->|dispatch| RES
    PLAN -->|dispatch| ENR
    PLAN -->|dispatch| PER
    PLAN -->|after research OK| DRAFT
    DRAFT --> SEQ
    SEQ -->|final state| WORKER

    RES --> TAVILY
    ENR --> TAVILY
    PER --> PW
    DRAFT --> CLAUDE
    SEQ --> CLAUDE
    PLAN --> CLAUDE

    classDef client fill:#e3f2fd,stroke:#1976d2
    classDef vercel fill:#f5f5f5,stroke:#000
    classDef vultr fill:#fff3e0,stroke:#f57c00
    classDef agent fill:#e8f5e9,stroke:#388e3c
    classDef ext fill:#fce4ec,stroke:#c2185b

    class USER client
    class NEXT,UICOMP vercel
    class API,WORKER,REDIS,PG vultr
    class PLAN,RES,ENR,PER,DRAFT,SEQ agent
    class CLAUDE,TAVILY,PW ext
```

## 2. Agent Orchestration (LangGraph State Machine)

```mermaid
stateDiagram-v2
    [*] --> Planner
    Planner --> ParallelResearch: plan OK
    Planner --> [*]: max_steps reached

    state ParallelResearch {
        [*] --> Research
        [*] --> Enrich
        [*] --> Persona
        Research --> [*]
        Enrich --> [*]
        Persona --> [*]
    }

    ParallelResearch --> Planner: results in state
    Planner --> Draft: confidence OK
    Planner --> ParallelResearch: replan / fallback
    Draft --> Sequencer
    Sequencer --> [*]
```

**Replanning trigger examples**
- LinkedIn 비공개 → Persona 재시도 with Crunchbase/공식 블로그 소스
- Research 결과 0건 → 검색 쿼리 재작성
- 신뢰도 낮음 → 부족한 필드만 타겟 재조사

## 3. Request Lifecycle (리드 1건 처리)

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Next.js (Vercel)
    participant API as FastAPI (Vultr)
    participant W as LangGraph Worker
    participant R as Redis
    participant DB as Postgres+pgvector
    participant LLM as Claude
    participant S as Search API

    U->>FE: paste LinkedIn URL
    FE->>API: POST /leads {url}
    API->>DB: insert lead (pending)
    API->>W: enqueue run(lead_id)
    API-->>FE: 202 + stream_id
    FE->>API: open SSE/WS stream

    W->>LLM: Planner.plan()
    loop per agent (parallel)
        W->>S: search / scrape
        W->>LLM: summarize
        W->>R: publish "agent_step"
        R-->>API: fanout
        API-->>FE: stream step event
    end

    W->>LLM: Planner.reevaluate()
    W->>LLM: Draft + Sequencer
    W->>DB: persist steps + drafts + embedding
    W->>R: publish "done"
    R-->>API: fanout
    API-->>FE: final payload (email + JSON)
    FE-->>U: render EmailPreview + SequenceTimeline
```

## 4. Deployment Topology

```mermaid
flowchart LR
    subgraph DEV["Dev"]
        LOCAL["docker-compose up<br/>(api + worker + redis + pg)"]
    end

    subgraph PROD_FE["Vercel (Frontend)"]
        CDN["Edge CDN"]
        NEXTAPP["Next.js Runtime"]
    end

    subgraph PROD_BE["Vultr VM (Backend)"]
        COMPOSE["Docker Compose<br/>api · worker · redis · postgres"]
        OBJ[("Vultr Object Storage<br/>demo assets")]
    end

    GH["GitHub repo"] -->|push main| VDEPLOY["Vercel build"]
    VDEPLOY --> CDN --> NEXTAPP
    GH -->|manual / webhook| VULTRDEPLOY["SSH + compose pull"]
    VULTRDEPLOY --> COMPOSE

    NEXTAPP -->|api.* or IP<br/>CORS allowed| COMPOSE
    COMPOSE --- OBJ

    classDef prod fill:#fff3e0,stroke:#f57c00
    class COMPOSE,OBJ,CDN,NEXTAPP prod
```

## 5. Component Map (repo → diagram)

| Layer | Location | Role |
|---|---|---|
| Frontend shell | `frontend/app/` (layout, page, tutorial, analytics, team, about) | SPA routes |
| UI components | `frontend/components/` (LeadForm, AgentStep, EmailPreview, SequenceTimeline, ProgressStepper, ToneStudio, ExportBar, …) | Step-by-step UX |
| API surface | `backend/app/routers/` (`leads.py`, `send.py`, `health.py`) | HTTP entrypoints |
| Agent graph | `backend/app/agents/graph.py` + `state.py` | LangGraph wiring |
| Agents | `planner.py`, `research.py → search.py`, `enrich.py`, `persona.py`, `draft.py`, `sequencer.py` | Node implementations |
| LLM / search adapters | `agents/llm.py`, `agents/search.py`, `agents/mocks.py` | External calls |
| Config | `backend/app/config.py` | Env vars, CORS, model IDs |
| Orchestration | `docker-compose.yml` | api + worker + redis + postgres |

## 6. Data Model (current)

```
lead(id, url, company_domain, enriched_json, created_at, status)
research_step(lead_id, agent_name, input, output, duration_ms, status)
email_draft(lead_id, subject, body, sequence_step, sent)
embeddings(lead_id, vector)      -- pgvector, dedup & similar-lead reuse
```

## 7. Non-functional Constraints

- **Latency budget**: URL → email < 60s (Haiku for Research/Enrich, Sonnet for Draft)
- **Agent safety**: Planner enforces `max_steps=10` hard cap
- **Scrape resilience**: public pages only, UA rotation, fallback path on block
- **Cost guardrail**: Haiku-first routing; Sonnet reserved for Draft/Planner decisions
