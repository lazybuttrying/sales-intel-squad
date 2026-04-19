import httpx

from app.config import get_settings

TAVILY_URL = "https://api.tavily.com/search"


class TavilyError(RuntimeError):
    pass


async def tavily_search(query: str, max_results: int = 5) -> list[dict]:
    settings = get_settings()
    if not settings.tavily_api_key:
        raise TavilyError(
            "TAVILY_API_KEY is not set. Get a free key at https://tavily.com "
            "and put it in .env, then restart the api container."
        )

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            TAVILY_URL,
            json={
                "api_key": settings.tavily_api_key,
                "query": query,
                "max_results": max_results,
                "search_depth": "basic",
            },
        )

    if resp.status_code == 401:
        raise TavilyError("Tavily rejected the key (401). Check TAVILY_API_KEY in .env.")
    if resp.status_code == 429:
        raise TavilyError("Tavily rate limit hit (429). Free tier: 1,000/mo.")
    if resp.status_code >= 400:
        raise TavilyError(f"Tavily error {resp.status_code}: {resp.text[:200]}")

    return resp.json().get("results", [])
