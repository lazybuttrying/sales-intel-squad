# `lib/useLeadRun.ts` — orchestration hook

Owns all state for "a single run of the AI team". Extracted from `page.tsx` so the page stays thin.

## API

```ts
const { state, submit, runDemo, reset } = useLeadRun(apiBase, toneText);
```

`state: LeadRunState` has everything the UI needs to render: `running, mode, error, steps, company, persona, email, sequence, submittedUrl, startedAt, finishedAt`.

## Why a hook, not Context

- Home page is the only consumer.
- All the state is derived from one user action (clicking Submit).
- No cross-tree prop drilling needed.
- Easier to test in isolation later.

## The async-setState trap (and workaround)

The hook processes an SSE stream, updating React state per event. After the stream ends, we want to save the final snapshot to localStorage. But React's `setState` is async — reading state via `useState`'s return value in a `finally` block shows the PRE-stream value.

Fix: maintain a local `RunResult` accumulator that mirrors what gets pushed into state.

```ts
async function runStream(source): Promise<RunResult> {
  const acc: RunResult = { error: false, steps: [], company: "", ... };
  for await (const event of source) {
    // ... mutate acc AND setState
  }
  return acc;
}
```

`submit()` then uses `result` (the accumulator) — always up-to-date, no race.

```ts
async function submit(url, sender) {
  // ...
  let result: RunResult | null = null;
  try {
    result = await runStream(streamLead(apiBase, url, toneSamples, sender));
  } catch { ... }
  finally {
    setState(s => ({ ...s, running: false, finishedAt: Date.now() }));
    if (result) persist(url, "live", sender, toneSamples.length, started, finished, result);
  }
}
```

## Demo path

`runDemo()` uses `demoStream()` instead of `streamLead()`. Same reducer, same saveRun — so demo runs show up in `/team` and `/analytics` with `mode: "demo"` tag for filtering.

Demo sender is hardcoded:
```ts
const DEMO_SENDER: SenderProfile = { name: "Alex Park", company: "Acme Observability", offer: "" };
```

## `persist()` — gate before saveRun

```ts
function persist(url, mode, sender, toneSampleCount, started, finished, result) {
  if (result.error) return;
  if (!result.email && result.sequence.length === 0) return;
  saveRun({
    durationMs: finished - started,
    sourceUrl: url,
    mode,
    sender,
    toneSampleCount,
    companyContext: result.company,
    personaContext: result.persona,
    email: result.email,
    sequence: result.sequence,
    steps: result.steps,
  });
}
```

Two gates: no errors, and at least something useful was produced.

## Related

- [./run-history.md](./run-history.md) — what `saveRun` does
- [../architecture/streaming.md](../architecture/streaming.md) — the event shape being reduced
- [../architecture/frontend-state.md](../architecture/frontend-state.md)
