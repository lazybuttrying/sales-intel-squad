# Sales Intel Squad — One Pager

> Convert with `pandoc one-pager.md -o one-pager.pdf` (any A4 template works).

---

## What it is

**Sales Intel Squad** is a multi-agent AI system that replaces the 30-minute
manual workflow of researching a B2B prospect and writing a cold email with a
~30-second autonomous pipeline that produces a personalized first email plus a
3-step follow-up sequence — ready to send from your real Gmail.

Built end-to-end for **AI Agent Olympics — Milan 2026 (Vultr track)**.

---

## The problem

| Today | Cost |
|-------|------|
| SDRs spend 20–40 minutes researching each prospect | 33–66 hours / month at 100 leads |
| Existing tools (Apollo, HubSpot) hand them data, not reasoning | Reasoning is still human-bound |
| ChatGPT one-shots hallucinate and don't carry the rep's voice | Templates win → 1–3% reply rate |
| SDR burnout cycle | 12–18 month average tenure |

---

## The solution

```
Paste a URL  →  ① Coordinator decides what's needed
              →  ② Company researcher (Tavily web search)
              →  ③ Person researcher (LinkedIn + posts)
              →  ④ Email writer (subject A/B + tone-matched body)
              →  ⑤ Follow-up writer (Day 3 / 7 / 14)
              →  Ready to send (Open in Gmail or one-click send)
              ~30 seconds, ~$0.02 per lead
```

**Differentiator vs. ChatGPT prompt + Apollo:** five specialized agents, real
web research, deterministic ban-phrase post-process (no "p99 latency 40%"),
12-template selection matrix (PAS/AIDA/Direct/Before-After/Value-First × Sales/
Partnership/Networking/Content), tone matching from the user's past emails, and
a single Gmail OAuth that closes the loop with open + reply tracking.

---

## Architecture (one VM)

```
   Vercel (Next.js 15)                  Vultr VM (Docker Compose)
   ─────────────────                    ──────────────────────────
   ─ Hero + LeadForm                    ─ FastAPI :8000
   ─ TemplateSelector (12 cells)        ─ LangGraph StateGraph (5 agents)
   ─ ProgressStepper (SSE live)         ─ Postgres 16 + pgvector
   ─ EmailPreview (A/B + Gmail)         ─ Redis 7 (agent state)
   ─ SequenceTimeline                   ─ MailHog (dev SMTP)
                                        ─ /data volume (JSONL — Gmail tokens
            POST /leads/stream            encrypted with Fernet, sent/opens/
            ──────────────────▶           replies, waitlist, usage, billing)
                                        ─ Anthropic Claude (Sonnet + Haiku)
                                        ─ Tavily Search API
```

**Why a single VM:** agent loops are state-bound (5–9 reads/writes per lead) —
co-locating the worker and Postgres saves 50–100ms per step. pgvector lookups,
debugging, billing, and global region selection all collapse into one place.

---

## What works today

- **End-to-end pipeline**: 9/9 success across diverse company URLs (Anthropic,
  Vercel, Notion, Microsoft, Slack, Stripe, Linear, Oscar, Shopify)
- **Median latency**: 32 seconds per lead
- **Cost per lead**: ~$0.02
- **Real Gmail send + open + reply tracking** with Claude Haiku-based reply
  sentiment classification (positive / question / negative / OOF / neutral)
- **12-template matrix** with subject-pattern enforcement
- **Country-aware guards** (KR/US/JP/CN/DE/UK/SG) — language, formality, spam
  blocklist, legal basis (CASL/CAN-SPAM/GDPR)
- **Per-user analytics** at `/analytics` — sent/opened/replied counts,
  reply-rate badge that auto-publishes once sample size threshold is met
- **Stripe checkout scaffold** with FIRST100 promo code, three tiers
  (Free 10 / Solo 200 / Team 1000 leads per month)
- **Clerk-optional auth** with `local-user` fallback for demo mode
- **Encrypted refresh tokens at rest** (Fernet AES-128-CBC + HMAC)

---

## Tech stack

`Python 3.12` · `FastAPI` · `LangGraph` · `Anthropic SDK` (Sonnet 4.6 + Haiku 4.5) · `Tavily` · `Postgres 16 + pgvector` · `Redis 7` · `Next.js 15` · `React 19` · `Tailwind` · `Docker Compose on Vultr` · `Vercel` · `Stripe` · `Clerk (optional)`

---

## Live links

- **Demo**: `http://<vultr-ip>:3000`
- **Repo**: `https://github.com/<handle>/sales-intel-squad`
- **Video**: `https://youtu.be/<unlisted-id>`
- **lablab.ai page**: `https://lablab.ai/event/ai-agent-olympics/<team>/sales-intel-squad`

---

## Team

Solo build — one developer covering frontend, backend, agents, infra, deploy, and demo.
