# Streaming — SSE wire format

Backend streams LangGraph node outputs to the frontend as Server-Sent Events (SSE).

## Endpoint

`POST /leads/stream` — `backend/app/routers/leads.py`

Request body:
```json
{
  "url": "https://linkedin.com/in/...",
  "tone_samples": ["past email 1", "past email 2"],
  "sender_name": "Alex Park",
  "sender_company": "Acme Observability",
  "sender_offer": "We help Series B AI platforms cut agent p99 latency"
}
```

Response: `text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no` (disables buffering on proxies).

## Event format

Each event is a complete JSON object on one line, SSE-framed:

```
data: {"node":"planner","steps":[{"agent":"planner","decision":{"action":"enrich"}}]}

data: {"node":"enrich","company_context":"...","steps":[{"agent":"enrich","sources":6}]}

data: {"node":"draft","draft_email":{"subject":"...","subject_alt":"...","body":"..."}}

data: {"node":"__end__"}
```

Backend assembles events from `graph.astream()`:
```python
async for event in _graph.astream(_initial_state(payload)):
    for node_name, node_state in event.items():
        patch = {k: node_state[k] for k in STATE_FIELDS if k in node_state}
        yield f"data: {json.dumps({'node': node_name, **patch})}\n\n"
yield "data: {\"node\": \"__end__\"}\n\n"
```

`STATE_FIELDS` whitelist what can be emitted — `url`, `tone_samples`, and sender fields never leave the server.

On error:
```
data: {"node":"error","message":"ExceptionType: message"}
```

## Frontend reader (`frontend/lib/stream.ts`)

`streamLead()` is an async generator. It uses the Fetch body reader + TextDecoder stream mode:

```ts
const reader = resp.body!.getReader();
const decoder = new TextDecoder();
let buffer = "";
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const chunks = buffer.split("\n\n");
  buffer = chunks.pop() ?? "";           // last may be partial
  for (const chunk of chunks) {
    const line = chunk.trim();
    if (!line.startsWith("data:")) continue;
    const json = line.slice(5).trim();
    if (!json) continue;
    yield JSON.parse(json) as AgentEvent;
  }
}
```

The `buffer.split("\n\n")` / `pop()` pattern handles events split across chunks.

## Reducer (`useLeadRun` hook)

```ts
for await (const event of source) {
  if (event.node === "error") { ...; return acc; }
  if (event.steps?.length) setState(s => ({ ...s, steps: [...s.steps, ...event.steps!] }));
  if (event.company_context) setState(s => ({ ...s, company: event.company_context! }));
  if (event.persona_context) setState(s => ({ ...s, persona: event.persona_context! }));
  if (event.draft_email) setState(s => ({ ...s, email: event.draft_email! }));
  if (event.sequence) setState(s => ({ ...s, sequence: event.sequence! }));
}
```

The same event is also pushed into a local `acc` object so `finally` has the final snapshot for `saveRun()` without waiting on React.

## Type

```ts
export type AgentEvent = {
  node: string;
  steps?: Array<Record<string, unknown>>;
  company_context?: string;
  persona_context?: string;
  draft_email?: { subject: string; subject_alt?: string; body: string };
  sequence?: Array<{ day: number; subject: string; body: string }>;
  done?: boolean;
  message?: string;  // only on error
};
```

## Related

- [./backend-agents.md](./backend-agents.md) — which nodes emit what
- [../frontend/useLeadRun-hook.md](../frontend/useLeadRun-hook.md) — reducer details
