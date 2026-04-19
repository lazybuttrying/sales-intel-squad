"""Unified chat interface across Anthropic / Groq / OpenAI."""
from anthropic import AsyncAnthropic
from openai import AsyncOpenAI

from app.config import get_settings

# Anthropic models
ANTHROPIC_SONNET = "claude-sonnet-4-6"
ANTHROPIC_HAIKU = "claude-haiku-4-5-20251001"

# Groq models (Llama 3.3 70B is free + fast)
GROQ_SMART = "llama-3.3-70b-versatile"
GROQ_FAST = "llama-3.1-8b-instant"

# OpenAI models (for completeness)
OPENAI_SMART = "gpt-4o-mini"
OPENAI_FAST = "gpt-4o-mini"


def _model_for(tier: str) -> str:
    """Map a logical tier (smart / fast) to the concrete model id for the active provider."""
    settings = get_settings()
    if settings.llm_provider == "anthropic":
        return ANTHROPIC_SONNET if tier == "smart" else ANTHROPIC_HAIKU
    if settings.llm_provider == "groq":
        return GROQ_SMART if tier == "smart" else GROQ_FAST
    if settings.llm_provider == "openai":
        return OPENAI_SMART if tier == "smart" else OPENAI_FAST
    raise RuntimeError(f"Unknown LLM_PROVIDER: {settings.llm_provider}")


async def chat(
    *,
    system: str,
    user: str,
    tier: str = "smart",
    max_tokens: int = 600,
) -> str:
    """Send a single-turn chat request to the active provider, return plain text."""
    settings = get_settings()
    model = _model_for(tier)

    if settings.llm_provider == "anthropic":
        client = AsyncAnthropic(api_key=settings.anthropic_api_key)
        msg = await client.messages.create(
            model=model,
            max_tokens=max_tokens,
            system=system,
            messages=[{"role": "user", "content": user}],
        )
        return msg.content[0].text.strip()

    if settings.llm_provider == "groq":
        client = AsyncOpenAI(
            api_key=settings.groq_api_key,
            base_url="https://api.groq.com/openai/v1",
        )
    elif settings.llm_provider == "openai":
        client = AsyncOpenAI(api_key=settings.openai_api_key)
    else:
        raise RuntimeError(f"Unknown LLM_PROVIDER: {settings.llm_provider}")

    resp = await client.chat.completions.create(
        model=model,
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return (resp.choices[0].message.content or "").strip()
