"""CLI: create or update the ReachMeNow voice-onboarding agent on ElevenLabs.

Idempotent. The agent's config (system prompt, tools, voice) lives in
`elevenlabs_agent_config.py`, version-controlled. Running this script:

  1. Lists existing Conversational AI agents on the account.
  2. If one already exists with the configured AGENT_NAME, PATCH-updates it
     in place so its ID stays stable.
  3. Otherwise creates a new agent and prints its ID.

Either way the resulting agent_id is printed as a copy-pasteable .env line.

Usage:
    cd chatbot && source venv/bin/activate
    python elevenlabs_setup_agent.py
"""
from __future__ import annotations

import json
import os
import sys

import requests

from config import GROQ_API_KEY  # noqa: F401 (loads .env)
from elevenlabs_agent_config import (
    AGENT_NAME,
    CLIENT_TOOLS,
    build_agent_payload,
    build_tool_payload,
)


ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1/convai"


def _api_key() -> str:
    key = os.getenv("ELEVENLABS_API_KEY")
    if not key:
        print("ERROR: ELEVENLABS_API_KEY is missing from chatbot/.env", file=sys.stderr)
        sys.exit(1)
    return key


def _headers() -> dict[str, str]:
    return {
        "xi-api-key": _api_key(),
        "Content-Type": "application/json",
    }


def _list_agents() -> list[dict]:
    """Return every Conversational AI agent on the account."""
    url = f"{ELEVENLABS_API_BASE}/agents"
    out: list[dict] = []
    cursor = None
    while True:
        params = {"page_size": 100}
        if cursor:
            params["cursor"] = cursor
        resp = requests.get(url, headers=_headers(), params=params, timeout=30)
        resp.raise_for_status()
        body = resp.json()
        agents = body.get("agents", body.get("data", []))
        out.extend(agents)
        cursor = body.get("next_cursor") or body.get("cursor")
        if not cursor:
            break
    return out


def _create_agent(payload: dict) -> str:
    url = f"{ELEVENLABS_API_BASE}/agents/create"
    resp = requests.post(url, headers=_headers(), json=payload, timeout=60)
    if resp.status_code >= 300:
        print("CREATE failed:", resp.status_code, file=sys.stderr)
        print(resp.text, file=sys.stderr)
        resp.raise_for_status()
    body = resp.json()
    return body.get("agent_id") or body.get("id")


def _update_agent(agent_id: str, payload: dict) -> None:
    """PATCH the agent in place so its ID stays the same."""
    url = f"{ELEVENLABS_API_BASE}/agents/{agent_id}"
    resp = requests.patch(url, headers=_headers(), json=payload, timeout=60)
    if resp.status_code >= 300:
        print("PATCH failed:", resp.status_code, file=sys.stderr)
        print(resp.text, file=sys.stderr)
        resp.raise_for_status()


def _list_tools() -> list[dict]:
    """Return every standalone tool registered on the workspace."""
    url = f"{ELEVENLABS_API_BASE}/tools"
    out: list[dict] = []
    cursor = None
    while True:
        params = {"page_size": 100}
        if cursor:
            params["cursor"] = cursor
        resp = requests.get(url, headers=_headers(), params=params, timeout=30)
        resp.raise_for_status()
        body = resp.json()
        out.extend(body.get("tools", body.get("data", [])))
        cursor = body.get("next_cursor") or body.get("cursor")
        if not cursor:
            break
    return out


def _create_tool(payload: dict) -> str:
    url = f"{ELEVENLABS_API_BASE}/tools"
    resp = requests.post(url, headers=_headers(), json=payload, timeout=30)
    if resp.status_code >= 300:
        print("TOOL CREATE failed:", resp.status_code, file=sys.stderr)
        print(resp.text, file=sys.stderr)
        resp.raise_for_status()
    body = resp.json()
    return body.get("id") or body.get("tool_id")


def _update_tool(tool_id: str, payload: dict) -> None:
    url = f"{ELEVENLABS_API_BASE}/tools/{tool_id}"
    resp = requests.patch(url, headers=_headers(), json=payload, timeout=30)
    if resp.status_code >= 300:
        print(f"TOOL PATCH ({tool_id}) failed:", resp.status_code, file=sys.stderr)
        print(resp.text, file=sys.stderr)
        resp.raise_for_status()


def _sync_tools() -> list[str]:
    """Make the workspace tools match CLIENT_TOOLS; return their IDs in order."""
    existing = _list_tools()
    by_name: dict[str, dict] = {}
    for t in existing:
        name = t.get("tool_config", {}).get("name") or t.get("name")
        if name:
            by_name[name] = t

    tool_ids: list[str] = []
    for tool in CLIENT_TOOLS:
        payload = build_tool_payload(tool)
        name = tool["name"]
        if name in by_name:
            tid = by_name[name].get("id") or by_name[name].get("tool_id")
            _update_tool(tid, payload)
            print(f"  ✓ tool updated: {name}  ({tid})")
        else:
            tid = _create_tool(payload)
            print(f"  ✓ tool created: {name}  ({tid})")
        tool_ids.append(tid)
    return tool_ids


def main() -> None:
    print("⌁ Syncing tools to /v1/convai/tools…")
    tool_ids = _sync_tools()
    print(f"⌁ Tool IDs: {tool_ids}\n")

    payload = build_agent_payload(tool_ids)

    print(f"⌁ Looking up existing agent named {AGENT_NAME!r}…")
    existing = _list_agents()
    match = next((a for a in existing if a.get("name") == AGENT_NAME), None)

    if match:
        agent_id = match.get("agent_id") or match.get("id")
        print(f"⌁ Found existing agent (id={agent_id}). Updating in place…")
        _update_agent(agent_id, payload)
        print("✓ Agent updated.\n")
    else:
        print("⌁ No existing agent found. Creating…")
        agent_id = _create_agent(payload)
        print(f"✓ Agent created with id={agent_id}.\n")

    print("─" * 64)
    print("Add (or update) this line in your env files:")
    print()
    print(f"   ELEVENLABS_AGENT_ID={agent_id}")
    print(f"   VITE_ELEVENLABS_AGENT_ID={agent_id}")
    print()
    print("Backend reads ELEVENLABS_AGENT_ID; the React app reads VITE_ELEVENLABS_AGENT_ID.")
    print("─" * 64)

    # Dump the payload that was sent, for debugging.
    debug_path = os.path.join(os.path.dirname(__file__), ".elevenlabs_last_payload.json")
    with open(debug_path, "w") as f:
        json.dump(payload, f, indent=2)
    print(f"\n(debug) full payload written to {debug_path}")


if __name__ == "__main__":
    main()
