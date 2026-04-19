# Iterative checkpoint loop

The deploy pattern we use. Not a policy — a habit that caught two production regressions this session.

## Rule of thumb

Ship after every logically complete chunk. Verify live. Then continue.

Do NOT batch 5 changes and deploy at the end — regressions become harder to attribute to a specific change, and the failure modes you don't notice locally (env drift, CORS, wrong project link) only surface in the cloud build.

## The rhythm

1. **Make one cohesive change** (one feature, one refactor, one bug fix).
2. **Local verify**:
   - Frontend: `cd frontend && npx next build`
   - Backend: `docker run --rm -v $(pwd)/backend:/app -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt && python -c 'from app.main import app'"` (we don't have a local venv)
3. **Deploy**:
   - Frontend: `npx vercel --yes` (preview)
   - Backend: `railway up --service sales-intel-api --ci`
4. **Wait for READY** using `until curl -sf <url> > /dev/null; do sleep 4; done` — run it in the background via `run_in_background: true` so it doesn't block.
5. **Smoke check**:
   - Backend `/health` — confirms env, key config, mock mode.
   - Frontend preview URL — open in browser (curl gets 401 due to Preview Protection).
6. **Promote** only if smoke passes:
   - Frontend: `npx vercel promote <preview-url> --yes`
   - Backend: already at prod (Railway has no preview concept).
7. **Log to trail**: `echo "[$(date -u +%FT%TZ)] phase=X deployment=... state=READY" >> /tmp/deploy-trail.log`

## Why rolling vs. batched

- The `.vercel` parent-link conflict (see [../troubleshooting/vercel-link-conflicts.md](../troubleshooting/vercel-link-conflicts.md)) surfaced only on a preview deploy. Catching it after one change is trivial; after five it's a bisect.
- The Railway API-key name mismatch (see [../troubleshooting/railway-secrets.md](../troubleshooting/railway-secrets.md)) showed up in `/health` only after redeploy. Batching redeploys hides this.

## Rollback trigger

If any checkpoint fails smoke → `npx vercel rollback` (or revert to previous READY deployment in the Railway dashboard), then halt. Do NOT pile more commits on top of a broken state.

## Wait patterns (no sleeping in foreground)

Good:
```bash
until curl -sf https://sales-intel-api-production.up.railway.app/health > /dev/null; do sleep 5; done
```
Run that with `run_in_background: true` in Bash; the tool notifies when the loop exits.

Bad:
```bash
sleep 300 && curl ...
```
Blocks the agent. Blocked by environment rules anyway.

## Related

- [./vercel-frontend.md](./vercel-frontend.md)
- [./railway-backend.md](./railway-backend.md)
- [../troubleshooting/sandbox-permission-denials.md](../troubleshooting/sandbox-permission-denials.md) — which promote actions need authorization
