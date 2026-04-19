# Sender profile — how your identity gets into the email

Three fields, five files. Data flow end-to-end.

## The three fields

| Field | Example | Purpose |
|---|---|---|
| `name` | Alex Park | Signature line 1. First name used in writer's voice if needed. |
| `company` | Acme Observability | Signature line 2. Grounds the VALUE paragraph ("we at {company}…"). |
| `offer` | "We help Series B AI platforms cut agent p99 latency" | One-line positioning. Primary fuel for the VALUE paragraph. |

Empty fields degrade gracefully — sign-off falls back to `— Best,` and VALUE uses a generic "we".

## Flow

```
LeadForm (Your details disclosure)
  ↕ useStoredValue("sales-intel/sender-profile", EMPTY)
localStorage
  ↓ on submit
handleSubmit(url, sender) → useLeadRun.submit(url, sender)
  ↓
streamLead(apiBase, url, toneSamples, sender)
  ↓ POST /leads/stream body
{
  url, tone_samples,
  sender_name, sender_company, sender_offer
}
  ↓ pydantic LeadRequest → _initial_state()
AgentState { ..., sender_name, sender_company, sender_offer }
  ↓ draft_node / sequencer_node
build_sender_block(state)
  →
<sender_profile>
Name: Alex Park
Company: Acme Observability
Offer: We help Series B AI platforms cut agent p99 latency
</sender_profile>
  ↓ prepended to user message sent to the LLM
```

## Files touched

- `frontend/components/LeadForm.tsx` — 3 inputs behind a `<details>` disclosure, persisted via `useStoredValue`
- `frontend/lib/storage.ts` — `useStoredValue` hook ([../frontend/storage-helpers.md](../frontend/storage-helpers.md))
- `frontend/lib/stream.ts` — sender fields appended to fetch body
- `frontend/lib/useLeadRun.ts` — also caches sender into the saved `Run` record
- `backend/app/routers/leads.py` — `LeadRequest` Pydantic model (fields optional, default empty strings)
- `backend/app/agents/state.py` — `AgentState` TypedDict (keys optional via `total=False`)
- `backend/app/agents/prompting.py` — `build_sender_block(state)` (shared between draft + sequencer)
- `backend/app/agents/draft.py` + `sequencer.py` — call `build_sender_block(state)` in their user-message builder
- `backend/app/agents/mocks.py` — `_mock_signoff(state)` reads sender for mock-mode parity

## Graceful degradation

`build_sender_block` returns `""` when all three fields are empty:
```python
def build_sender_block(state: AgentState) -> str:
    name = (state.get("sender_name") or "").strip()
    company = (state.get("sender_company") or "").strip()
    offer = (state.get("sender_offer") or "").strip()
    if not (name or company or offer):
        return ""
    # ... else render <sender_profile> block
```

Draft SYSTEM prompt has a conditional rule:
> If `<sender_profile>` is provided with a name, end with `— {sender_name}\n{sender_company}`. Otherwise end with `— Best,`.

Same pattern in `mocks.py`:
```python
def _mock_signoff(state):
    name = (state.get("sender_name") or "").strip()
    company = (state.get("sender_company") or "").strip()
    if not name: return "— Best,"
    if company: return f"— {name}\n{company}"
    return f"— {name}"
```

## Why localStorage (not a DB)

Single-user demo, no auth, no server. localStorage is the simplest persistent store. When auth + multi-user lands, swap `useStoredValue` to a server query hook — the prompt pipeline doesn't change.

## Related

- [./prompt-rules.md](./prompt-rules.md)
- [../frontend/storage-helpers.md](../frontend/storage-helpers.md)
- [../backend/prompting-helpers.md](../backend/prompting-helpers.md)
