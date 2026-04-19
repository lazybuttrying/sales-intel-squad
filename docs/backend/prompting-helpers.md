# `app/agents/prompting.py` — shared prompt helpers

Two functions, both originally duplicated in `draft.py` and `sequencer.py`. Extracted so edits land in one place.

## `build_sender_block(state)`

Renders a `<sender_profile>…</sender_profile>` block from sender fields in `AgentState`. Returns `""` if all three fields are empty.

```python
def build_sender_block(state: AgentState) -> str:
    name = (state.get("sender_name") or "").strip()
    company = (state.get("sender_company") or "").strip()
    offer = (state.get("sender_offer") or "").strip()
    if not (name or company or offer):
        return ""
    lines: list[str] = []
    if name: lines.append(f"Name: {name}")
    if company: lines.append(f"Company: {company}")
    if offer: lines.append(f"Offer: {offer}")
    joined = "\n".join(lines)
    return f"<sender_profile>\n{joined}\n</sender_profile>\n\n"
```

Used by:
- `draft_node` — prepended to the user message before the tone block and research context
- `sequencer_node` — prepended to the user message before the initial_email block

The trailing `\n\n` is intentional — ensures a blank line between this block and the next. No trailing when empty string.

See [../cold-email/sender-profile.md](../cold-email/sender-profile.md) for the end-to-end flow.

## `parse_json_lenient(text)`

LLMs sometimes wrap JSON output in ```json fences despite explicit "no code fences" instructions. This strips them before parsing and returns `{}` on unrecoverable failure.

```python
def parse_json_lenient(text: str) -> dict[str, Any]:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    stripped = (
        text.strip()
        .removeprefix("```json")
        .removeprefix("```")
        .removesuffix("```")
        .strip()
    )
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        return {}
```

Used by:
- `draft_node` — parses the `{subject, subject_alt, body}` response
- `sequencer_node` — parses the `{steps: [...]}` response

Callers check the returned dict for required keys and fall back to a generic error email if missing.

## Why a module, not a class

No state, no coupling. Two pure functions. A class would just add ceremony.

## Why not a one-shot lambda

Both functions are reused in two places and might be reused in a new node (e.g. a `summary_node` or a `followup_node`). Named functions are grep-able.

## Extension points

- Adding a new sender field: add to `state.py` (`AgentState`), `leads.py` (`LeadRequest` + `_initial_state`), and here in `build_sender_block`. Both consumer nodes pick it up automatically.
- Additional LLM output sanitization (stripping smart quotes, normalizing whitespace): extend `parse_json_lenient` or chain a `sanitize(text)` before it.

## Related

- [./agent-graph.md](./agent-graph.md)
- [../cold-email/sender-profile.md](../cold-email/sender-profile.md)
- [../architecture/backend-agents.md](../architecture/backend-agents.md)
