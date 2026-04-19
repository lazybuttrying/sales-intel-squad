import httpx
from fastapi import APIRouter

from app.auth import jwks_health
from app.config import get_settings

router = APIRouter(tags=["health"])

TAVILY_URL = "https://api.tavily.com/search"


@router.get("/health")
async def health():
    settings = get_settings()
    return {
        "status": "ok",
        "app": settings.app_name,
        "environment": settings.environment,
        "mock_agents": settings.mock_agents,
        "llm_provider": settings.llm_provider,
        "keys_configured": {
            "anthropic": bool(settings.anthropic_api_key),
            "groq": bool(settings.groq_api_key),
            "openai": bool(settings.openai_api_key),
            "tavily": bool(settings.tavily_api_key),
            "clerk_issuer": bool(settings.clerk_issuer),
            "stripe": bool(settings.stripe_secret_key),
            "google_oauth": bool(settings.google_client_id and settings.google_client_secret),
        },
    }


@router.get("/health/clerk")
async def check_clerk():
    return await jwks_health()


@router.get("/health/tavily")
async def check_tavily():
    """Preflight check for the Tavily API key. Does a tiny real search."""
    settings = get_settings()
    if not settings.tavily_api_key:
        return {"ok": False, "reason": "TAVILY_API_KEY not set in .env"}

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                TAVILY_URL,
                json={
                    "api_key": settings.tavily_api_key,
                    "query": "preflight",
                    "max_results": 1,
                    "search_depth": "basic",
                },
            )
    except httpx.HTTPError as exc:
        return {"ok": False, "reason": f"network: {exc}"}

    if resp.status_code == 401:
        return {"ok": False, "reason": "401 Unauthorized — key is wrong or revoked"}
    if resp.status_code >= 400:
        return {
            "ok": False,
            "reason": f"{resp.status_code}: {resp.text[:200]}",
        }

    data = resp.json()
    return {
        "ok": True,
        "results": len(data.get("results", [])),
        "note": "Tavily key works. You can set MOCK_AGENTS=false to use real searches.",
    }
