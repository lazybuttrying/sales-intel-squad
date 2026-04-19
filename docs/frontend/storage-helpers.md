# `lib/storage.ts` — localStorage helpers

Thin wrappers. Three functions + one hook. SSR-safe by guarding `typeof window !== "undefined"`.

## API

```ts
readJSON<T>(key: string, fallback: T): T
writeJSON<T>(key: string, value: T): void
removeKey(key: string): void
useStoredValue<T>(key: string, fallback: T): [T, (v: T | ((prev: T) => T)) => void, boolean]
```

## `readJSON` / `writeJSON` / `removeKey`

Purely synchronous. Catch JSON parse errors and quota errors silently.

```ts
export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
```

## `useStoredValue` — the important one

React hook. Returns `[value, setValue, hydrated]`.

Lifecycle:
1. First render (SSR and initial client): returns `fallback`. Deterministic — no hydration mismatch.
2. `useEffect` on mount: reads localStorage, calls `setValue(stored)`. `hydrated` flips to `true`.
3. Setter: updates state AND localStorage atomically.

```ts
export function useStoredValue<T>(
  key: string,
  fallback: T,
): [T, (value: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(fallback);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setValue(readJSON(key, fallback));
    setHydrated(true);
  }, [key]);

  const update = (next: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      writeJSON(key, resolved);
      return resolved;
    });
  };

  return [value, update, hydrated];
}
```

## Why this pattern

### SSR-safe
`localStorage` doesn't exist on the server. Reading it during initial render throws. By returning `fallback` on both server and first client render, the React tree matches — no hydration warning.

### No stale reads
Setter writes localStorage inside `setValue` callback so the DOM + storage are in lockstep.

### Functional updates
`setSender((s) => ({ ...s, name: e.target.value }))` works the same way React's native setter does. Preserves typing via the generic.

## Consumers

- `frontend/components/LeadForm.tsx` — `useStoredValue<SenderProfile>("sales-intel/sender-profile", EMPTY)`
- `frontend/app/team/page.tsx` — read-only for sender display
- `frontend/lib/runs.ts` — uses the non-hook `readJSON`/`writeJSON`/`removeKey` directly

## What NOT to put here

- Cross-tab sync (storage event + custom events) — `lib/runs.ts` handles this itself since it needs the event for other pages to refresh. Keep storage.ts pure.
- Namespace/prefix helpers — overkill for a 5-key app.
- Schema validation (zod, io-ts) — add only when a key's consumers diverge. Right now the shapes are simple and collocated.

## Related

- [./run-history.md](./run-history.md) — uses these helpers
- [../architecture/frontend-state.md](../architecture/frontend-state.md)
