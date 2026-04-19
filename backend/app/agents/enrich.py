from app.agents.llm import chat
from app.agents.mocks import mock_enrich
from app.agents.search import TavilyError, tavily_search
from app.agents.state import AgentState
from app.config import get_settings

SYSTEM = """You are a sales research assistant. Summarize company context for cold outreach.

Output exactly 4-6 bullet points. Be concrete, specific, and numerical where possible.
Cover: what the company sells, stage/size/funding, 1-2 recent news items from the past 3 months,
and 1-2 plausible pain points connected to that news.

RULES:
- No meta commentary. No "Please note" or "Based on" disclaimers.
- No hedging. If sources are thin, use fewer bullets but keep what you have concrete.
- Pull direct quotes or numbers from sources when available.
- Start bullets with "- ", not "•"."""

SYSTEM_NO_SEARCH = """You are a sales research assistant with no web access.
Using only the URL, write 3-4 bullet points about what the company likely does
and their probable current priorities.
Start with "- ". Be honest if the company is unfamiliar. No disclaimers at the end."""


async def enrich_node(state: AgentState) -> dict:
    if get_settings().mock_agents:
        return await mock_enrich(state)

    query = f"{state['url']} company funding product news 2026"

    try:
        results = await tavily_search(query, max_results=6)
        raw = "\n\n".join(f"{r['title']}\n{r['content'][:500]}" for r in results)
        search_ok = True
    except TavilyError:
        results = []
        raw = ""
        search_ok = False

    if search_ok:
        summary = await chat(
            system=SYSTEM,
            user=f"Target company URL: {state['url']}\n\nSearch results:\n{raw}",
            tier="fast",
            max_tokens=500,
        )
    else:
        summary = await chat(
            system=SYSTEM_NO_SEARCH,
            user=f"Target company URL: {state['url']}",
            tier="fast",
            max_tokens=400,
        )

    return {
        "company_context": summary,
        "steps": [
            {
                "agent": "enrich",
                "query": query,
                "sources": len(results),
                "search_skipped": not search_ok,
            }
        ],
    }
