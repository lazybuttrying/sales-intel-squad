# Preview Protection → HTTP 401 on curl

## Symptom

```bash
$ curl -sI https://frontend-xxx-dyks-projects-6286a038.vercel.app
HTTP/2 401
```

Deploy was successful (`"state": "READY"`), but every `curl` / `wget` / `fetch` to a preview URL gets 401.

## Cause

Vercel's **Preview Protection** setting is enabled on the project. It requires a Vercel-issued auth cookie to view preview deployments. The feature gate is silent — only the response 401 tells you.

Opening the URL in a browser signed into the Vercel team works fine.

## Diagnose

Check via MCP:
```
mcp__plugin_vercel_vercel__get_project projectId=<id> teamId=<id>
```
Look for `deploymentProtection` or log into the Vercel dashboard → Project → Settings → Deployment Protection.

Or simply: does `curl` work on the production URL (`frontend-fawn-one-…`) but fail on preview? That's Preview Protection.

## Workarounds for verification

### A — Verify via MCP instead of curl

```
mcp__plugin_vercel_vercel__get_deployment idOrUrl=<preview-url> teamId=<id>
# Check: "readyState": "READY"
```

This bypasses Preview Protection because MCP auth != HTTP auth.

### B — Promote to production for full curl access

```bash
npx vercel promote <preview-url> --yes
```

Production URLs are public. You then curl `frontend-fawn-one-…` and everything works.

### C — Disable Preview Protection for this project

In the Vercel dashboard → Settings → Deployment Protection → set to "Only Production Deployments". Makes previews public, which is fine for a demo project but not for anything with secrets.

Scope of change: affects all future preview URLs. Existing builds update on next access.

### D — Bypass token

Vercel supports per-deployment bypass tokens for CI. Not needed unless you're running smoke tests from GitHub Actions against preview URLs.

## What NOT to do

Don't interpret 401 as "the build failed" or "the runtime crashed". Check `state` via MCP first.

## Related

- [../deploy/vercel-frontend.md](../deploy/vercel-frontend.md)
- [../deploy/iterative-checkpoint-loop.md](../deploy/iterative-checkpoint-loop.md)
