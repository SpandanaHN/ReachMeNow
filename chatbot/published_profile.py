"""Verify a `user_id` actually belongs to a published profile.

Used by the visitor-facing /chat endpoint so anonymous callers can
only target operators whose profile is live. Prevents:
  - chatting against half-built profiles (which leaks WIP content)
  - polluting random UUIDs' conversation history
  - using the bot to burn Groq quota on accounts that never published

We resolve published-ness via Supabase REST with the public anon key,
which honours the "Anyone can view published profiles" RLS policy. A
single-row TTL cache keeps the hot path fast (one Supabase round trip
per user_id per TTL window).
"""
from __future__ import annotations

import os
import time
from typing import Optional

import requests


_CACHE: dict[str, tuple[float, bool]] = {}
_CACHE_TTL_SECONDS = 60.0


def _query_supabase_published(user_id: str) -> bool:
    """Hit Supabase REST and return True iff a published row exists.

    Uses the public anon key (which the RLS policy already exposes to
    everyone). We don't hit the postgres role from here, because the
    point of this check is "does the PUBLIC see this as published?".
    """
    base = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")
    if not base or not key:
        # Misconfigured: fail closed (treat as not-published) rather
        # than let unauthenticated traffic through.
        return False
    url = f"{base.rstrip('/')}/rest/v1/profiles"
    try:
        resp = requests.get(
            url,
            params={
                "select": "id",
                "id": f"eq.{user_id}",
                "onboarding_completed": "eq.true",
                "limit": 1,
            },
            headers={"apikey": key, "Authorization": f"Bearer {key}"},
            timeout=4,
        )
        if resp.status_code != 200:
            return False
        return bool(resp.json())
    except requests.RequestException:
        # Network blip — fail closed.
        return False


def is_published_profile(user_id: Optional[str]) -> bool:
    """Return True iff `user_id` is a real, published profile.

    Wrapped in a 60-second TTL cache: a freshly-published profile will
    start being chat-accessible within a minute, which is fine for the
    onboarding flow and gives us cheap protection from abuse.
    """
    if not user_id:
        return False

    now = time.monotonic()
    cached = _CACHE.get(user_id)
    if cached and cached[0] > now:
        return cached[1]

    ok = _query_supabase_published(user_id)
    _CACHE[user_id] = (now + _CACHE_TTL_SECONDS, ok)
    return ok
