import asyncio
import smtplib
from email.message import EmailMessage

import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

from app.agents.countries import detect_country
from app.agents.legal_blocks import build_footer, subject_prefix
from app.config import get_settings

router = APIRouter(prefix="/send", tags=["send"])

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

VALID_COUNTRIES = {"KR", "US", "JP", "CN", "DE", "UK", "SG"}


class SenderProfilePayload(BaseModel):
    sender_name: str | None = None
    sender_company: str | None = None
    sender_email: str | None = None
    physical_address: str | None = None
    business_registration: str | None = None
    impressum_url: str | None = None
    wechat_id: str | None = None
    unsubscribe_url: str | None = None


class SendRequest(BaseModel):
    to: str
    subject: str
    body: str
    country: str | None = None
    is_marketing: bool = False
    sender_profile: SenderProfilePayload | None = None

    @field_validator("to")
    @classmethod
    def _shape(cls, v: str) -> str:
        if not EMAIL_PATTERN.match(v):
            raise ValueError("not a valid email format")
        return v

    @field_validator("subject", "body")
    @classmethod
    def _not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("cannot be empty")
        return v

    @field_validator("country")
    @classmethod
    def _country_supported(cls, v: str | None) -> str | None:
        if v is None:
            return None
        up = v.upper()
        if up not in VALID_COUNTRIES:
            raise ValueError(f"unsupported country: {v}")
        return up


class SendResponse(BaseModel):
    status: str
    to: str
    mailhog_url: str


def _smtp_send(host: str, port: int, sender: str, to: str, subject: str, body: str) -> None:
    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    with smtplib.SMTP(host, port, timeout=10) as s:
        s.send_message(msg)


@router.post("", response_model=SendResponse)
async def send_email(payload: SendRequest) -> SendResponse:
    settings = get_settings()

    country = payload.country or detect_country(
        recipient_email=payload.to,
        default="US",
    )
    profile = payload.sender_profile.model_dump() if payload.sender_profile else {}
    footer = build_footer(country, profile, is_marketing=payload.is_marketing)
    prefix = subject_prefix(country, payload.is_marketing)

    final_subject = f"{prefix}{payload.subject}"
    final_body = f"{payload.body}\n\n---\n{footer}" if footer else payload.body

    try:
        await asyncio.to_thread(
            _smtp_send,
            settings.smtp_host,
            settings.smtp_port,
            settings.sender_email,
            payload.to,
            final_subject,
            final_body,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"SMTP error: {exc}")

    return SendResponse(
        status="sent",
        to=payload.to,
        mailhog_url="http://localhost:8025",
    )
