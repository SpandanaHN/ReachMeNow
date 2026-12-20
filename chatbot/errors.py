"""Centralised exception handlers.

Goal: every unhandled exception leaves the server as a sanitized
`{"detail": "Internal error", "request_id": "..."}` rather than a
verbose stack trace that exposes library names, DB constraint names,
or third-party API quota messages to the caller.

The full traceback is logged server-side so we can still debug. The
client just gets a request id they can quote in a bug report.

Wire these handlers up in app.py at startup:

    from errors import install_exception_handlers
    install_exception_handlers(app)
"""
from __future__ import annotations

import logging
import traceback

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from middleware import current_request_id


log = logging.getLogger("chatbot.errors")


def _sanitized_response(status_code: int, detail: str) -> JSONResponse:
    """Standard error response shape. Every error our API returns goes
    through this so clients can rely on `{detail, request_id}`."""
    return JSONResponse(
        status_code=status_code,
        content={"detail": detail, "request_id": current_request_id()},
    )


def install_exception_handlers(app: FastAPI) -> None:
    """Register the catch-all and validation-error handlers on `app`.

    Endpoint code can still raise `HTTPException(detail="...")` for
    intentional, safe-to-show messages — those pass through unchanged.
    Anything else gets the sanitized response.
    """

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
        # Endpoint authors used a deliberate detail string — trust them.
        # We still attach the request id so clients can correlate.
        return _sanitized_response(exc.status_code, exc.detail)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Pydantic complained about the request body. Surface the
        # *fields* but not the underlying types/messages, which can
        # hint at internal schema.
        bad_fields = sorted({".".join(str(p) for p in err["loc"]) for err in exc.errors()})
        return _sanitized_response(
            422,
            f"Invalid request: {', '.join(bad_fields) or 'malformed body'}",
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        # Catch-all for anything we didn't expect. Log the full
        # traceback (with the request id, so grepping the log finds
        # exactly this incident), then hand the client an opaque 500.
        log.error(
            "Unhandled exception on %s %s [request_id=%s]\n%s",
            request.method, request.url.path, current_request_id(),
            traceback.format_exc(),
        )
        return _sanitized_response(500, "Internal server error.")
