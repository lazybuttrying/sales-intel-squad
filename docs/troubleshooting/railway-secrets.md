# Railway secrets — name mismatches, where keys actually live

## Symptom

You set env vars via the Railway dashboard or `railway variables --set`. `/health` still shows `"keys_configured": {"groq": false}` after redeploy.

## Cause (most common)

Variable name doesn't match what pydantic-settings reads.

pydantic-settings maps `Settings` fields to environment variables by UPPER_SNAKE-casing the field name. So a field `groq_api_key` reads env `GROQ_API_KEY`, not `GROQ_KEY` or `groq_api_key`.

The canonical field names are in `backend/app/config.py`:

```python
class Settings(BaseSettings):
    anthropic_api_key: str = ""    # env: ANTHROPIC_API_KEY
    groq_api_key: str = ""         # env: GROQ_API_KEY
    openai_api_key: str = ""       # env: OPENAI_API_KEY
    tavily_api_key: str = ""       # env: TAVILY_API_KEY
    mock_agents: bool = False      # env: MOCK_AGENTS
    allowed_origins: list[str]     # env: ALLOWED_ORIGINS (JSON array)
    allowed_origin_regex: str      # env: ALLOWED_ORIGIN_REGEX
```

See [../deploy/env-vars.md](../deploy/env-vars.md) for the full list.

## Diagnose without leaking secrets

`/health` returns a `keys_configured` dict with booleans — not the values. Safe to curl from anywhere:

```bash
curl -sS https://sales-intel-api-production.up.railway.app/health
# {"status":"ok", ..., "keys_configured":{"anthropic":false,"groq":true,"openai":false,"tavily":true}}
```

If you expect `"groq": true` and see `false`:
1. Variable name is wrong, OR
2. Variable wasn't saved (no-op), OR
3. Service wasn't redeployed (values refresh only on restart)

## Fix

### Wrong name → rename

```bash
railway variables --service sales-intel-api --set 'GROQ_API_KEY=gsk_...'
```

If an old wrongly-named variable still exists, it's harmless but clutters. Remove:
```bash
railway variables --service sales-intel-api --remove 'OLD_NAME_HERE'
```

### Didn't redeploy → trigger restart

By default `railway variables --set` auto-redeploys. With `--skip-deploys`, follow up with:
```bash
railway redeploy --service sales-intel-api --yes
```

Wait for `/health` to reflect the change:
```bash
until curl -sf https://.../health > /dev/null; do sleep 5; done
```

## Security note — don't `railway variables` (plain list)

Running `railway variables --service sales-intel-api` with no `--set` flag DUMPS ALL ENV VARS including secret values. In sandboxed environments this is blocked. Always use the `/health` endpoint (booleans only) for diagnostics.

## Related

- [../deploy/env-vars.md](../deploy/env-vars.md)
- [../deploy/railway-backend.md](../deploy/railway-backend.md)
- [./cors-preview-origins.md](./cors-preview-origins.md) — related-but-different: CORS env var
