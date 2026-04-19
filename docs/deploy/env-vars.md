# Env vars — canonical list

Every environment variable the two deployments read. Names are exact (case-sensitive).

## Backend (Railway `sales-intel-api`)

Defined in `backend/app/config.py` as pydantic-settings `Settings` fields. pydantic-settings maps field `anthropic_api_key` → env `ANTHROPIC_API_KEY`.

| Env | Field | Default | Purpose |
|---|---|---|---|
| `ENVIRONMENT` | `environment` | `development` | Echoed in `/health`. |
| `ALLOWED_ORIGINS` | `allowed_origins` | `["http://localhost:3000"]` | JSON array, exact-match CORS list. |
| `ALLOWED_ORIGIN_REGEX` | `allowed_origin_regex` | empty | Regex pattern for CORS — matches preview URLs without per-deploy env changes. Currently `https://frontend-[a-z0-9-]+\.vercel\.app`. See [../troubleshooting/cors-preview-origins.md](../troubleshooting/cors-preview-origins.md). |
| `LLM_PROVIDER` | `llm_provider` | `anthropic` | Picks which key is required: `anthropic | groq | openai`. |
| `ANTHROPIC_API_KEY` | `anthropic_api_key` | empty | Used when `LLM_PROVIDER=anthropic`. |
| `GROQ_API_KEY` | `groq_api_key` | empty | Used when `LLM_PROVIDER=groq`. |
| `OPENAI_API_KEY` | `openai_api_key` | empty | Used when `LLM_PROVIDER=openai`. |
| `TAVILY_API_KEY` | `tavily_api_key` | empty | Web search for enrichment. |
| `MOCK_AGENTS` | `mock_agents` | `false` | `true` returns hardcoded responses — runs without any API key. Useful for deploys before keys land. |
| `SMTP_HOST` | `smtp_host` | `mailhog` | Not used in prod yet. |
| `SMTP_PORT` | `smtp_port` | `1025` | — |
| `SENDER_EMAIL` | `sender_email` | `sales-intel-squad@demo.local` | — |
| `PORT` | (none) | — | Railway-injected; uvicorn reads it indirectly via domain routing. Safe to set explicitly to `8000` to match Dockerfile. |

Change flow: see [./railway-backend.md](./railway-backend.md#change-env-vars).

## Frontend (Vercel `frontend`)

Set via `npx vercel env add <NAME> <target>`.

| Env | Target | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE` | production, preview, development | Full origin of the Railway backend. No trailing slash. Read in `frontend/app/page.tsx`. |
| `NEXT_PUBLIC_MAILHOG_URL` | optional | URL of MailHog for the test-send feature. Only present for local dev. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | production, preview, development | Clerk client key. Auto-provisioned if installed via Vercel Marketplace. |
| `CLERK_SECRET_KEY` | production, preview, development | Clerk server key. Auto-provisioned via Marketplace. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | optional | Route for `<SignIn />`. Defaults to `/sign-in`. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | optional | Route for `<SignUp />`. Defaults to `/sign-up`. |

`NEXT_PUBLIC_` prefix is required for values that need to be in client-side JS. Anything without the prefix stays server-only.

## LocalStorage keys (client-only)

Not env vars per se, but critical wire contracts between the frontend pages:

| Key | Owner | Shape |
|---|---|---|
| `sales-intel/sender-profile` | `LeadForm`, `/team` | `{name, company, offer}` |
| `sales-intel/run-history` | `lib/runs.ts`, `/team`, `/analytics` | `Run[]` capped at 50 |
| `sis.tone_samples` | `ToneStudio` | raw textarea contents (legacy naming — do not rename, users have existing data) |

## Related

- [./railway-backend.md](./railway-backend.md)
- [./vercel-frontend.md](./vercel-frontend.md)
- [../troubleshooting/railway-secrets.md](../troubleshooting/railway-secrets.md)
