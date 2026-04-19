"""Mock responses for offline/demo mode (no API keys required)."""
import asyncio

from app.agents.state import AgentState


async def mock_planner(state: AgentState) -> dict:
    await asyncio.sleep(0.4)
    if not state.get("company_context"):
        action, reason = "enrich", "No company signal yet — gather it first."
    elif not state.get("persona_context"):
        action, reason = "persona", "Company known, need the person."
    elif not state.get("draft_email"):
        action, reason = "draft", "Enough signal — write the email."
    elif not state.get("sequence"):
        action, reason = "sequence", "Add 3-step follow-up."
    else:
        action, reason = "done", "Outreach pack complete."

    return {
        "next_action": action,
        "done": action == "done",
        "loop_count": state.get("loop_count", 0) + 1,
        "steps": [
            {"agent": "planner", "decision": {"action": action, "reason": reason}}
        ],
    }


async def mock_enrich(state: AgentState) -> dict:
    await asyncio.sleep(1.1)
    summary = (
        "- Series B B2B SaaS, ~120 employees (Sequoia-led $40M in Q1 2026)\n"
        "- Launched agent-first developer platform in Feb; 5k daily active teams\n"
        "- Hiring Platform Engineers and Developer Advocates aggressively\n"
        "- Recent blog: scaling inference cost while supporting multi-tenant agents\n"
        "- Likely pain point: observability / guardrails for customer-facing agents"
    )
    return {
        "company_context": summary,
        "steps": [
            {
                "agent": "enrich",
                "query": f"{state['url']} funding product",
                "sources": 6,
                "mode": "mock",
            }
        ],
    }


async def mock_persona(state: AgentState) -> dict:
    await asyncio.sleep(1.0)
    summary = (
        "- Head of Platform Engineering, joined 14 months ago from Stripe\n"
        "- Background: distributed systems, previously shipped payments infra\n"
        "- Recent public posts on LangChain, LangGraph, agent evals\n"
        "- Quoted this month on 'the hard part is not the model, it's the glue'\n"
        "- Cares about: reliability, cost per inference, team velocity"
    )
    return {
        "persona_context": summary,
        "steps": [
            {
                "agent": "persona",
                "query": f"{state['url']} role activity",
                "sources": 5,
                "mode": "mock",
            }
        ],
    }


def _mock_signoff(state: AgentState) -> str:
    name = (state.get("sender_name") or "").strip()
    company = (state.get("sender_company") or "").strip()
    if not name:
        return "— Best,"
    if company:
        return f"— {name}\n{company}"
    return f"— {name}"


async def mock_draft(state: AgentState) -> dict:
    await asyncio.sleep(1.3)
    tone_count = len(state.get("tone_samples") or [])
    signoff = _mock_signoff(state)
    if tone_count:
        email = {
            "subject": "Your take on agent observability?",
            "subject_alt": "Quick thought on the glue problem",
            "body": (
                "Saw your post about glue being the hard part. Really hit home.\n\n"
                "You're probably hitting the exact wall most Series B platforms do — "
                "tracing breaks, logs explode, on-call gets rough. A few teams your "
                "size (5k+ agents) have swapped notes with us; there are patterns "
                "worth comparing.\n\n"
                "Want a quick example from a similar-stage team?\n\n"
                f"{signoff}"
            ),
        }
    else:
        email = {
            "subject": "Observability for your agent platform",
            "subject_alt": "How are you tracing those 5k agent teams?",
            "body": (
                "Noticed your post about 'the glue being the hard part' — resonated.\n\n"
                "As you scale past 5k agent teams, the failure modes compound fast: "
                "traces fragment, on-call nights pile up, root-cause takes hours. "
                "Most Series B platforms we've worked with hit this wall in the same quarter.\n\n"
                "We helped two similar-stage teams cut agent p99 latency 40% with a "
                "tracing layer built for multi-step LLM workflows.\n\n"
                "Want me to send the 2-page breakdown?\n\n"
                f"{signoff}"
            ),
        }
    return {
        "draft_email": email,
        "steps": [
            {
                "agent": "draft",
                "subject": email["subject"],
                "subject_alt": email["subject_alt"],
                "tone_applied": tone_count,
                "mode": "mock",
            }
        ],
    }


async def mock_sequencer(state: AgentState) -> dict:
    await asyncio.sleep(1.2)
    # Local import to avoid circular (sequencer.py imports mocks.py).
    from app.agents.countries import detect_country
    from app.agents.sequencer import FOLLOWUP_DAYS

    explicit = (state.get("recipient_country") or "").strip().upper()
    country = explicit if explicit in FOLLOWUP_DAYS else detect_country(
        recipient_email=state.get("recipient_email"),
        recipient_location=state.get("recipient_location"),
        recipient_company_url=state.get("url"),
        default="US",
    )
    cadence = FOLLOWUP_DAYS[country]

    signoff = _mock_signoff(state)
    templates = [
        {
            "subject": "Quick resource on agent tracing",
            "body": (
                "Sharing this without agenda — a short case study on how a "
                "similar Series B platform cut p99 agent latency 40% after adding "
                "structured tracing. Might be useful as you scale.\n\n"
                "Link: https://example.com/case-agent-tracing\n\n"
                f"{signoff}"
            ),
        },
        {
            "subject": "Async alternative to the call",
            "body": (
                "No call needed — if it's easier, I can send over a 2-page "
                "technical brief on the patterns we've seen work. Just reply "
                "with a 'yes' and it's in your inbox.\n\n"
                f"{signoff}"
            ),
        },
        {
            "subject": "Closing the loop",
            "body": (
                "Won't keep pinging — assuming timing isn't right. Door's open "
                "if observability for your agent platform ever becomes urgent. "
                "Best of luck with the Q2 push.\n\n"
                f"{signoff}"
            ),
        },
    ]
    sequence = [{"day": day, **tpl} for day, tpl in zip(cadence, templates)]
    return {
        "sequence": sequence,
        "steps": [{
            "agent": "sequencer",
            "step_count": len(sequence),
            "country": country,
            "cadence": cadence,
            "mode": "mock",
        }],
    }
