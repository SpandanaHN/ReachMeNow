"""Authorization helpers — answer "does this caller own this resource?".

These complement the JWT verification in `auth.py`. The JWT proves
*who* you are; these functions enforce *what you can touch*.

Typical use:

    @app.get("/find-leads/status/{findall_id}")
    async def find_leads_status(
        findall_id: str,
        auth_user_id: str = Depends(require_user),
    ):
        assert_owns_prospect_search(findall_id, auth_user_id)
        ...

Each helper raises `HTTPException(403)` on a mismatch, `404` if the
resource doesn't exist (so we don't leak whether an id is valid for
*someone else*). The 404 / 403 distinction is intentional: returning
403 for a non-existent id would let an attacker probe id existence by
enumerating until they stop getting 404s.
"""
from __future__ import annotations

from fastapi import HTTPException, status

from database import get_prospect_search_by_findall_id


def assert_owns_prospect_search(findall_id: str, auth_user_id: str) -> dict:
    """Verify the JWT holder owns the prospect search identified by `findall_id`.

    Returns the row dict (so callers don't need to look it up twice).
    Raises 404 if the search doesn't exist OR if the caller doesn't own
    it — collapsing both into 404 prevents id enumeration attacks.
    """
    row = get_prospect_search_by_findall_id(findall_id)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Search not found.",
        )
    if row.get("user_id") != auth_user_id:
        # Same 404 to avoid leaking which ids exist for other users.
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Search not found.",
        )
    return row
