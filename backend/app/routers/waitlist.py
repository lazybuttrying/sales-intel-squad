"""Waitlist signup endpoint.

Stores entries in a JSONL file at /data/waitlist.jsonl. Cheap, no DB migration,
trivially exportable to CSV. Swap to Postgres once we have >1k entries.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field

router = APIRouter(prefix="/waitlist", tags=["waitlist"])

DATA_DIR = Path(os.environ.get("WAITLIST_DIR", "/data"))
DATA_FILE = DATA_DIR / "waitlist.jsonl"


class WaitlistSignup(BaseModel):
    email: EmailStr
    role: str | None = Field(default=None, max_length=80)
    source: str | None = Field(default=None, max_length=40)


def _ensure_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def _already_signed_up(email: str) -> bool:
    if not DATA_FILE.exists():
        return False
    target = email.lower()
    with DATA_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("email", "").lower() == target:
                return True
    return False


@router.post("")
async def signup(payload: WaitlistSignup, request: Request):
    _ensure_dir()

    if _already_signed_up(payload.email):
        return {"ok": True, "duplicate": True}

    entry = {
        "email": payload.email.lower(),
        "role": payload.role,
        "source": payload.source or "landing",
        "ip": request.client.host if request.client else None,
        "user_agent": request.headers.get("user-agent", "")[:200],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        with DATA_FILE.open("a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"storage: {exc}") from exc

    return {"ok": True, "duplicate": False}


@router.get("/count")
async def count():
    if not DATA_FILE.exists():
        return {"count": 0}
    n = 0
    with DATA_FILE.open("r", encoding="utf-8") as f:
        for _ in f:
            n += 1
    return {"count": n}
