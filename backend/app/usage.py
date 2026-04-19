"""Per-user monthly usage tracking and quota enforcement.

Storage: JSONL files under /data — cheap, durable enough for MVP.
Swap for Postgres when we hit ~1k active users.

Identity model (MVP, honest):
  - Frontend (Clerk-authenticated) sends X-User-Id and X-User-Email headers.
  - We trust those headers because the only path to set them is our own UI.
  - Anonymous calls fall back to an IP+UA hash → bucketed under "anon:<hash>".
  - Before charging customers heavily we should switch to Clerk JWT verification.

Plan resolution:
  - Walk /data/subscriptions.jsonl (newest first) and find the most recent event
    with status in {active, trialing} for this customer email. That plan wins.
  - Otherwise: free.
"""

from __future__ import annotations

import hashlib
import json
import os
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from typing import Literal

from fastapi import Depends, HTTPException, Request, status

from app.auth import AuthedUser, authenticate

Plan = Literal["free", "solo", "team"]

PLAN_LIMITS: dict[Plan, int] = {
    "free": 10,
    "solo": 200,
    "team": 1000,
}

DATA_DIR = Path(os.environ.get("USAGE_DIR", "/data"))
USAGE_FILE = DATA_DIR / "usage.jsonl"
SUBS_FILE = DATA_DIR / "subscriptions.jsonl"

_write_lock = Lock()


@dataclass
class Identity:
    user_id: str  # canonical key — clerk user id, or "anon:<hash>"
    email: str | None
    is_anonymous: bool


@dataclass
class UsageSnapshot:
    plan: Plan
    used: int
    limit: int
    period_yyyymm: str

    @property
    def remaining(self) -> int:
        return max(0, self.limit - self.used)


def _ensure_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def _current_period() -> str:
    now = datetime.now(timezone.utc)
    return f"{now.year:04d}{now.month:02d}"


def identity_from_authed(request: Request, authed: AuthedUser) -> Identity:
    if not authed.is_anonymous and authed.user_id:
        return Identity(user_id=authed.user_id, email=authed.email, is_anonymous=False)

    ip = request.client.host if request.client else "unknown"
    ua = request.headers.get("user-agent", "")
    digest = hashlib.sha256(f"{ip}|{ua}".encode("utf-8")).hexdigest()[:16]
    return Identity(user_id=f"anon:{digest}", email=None, is_anonymous=True)


def resolve_plan(identity: Identity) -> Plan:
    """Most-recent subscription event for this email decides the plan."""
    if identity.is_anonymous or not identity.email or not SUBS_FILE.exists():
        return "free"

    target = identity.email.lower()
    chosen: Plan | None = None
    chosen_at = ""

    with SUBS_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            email = (row.get("customer_email") or "").lower()
            if email != target:
                continue
            status_field = row.get("status") or ""
            if status_field not in {"active", "trialing", "complete"}:
                continue
            plan = row.get("plan_metadata")
            if plan not in PLAN_LIMITS:
                continue
            received = row.get("received_at", "")
            if received >= chosen_at:
                chosen = plan  # type: ignore[assignment]
                chosen_at = received

    return chosen or "free"


def get_usage(identity: Identity) -> UsageSnapshot:
    plan = resolve_plan(identity)
    period = _current_period()
    used = _count_in_period(identity.user_id, period)
    return UsageSnapshot(plan=plan, used=used, limit=PLAN_LIMITS[plan], period_yyyymm=period)


def _count_in_period(user_id: str, period: str) -> int:
    if not USAGE_FILE.exists():
        return 0
    n = 0
    with USAGE_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("user_id") == user_id and row.get("period") == period:
                n += 1
    return n


def record_usage(identity: Identity, *, kind: str = "lead") -> None:
    _ensure_dir()
    entry = {
        "user_id": identity.user_id,
        "email": identity.email,
        "kind": kind,
        "period": _current_period(),
        "ts": datetime.now(timezone.utc).isoformat(),
    }
    with _write_lock:
        with USAGE_FILE.open("a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def enforce_lead_quota(
    request: Request,
    authed: AuthedUser = Depends(authenticate),
) -> Identity:
    """FastAPI dependency. Raises 429 if the caller is over their monthly quota.

    Returns the resolved Identity so the route can record usage *after* a
    successful run (we don't want to bill against failed generations).
    """
    identity = identity_from_authed(request, authed)
    snap = get_usage(identity)
    if snap.used >= snap.limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "error": "quota_exceeded",
                "plan": snap.plan,
                "used": snap.used,
                "limit": snap.limit,
                "period": snap.period_yyyymm,
                "upgrade_url": "/pricing",
                "message": (
                    f"You've used all {snap.limit} lead generations on the "
                    f"{snap.plan} plan this month. Upgrade at /pricing."
                ),
            },
        )
    return identity
