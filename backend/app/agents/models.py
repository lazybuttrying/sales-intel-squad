from anthropic import AsyncAnthropic

from app.config import get_settings

SONNET = "claude-sonnet-4-6"
HAIKU = "claude-haiku-4-5-20251001"


def get_claude() -> AsyncAnthropic:
    return AsyncAnthropic(api_key=get_settings().anthropic_api_key)
