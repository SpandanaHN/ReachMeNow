"""Wrapper around Parallel's Task API for lead enrichment.

Each candidate is enriched into a structured row: founder names, work email,
phone, LinkedIn URL, plus a yes/no good-fit verdict. Operations:
- start_enrichment: kick off a Task run for one candidate
- get_enrichment_status: poll a Task run; on completion return the structured row
"""
import time
from typing import Optional

from parallel import Parallel

from config import PARALLEL_API_KEY
from logging_setup import get_logger

log = get_logger("parallel.enrich", "[enrich]")

DEFAULT_PROCESSOR = "base"

ENRICH_OUTPUT_SCHEMA = {
    "type": "json",
    "json_schema": {
        "type": "object",
        "properties": {
            "founder_names": {
                "type": "string",
                "description": "Comma-separated names of the company's founders or key people. Empty string if not findable.",
            },
            "work_email": {
                "type": "string",
                "description": "Best work email for outreach (founder or general contact). Empty string if not findable.",
            },
            "phone": {
                "type": "string",
                "description": "Public business phone number. Empty string if not findable.",
            },
            "linkedin_url": {
                "type": "string",
                "description": "Primary LinkedIn URL (company page or founder profile).",
            },
            "good_fit": {
                "type": "string",
                "enum": ["yes", "no"],
                "description": "Whether this candidate is a strong fit for the user's stated objective.",
            },
            "fit_reason": {
                "type": "string",
                "description": "One-sentence justification for the good_fit verdict.",
            },
        },
        "required": ["founder_names", "work_email", "phone", "linkedin_url", "good_fit", "fit_reason"],
        "additionalProperties": False,
    },
}


def _client() -> Parallel:
    if not PARALLEL_API_KEY:
        raise RuntimeError("PARALLEL_API_KEY is not configured.")
    return Parallel(api_key=PARALLEL_API_KEY)


# task_run_id -> start timestamp for cumulative timing across polls.
_start_times: dict[str, float] = {}


def start_enrichment(
    candidate: dict,
    objective: str,
    processor: str = DEFAULT_PROCESSOR,
) -> str:
    """Kick off a Task run that enriches one candidate. Returns the run_id."""
    task_input = {
        "objective": objective,
        "company_name": candidate.get("name") or "",
        "company_url": candidate.get("url") or "",
        "context": candidate.get("description") or "",
    }
    log.info(
        "▶ create   name=%r processor=%s",
        task_input["company_name"][:60], processor,
    )
    t0 = time.monotonic()
    try:
        run = _client().task_run.create(
            input=task_input,
            task_spec={"output_schema": ENRICH_OUTPUT_SCHEMA},
            processor=processor,
        )
    except Exception as e:
        log.error("✗ create   failed after %.2fs: %s", time.monotonic() - t0, e)
        raise

    run_id = run.run_id
    _start_times[run_id] = time.monotonic()
    log.info("✓ create   run_id=%s started in %.2fs", run_id, time.monotonic() - t0)
    return run_id


def get_enrichment_status(run_id: str) -> dict:
    """Poll a Task run. Returns dict with status, data (when completed), error."""
    client = _client()
    poll_t0 = time.monotonic()
    elapsed_total = time.monotonic() - _start_times.get(run_id, poll_t0)

    try:
        run = client.task_run.retrieve(run_id=run_id)
    except Exception as e:
        log.error("✗ retrieve run_id=%s failed: %s", run_id, e)
        return {"status": "failed", "data": None, "error": f"retrieve failed: {e}"}

    status_obj = getattr(run, "status", None)
    is_active = getattr(status_obj, "is_active", False) if status_obj else False
    poll_ms = (time.monotonic() - poll_t0) * 1000

    if is_active:
        log.info("… running  run_id=%s  poll=%.0fms  total=%.1fs", run_id, poll_ms, elapsed_total)
        return {"status": "running", "data": None, "error": None}

    # Try to read the final result. If retrieval indicates failure, surface it.
    try:
        result = client.task_run.result(run_id=run_id)
    except Exception as e:
        log.error("✗ result   run_id=%s failed: %s", run_id, e)
        return {"status": "failed", "data": None, "error": f"result fetch failed: {e}"}

    content = getattr(getattr(result, "output", None), "content", None) or {}
    total_s = time.monotonic() - _start_times.pop(run_id, time.monotonic())
    log.info(
        "✓ done     run_id=%s  good_fit=%s  total=%.1fs",
        run_id, content.get("good_fit"), total_s,
    )
    return {"status": "completed", "data": content, "error": None}
