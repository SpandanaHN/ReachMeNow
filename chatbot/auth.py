"""Supabase JWT auth for the chatbot API.

The frontend signs every operator in through Supabase Auth, which hands
back a JWT signed with HS256 using the project's JWT secret. We verify
that signature here, extract the operator's user id, and gate write/AI
endpoints so no anonymous caller can mutate someone else's profile or
burn through our Groq/NVIDIA quotas.

Public endpoints (chat with the visitor-facing bot, profile reads) are
intentionally NOT wrapped — visitors don't have Supabase identity.
Those need separate rate-limiting in a later pass.
"""
from __future__ import annotations

from typing import Optional

import jwt
from fastapi import Depends, Header, HTTPException, status

from config import SUPABASE_JWT_SECRET


def _decode_token(authorization: Optional[str]) -> dict:
    """Pull the JWT out of the Authorization header and verify it.
    Raises HTTPException on any failure so FastAPI returns 401 to the
    caller without leaking why."""
    if not SUPABASE_JWT_SECRET:
        # Misconfigured server. Fail closed rather than silently letting
        # everything through — better a hard error than a silent breach.
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server auth is not configured (SUPABASE_JWT_SECRET missing).",
        )

    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header.",
        )

    token = authorization.split(" ", 1)[1].strip()
    try:
        # Supabase uses HS256. `audience='authenticated'` is the default
        # aud claim Supabase puts on signed-in user JWTs.
        payload = jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")

    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status_code=401, detail="Token missing subject.")

    return payload


def require_user(authorization: Optional[str] = Header(default=None)) -> str:
    """FastAPI dependency: returns the authenticated Supabase user id, or
    raises 401. Use on endpoints that don't take user_id as a path param
    (eg. the /generate-* AI endpoints)."""
    payload = _decode_token(authorization)
    return payload["sub"]


def require_user_matches(user_id: str, authorization: Optional[str] = Header(default=None)) -> str:
    """Verify the caller's JWT and ALSO that their user id matches the
    `user_id` path parameter on the endpoint. FastAPI auto-injects the
    path's `user_id` here because the parameter name matches. Use on
    endpoints like /qualification-settings/{user_id} where the path
    identifies whose data is being mutated."""
    payload = _decode_token(authorization)
    sub = payload["sub"]
    if sub != user_id:
        # 403 (not 401) — caller IS authenticated, just not authorised
        # to act on this user's data.
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can't modify another user's data.",
        )
    return sub


def require_user_matches_body(authorization: Optional[str] = Header(default=None)) -> str:
    """Verify the JWT only. Returns the authenticated user_id. Use on
    endpoints where the user_id is in the request BODY, not the URL —
    the handler is responsible for asserting body.user_id == returned id."""
    payload = _decode_token(authorization)
    return payload["sub"]
