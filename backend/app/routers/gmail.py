"""Gmail OAuth + send + open-tracking.

Per-user OAuth (per Clerk user_id):
  GET  /gmail/oauth/start          → redirects to Google consent
  GET  /gmail/oauth/callback       → stores refresh_token, redirects to app
  GET  /gmail/status               → "is current user connected?"
  POST /gmail/send                 → sends an email from the user's Gmail
                                     and embeds a tracking pixel

Open tracking:
  GET  /track/open/{tracking_id}.gif → returns 1x1 GIF, logs the open

Storage (JSONL under /data):
  gmail_tokens.jsonl       one row per (user_id, refresh_token, scopes)
  sent_emails.jsonl        one row per send
  email_opens.jsonl        one row per pixel hit

For real production, swap to Postgres and encrypt refresh_tokens at rest.
"""

from __future__ import annotations

import base64
import json
import os
import secrets
from datetime import datetime, timezone
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import RedirectResponse, Response
from pydantic import BaseModel, EmailStr, Field

from app.auth import AuthedUser, authenticate
from app.config import get_settings
from app.crypto import decrypt, encrypt
from app.reply_classifier import classify_reply

# Single-user identifier used when Clerk is not configured. Lets the demo
# work locally without an auth provider — every request falls into the same
# Gmail connection. Production with Clerk gets per-user separation.
LOCAL_USER_ID = "local-user"


def _resolve_gmail_user(authed: AuthedUser) -> AuthedUser:
    """Resolve the user for Gmail flows. Falls back to LOCAL_USER_ID when
    no Clerk identity is present (demo mode)."""
    if not authed.is_anonymous and authed.user_id:
        return authed
    return AuthedUser(user_id=LOCAL_USER_ID, email=None, is_anonymous=False)

router = APIRouter(tags=["gmail"])

DATA_DIR = Path(os.environ.get("GMAIL_DIR", "/data"))
TOKENS_FILE = DATA_DIR / "gmail_tokens.jsonl"
SENT_FILE = DATA_DIR / "sent_emails.jsonl"
OPENS_FILE = DATA_DIR / "email_opens.jsonl"
REPLIES_FILE = DATA_DIR / "email_replies.jsonl"

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GMAIL_SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
GMAIL_THREAD_URL = "https://gmail.googleapis.com/gmail/v1/users/me/threads"
GMAIL_MESSAGE_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"

GMAIL_SCOPES = "https://www.googleapis.com/auth/gmail.send"

# 1x1 transparent GIF
PIXEL = base64.b64decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")


def _ensure_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def _append(path: Path, row: dict[str, Any]) -> None:
    _ensure_dir()
    with path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def _load_token(user_id: str) -> dict[str, Any] | None:
    """Returns the most recent token row for user_id with refresh_token decrypted."""
    if not TOKENS_FILE.exists():
        return None
    latest: dict[str, Any] | None = None
    with TOKENS_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("user_id") == user_id:
                latest = row
    if latest and "refresh_token" in latest:
        latest = {**latest, "refresh_token": decrypt(latest["refresh_token"])}
    return latest


def _iter_connected_users() -> list[dict[str, Any]]:
    """Latest decrypted token row per user_id."""
    if not TOKENS_FILE.exists():
        return []
    latest_by_user: dict[str, dict[str, Any]] = {}
    with TOKENS_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            uid = row.get("user_id")
            if uid:
                latest_by_user[uid] = row
    out = []
    for row in latest_by_user.values():
        if "refresh_token" in row:
            row = {**row, "refresh_token": decrypt(row["refresh_token"])}
        out.append(row)
    return out


# ---------- OAuth ---------- #


