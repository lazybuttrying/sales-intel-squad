# Auth — Clerk end-to-end

Who the caller is, front to back.

## Pieces

- Clerk app: `quiet-cow-10.clerk.accounts.dev` (test mode)
- Frontend: `@clerk/nextjs` 7 (Core 3)
- Backend: `PyJWT[crypto]` + Clerk JWKS at `https://quiet-cow-10.clerk.accounts.dev/.well-known/jwks.json`

## Frontend

`app/layout.tsx` wraps everything in `<ClerkProvider>`.

`middleware.ts` runs `clerkMiddleware()` on every non-static route. `/settings(.*)` calls `auth.protect({ unauthenticatedUrl: '/sign-in' })` — signed-out hits get a 307 to sign-in instead of 404.

Sign-in / sign-up use Clerk's drop-in components:
- `app/sign-in/[[...sign-in]]/page.tsx` → `<SignIn />`
- `app/sign-up/[[...sign-up]]/page.tsx` → `<SignUp />`

`components/Nav.tsx` shows Sign in / Sign up links when `useUser().isSignedIn === false`, `<UserButton />` + Settings link otherwise.

## Calling the backend

`lib/identity.ts` exports `useAuthHeaders()`:
```ts
const headers = await getAuthHeaders();
// signed in → { Authorization: "Bearer <Clerk session JWT>" }
// signed out → {}
```

All components that hit authenticated endpoints use this (`GmailSendButton`, `GmailConnection`, `SubscriptionCard`). Signed-out calls fall through to the IP+UA anonymous bucket.

## Backend verification

`app/auth.py` has the dependency `authenticate(...)`:

1. Read `Authorization: Bearer <token>`.
2. Fetch the JWKS (cached 1 hour in `_JWKS_CACHE`).
3. Decode with `algorithms=["RS256"]`, require `exp`, `iat`, `sub`.
4. Return `AuthedUser(user_id=sub, email=from claims, is_anonymous=False)`.

Fallback: if `CLERK_ISSUER` is unset, the code trusts legacy `X-User-Id` / `X-User-Email` headers. Safe for local dev only — never deploy without `CLERK_ISSUER`.

`require_authenticated(authed)` raises 401 when `is_anonymous`.

## Sender profile sync

`lib/senderProfile.ts` is the reader/writer hook for `{name, company, offer}`:

- Signed out: localStorage `sales-intel/sender-profile` (existing behavior).
- Signed in: on first load hydrates from Clerk `user.unsafeMetadata.senderProfile`. Writes go to localStorage immediately and to Clerk after 800ms debounce (so typing in `/settings` or `LeadForm` doesn't hammer the Clerk API).

Why `unsafeMetadata` and not `publicMetadata`? Public metadata is read-only from the client; unsafe is writable. Real secrets should never live here.

## Env vars

| Scope | Var | Notes |
|---|---|---|
| Vercel (all targets) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_test_...` |
| Vercel (all targets) | `CLERK_SECRET_KEY` | `sk_test_...` |
| Vercel (optional) | `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up` | Defaults work |
| Railway | `CLERK_ISSUER=https://quiet-cow-10.clerk.accounts.dev` | `/health` → `clerk_issuer: true` when set |
| Railway (optional) | `CLERK_JWKS_URL` | Derived from issuer if blank |

## Verification

```
curl https://sales-intel-api-production.up.railway.app/health | jq .keys_configured.clerk_issuer
# true
```

Frontend: open `/settings` signed-out → you land on `/sign-in` (307 redirect in the response headers under `x-clerk-auth-reason`).

## Related

- [./overview.md](./overview.md)
- [./billing.md](./billing.md) — uses `authenticate()` to read user email for checkout
- [./gmail.md](./gmail.md) — all Gmail routes are `Depends(authenticate)`
- [./usage.md](./usage.md) — Identity resolution is JWT-first, IP+UA fallback
