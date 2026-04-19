# Railway — Backend deploy routine

FastAPI backend in `backend/`. Linked to Railway project `sales-intel-backend`, service `sales-intel-api`.

Public URL: https://sales-intel-api-production.up.railway.app

## One-time setup

```bash
brew install railway
railway login           # opens browser
cd backend
railway init --name sales-intel-backend
railway add --service sales-intel-api --variables "MOCK_AGENTS=true" \
  --variables "ENVIRONMENT=production" \
  --variables 'ALLOWED_ORIGINS=["https://your-frontend.vercel.app"]'
railway up --service sales-intel-api --ci
railway domain --service sales-intel-api --port 8000   # public URL
```

## Deploy after code change

```bash
cd backend
railway up --service sales-intel-api --ci
```

- `--ci` skips interactive prompts.
- Uses the Dockerfile in `backend/Dockerfile`.
- Build takes ~8–30s after first run (cached).

## Change env vars

```bash
railway variables --service sales-intel-api \
  --set 'MOCK_AGENTS=false' \
  --set 'LLM_PROVIDER=groq' \
  --set 'GROQ_API_KEY=gsk_...' \
  --skip-deploys
railway redeploy --service sales-intel-api --yes
```

- Use `--skip-deploys` when setting multiple vars to avoid a redeploy per var.
- Then trigger one `redeploy`.
- Settings live in `app/config.py` as pydantic-settings fields (e.g. `anthropic_api_key`). The env var name is `ANTHROPIC_API_KEY` (snake-case field → UPPER_SNAKE env).

Canonical env names: see [./env-vars.md](./env-vars.md). Mismatches are the #1 cause of "keys not loading" — see [../troubleshooting/railway-secrets.md](../troubleshooting/railway-secrets.md).

## Health check

`/health` returns env echo without leaking secret values:

```bash
curl -sS https://sales-intel-api-production.up.railway.app/health
# {"status":"ok","app":"sales-intel-squad","environment":"production",
#  "mock_agents":false,"llm_provider":"groq",
#  "keys_configured":{"anthropic":false,"groq":true,"openai":false,"tavily":true}}
```

Use this to verify env var changes took effect — `keys_configured` tells you which API keys the container sees.

Polling until healthy:
```bash
until curl -sf https://sales-intel-api-production.up.railway.app/health > /dev/null; do sleep 4; done
```

Run it with `run_in_background: true` instead of sleeping in the foreground.

## CORS

`ALLOWED_ORIGINS` is a JSON string array — pydantic-settings parses it:

```
ALLOWED_ORIGINS=["https://frontend-fawn-one-4u735r1ce3.vercel.app","https://frontend-foo.vercel.app"]
```

Every new Vercel alias must be in the list or the frontend will blow up with a CORS error.

## Reading variables (careful)

```bash
railway variables --service sales-intel-api
```

This DUMPS SECRETS to your terminal. Many sandboxes (including this one) block the command unless explicitly authorized. Prefer the `/health` endpoint which shows booleans only.

## Related

- [./env-vars.md](./env-vars.md)
- [./iterative-checkpoint-loop.md](./iterative-checkpoint-loop.md)
- [../troubleshooting/railway-secrets.md](../troubleshooting/railway-secrets.md)
