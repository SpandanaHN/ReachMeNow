"""Wrapper around the Parallel FindAll beta API.

Exposes three operations the FastAPI layer needs:
- start_findall: kick off a run from an objective and return the findall_id
- get_findall_status: poll a run; on completion fetch + normalize the candidate list

All operations emit structured logs to the "parallel" logger so the uvicorn
terminal shows search starts, every poll, status transitions, candidate counts,
and total elapsed time.
"""
import time
from typing import Optional

from parallel import Parallel

from config import PARALLEL_API_KEY
from logging_setup import get_logger

log = get_logger("parallel", "[parallel]")


# findall_id -> monotonic start timestamp. Used to compute total elapsed time
# from "started polling" to "completed/failed" across multiple poll calls.
_start_times: dict[str, float] = {}


def _client() -> Parallel:
    if not PARALLEL_API_KEY:
        raise RuntimeError(
            "PARALLEL_API_KEY is not configured. Set it in chatbot/.env."
        )
    return Parallel(api_key=PARALLEL_API_KEY)


DEFAULT_ENTITY_TYPE = "companies"
DEFAULT_GENERATOR = "core"


def _default_match_conditions(objective: str) -> list[dict]:
    """When the caller doesn't supply explicit conditions, fall back to a single
    objective-match check so Parallel has at least one filter to score against."""
    return [
        {
            "name": "objective_match",
            "description": (
                f"Candidate must clearly match this objective: {objective}. "
                "Reject candidates that only loosely or tangentially match."
            ),
        }
    ]


def start_findall(
    objective: str,
    entity_type: Optional[str] = None,
    match_limit: int = 5,
    match_conditions: Optional[list[dict]] = None,
    generator: str = DEFAULT_GENERATOR,
) -> str:
    """Kick off a FindAll run and return its findall_id."""
    entity_type = entity_type or DEFAULT_ENTITY_TYPE
    match_conditions = match_conditions or _default_match_conditions(objective)

    kwargs = {
        "objective": objective,
        "entity_type": entity_type,
        "generator": generator,
        "match_conditions": match_conditions,
        "match_limit": match_limit,
    }

    preview = objective if len(objective) <= 80 else objective[:77] + "..."
    log.info(
        "▶ create   objective=%r entity_type=%s generator=%s conditions=%d match_limit=%d",
        preview, entity_type, generator, len(match_conditions), match_limit,
    )
    t0 = time.monotonic()
    try:
        run = _client().beta.findall.create(**kwargs)
    except Exception as e:
        log.error("✗ create   failed after %.2fs: %s", time.monotonic() - t0, e)
        raise

    findall_id = run.findall_id
    _start_times[findall_id] = time.monotonic()
    log.info("✓ create   findall_id=%s started in %.2fs", findall_id, time.monotonic() - t0)
    return findall_id


def _candidate_to_dict(c) -> dict:
    """Normalize a Parallel candidate to a JSON-safe dict."""
    return {
        "name": getattr(c, "name", None),
        "url": getattr(c, "url", None),
        "description": getattr(c, "description", None),
    }


def get_findall_status(findall_id: str) -> dict:
    """Poll a FindAll run.

    Returns: {"status": "running"|"completed"|"failed", "candidates": [...], "error": ...}
    """
    client = _client()
    poll_t0 = time.monotonic()
    elapsed_total = time.monotonic() - _start_times.get(findall_id, poll_t0)

    try:
        run = client.beta.findall.retrieve(findall_id=findall_id)
    except Exception as e:
        log.error("✗ retrieve findall_id=%s failed: %s", findall_id, e)
        return {"status": "failed", "candidates": [], "error": f"retrieve failed: {e}"}

    is_active = getattr(run.status, "is_active", False)
    poll_ms = (time.monotonic() - poll_t0) * 1000

    if is_active:
        log.info(
            "… running  findall_id=%s  poll=%.0fms  total=%.1fs",
            findall_id, poll_ms, elapsed_total,
        )
        return {"status": "running", "candidates": [], "error": None}

    log.info(
        "↓ result   findall_id=%s  (retrieve %.0fms, total %.1fs) fetching candidates",
        findall_id, poll_ms, elapsed_total,
    )
    result_t0 = time.monotonic()
    try:
        result = client.beta.findall.result(findall_id=findall_id)
    except Exception as e:
        log.error("✗ result   findall_id=%s failed: %s", findall_id, e)
        return {"status": "failed", "candidates": [], "error": f"result fetch failed: {e}"}

    candidates = [_candidate_to_dict(c) for c in (result.candidates or [])]
    result_ms = (time.monotonic() - result_t0) * 1000
    total_s = time.monotonic() - _start_times.pop(findall_id, time.monotonic())
    log.info(
        "✓ done     findall_id=%s  candidates=%d  result=%.0fms  total=%.1fs",
        findall_id, len(candidates), result_ms, total_s,
    )
    for i, c in enumerate(candidates, 1):
        log.info("   %2d. %s | %s", i, c.get("name") or "(no name)", c.get("url") or "(no url)")
    return {"status": "completed", "candidates": candidates, "error": None}
