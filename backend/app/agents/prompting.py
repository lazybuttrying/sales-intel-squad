"""Shared helpers for agent prompt construction and LLM JSON parsing."""
import json
from typing import Any

from app.agents.state import AgentState


def build_sender_block(state: AgentState) -> str:
    """Render a <sender_profile>…</sender_profile> block, or empty string if no sender info."""
    name = (state.get("sender_name") or "").strip()
    company = (state.get("sender_company") or "").strip()
    offer = (state.get("sender_offer") or "").strip()
    if not (name or company or offer):
        return ""
    lines: list[str] = []
    if name:
        lines.append(f"Name: {name}")
    if company:
        lines.append(f"Company: {company}")
    if offer:
        lines.append(f"Offer: {offer}")
    joined = "\n".join(lines)
    return f"<sender_profile>\n{joined}\n</sender_profile>\n\n"


def parse_json_lenient(text: str) -> dict[str, Any]:
    """Parse a JSON object from an LLM response, tolerating ```json fences."""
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
