"""Per-user reply-rate analytics aggregated from Gmail send/open/reply logs."""

from __future__ import annotations

import json
import os
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, Request

from app.auth import AuthedUser, authenticate, require_authenticated
from app.config import get_settings

router = APIRouter(prefix="/analytics", tags=["analytics"])

DATA_DIR = Path(os.environ.get("ANALYTICS_DIR", "/data"))
SENT_FILE = DATA_DIR / "sent_emails.jsonl"
OPENS_FILE = DATA_DIR / "email_opens.jsonl"
REPLIES_FILE = DATA_DIR / "email_replies.jsonl"


def _read_jsonl(path: Path) -> list[dict]:
    if not path.exists():
        return []
    out = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                out.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return out


def _date_str(iso_ts: str | None) -> str | None:
    if not iso_ts:
        return None
    try:
        return iso_ts[:10]  # YYYY-MM-DD
    except Exception:
        return None


@router.get("/me")
async def me(
    request: Request,
    authed: AuthedUser = Depends(authenticate),
):
    user = require_authenticated(authed)
    user_id = user.user_id

    sent = [r for r in _read_jsonl(SENT_FILE) if r.get("user_id") == user_id]
    sent_by_tracking = {r["tracking_id"]: r for r in sent if r.get("tracking_id")}

    opens = [
        r for r in _read_jsonl(OPENS_FILE) if r.get("tracking_id") in sent_by_tracking
    ]
    replies = [r for r in _read_jsonl(REPLIES_FILE) if r.get("user_id") == user_id]

    sent_n = len(sent)
    # Distinct opens per tracking_id (someone re-opening doesn't double count).
    opened_ids = {o["tracking_id"] for o in opens}
    opened_n = len(opened_ids)
    # Distinct threads with any reply.
    replied_threads = {r["thread_id"] for r in replies if r.get("thread_id")}
    replied_n = len(replied_threads)

    # Daily series for the last 14 days.
    today = datetime.now(timezone.utc).date()
    days = [(today - timedelta(days=i)).isoformat() for i in range(13, -1, -1)]
    sent_per_day: dict[str, int] = defaultdict(int)
    open_per_day: dict[str, int] = defaultdict(int)
    reply_per_day: dict[str, int] = defaultdict(int)
    for r in sent:
        d = _date_str(r.get("ts"))
        if d:
            sent_per_day[d] += 1
    for o in opens:
        d = _date_str(o.get("ts"))
        if d:
            open_per_day[d] += 1
    for r in replies:
        d = _date_str(r.get("ts"))
        if d:
            reply_per_day[d] += 1

    series = [
        {
            "date": d,
            "sent": sent_per_day.get(d, 0),
            "opens": open_per_day.get(d, 0),
            "replies": reply_per_day.get(d, 0),
        }
        for d in days
    ]

    # Recent replies (last 5) — for a "your latest replies" widget.
    recent = sorted(replies, key=lambda r: r.get("ts", ""), reverse=True)[:5]
    recent_view = [
        {
            "thread_id": r.get("thread_id"),
            "from": r.get("from"),
            "lead_url": r.get("lead_url"),
            "ts": r.get("ts"),
        }
        for r in recent
    ]

    # Reply label breakdown (positive / question / negative / oof / neutral).
    label_counts: dict[str, int] = defaultdict(int)
    for r in replies:
        label_counts[r.get("label") or "neutral"] += 1

    return {
        "user_id": user_id,
        "totals": {
            "sent": sent_n,
            "opened": opened_n,
            "replied": replied_n,
            "open_rate": round(opened_n / sent_n, 4) if sent_n else 0.0,
            "reply_rate": round(replied_n / sent_n, 4) if sent_n else 0.0,
            "positive_replies": label_counts.get("positive", 0),
            "positive_rate": round(label_counts.get("positive", 0) / sent_n, 4) if sent_n else 0.0,
        },
        "label_counts": dict(label_counts),
        "series_14d": series,
        "recent_replies": recent_view,
    }


@router.get("/headline")
async def headline():
    """Public, aggregated reply-rate snapshot. Safe to show on the landing page.

    Returns {publish: false} if the sample is too small or the rate is below
    the configured floor — so we never accidentally surface a bad number.
    """
    settings = get_settings()
    sent_total = len(_read_jsonl(SENT_FILE))
    replies = _read_jsonl(REPLIES_FILE)
    replied_threads = {r["thread_id"] for r in replies if r.get("thread_id")}
    positive = sum(1 for r in replies if r.get("label") == "positive")
    opens = _read_jsonl(OPENS_FILE)
    opened_ids = {o["tracking_id"] for o in opens if o.get("tracking_id")}

    reply_rate = round(len(replied_threads) / sent_total, 4) if sent_total else 0.0
    open_rate = round(len(opened_ids) / sent_total, 4) if sent_total else 0.0
    positive_rate = round(positive / sent_total, 4) if sent_total else 0.0

    publish = (
        sent_total >= settings.public_min_sample
        and reply_rate >= settings.public_min_reply_rate
    )

    return {
        "publish": publish,
        "sample": sent_total,
        "open_rate": open_rate,
        "reply_rate": reply_rate,
        "positive_rate": positive_rate,
    }