@router.get("/gmail/oauth/start")
async def oauth_start(
    request: Request,
    authed: AuthedUser = Depends(authenticate),
):
    user = _resolve_gmail_user(authed)
    settings = get_settings()
    if not settings.google_client_id:
        raise HTTPException(503, "Google OAuth not configured")

    # state = signed-ish handle that lets the callback know which user this is.
    # JSONL stores recent states briefly; in prod use signed JWT or Redis TTL.
    state_token = secrets.token_urlsafe(24)
    _append(
        DATA_DIR / "oauth_states.jsonl",
        {
            "state": state_token,
            "user_id": user.user_id,
            "email": user.email,
            "ts": datetime.now(timezone.utc).isoformat(),
        },
    )

    params = {
        "client_id": settings.google_client_id,
        "redirect_uri": settings.google_redirect_uri,
        "response_type": "code",
        "access_type": "offline",
        "prompt": "consent",
        "scope": GMAIL_SCOPES,
        "state": state_token,
        "include_granted_scopes": "true",
    }
    return RedirectResponse(f"{GOOGLE_AUTH_URL}?{urlencode(params)}")


def _consume_state(state: str) -> dict[str, Any] | None:
    states_file = DATA_DIR / "oauth_states.jsonl"
    if not states_file.exists():
        return None
    keep: list[dict[str, Any]] = []
    found: dict[str, Any] | None = None
    with states_file.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("state") == state and not found:
                found = row
            else:
                keep.append(row)
    with states_file.open("w", encoding="utf-8") as f:
        for row in keep:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    return found


@router.get("/gmail/oauth/callback")
async def oauth_callback(
    code: str = Query(...),
    state: str = Query(...),
):
    settings = get_settings()
    state_row = _consume_state(state)
    if not state_row:
        raise HTTPException(400, "Unknown or expired OAuth state")

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": settings.google_redirect_uri,
                "grant_type": "authorization_code",
            },
        )
    if resp.status_code != 200:
        raise HTTPException(502, f"Google token exchange failed: {resp.text[:200]}")
    token = resp.json()

    refresh_token = token.get("refresh_token")
    if not refresh_token:
        raise HTTPException(
            400,
            "Google did not return a refresh_token. Revoke at "
            "https://myaccount.google.com/permissions and try again.",
        )

    _append(
        TOKENS_FILE,
        {
            "user_id": state_row["user_id"],
            "email": state_row.get("email"),
            "refresh_token": encrypt(refresh_token),
            "scope": token.get("scope", ""),
            "ts": datetime.now(timezone.utc).isoformat(),
        },
    )
    return RedirectResponse(f"{settings.public_app_base}/?gmail=connected")


@router.get("/gmail/status")
async def status_(
    authed: AuthedUser = Depends(authenticate),
):
    settings = get_settings()
    if not settings.google_client_id:
        return {"connected": False, "reason": "Google OAuth not configured (GOOGLE_CLIENT_ID missing)"}
    user = _resolve_gmail_user(authed)
    row = _load_token(user.user_id)
    if not row:
        return {"connected": False, "user_id": user.user_id}
    return {"connected": True, "user_id": user.user_id, "google_email": row.get("email")}


# ---------- Send ---------- #


class GmailSendRequest(BaseModel):
    to: EmailStr
    subject: str = Field(min_length=1, max_length=300)
    body: str = Field(min_length=1, max_length=20000)
    lead_url: str | None = None  # for analytics correlation


async def _refresh_access_token(refresh_token: str) -> str:
    settings = get_settings()
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
        )
    if resp.status_code != 200:
        raise HTTPException(502, f"Google token refresh failed: {resp.text[:200]}")
    return resp.json()["access_token"]


def _build_mime(sender: str, to: str, subject: str, body_html: str) -> str:
    msg = MIMEText(body_html, "html", "utf-8")
    msg["From"] = sender
    msg["To"] = to
    msg["Subject"] = subject
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("ascii")
    return raw


def _wrap_with_pixel(body_text: str, pixel_url: str) -> str:
    # Convert plain-text body to HTML (preserve line breaks) and append pixel.
    escaped = (
        body_text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    )
    html_body = escaped.replace("\n", "<br>")
    return (
        f"<div style=\"font-family:sans-serif;white-space:normal\">{html_body}</div>"
        f"<img src=\"{pixel_url}\" width=\"1\" height=\"1\" alt=\"\" "
        f"style=\"display:none;border:0;width:1px;height:1px\">"
    )


