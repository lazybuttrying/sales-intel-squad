# Backend — agent graph

LangGraph state machine in `backend/app/agents/graph.py`. State schema in `state.py`.

## Nodes

| Node | File | Role | Emits |
|---|---|---|---|
| planner | `planner.py` | Decides which worker runs next based on current state. Emits `next_action ∈ {enrich, persona, draft, sequence, done}`. | `steps: [{agent: "planner", decision: {action, reason}}]` |
| enrich | `enrich.py` | Gathers company facts via Tavily web search. | `company_context: str`, `steps: [{agent: "enrich", sources: N}]` |
| persona | `persona.py` | Reads the person's public activity. | `persona_context: str`, `steps: [{agent: "persona", sources: N}]` |
| draft | `draft.py` | Writes the first cold email following the 4-paragraph structure. | `draft_email: {subject, subject_alt, body}`, `steps: [{agent: "draft", subject, tone_applied: N}]` |
| sequencer | `sequencer.py` | Plans Day 3 / Day 7 / Day 14 follow-ups. | `sequence: [{day, subject, body}]`, `steps: [{agent: "sequencer", step_count: 3}]` |

## State schema (`state.py`)

```python
class AgentState(TypedDict, total=False):
    url: str
    tone_samples: list[str]
    sender_name: str      # added this session
    sender_company: str   # added this session
    sender_offer: str     # added this session
    next_action: str
    company_context: str
    persona_context: str
    draft_email: EmailDraft
    sequence: list[SequenceStep]
    steps: Annotated[list[dict], add]  # accumulator — `add` merges lists
    done: bool
    loop_count: int
```

`steps` uses `Annotated[..., add]` so every node's steps append instead of overwrite.

## Topology

```
START → planner ─┬→ enrich ─→ planner
                 ├→ persona ─→ planner
                 ├→ draft ─→ planner
                 └→ sequencer ─→ planner
planner ─→ END  (when next_action == "done")
```

Planner is the loop center. After each worker completes it re-plans with the updated context. `loop_count` caps iterations.

## Mock mode

When `MOCK_AGENTS=true`, each node returns hardcoded output from `mocks.py`. This lets the system run without API keys (useful for first-deploy smoke tests). Mock draft/sequencer are sender-aware and produce the same signature format as the live agents.

## Shared prompt helpers

Both `draft.py` and `sequencer.py` import from `backend/app/agents/prompting.py`:

- `build_sender_block(state)` — renders `<sender_profile>…</sender_profile>` from `sender_name/company/offer` in state
- `parse_json_lenient(text)` — strips ```json fences and returns `{}` on parse failure

Details: [../backend/prompting-helpers.md](../backend/prompting-helpers.md)

## Wire contract with frontend

Every node's output is streamed as a `data: {...}\n\n` SSE event. Event shape in `backend/app/routers/leads.py:STATE_FIELDS`:

```python
STATE_FIELDS = [
    "company_context", "persona_context",
    "draft_email", "sequence", "steps", "done",
]
```

Frontend `lib/stream.ts` types this as `AgentEvent`. See [./streaming.md](./streaming.md).

## Related

- [../cold-email/prompt-rules.md](../cold-email/prompt-rules.md) — what the draft/sequencer SYSTEM prompts enforce
- [../backend/prompting-helpers.md](../backend/prompting-helpers.md)
- [./streaming.md](./streaming.md)
