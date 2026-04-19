from fastapi import APIRouter, Depends, Request

from app.auth import AuthedUser, authenticate
from app.usage import get_usage, identity_from_authed

router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("/me")
async def me(
    request: Request,
    authed: AuthedUser = Depends(authenticate),
):
    identity = identity_from_authed(request, authed)
    snap = get_usage(identity)
    return {
        "plan": snap.plan,
        "used": snap.used,
        "limit": snap.limit,
        "remaining": snap.remaining,
        "period": snap.period_yyyymm,
        "is_anonymous": identity.is_anonymous,
        "email": identity.email,
    }
