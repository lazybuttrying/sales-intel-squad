"""Clerk JWT verification.

Frontend sends `Authorization: Bearer <session_token>`. We verify the token
against Clerk's JWKS and extract the canonical user id (`sub`) and email.

Token verification is cached: JWKS keys are pulled once and reused
(rotated occasionally; cache for 1 hour is fine).

If `clerk_issuer` is not configured we fall back to *trusting* the legacy
X-User-Id / X-User-Email headers — useful in local dev before Clerk is wired
up. Production should always have CLERK_ISSUER set.
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Any

import httpx
import jwt
from fastapi import Header, HTTPException, Request, status
from jwt import PyJWKClient

from app.config import get_settings

_JWKS_CACHE: dict[str, tuple[float, PyJWKClient]] = {}
_JWKS_TTL_SECONDS = 60 * 60  # 1h


@dataclass
class AuthedUser:
    user_id: str
    email: str | None
    is_anonymous: bool


def _jwks_url() -> str:
    settings = get_settings()
    if settings.clerk_jwks_url:
        return settings.clerk_jwks_url
    if settings.clerk_issuer:
        return f"{settings.clerk_issuer.rstrip('/')}/.well-known/jwks.json"
    return ""


def _jwk_client() -> PyJWKClient | None:
    url = _jwks_url()
    if not url:
        return None
    cached = _JWKS_CACHE.get(url)
    now = time.time()
    if cached and (now - cached[0]) < _JWKS_TTL_SECONDS:
        return cached[1]
    client = PyJWKClient(url, cache_keys=True)
    _JWKS_CACHE[url] = (now, client)
    return client


def verify_clerk_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    client = _jwk_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Clerk not configured (CLERK_ISSUER missing)",
        )

    try:
        signing_key = client.get_signing_key_from_jwt(token).key
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=["RS256"],
            issuer=settings.clerk_issuer or None,
            options={"require": ["exp", "iat", "sub"], "verify_aud": False},
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"invalid session token: {exc}",
        ) from exc

    return claims


def _email_from_claims(claims: dict[str, Any]) -> str | None:
    # Clerk session JWT typically has 'email' or nested 'public_metadata'.
    # The custom JWT template can include it directly. We try a few places.
    for key in ("email", "primary_email", "user_email"):
        if claims.get(key):
            return str(claims[key]).lower()
    nested = claims.get("user", {})
    if isinstance(nested, dict):
        for key in ("email", "primary_email"):
            if nested.get(key):
                return str(nested[key]).lower()
    return None


def authenticate(
    request: Request,
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    x_user_email: str | None = Header(default=None, alias="X-User-Email"),
) -> AuthedUser:
    """FastAPI dependency. Returns the authenticated user, or anonymous.

    Resolution order:
      1. Bearer token in Authorization → verify against Clerk JWKS
      2. Legacy X-User-Id (only honored when Clerk is NOT configured)
      3. Anonymous (IP+UA fallback handled by usage layer)
    """
    settings = get_settings()
    clerk_on = bool(settings.clerk_issuer)

    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token:
            claims = verify_clerk_token(token)
            return AuthedUser(
                user_id=str(claims["sub"]),
                email=_email_from_claims(claims),
                is_anonymous=False,
            )

    if not clerk_on and x_user_id:
        return AuthedUser(user_id=x_user_id, email=x_user_email, is_anonymous=False)

    return AuthedUser(user_id="", email=None, is_anonymous=True)


def require_authenticated(authed: AuthedUser) -> AuthedUser:
    if authed.is_anonymous:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sign-in required",
        )
    return authed


# Best-effort module-level helper: confirm JWKS is reachable (used by /health).
async def jwks_health() -> dict[str, Any]:
    url = _jwks_url()
    if not url:
        return {"ok": False, "reason": "CLERK_ISSUER not set"}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(url)
        return {"ok": resp.status_code == 200, "status": resp.status_code, "url": url}
    except httpx.HTTPError as exc:
        return {"ok": False, "reason": str(exc), "url": url}
