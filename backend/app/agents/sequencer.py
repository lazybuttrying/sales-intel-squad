from app.agents.countries import detect_country
from app.agents.llm import chat
from app.agents.mocks import mock_sequencer
from app.agents.prompting import build_sender_block, parse_json_lenient
from app.agents.state import AgentState
from app.config import get_settings

# Follow-up cadence (days after initial send) per recipient country.
# Longer cycles for countries with slow decision-making (JP, DE, CN).
# Source: docs/cold-email/country-variations.md §7 + industry-variations.md.
FOLLOWUP_DAYS: dict[str, list[int]] = {
    "KR": [3, 7, 14],
    "US": [3, 7, 14],
    "JP": [5, 12, 21],
    "CN": [4, 10, 18],
    "DE": [5, 12, 21],
    "UK": [3, 7, 14],
    "SG": [3, 7, 14],
}

SEND_WINDOWS: dict[str, dict[str, object]] = {
    "KR": {"days": ["Tue", "Wed", "Thu"], "hours_local": "09:30-11:00"},
    "US": {"days": ["Tue", "Wed", "Thu"], "hours_local": "10:00-11:00"},
    "JP": {"days": ["Tue", "Wed", "Thu"], "hours_local": "10:00-11:30"},
    "CN": {"days": ["Tue", "Wed", "Thu"], "hours_local": "09:30-11:00, 14:00-16:00"},
    "DE": {"days": ["Tue", "Wed"],        "hours_local": "09:00-10:30"},
    "UK": {"days": ["Tue", "Wed", "Thu"], "hours_local": "10:00-11:00"},
    "SG": {"days": ["Tue", "Wed", "Thu"], "hours_local": "09:30-11:00"},
}


def _resolve_country(state: AgentState) -> str:
    explicit = (state.get("recipient_country") or "").strip().upper()
    if explicit in FOLLOWUP_DAYS:
        return explicit
    return detect_country(
        recipient_email=state.get("recipient_email"),
        recipient_location=state.get("recipient_location"),
        recipient_company_url=state.get("url"),
        default="US",
    )

SYSTEM = """Write a 3-step cold email follow-up sequence. Respond with JSON only.

Each follow-up body: 60-100 words. Count them. Short is worse than long here.
Subject lines: 5-7 words, Sentence case (capitalize ONLY the first word; keep the rest
lowercase unless it's a proper noun), no punctuation at the end (except Day 7 question ends with "?").

SIGN-OFF for every follow-up:
- If <sender_profile> is provided with a name, end with:
    "— {sender_name}\\n{sender_company}"  (company line only if sender_company is non-empty)
- Otherwise end with "— Best,".
- Never invent a sender name or company.

Day 3 — VALUE ADD:
  Share a specific insight, data point, case detail, or thought tied to their situation.
  Do NOT ask for a call. Pure value, no pressure.

Day 7 — DIFFERENT CTA:
  Drop the call ask. Swap it for an async alternative: a 2-page PDF, 5-min Loom,
  a short written brief, or a tool to try. Lower the commitment.

Day 14 — GRACEFUL CLOSE:
  Acknowledge timing may be off. No guilt. Leave the door open honestly.
  End with something like "I'll stop reaching out unless you say otherwise."

EXAMPLE GOOD OUTPUT:
{
  "steps": [
    {
      "day": 3,
      "subject": "One pattern we keep seeing",
      "body": "Hi there,\\n\\nQuick follow-up: we analyzed 40+ agent platforms scaling past 5k daily teams. The common failure mode is tracing fragmentation — not model quality, not infra cost. Teams that invested in structured traces early cut their mean-time-to-diagnose by 60%.\\n\\nThought you might find that datapoint useful as you scale Claude deployments. Happy to send the full breakdown if it's relevant.\\n\\n— Best,"
    },
    {
      "day": 7,
      "subject": "Brief instead of a call?",
      "body": "Hi there,\\n\\nSkipping the call — I put together a 2-page brief covering the three scaling patterns we see most often on agent platforms at your stage. Reply \\"yes\\" and I'll send it over. No meeting required, read it when you have 5 minutes.\\n\\nIf it's not useful, just ignore it — no pressure either way.\\n\\n— Best,"
    },
    {
      "day": 14,
      "subject": "Closing the loop",
      "body": "Hi there,\\n\\nI'll stop the follow-ups — your plate is clearly full right now and that's fine. If observability on your agent stack ever becomes urgent, my door's open.\\n\\nBest of luck with Q2, and congrats again on the Series G.\\n\\n— Best,"
    }
  ]
}

OUTPUT: JSON only. No code fences. No commentary outside the JSON."""


async def sequencer_node(state: AgentState) -> dict:
    if get_settings().mock_agents:
        return await mock_sequencer(state)

    country = _resolve_country(state)
    cadence = FOLLOWUP_DAYS.get(country, FOLLOWUP_DAYS["US"])
    window = SEND_WINDOWS.get(country, SEND_WINDOWS["US"])
    cadence_block = (
        f"<cadence>\n"
        f"recipient_country: {country}\n"
        f"followup_days: {cadence}  (use these exact integers for `day` in each step)\n"
        f"send_window_local: {window['hours_local']} on {window['days']}\n"
        f"</cadence>\n\n"
    )

    draft = state.get("draft_email") or {}
    user_msg = (
        f"{build_sender_block(state)}"
        f"{cadence_block}"
        f"<initial_email>\n"
        f"Subject: {draft.get('subject', '')}\n\n{draft.get('body', '')}\n"
        f"</initial_email>\n\n"
        f"<company>\n{state.get('company_context', '')[:500]}\n</company>\n\n"
        f"<persona>\n{state.get('persona_context', '')[:500]}\n</persona>\n\n"
        f"Write the 3-step follow-up. Day numbers MUST be {cadence}. JSON only."
    )

    text = await chat(system=SYSTEM, user=user_msg, tier="smart", max_tokens=1500)

    parsed = parse_json_lenient(text)
    sequence = parsed.get("steps", [])

    # Enforce country cadence deterministically — LLMs occasionally ignore the days.
    for step, day in zip(sequence, cadence):
        if isinstance(step, dict):
            step["day"] = day

    return {
        "sequence": sequence,
        "steps": [{
            "agent": "sequencer",
            "step_count": len(sequence),
            "country": country,
            "cadence": cadence,
        }],
    }
