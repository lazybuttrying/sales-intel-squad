# Vercel link conflicts — parent `.vercel` hijacks subdir deploys

## Symptom

You run `cd frontend && npx vercel --yes` expecting a deploy to the `frontend` project. Output says success, but:
- URL contains a different project name (e.g. `career-xxx.vercel.app` instead of `frontend-xxx.vercel.app`)
- `npx vercel ls frontend` doesn't show the new deployment
- `npx vercel ls` (no arg) returns deployments from the OTHER project

## Cause

Vercel CLI walks UP the directory tree looking for `.vercel/project.json`. If a parent directory (e.g. the monorepo root) has its own `.vercel/` linking to a different project, that wins.

Here this happened when the Vercel MCP's `bootstrap` skill auto-created `/Users/dyk/Desktop/project/career/.vercel/` linking to a `career` project, while `/Users/dyk/Desktop/project/career/frontend/.vercel/` already linked to the `frontend` project.

## Diagnose

```bash
cat frontend/.vercel/project.json                # expected project
cat .vercel/project.json                         # the hijacker
```

Both exist → conflict. CLI picks the parent.

## Fix (choose one)

### A — Remove parent link (simplest if you don't need it)

```bash
rm -rf /Users/dyk/Desktop/project/career/.vercel
```

Afterward `npx vercel --yes` from `frontend/` uses `frontend/.vercel/project.json` correctly.

### B — Temporary swap (if you need to preserve parent link for other tooling)

```bash
mv /Users/dyk/Desktop/project/career/.vercel /Users/dyk/Desktop/project/career/.vercel.bak
cd frontend && npx vercel --yes
# careful: the deploy creates a new parent .vercel/ if CLI doesn't find one — clean up:
rm -rf /Users/dyk/Desktop/project/career/.vercel
mv /Users/dyk/Desktop/project/career/.vercel.bak /Users/dyk/Desktop/project/career/.vercel
```

Note: the CLI re-creates `.vercel/` at the search-root level as a side effect. This session's first attempt at the swap ended up with the backup nested inside the re-created dir. Safer to do Option A if you can.

### C — Explicit `--token` + `--project` flags

Would work but the Vercel CLI doesn't expose `--project` publicly; the env `VERCEL_PROJECT_ID` + `VERCEL_ORG_ID` route is available but adds friction.

## Prevent

- When creating a multi-app repo, NEVER `vercel link` at the monorepo root unless every subapp shares the same project.
- Use `.vercelignore` if you deploy from root but only want the subdir built — this is a different situation.

## Related

- [../deploy/vercel-frontend.md](../deploy/vercel-frontend.md)
