import json
from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, HttpUrl

from app.agents.graph import build_graph
from app.usage import Identity, enforce_lead_quota, record_usage

router = APIRouter(prefix="/leads", tags=["leads"])

_graph = build_graph()

STATE_FIELDS = [
    "company_context",
    "persona_context",
    "draft_email",
    "sequence",
    "steps",
    "done",
]


class LeadRequest(BaseModel):
    url: HttpUrl
    tone_samples: list[str] = []
    sender_name: str = ""
    sender_company: str = ""
    sender_offer: str = ""
    template_id: str = ""


class LeadResponse(BaseModel):
    url: str
    company_context: str | None = None
    persona_context: str | None = None
    draft_email: dict | None = None
    sequence: list[dict] | None = None
    steps: list[dict]
    loops: int


def _initial_state(payload: LeadRequest) -> dict[str, Any]:
    return {
        "url": str(payload.url),
        "tone_samples": [s for s in (payload.tone_samples or []) if s.strip()],
        "sender_name": payload.sender_name.strip(),
        "sender_company": payload.sender_company.strip(),
        "sender_offer": payload.sender_offer.strip(),
        "template_id": payload.template_id.strip(),
        "next_action": "",
        "company_context": "",
        "persona_context": "",
        "steps": [],
        "done": False,
        "loop_count": 0,
    }


@router.post("", response_model=LeadResponse)
async def create_lead(
    payload: LeadRequest,
    identity: Identity = Depends(enforce_lead_quota),
) -> LeadResponse:
    final = await _graph.ainvoke(_initial_state(payload))
    record_usage(identity)
    return LeadResponse(
        url=str(payload.url),
        company_context=final.get("company_context"),
        persona_context=final.get("persona_context"),
        draft_email=final.get("draft_email"),
        sequence=final.get("sequence"),
        steps=final.get("steps", []),
        loops=final.get("loop_count", 0),
    )


@router.post("/stream")
async def stream_lead(
    payload: LeadRequest,
    identity: Identity = Depends(enforce_lead_quota),
) -> StreamingResponse:
    async def generator():
        succeeded = False
        try:
            async for event in _graph.astream(_initial_state(payload)):
                for node_name, node_state in event.items():
                    patch = {k: node_state[k] for k in STATE_FIELDS if k in node_state}
                    payload_dict = {"node": node_name, **patch}
                    yield f"data: {json.dumps(payload_dict)}\n\n"
            succeeded = True
            yield "data: {\"node\": \"__end__\"}\n\n"
        except Exception as exc:
            err = {"node": "error", "message": f"{type(exc).__name__}: {exc}"}
            yield f"data: {json.dumps(err)}\n\n"
        finally:
            if succeeded:
                record_usage(identity)

    return StreamingResponse(
        generator(),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )
