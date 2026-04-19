# Vercel — Frontend deploy routine

Next.js app lives in `frontend/`. Linked to Vercel project `frontend` under team `dyks-projects-6286a038`.

## Preview deploy (safe default)

From the `frontend/` directory:

```bash
npx vercel --yes
```

- `--yes` suppresses interactive prompts.
- Takes ~45s end-to-end.
- URL printed in the `Deployment … ready` line.
- Preview Protection is ON for this project — curl will get 401. Open in a browser signed into Vercel. See [../troubleshooting/preview-protection-401.md](../troubleshooting/preview-protection-401.md).

Verify the deployment reached READY state before opening:

```bash
# Get the deployment ID from the URL, then:
npx vercel inspect <preview-url>
```

Or via the MCP `get_deployment` tool using `teamId=team_nfet5iM7y16Uc2vstu2k0yTc`.

## Promote preview → production

```bash
npx vercel promote <preview-url> --yes
```

Creates a NEW production deployment that copies the preview. Alias `frontend-fawn-one-4u735r1ce3.vercel.app` (and the short `frontend-<team>.vercel.app`) flip to it when READY.

Do NOT run `npx vercel --prod` unless you want to re-build from local sources — it's fine but duplicates work you already did in preview.

## Initial link (first time only)

```bash
cd frontend
npx vercel link --yes
```

Writes `frontend/.vercel/project.json`. Never check this directory into git (already in `.gitignore`).

**Critical**: if a sibling `.vercel/` exists at `frontend/../` (i.e. `/Users/dyk/Desktop/project/career/.vercel`), it overrides the subdir link. Vercel MCP `bootstrap` can create it. Fix: see [../troubleshooting/vercel-link-conflicts.md](../troubleshooting/vercel-link-conflicts.md).

## Env vars

Set via `npx vercel env add <KEY> <target>` where target is `production | preview | development`.

For preview across all branches, stdin form works non-interactively:
```bash
echo "https://api.example.com" | npx vercel env add NEXT_PUBLIC_API_BASE preview --yes
```

Current env vars this project reads: see [./env-vars.md](./env-vars.md).

## Common failures

- **Deploy lands in wrong project** (`career` instead of `frontend`) — parent `.vercel/` link is winning. Move it aside, redeploy, restore. Detailed recipe in [../troubleshooting/vercel-link-conflicts.md](../troubleshooting/vercel-link-conflicts.md).
- **Sandbox blocks `--prod`** — your environment requires explicit user authorization per invocation. Use `promote` on an already-built preview instead. See [../troubleshooting/sandbox-permission-denials.md](../troubleshooting/sandbox-permission-denials.md).
- **Preview returns 401** — that's Vercel's Preview Protection, not a build problem. Log in and open.

## Related

- [./iterative-checkpoint-loop.md](./iterative-checkpoint-loop.md) — the verify-each-checkpoint pattern
- [./railway-backend.md](./railway-backend.md) — backend counterpart
