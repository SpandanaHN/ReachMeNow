"""HTTP middlewares applied to every request.

Two cross-cutting concerns are bundled here:

1. RequestIdMiddleware — generates a UUID for every request, attaches it
   to log records (via contextvars), and surfaces it back to the client
   as `X-Request-Id`. Critical for production debugging: when a user
   reports "I got an error", they can include the request id and the
   server logs grep cleanly to that single request.

2. SecurityHeadersMiddleware — adds defensive HTTP response headers
   that don't cost anything but close known browser-side attack
   surfaces. Run BEFORE CORS in the middleware stack so they always
   land, even on preflight 200s.

Neither middleware does heavy work; both are O(1) per request.
"""
from __future__ import annotations

import contextvars
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


# Request id is exposed via a contextvar so log filters (and any code
# deeper in the call stack) can pull the current id without threading
# it through every function signature.
_request_id_var: contextvars.ContextVar[str] = contextvars.ContextVar(
    "request_id", default="-"
)


def current_request_id() -> str:
    """Return the current request's id, or `-` outside a request scope."""
    return _request_id_var.get()


class RequestIdMiddleware(BaseHTTPMiddleware):
    """Attach a UUID to every request, log it, and echo it on the response.

    If the client sent an `X-Request-Id` header (e.g. set by an upstream
    load balancer), reuse it. Otherwise generate a fresh UUID4.
    """

    HEADER = "X-Request-Id"

    async def dispatch(self, request: Request, call_next):
        rid = request.headers.get(self.HEADER) or uuid.uuid4().hex
        token = _request_id_var.set(rid)
        try:
            response: Response = await call_next(request)
        finally:
            _request_id_var.reset(token)
        response.headers[self.HEADER] = rid
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Set defensive response headers on every reply.

    - X-Content-Type-Options: nosniff
        Prevents browsers from guessing a different MIME type than what
        we declared. Blocks a class of XSS where an attacker uploads
        text that the browser would otherwise interpret as JS.

    - Referrer-Policy: same-origin
        Don't leak the request path to cross-origin destinations.

    - Strict-Transport-Security: max-age=31536000; includeSubDomains
        Tells browsers to refuse plain HTTP for one year. Harmless in
        dev (only applied when the request was already HTTPS) but
        critical in production. If you terminate TLS at a reverse
        proxy (nginx/Caddy), set this there as well — defense in depth.

    - X-Frame-Options: DENY
        Block clickjacking via <iframe>.

    - Permissions-Policy: geolocation=(), microphone=(), camera=()
        Deny powerful APIs unless explicitly granted by a future
        whitelist; this app doesn't use any of them.
    """

    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Permissions-Policy"] = (
            "geolocation=(), microphone=(), camera=()"
        )
        # Only set HSTS on TLS requests so local dev (http://) isn't
        # broken if a developer types http:// after testing https://.
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )
        return response
