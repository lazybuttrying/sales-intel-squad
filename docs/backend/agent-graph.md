# `app/agents/graph.py` — LangGraph wiring

## Graph build

```python
# graph.py
from langgraph.graph import StateGraph, START, END
from app.agents.state import AgentState
from app.agents.planner import planner_node, route_from_planner
from app.agents.enrich import enrich_node
from app.agents.persona import persona_node
from app.agents.draft import draft_node
from app.agents.sequencer import sequencer_node

def build_graph():
    g = StateGraph(AgentState)
    g.add_node("planner", planner_node)
    g.add_node("enrich", enrich_node)
    g.add_node("persona", persona_node)
    g.add_node("draft", draft_node)
    g.add_node("sequencer", sequencer_node)

    g.add_edge(START, "planner")
    g.add_conditional_edges("planner", route_from_planner, {
        "enrich": "enrich",
        "persona": "persona",
        "draft": "draft",
        "sequence": "sequencer",
        "done": END,
    })
    # Every worker returns to planner for re-planning.
    g.add_edge("enrich", "planner")
    g.add_edge("persona", "planner")
    g.add_edge("draft", "planner")
    g.add_edge("sequencer", "planner")

    return g.compile()
```

Planner is the loop center. Planner sets `next_action` on the state; `route_from_planner` reads it and returns the edge key.

## State accumulation

`steps` in `AgentState` is annotated:

```python
steps: Annotated[list[dict], add]
```

`add` is the `operator.add` reducer. LangGraph merges every node's `steps` list into the state by concatenation. So each node can return `{"steps": [{"agent": ..., ...}]}` without worrying about preserving history — LangGraph appends.

Other fields overwrite by default; there's no custom reducer for `draft_email`, `sequence`, `company_context`, `persona_context`.

## Mock vs. live

Each worker node checks `get_settings().mock_agents`:

```python
async def draft_node(state):
    if get_settings().mock_agents:
        return await mock_draft(state)
    # ... real LLM path
```

`mocks.py` returns hardcoded responses with the same shape. Useful for:
- First deploy before API keys exist (verify the pipeline wires up).
- Local smoke tests without burning tokens.
- The "Run client-side demo" button path (partly overlaps — the demo button uses a purely client-side script in `frontend/lib/demo.ts`, not this mock path).

Toggle: `MOCK_AGENTS=true` env var on Railway. See [../deploy/env-vars.md](../deploy/env-vars.md).

## LLM selection

`agents/llm.py` reads `LLM_PROVIDER` from settings and returns a provider-appropriate client. Currently:
- `groq` — via `openai` SDK pointed at Groq's endpoint
- `anthropic` — via `anthropic` SDK
- `openai` — via `openai` SDK

Each agent calls `chat(system=..., user=..., tier="smart", max_tokens=...)`. The `tier` hint could route Haiku-vs-Sonnet in an Anthropic setup; in Groq mode it's ignored.

## Error propagation

If any node raises, the outer stream generator in `leads.py` catches it and emits:

```
data: {"node": "error", "message": "ExceptionType: ..."}
```

Frontend's `applyEvent` sees `node: "error"`, stops the loop, sets an error banner. See [../architecture/streaming.md](../architecture/streaming.md).

## Related

- [./prompting-helpers.md](./prompting-helpers.md)
- [../architecture/backend-agents.md](../architecture/backend-agents.md)
- [../architecture/streaming.md](../architecture/streaming.md)
