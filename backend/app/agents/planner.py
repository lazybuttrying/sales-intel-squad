import json

from app.agents.llm import chat
from app.agents.mocks import mock_planner
from app.agents.state import AgentState
from app.config import get_settings

SYSTEM = """You orchestrate a sales research squad.
Given the current state, decide which agent runs next.

Available actions:
- "enrich": gather company context (size, funding, product, recent news)
- "persona": gather person context (role, background, recent activity)
- "draft": write the outreach email (requires enrich + persona)
- "sequence": write 3-step follow-up (requires draft)
- "done": finish

Respond with strict JSON only:
{"action": "<one of above>", "reason": "<one sentence>"}"""


def _status_summary(state: AgentState) -> str:
    return (
        f"- company_context: {'yes' if state.get('company_context') else 'no'}\n"
        f"- persona_context: {'yes' if state.get('persona_context') else 'no'}\n"
        f"- draft_email: {'yes' if state.get('draft_email') else 'no'}\n"
        f"- sequence: {'yes' if state.get('sequence') else 'no'}\n"
    )


async def planner_node(state: AgentState) -> dict:
    if get_settings().mock_agents:
        return await mock_planner(state)

    user_msg = f"Lead URL: {state['url']}\nProgress:\n{_status_summary(state)}"

    text = await chat(system=SYSTEM, user=user_msg, tier="smart", max_tokens=300)

    try:
        decision = json.loads(text)
    except json.JSONDecodeError:
        # Some models wrap JSON in ```json blocks — strip and retry
        stripped = text.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        try:
            decision = json.loads(stripped)
        except json.JSONDecodeError:
            decision = {"action": "done", "reason": "parser-fallback"}

    action = decision.get("action", "done")
    return {
        "next_action": action,
        "done": action == "done",
        "loop_count": state.get("loop_count", 0) + 1,
        "steps": [{"agent": "planner", "decision": decision}],
    }
