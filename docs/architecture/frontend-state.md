# Frontend — state ownership

Where every piece of UI state lives. No Redux / Zustand / Context — local state + localStorage only.

## Home page (`frontend/app/page.tsx`)

Thin shell. Owns:
- `toneText` (local `useState`) — passed into `useLeadRun`
- The `useLeadRun` hook (see [../frontend/useLeadRun-hook.md](../frontend/useLeadRun-hook.md))

All streaming state comes from the hook. Page is ~160 lines of JSX.

## `LeadForm.tsx`

- `url` — local `useState`, resets every submit
- `sender` — `useStoredValue<SenderProfile>("sales-intel/sender-profile", {...})` → persisted to localStorage

When submitted, calls `onSubmit(url, sender)`. Sender flows to the hook, then into the request body as `sender_name / sender_company / sender_offer`.

## `useLeadRun` hook (`frontend/lib/useLeadRun.ts`)

Full state object:
```ts
type LeadRunState = {
  running, mode, error,
  steps, company, persona, email, sequence,
  submittedUrl, startedAt, finishedAt
}
```

Exposed API: `{ state, submit, runDemo, reset }`. The hook owns the SSE stream loop and the `saveRun()` call on completion.

Inside the hook, a local `RunResult` accumulator mirrors what went into React state — this is how we get the final run snapshot in the `finally` block without racing React's async setState.

## `useRuns()` (`frontend/lib/runs.ts`)

Returns `Run[]` from localStorage `sales-intel/run-history`. Re-reads on:
- `storage` event (other tab modified)
- Custom `sales-intel-runs-updated` event (same tab `saveRun` / `clearRuns`)

Used by `/team` and `/analytics`.

## `useStoredValue<T>(key, fallback)` (`frontend/lib/storage.ts`)

Generic hook. First render returns `fallback` (deterministic SSR output). `useEffect` replaces with actual value on mount (avoids hydration mismatch). Setter writes both state and localStorage.

Consumers:
- `LeadForm` for sender profile
- `/team` page for reading sender profile
- Anything else that wants `[value, setValue, hydrated]` over localStorage

## localStorage keys

| Key | Shape |
|---|---|
| `sales-intel/sender-profile` | `{name, company, offer}` |
| `sales-intel/run-history` | `Run[]` (see [../frontend/run-history.md](../frontend/run-history.md)) |
| `sis.tone_samples` | raw string (legacy key — don't rename) |

## Why no global state library

- Single-user, single-session UX.
- Cross-page sharing is 1 thing (run history) and it's already persistent — localStorage IS the store.
- Custom event for same-tab broadcast is 8 lines of code vs. pulling in Zustand.

If the app grows auth + multi-user, replace `useRuns()` with a server-backed query hook and the rest of the codebase doesn't change.

## Related

- [../frontend/storage-helpers.md](../frontend/storage-helpers.md)
- [../frontend/run-history.md](../frontend/run-history.md)
- [../frontend/useLeadRun-hook.md](../frontend/useLeadRun-hook.md)
- [./streaming.md](./streaming.md)
