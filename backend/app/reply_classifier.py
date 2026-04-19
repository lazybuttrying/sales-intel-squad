"""Classify a cold-email reply with Claude Haiku.

Labels (mutually exclusive):
  positive    — interested / wants to talk / asks for time slots
  question    — neutral question or "tell me more" without commitment
  negative    — not interested / unsubscribe / wrong person / hostile
  oof         — out-of-office, auto-reply, vacation responder
  neutral     — anything else (acks, "thanks", short non-committal)

Returns a dict {label, confidence, reason}. Falls back to {"label":"neutral"}
when the API key is missing or the call fails — we never want classification
to break the polling pipeline.
"""

from __future__ import annotations

import json
import logging
from typing import Literal

from app.agents.models import HAIKU, get_claude
from app.config import get_settings

Label = Literal["positive", "question", "negative", "oof", "neutral"]
VALID_LABELS = {"positive", "question", "negative", "oof", "neutral"}

_logger = logging.getLogger(__name__)

SYSTEM = """You label cold-email replies for a B2B sales tool.
Output JSON only: {"label": "<one-of>", "confidence": <0.0-1.0>, "reason": "<short>"}.
Labels:
  positive  — interested, wants a meeting, suggests time, requests info to evaluate buying
  question  — asks a question without commitment ("what does this cost?", "tell me more")
  negative  — not interested, unsubscribe, wrong person, complains
  oof       — out-of-office / vacation / auto-responder
  neutral   — short ack, off-topic, unclear

Be strict: do not label "positive" unless there is clear buying intent or
explicit interest. "Thanks" alone is neutral, not positive.
"""


async def classify_reply(body_text: str) -> dict:
    settings = get_settings()
    if not settings.anthropic_api_key or not body_text.strip():
        return {"label": "neutral", "confidence": 0.0, "reason": "no key or empty body"}

    snippet = body_text.strip()[:1500]  # cheap, avoid huge bodies
    client = get_claude()
    try:
        resp = await client.messages.create(
            model=HAIKU,
            max_tokens=200,
            system=SYSTEM,
            messages=[{"role": "user", "content": f"Reply body:\n\n{snippet}"}],
        )
    except Exception as exc:  # noqa: BLE001
        _logger.warning("reply_classifier failed: %s", exc)
        return {"label": "neutral", "confidence": 0.0, "reason": f"error: {exc}"}

    raw = "".join(getattr(b, "text", "") for b in resp.content).strip()
    raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        return {"label": "neutral", "confidence": 0.0, "reason": "non-json response"}

    label = parsed.get("label", "neutral")
    if label not in VALID_LABELS:
        label = "neutral"

    return {
        "label": label,
        "confidence": float(parsed.get("confidence", 0.0) or 0.0),
        "reason": str(parsed.get("reason", ""))[:200],
    }