@router.post("/gmail/send")
async def gmail_send(
    payload: GmailSendRequest,
    authed: AuthedUser = Depends(authenticate),
):
    user = _resolve_gmail_user(authed)
    settings = get_settings()

    token_row = _load_token(user.user_id)
    if not token_row:
        raise HTTPException(412, "Gmail not connected. Visit /gmail/oauth/start first.")

    access_token = await _refresh_access_token(token_row["refresh_token"])

    tracking_id = secrets.token_urlsafe(16)
    pixel_url = f"{settings.public_api_base.rstrip('/')}/track/open/{tracking_id}.gif"
    html = _wrap_with_pixel(payload.body, pixel_url)

    sender_email = token_row.get("email") or user.email or ""
    raw = _build_mime(sender_email, payload.to, payload.subject, html)

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            GMAIL_SEND_URL,
            headers={"Authorization": f"Bearer {access_token}"},
            json={"raw": raw},
        )
    if resp.status_code >= 400:
        raise HTTPException(502, f"Gmail send failed: {resp.text[:200]}")
    msg = resp.json()

    _append(
        SENT_FILE,
        {
            "tracking_id": tracking_id,
            "gmail_message_id": msg.get("id"),
            "thread_id": msg.get("threadId"),
            "user_id": user.user_id,
            "from_email": sender_email,
            "to": payload.to,
            "subject": payload.subject,
            "lead_url": payload.lead_url,
            "ts": datetime.now(timezone.utc).isoformat(),
        },
    )

    return {
        "ok": True,
        "tracking_id": tracking_id,
        "gmail_message_id": msg.get("id"),
        "thread_id": msg.get("threadId"),
    }


# ---------- Open tracking ---------- #


@router.get("/track/open/{tracking_id}.gif")
async def track_open(tracking_id: str, request: Request):
    _append(
        OPENS_FILE,
        {
            "tracking_id": tracking_id,
            "ip": request.client.host if request.client else None,
            "user_agent": request.headers.get("user-agent", "")[:300],
            "ts": datetime.now(timezone.utc).isoformat(),
        },
    )
    return Response(
        content=PIXEL,
        media_type="image/gif",
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
        },
    )


# ---------- Reply polling ---------- #


def _sent_rows_for_user(user_id: str) -> list[dict[str, Any]]:
    if not SENT_FILE.exists():
        return []
    out = []
    with SENT_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("user_id") == user_id and row.get("thread_id"):
                out.append(row)
    return out


def _already_logged_reply(thread_id: str, message_id: str) -> bool:
    if not REPLIES_FILE.exists():
        return False
    with REPLIES_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("thread_id") == thread_id and row.get("message_id") == message_id:
                return True
    return False


def _extract_text_body(payload: dict) -> str:
    """Walks a Gmail payload tree and concatenates the text/plain parts."""
    parts_to_visit = [payload]
    out: list[str] = []
    while parts_to_visit:
        node = parts_to_visit.pop(0)
        mime_type = node.get("mimeType", "")
        body = node.get("body", {}) or {}
        data = body.get("data")
        if mime_type.startswith("text/plain") and data:
            try:
                out.append(base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)).decode("utf-8", errors="ignore"))
            except Exception:
                pass
        for child in node.get("parts", []) or []:
            parts_to_visit.append(child)
    if out:
        return "\n".join(out)
    # Fallback to text/html if no plain part exists.
    parts_to_visit = [payload]
    while parts_to_visit:
        node = parts_to_visit.pop(0)
        if node.get("mimeType", "").startswith("text/html"):
            data = (node.get("body") or {}).get("data")
            if data:
                try:
                    raw = base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)).decode("utf-8", errors="ignore")
                    # crude html → text: strip tags
                    import re as _re
                    return _re.sub(r"<[^>]+>", " ", raw)
                except Exception:
                    return ""
        for child in node.get("parts", []) or []:
            parts_to_visit.append(child)
    return ""


