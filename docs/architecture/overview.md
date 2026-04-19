# Architecture — current runtime state

Snapshot of what's actually running. Read this when asking "what's live right now?"

## Running services

| Service | Where | Tech |
|---|---|---|
| Frontend (Next.js 15) | Vercel project `frontend` (production alias `frontend-fawn-one-4u735r1ce3.vercel.app`) | App Router, Tailwind, React 19.2, pnpm |
| Backend (FastAPI + LangGraph) | Railway service `sales-intel-api` (`sales-intel-api-production.up.railway.app`) | python:3.12-slim, uvicorn, Groq LLM, Tavily search |
| Auth | Clerk (`quiet-cow-10.clerk.accounts.dev`) | `@clerk/nextjs` 7 on frontend, PyJWT+JWKS on backend |
| Billing | Stripe test mode | Hosted Checkout + webhook → `/data/subscriptions.jsonl` |
| Email send | Gmail API (per-user OAuth) | Refresh token encrypted with Fernet, stored in `/data/gmail_tokens.jsonl` |

Local dev only:
- MailHog — used by the legacy `/send` SMTP endpoint in `EmailPreview`. Not wired in production.

## High-level flow

```
Browser
  │
  ├── /                 LeadForm + useLeadRun hook
  ├── /pricing          Stripe Checkout (hosted) via /billing/checkout
  ├── /settings         Subscription + Gmail connect + Sender profile  [auth required]
  ├── /sign-in, /sign-up Clerk drop-in UI
  ├── /team             Run history dashboard (localStorage)
  └── /analytics        Run history analytics (localStorage)

Signed in?
  useAuthHeaders() → Clerk getToken() → Authorization: Bearer <JWT>
  backend app/auth.py verifies against Clerk JWKS → returns AuthedUser(user_id, email)

Generate outreach:
  LeadForm → useLeadRun.submit → POST /leads/stream (SSE)
  LangGraph: planner → (enrich | persona) → draft → sequencer
  Each node emits { node, steps, draft_email?, sequence? }
  useLeadRun accumulates + saveRun(...) on finish → localStorage

Checkout:
  CheckoutButton → POST /billing/checkout {plan, email from Clerk, promo_code}
  → backend creates Stripe subscription session → { url }
  → window.location.href = url (Stripe-hosted page)
  → Stripe → POST /billing/webhook → appends to /data/subscriptions.jsonl
  → resolve_plan(email) reads the latest active/trialing event → "solo" | "team" | "free"

Gmail send:
  1. /settings → GmailConnection → /gmail/oauth/start → Google consent
  2. /gmail/oauth/callback stores encrypted refresh_token under user_id
  3. EmailPreview "Send" (not wired yet to GmailSendButton) OR GmailSendButton → POST /gmail/send
  4. Backend refreshes access token → Gmail API send (MIME) → embeds 1x1 tracking pixel
  5. Pixel hit on /track/open/<id>.gif → appends to /data/email_opens.jsonl
  6. /gmail/poll-replies walks each thread → appends new replies to /data/email_replies.jsonl

Usage & quota:
  Every protected request resolves Identity (Clerk JWT claim `sub`, else IP+UA hash).
  resolve_plan(email) from subscriptions.jsonl → free/solo/team → PLAN_LIMITS.
  enforce_lead_quota blocks lead runs with HTTP 429 if over monthly limit.
```

## Where state lives

| State | Owner | Scope |
|---|---|---|
| User identity | Clerk | Client: `useUser()`. Server: `app/auth.py` verifies JWT |
| Sender profile | Clerk `unsafeMetadata.senderProfile` OR localStorage `sales-intel/sender-profile` | `useSenderProfile()` — Clerk when signed in (debounced push), localStorage cache always |
| Tone samples | localStorage `sis.tone_samples` (legacy key) | Per-browser |
| Streaming run state | `useLeadRun` hook | One run |
| Run history | localStorage `sales-intel/run-history` | Per-browser, capped at 50 |
| Agent state during run | LangGraph `AgentState` TypedDict | Per-request, in-memory |
| Subscription events | `/data/subscriptions.jsonl` (Railway volume) | Server-side, append-only |
| Usage counters | `/data/usage.jsonl` | Server-side, per (user_id, YYYYMM) |
| Gmail refresh tokens | `/data/gmail_tokens.jsonl` (Fernet-encrypted) | Server-side, per user_id |
| Sent emails | `/data/sent_emails.jsonl` | Server-side, keyed by `tracking_id` |
| Opens / replies | `/data/email_opens.jsonl`, `/data/email_replies.jsonl` | Server-side |

**Storage note**: JSONL under `/data` is the MVP persistence layer. Swap to Postgres once user count is meaningful.

## Prompt surface

- `backend/app/agents/draft.py` SYSTEM — cold-email rules → [../cold-email/prompt-rules.md](../cold-email/prompt-rules.md)
- `backend/app/agents/sequencer.py` SYSTEM — Day 3/7/14 follow-up rules
- `backend/app/agents/mocks.py` — hardcoded responses when `MOCK_AGENTS=true`

## Related

- [./auth.md](./auth.md) — Clerk end-to-end
- [./billing.md](./billing.md) — Stripe checkout + webhook + plan resolution
- [./gmail.md](./gmail.md) — OAuth + send + tracking
- [./usage.md](./usage.md) — quota enforcement
- [./backend-agents.md](./backend-agents.md)
- [./frontend-state.md](./frontend-state.md)
- [./streaming.md](./streaming.md)
- [../architecture.md](../architecture.md) — original design diagrams (partially stale)
