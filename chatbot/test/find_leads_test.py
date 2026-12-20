"""End-to-end test for /find-leads.

Kicks off a real Parallel FindAll search, polls until completion, then prints
the returned candidates. Run while the backend is up:

    cd chatbot && source venv/bin/activate
    uvicorn app:app --reload --port 8000
    # in another shell:
    python test/find_leads_test.py
"""
import sys
import time

import requests

BASE_URL = "http://127.0.0.1:8000"
USER_ID = "aayush_001"
OBJECTIVE = "YC W24 founders building B2B SaaS for marketing teams"
POLL_INTERVAL_S = 4
TIMEOUT_S = 240
HTTP_TIMEOUT_S = 60


def _print(msg: str = "") -> None:
    print(msg, flush=True)


def main() -> int:
    # Confirm the new routes are actually live before we kick off a real search.
    _print("• checking backend is up and has /find-leads routes")
    try:
        ping = requests.get(f"{BASE_URL}/openapi.json", timeout=5)
        paths = list((ping.json().get("paths") or {}).keys())
        if "/find-leads/search" not in paths:
            _print("✗ /find-leads/search is NOT registered on this server.")
            _print(f"  Visible paths: {paths}")
            _print("  An old uvicorn is probably running. Kill it and restart:")
            _print("    lsof -ti :8000 | xargs kill -9")
            _print("    uvicorn app:app --reload --port 8000")
            return 1
        _print("  ✓ routes registered\n")
    except Exception as e:
        _print(f"✗ cannot reach {BASE_URL}: {e}")
        _print("  Is uvicorn running on port 8000?")
        return 1

    _print(f"▶ Kicking off search")
    _print(f"   user_id   : {USER_ID}")
    _print(f"   objective : {OBJECTIVE}\n")

    t0 = time.monotonic()
    try:
        start = requests.post(
            f"{BASE_URL}/find-leads/search",
            json={"user_id": USER_ID, "objective": OBJECTIVE},
            timeout=HTTP_TIMEOUT_S,
        )
    except requests.exceptions.Timeout:
        _print(f"✗ POST /find-leads/search timed out after {HTTP_TIMEOUT_S}s")
        _print("  Check the uvicorn terminal for [parallel] logs. Parallel may be hanging.")
        return 1

    if not start.ok:
        _print(f"✗ /find-leads/search failed: {start.status_code} {start.text}")
        return 1

    row = start.json()
    findall_id = row["findall_id"]
    _print(f"✓ started in {time.monotonic() - t0:.2f}s  findall_id={findall_id}\n")

    _print("… polling")
    while True:
        elapsed = time.monotonic() - t0
        if elapsed > TIMEOUT_S:
            _print(f"\n✗ timed out after {elapsed:.0f}s")
            return 1

        try:
            resp = requests.get(
                f"{BASE_URL}/find-leads/status/{findall_id}",
                timeout=HTTP_TIMEOUT_S,
            )
        except requests.exceptions.Timeout:
            _print(f"   [{elapsed:5.1f}s] status request timed out, retrying…")
            time.sleep(POLL_INTERVAL_S)
            continue

        if not resp.ok:
            _print(f"✗ status fetch failed: {resp.status_code} {resp.text}")
            return 1

        row = resp.json()
        status = row.get("status")
        _print(f"   [{elapsed:5.1f}s] status={status}")

        if status == "completed":
            break
        if status == "failed":
            _print(f"\n✗ search failed: {row.get('error')}")
            return 1

        time.sleep(POLL_INTERVAL_S)

    candidates = row.get("candidates") or []
    total = time.monotonic() - t0
    _print(f"\n✓ completed in {total:.1f}s with {len(candidates)} candidates\n")

    for i, c in enumerate(candidates, 1):
        name = c.get("name") or "(no name)"
        url = c.get("url") or "(no url)"
        desc = (c.get("description") or "").strip().replace("\n", " ")
        if len(desc) > 200:
            desc = desc[:197] + "..."
        _print(f"  {i}. {name}")
        _print(f"     {url}")
        if desc:
            _print(f"     {desc}")
        _print()

    return 0


if __name__ == "__main__":
    sys.exit(main())
