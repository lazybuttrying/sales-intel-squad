# CORS — preview URLs blocked, "backend looks dead"

## Symptom

Live backend responds fine to direct curl. `/health` returns 200. But the user says "the backend is dead" because:
- Opening `/` from a preview URL like `https://frontend-q0zyw7n4v-dyks-projects-6286a038.vercel.app` → browser console shows CORS error, no network response.
- Production URL (`frontend-fawn-one-4u735r1ce3.vercel.app`) works.

## Cause

`CORSMiddleware` was configured with `allow_origins=<static list>` containing only the production alias and a couple of old preview URLs. Every new preview gets a new subdomain, which is NOT in the list, so the preflight OPTIONS returns HTTP 400 without an `Access-Control-Allow-Origin` header. The browser blocks the request.

Direct curl bypasses this because curl ignores CORS — only browsers enforce it.

## Diagnose

Send an OPTIONS preflight from the suspected origin:

```bash
curl -sI -X OPTIONS https://sales-intel-api-production.up.railway.app/leads/stream \
  -H "Origin: https://frontend-q0zyw7n4v-dyks-projects-6286a038.vercel.app" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"
```

- HTTP 200 + `access-control-allow-origin: <the origin you sent>` → CORS OK.
- HTTP 400 without the allow-origin header → origin is not permitted. That's the bug.

## Fix

Add `allow_origin_regex` alongside `allow_origins`, so any preview URL matching your project pattern passes without per-deploy env changes.

**Code** (`backend/app/main.py`):
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=settings.allowed_origin_regex or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Settings** (`backend/app/config.py`):
```python
allowed_origin_regex: str = ""
```

**Railway env**:
```bash
railway variables --service sales-intel-api \
  --set 'ALLOWED_ORIGIN_REGEX=https://frontend-[a-z0-9-]+\.vercel\.app'
```

Redeploy takes effect within ~30s. Re-test with the OPTIONS preflight above.

## Why a scoped regex, not `*.vercel.app`

`*.vercel.app` would allow any Vercel-hosted app to call your backend. Combined with `allow_credentials=True` that's a credential leak risk (though minor here since we don't use cookies). Keep the regex scoped to YOUR project's URL pattern — `frontend-[a-z0-9-]+\.vercel\.app` matches only deploys of the `frontend` project.

The sandbox enforces this — broader patterns get denied. See [./sandbox-permission-denials.md](./sandbox-permission-denials.md).

## Prevent recurrence

Every new preview automatically matches the regex. You don't have to touch ALLOWED_ORIGINS on each deploy.

If you add a new Vercel project (e.g. a marketing site), extend the regex or add a second pattern via a list — FastAPI's `allow_origin_regex` takes a single string, but you can union with `|`:

```
^https://(frontend|marketing)-[a-z0-9-]+\.vercel\.app$
```

## Related

- [../deploy/env-vars.md](../deploy/env-vars.md)
- [../deploy/railway-backend.md](../deploy/railway-backend.md)
- [./railway-secrets.md](./railway-secrets.md)
