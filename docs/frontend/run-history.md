# `lib/runs.ts` — run history

Every successful email generation gets saved to localStorage. `/team` and `/analytics` read from it.

## The `Run` type

```ts
type Run = {
  id: string;            // crypto.randomUUID() (fallback: timestamp+random)
  createdAt: number;     // ms
  durationMs: number | null;
  sourceUrl: string;
  mode: "live" | "demo";
  sender: { name: string; company: string; offer: string };
  toneSampleCount: number;
  companyContext: string;
  personaContext: string;
  email: { subject: string; subject_alt?: string; body: string } | null;
  sequence: Array<{ day: number; subject: string; body: string }>;
  steps: Array<Record<string, unknown>>;
};
```

Exactly the data needed by the two dashboard pages. Nothing more (no raw stream events).

## Storage

- Key: `sales-intel/run-history`
- Shape: `Run[]` — newest first
- Cap: **50 runs** (FIFO). Older runs drop off.
- Per-run size: ~5–10 KB. Total stays well under localStorage quota.

## Public API

```ts
loadRuns(): Run[]
saveRun(input: Omit<Run, "id" | "createdAt">): Run
clearRuns(): void
useRuns(): Run[]  // React hook
```

## `saveRun` — stamps + trims + broadcasts

```ts
export function saveRun(input: Omit<Run, "id" | "createdAt">): Run {
  const run: Run = { ...input, id: generateId(), createdAt: Date.now() };
  const next = [run, ...loadRuns()].slice(0, MAX_RUNS);
  writeJSON(STORAGE_KEY, next);
  broadcast();
  return run;
}
```

Called from `useLeadRun`'s `finally` block after a successful stream.

## Cross-tab + same-tab broadcast

Two event sources:

1. **`storage` event** — fired by the browser in OTHER tabs when localStorage changes. Built-in.
2. **Custom `sales-intel-runs-updated` event** — fired manually in the SAME tab after `saveRun` / `clearRuns`, because `storage` doesn't fire in the tab that caused the change.

`useRuns()` subscribes to both:

```ts
useEffect(() => {
  setRuns(loadRuns());
  function refresh() { setRuns(loadRuns()); }
  function handleStorage(e: StorageEvent) {
    if (e.key === STORAGE_KEY) refresh();
  }
  window.addEventListener(EVENT_NAME, refresh);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(EVENT_NAME, refresh);
    window.removeEventListener("storage", handleStorage);
  };
}, []);
```

Effect: open `/team` in tab 1, generate a run from `/` in tab 2 — tab 1 updates within a tick.

## Skip-on-failure

The caller (`useLeadRun`) checks `result.error` and `result.email || result.sequence.length` before calling `saveRun`. Failed runs don't pollute history.

## Why not IndexedDB

- Data is small (<500KB total).
- Reads are synchronous in the dashboard pages (computeMetrics runs in `useMemo`).
- No binary blobs, no full-text search needs.

Swap to IndexedDB only if we add email body search or cap the limit beyond 50.

## Related

- [./storage-helpers.md](./storage-helpers.md) — building blocks
- [./useLeadRun-hook.md](./useLeadRun-hook.md) — where `saveRun` is called
- [../architecture/frontend-state.md](../architecture/frontend-state.md)
