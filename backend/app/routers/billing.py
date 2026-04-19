"""Stripe checkout + webhook.

Minimal scaffold. Two endpoints:

  POST /billing/checkout    {plan: "solo" | "team", email?: str}
                            -> {url: <stripe-hosted checkout URL>}
  POST /billing/webhook     Stripe → us. Logs subscription events to JSONL.

Subscription events go to /data/subscriptions.jsonl. Replace with Postgres
once we have real customers.

Required .env keys:
  STRIPE_SECRET_KEY=sk_test_...
  STRIPE_WEBHOOK_SECRET=whsec_...
  STRIPE_PRICE_SOLO=price_...      # $29/mo Solo recurring
  STRIPE_PRICE_TEAM=price_...      # $99/mo Team recurring
  STRIPE_PROMO_FIRST100=promo_...  # optional: 50% off forever
  CHECKOUT_SUCCESS_URL=https://yourdomain/?checkout=success
  CHECKOUT_CANCEL_URL=https://yourdomain/pricing?checkout=cancel
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

import stripe
from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, EmailStr

from app.config import get_settings

router = APIRouter(prefix="/billing", tags=["billing"])

DATA_DIR = Path(os.environ.get("BILLING_DIR", "/data"))
EVENTS_FILE = DATA_DIR / "subscriptions.jsonl"

PLAN_TO_PRICE_ATTR = {
    "solo": "stripe_price_solo",
    "team": "stripe_price_team",
}


class CheckoutRequest(BaseModel):
    plan: Literal["solo", "team"]
    email: EmailStr | None = None
    promo_code: str | None = None  # e.g. "FIRST100"


def _ensure_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def _log_event(payload: dict) -> None:
    _ensure_dir()
    payload = {**payload, "received_at": datetime.now(timezone.utc).isoformat()}
    with EVENTS_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(payload, ensure_ascii=False) + "\n")


@router.post("/checkout")
async def create_checkout(req: CheckoutRequest):
    settings = get_settings()
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=503, detail="Stripe not configured (STRIPE_SECRET_KEY missing)")

    price_id = getattr(settings, PLAN_TO_PRICE_ATTR[req.plan], "")
    if not price_id:
        raise HTTPException(
            status_code=503,
            detail=f"No price ID for plan '{req.plan}'. Set STRIPE_PRICE_{req.plan.upper()}.",
        )

    stripe.api_key = settings.stripe_secret_key

    discounts = []
    if req.promo_code and req.promo_code.upper() == "FIRST100" and settings.stripe_promo_first100:
        discounts = [{"promotion_code": settings.stripe_promo_first100}]

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            payment_method_types=["card"],
            line_items=[{"price": price_id, "quantity": 1}],
            customer_email=req.email,
            success_url=settings.checkout_success_url,
            cancel_url=settings.checkout_cancel_url,
            allow_promotion_codes=not discounts,
            discounts=discounts or None,
            metadata={"plan": req.plan, "promo": req.promo_code or ""},
            subscription_data={"metadata": {"plan": req.plan}},
        )
    except stripe.error.StripeError as exc:
        raise HTTPException(status_code=502, detail=f"stripe: {exc}") from exc

    return {"url": session.url, "session_id": session.id}


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(default=None, alias="stripe-signature"),
):
    settings = get_settings()
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="Webhook secret not configured")
    if not stripe_signature:
        raise HTTPException(status_code=400, detail="Missing stripe-signature header")

    payload = await request.body()
    try:
        event = stripe.Webhook.construct_event(
            payload=payload,
            sig_header=stripe_signature,
            secret=settings.stripe_webhook_secret,
        )
    except (ValueError, stripe.error.SignatureVerificationError) as exc:
        raise HTTPException(status_code=400, detail=f"invalid signature: {exc}") from exc

    event_type = event["type"]
    obj = event["data"]["object"]

    summary = {
        "type": event_type,
        "id": event["id"],
        "object_id": obj.get("id"),
        "customer": obj.get("customer"),
        "customer_email": obj.get("customer_email") or obj.get("customer_details", {}).get("email"),
        "plan_metadata": obj.get("metadata", {}).get("plan")
        or obj.get("subscription_details", {}).get("metadata", {}).get("plan"),
        "amount_total": obj.get("amount_total"),
        "status": obj.get("status"),
    }
    _log_event(summary)

    return {"received": True, "type": event_type}
