# Deployment

Two supported paths for deploying the frontend to Vercel.

---

## Path A — Vercel native GitHub integration (recommended for hackathon)

Zero YAML. Vercel auto-deploys on every push to your GitHub repo.

### Setup (~2 min)

1. **Create a GitHub repo** with this project pushed to it
   (Public or private, either works.)

2. **Go to <https://vercel.com/new>** → sign in with GitHub.

3. **Import the repo.** Vercel will ask for settings:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: `frontend` ⚠️ IMPORTANT — don't leave it blank
   - **Build / Install / Output commands**: leave defaults
   - **Environment Variables**:
     - `NEXT_PUBLIC_API_BASE` → your public backend URL (see "Backend URL" below)

4. Click **Deploy**. First build takes ~90 seconds. You get a URL like
   `sales-intel-squad-xxx.vercel.app`.

5. Every subsequent push to `main` auto-deploys. Every PR gets a preview URL.

### Done.

---

## Path B — GitHub Actions

More control. Runs type-checking and backend smoke tests before each deploy.

### Setup (~10 min)

1. **One-time: link the project with Vercel CLI locally**

   Run from `frontend/`:

   ```bash
   npx vercel link --yes
   ```

   This creates `frontend/.vercel/project.json` with two IDs you need.

2. **Grab three values**:
   - `VERCEL_TOKEN` — generate at <https://vercel.com/account/tokens>
   - `VERCEL_ORG_ID` — from `frontend/.vercel/project.json`
   - `VERCEL_PROJECT_ID` — from the same file

3. **Add them as GitHub secrets**:

   GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
   for each of the three.

4. **Push to GitHub.** The `.github/workflows/deploy-frontend.yml` workflow picks it up
   automatically on any push to `main` or on PR.

5. **PRs get a Vercel preview URL commented on them.** Production deploys go out on push to `main`.

### What else runs

- `.github/workflows/qa.yml` — runs on every push and PR:
  - TypeScript check on the frontend
  - Next.js production build (catches compile errors)
  - Backend import smoke test (FastAPI app loads, LangGraph compiles)
  - `docker-compose.yml` validation

---

## Backend URL

The Vercel frontend needs a public URL for the FastAPI backend. Three options:

### 1. ngrok tunnel (fastest, ephemeral)

Good for demo days. Free tier works.

```bash
ngrok http 8000
# Copy the https://xxxxx.ngrok.io URL
```

Set `NEXT_PUBLIC_API_BASE=https://xxxxx.ngrok.io` in Vercel env vars.
Keep your local `docker compose up` running — ngrok tunnels to it.

### 2. Vultr VM (production-style)

See `README.md` § Deploy (Vultr VM). Deploy `docker compose` there,
open port 8000 in the firewall, and point `NEXT_PUBLIC_API_BASE` at
`http://<vm-ip>:8000` (or set up a proper domain with TLS).

### 3. Demo-only mode (no backend at all)

The `Run client-side demo` button on the homepage generates a full sample
output using hardcoded data in `frontend/lib/demo.ts`. If the Vercel
deployment has no `NEXT_PUBLIC_API_BASE` (or points at nothing), the
real `Generate outreach` button will just error — but the demo button
still works for visual walkthroughs.

---

## What does NOT deploy to Vercel

Vercel only hosts the Next.js frontend. These stay local or on Vultr:

- FastAPI backend (`backend/`)
- Postgres + pgvector
- Redis
- MailHog (dev SMTP catch-all)

Plan accordingly: set up backend hosting before demo day, or use the
client-side demo button for visual demos.
