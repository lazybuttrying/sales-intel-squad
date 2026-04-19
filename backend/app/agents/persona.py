from app.agents.llm import chat
from app.agents.mocks import mock_persona
from app.agents.search import TavilyError, tavily_search
from app.agents.state import AgentState
from app.config import get_settings

SYSTEM = """You research a sales PROSPECT — the person we want to email.
The URL you receive is their public presence (LinkedIn profile, personal site, or company page).

TWO CASES:
1. PERSON URL (LinkedIn profile, /in/..., personal blog): describe THIS SPECIFIC PERSON — their role,
   tenure, background, recent posts/talks. Use facts from sources.
2. COMPANY URL (homepage, /about): no specific person. Output the LIKELY ICP persona —
   "We don't have a named contact. Likely target: Head of Engineering / VP Product / etc."
   Name the role, not a fake name.

Output 4-5 bullets. Start with "- ". Facts from sources only. Never invent names.

RULES:
- NEVER write "The target likely..." — be direct.
- NEVER invent a first name or last name.
- If sources are about OTHER people at this company, note that explicitly.
- No meta commentary. No "Please note" disclaimers."""

SYSTEM_NO_SEARCH = """You are a persona researcher with no web access.
Given only a URL, write 3-4 bullets identifying the LIKELY target role at that URL.
Never invent a specific person's name. Start with "- ". No disclaimers."""


async def persona_node(state: AgentState) -> dict:
    if get_settings().mock_agents:
        return await mock_persona(state)

    query = f"{state['url']} role background recent posts"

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
            user=f"Prospect URL: {state['url']}\n\nSearch results:\n{raw}",
            tier="fast",
            max_tokens=500,
        )
    else:
        summary = await chat(
            system=SYSTEM_NO_SEARCH,
            user=f"Prospect URL: {state['url']}",
            tier="fast",
            max_tokens=350,
        )

    return {
        "persona_context": summary,
        "steps": [
            {
                "agent": "persona",
                "query": query,
                "sources": len(results),
                "search_skipped": not search_ok,
            }
        ],
    }
