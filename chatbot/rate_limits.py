"""Rate limiting via slowapi.

Two keying strategies are exposed:

- `limiter_by_ip`   — keys by client IP, used for unauthenticated routes
                      (the visitor-facing /chat endpoint).
- `limiter_by_user` — keys by Supabase user id (JWT sub), used for
                      authenticated routes. Falls back to IP if the
                      caller is somehow unauthenticated, so the limit
                      can never be bypassed by stripping the header.

Counters are in-memory by default. On a single VPS this is fine; if you
scale beyond one worker, set the `RATE_LIMIT_STORAGE_URI` env var to a
Redis URL and slowapi will use that automatically.

Usage:

    from limits import limiter, RATE_CHAT, RATE_EXTRACT

    @app.post("/chat")
    @limiter.limit(RATE_CHAT)
    async def chat(request: Request, data: ChatRequest):
        ...
"""
from __future__ import annotations

import os

import jwt
from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request

from config import SUPABASE_JWT_SECRET


def _user_id_or_ip(request: Request) -> str:
    """Key requests by Supabase user id when authenticated, IP otherwise.

    Looks at the Authorization header (Bearer <jwt>), decodes WITHOUT
    verifying (verification is the auth dependency's job — we just want
    the `sub` claim for keying). If anything goes wrong, fall back to
    the remote IP so we never accidentally remove the limit.
    """
    auth = request.headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        token = auth.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(
                token,
                SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
            sub = payload.get("sub")
            if sub:
                return f"user:{sub}"
        except Exception:
            pass
    return f"ip:{get_remote_address(request)}"


# A single Limiter instance per process. slowapi expects this to be
# attached to the FastAPI app as a startup hook (see app.py).
limiter = Limiter(
    key_func=_user_id_or_ip,
    storage_uri=os.getenv("RATE_LIMIT_STORAGE_URI"),  # None = in-memory
    headers_enabled=True,                              # X-RateLimit-* response headers
    swallow_errors=False,
)


# ── Rate strings, centralised so reviewers can find every limit ─────
# slowapi syntax: "<count>/<period>" — period can be second/minute/hour/day

# Visitor-facing chat (unauthenticated). Capped to discourage scripted
# spam without bothering real human conversations.
RATE_CHAT = "20/minute"

# Authenticated AI-cost endpoints. Generous for normal use, tight
# enough that an exfiltrated JWT can't drain the Groq/NVIDIA budget.
RATE_EXTRACT = "30/hour"
RATE_GENERATE = "60/hour"

# Outbound lead discovery (Parallel API costs money per call).
RATE_FIND_LEADS_SEARCH = "10/hour"
RATE_FIND_LEADS_ENRICH = "30/hour"
