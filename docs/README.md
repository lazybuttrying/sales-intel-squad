# docs/ — Session Playbook + Architecture Index

Wiki-style index for this repo. Each link below opens a focused routine; most pages link back to related ones. Read the routine for the exact task you're doing, not the whole tree.

Project: **Sales Intel Squad** — AI cold-email generator. Frontend on Vercel, backend on Railway.

---

## Original specs (pre-session)

- [../PRD.md](../PRD.md) — product requirements
- [../DEPLOY.md](../DEPLOY.md) — early deploy doc (now superseded by `deploy/` subfolder)
- [../README.md](../README.md) — project overview
- [./architecture.md](./architecture.md) — system architecture diagrams (agent graph, sequence, topology)

---

## Deploy routines

Everything that touches Vercel or Railway. Start here when shipping.

- [deploy/vercel-frontend.md](./deploy/vercel-frontend.md) — preview + promote, link management, common pitfalls
- [deploy/railway-backend.md](./deploy/railway-backend.md) — CLI flow, env var changes, redeploy, health check
- [deploy/env-vars.md](./deploy/env-vars.md) — canonical list of env vars both sides expect
- [deploy/iterative-checkpoint-loop.md](./deploy/iterative-checkpoint-loop.md) — the ship-small-verify-often pattern we use

## Architecture

- [architecture.md](./architecture.md) — full system diagrams (pre-existing)
- [architecture/overview.md](./architecture/overview.md) — current runtime state (what's live vs. original design)
- [architecture/backend-agents.md](./architecture/backend-agents.md) — agent graph: planner, enrich, persona, draft, sequencer
- [architecture/frontend-state.md](./architecture/frontend-state.md) — state ownership: hooks, localStorage, SSE stream
- [architecture/streaming.md](./architecture/streaming.md) — SSE wire format and `applyEvent` reducer

## Cold-email rules

Where to look when the output feels off.

- [cold-email/prompt-rules.md](./cold-email/prompt-rules.md) — the 4-paragraph structure, voice ratio, subject format, CTA modes
- [cold-email/sender-profile.md](./cold-email/sender-profile.md) — how sender identity flows from form → prompt → signature
- [cold-email/salesforce-alignment.md](./cold-email/salesforce-alignment.md) — which Salesforce guidelines we adopted, which we skipped and why

## Frontend

- [frontend/mobile-responsive-checklist.md](./frontend/mobile-responsive-checklist.md) — concrete items to check on every page at 375px
- [frontend/storage-helpers.md](./frontend/storage-helpers.md) — `lib/storage.ts` — `readJSON`, `writeJSON`, `useStoredValue`
- [frontend/run-history.md](./frontend/run-history.md) — `lib/runs.ts` — Run type, cap, cross-tab broadcast
- [frontend/useLeadRun-hook.md](./frontend/useLeadRun-hook.md) — orchestration hook that owns the SSE stream state

## Backend

- [backend/prompting-helpers.md](./backend/prompting-helpers.md) — `app/agents/prompting.py` — `build_sender_block`, `parse_json_lenient`
- [backend/agent-graph.md](./backend/agent-graph.md) — how LangGraph nodes wire up and what each emits

## Troubleshooting

- [troubleshooting/vercel-link-conflicts.md](./troubleshooting/vercel-link-conflicts.md) — when parent `.vercel` hijacks subdir deploys
- [troubleshooting/preview-protection-401.md](./troubleshooting/preview-protection-401.md) — why `curl` gets 401 on preview URLs
- [troubleshooting/railway-secrets.md](./troubleshooting/railway-secrets.md) — env names that pydantic-settings actually reads
- [troubleshooting/cors-preview-origins.md](./troubleshooting/cors-preview-origins.md) — preview URLs blocked, "backend looks dead" — the CORS fix
- [troubleshooting/sandbox-permission-denials.md](./troubleshooting/sandbox-permission-denials.md) — which actions need explicit user authorization

---

## At-a-glance flow

```
user → LeadForm (sender saved to localStorage)
     → streamLead → POST /leads/stream
     → FastAPI → LangGraph (planner → enrich → persona → draft → sequencer)
     → SSE events stream back
     → useLeadRun hook accumulates + setState
     → saveRun(...) in finally → localStorage
     → /team + /analytics read via useRuns()
```

For more, pick a node above.