async def _poll_user_replies(client: httpx.AsyncClient, token_row: dict[str, Any]) -> int:
    """Walks each thread we sent for this user, records new replies. Returns count."""
    user_id = token_row["user_id"]
    sender_email = (token_row.get("email") or "").lower()
    sent = _sent_rows_for_user(user_id)
    if not sent:
        return 0

    access_token = await _refresh_access_token(token_row["refresh_token"])
    headers = {"Authorization": f"Bearer {access_token}"}
    new_count = 0

    for sent_row in sent:
        thread_id = sent_row["thread_id"]
        try:
            resp = await client.get(
                f"{GMAIL_THREAD_URL}/{thread_id}",
                headers=headers,
                params={"format": "metadata", "metadataHeaders": ["From", "Date", "Subject"]},
                timeout=20,
            )
        except httpx.HTTPError:
            continue
        if resp.status_code != 200:
            continue
        thread = resp.json()
        messages = thread.get("messages", [])
        if len(messages) < 2:
            continue  # no replies yet
        # First message is ours; anything after that not from us is a reply.
        for msg in messages[1:]:
            mid = msg.get("id")
            if not mid:
                continue
            from_header = ""
            for h in msg.get("payload", {}).get("headers", []):
                if h.get("name", "").lower() == "from":
                    from_header = (h.get("value") or "").lower()
                    break
            if sender_email and sender_email in from_header:
                continue  # skip our own follow-ups
            if _already_logged_reply(thread_id, mid):
                continue

            # Fetch the full reply body and classify with Haiku.
            classification = {"label": "neutral", "confidence": 0.0, "reason": "not classified"}
            try:
                full_resp = await client.get(
                    f"{GMAIL_MESSAGE_URL}/{mid}",
                    headers=headers,
                    params={"format": "full"},
                    timeout=20,
                )
                if full_resp.status_code == 200:
                    body_text = _extract_text_body(full_resp.json().get("payload", {}))
                    if body_text:
                        classification = await classify_reply(body_text)
            except httpx.HTTPError:
                pass

            _append(
                REPLIES_FILE,
                {
                    "tracking_id": sent_row.get("tracking_id"),
                    "thread_id": thread_id,
                    "message_id": mid,
                    "user_id": user_id,
                    "from": from_header,
                    "to_original": sent_row.get("to"),
                    "lead_url": sent_row.get("lead_url"),
                    "internal_date": msg.get("internalDate"),
                    "label": classification["label"],
                    "label_confidence": classification["confidence"],
                    "label_reason": classification["reason"],
                    "ts": datetime.now(timezone.utc).isoformat(),
                },
            )
            new_count += 1
    return new_count


@router.post("/gmail/poll-replies")
async def poll_replies(
    request: Request,
    authed: AuthedUser = Depends(authenticate),
    all_users: bool = False,
    x_cron_secret: str | None = Header(default=None, alias="X-Cron-Secret"),
):
    """Poll Gmail threads for new replies.

    Default: poll only the calling user. Pass ?all_users=true with
    X-Cron-Secret header (matching CRON_SECRET env) to iterate every
    connected user. Used by the host cron.
    """
    settings = get_settings()
    async with httpx.AsyncClient() as client:
        if all_users:
            if not settings.cron_secret:
                raise HTTPException(503, "CRON_SECRET not configured")
            if not x_cron_secret or x_cron_secret != settings.cron_secret:
                raise HTTPException(401, "invalid X-Cron-Secret")
            results: dict[str, int] = {}
            for token_row in _iter_connected_users():
                try:
                    n = await _poll_user_replies(client, token_row)
                    results[token_row["user_id"]] = n
                except Exception as exc:  # noqa: BLE001
                    results[token_row["user_id"]] = -1
                    _append(
                        REPLIES_FILE.with_name("poll_errors.jsonl"),
                        {
                            "user_id": token_row["user_id"],
                            "error": f"{type(exc).__name__}: {exc}",
                            "ts": datetime.now(timezone.utc).isoformat(),
                        },
                    )
            return {"ok": True, "scanned": len(results), "new_replies_per_user": results}

        user = _resolve_gmail_user(authed)
        token_row = _load_token(user.user_id)
        if not token_row:
            raise HTTPException(412, "Gmail not connected")
        n = await _poll_user_replies(client, token_row)
        return {"ok": True, "user_id": user.user_id, "new_replies": n}
