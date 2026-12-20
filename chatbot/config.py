"""Centralised configuration loader.

Reads every required secret and tunable from environment variables (via
.env in development). Anything load-bearing is validated at import time
so the server fails loud at startup instead of mid-request.

Required env vars (server refuses to boot without them):
  DATABASE_URL          Postgres connection string (Supabase pooler URI)
  SUPABASE_JWT_SECRET   Supabase JWT secret, used to verify operator JWTs

Recommended in production:
  CORS_ALLOWED_ORIGINS  Comma-separated origins, e.g. https://reachmenow.app
  ENVIRONMENT           "production" | "staging" | "development"

External-service keys (the endpoints that use them will fail at call
time if missing, but the server still boots):
  NVIDIA_API_KEY        Embeddings provider (RAG)
  GROQ_API_KEY          Chat LLM provider (Llama 3.3 70B)
  PARALLEL_API_KEY      FindLeads + enrichment
  ELEVENLABS_API_KEY    Voice onboarding (optional)
"""
import os
import sys

from dotenv import load_dotenv

load_dotenv()


def _require(name: str) -> str:
    """Read an env var and abort if missing or blank.

    Use for secrets the server cannot safely run without. Fails closed
    (process exits) so we never start up in a half-configured state
    where requests silently bypass auth or talk to the wrong DB.
    """
    value = os.getenv(name)
    if not value or not value.strip():
        sys.stderr.write(
            f"\n[fatal] Required environment variable {name!r} is missing.\n"
            f"        Add it to chatbot/.env and restart the server.\n"
            f"        See chatbot/.env.example for the full list of expected vars.\n\n"
        )
        sys.exit(1)
    return value.strip()


ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()

DATABASE_URL = _require("DATABASE_URL")
SUPABASE_JWT_SECRET = _require("SUPABASE_JWT_SECRET")

# External-service keys: not required to boot, but the endpoints that
# need them will fail at call time. Leave as None so call sites can
# raise a clean 503 instead of a NoneType crash.
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
PARALLEL_API_KEY = os.getenv("PARALLEL_API_KEY")
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")

# Comma-separated origins allowed to call the chatbot API. Loose default
# for local dev; production deployments MUST set this to the real domain.
CORS_ALLOWED_ORIGINS = [
    o.strip() for o in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",") if o.strip()
]

# Production sanity check: if we're not on localhost AND CORS still
# allows localhost, refuse to start. Catches the classic "forgot to set
# CORS_ALLOWED_ORIGINS on first VPS deploy" mistake.
if ENVIRONMENT == "production":
    if any("localhost" in o or "127.0.0.1" in o for o in CORS_ALLOWED_ORIGINS):
        sys.stderr.write(
            "\n[fatal] ENVIRONMENT=production but CORS_ALLOWED_ORIGINS still "
            "contains localhost.\n"
            "        Set CORS_ALLOWED_ORIGINS to your real frontend domain(s) "
            "and restart.\n\n"
        )
        sys.exit(1)

NVIDIA_EMBEDDINGS_URL = "https://integrate.api.nvidia.com/v1/embeddings"
NVIDIA_EMBEDDING_MODEL = "nvidia/nv-embedqa-e5-v5"

COLLECTION_NAME = "persona_vectors"

# Lead qualification defaults
DEFAULT_MIN_BUDGET = 1000
DEFAULT_MAX_TIMELINE_WEEKS = 12
DEFAULT_QUALIFICATION_THRESHOLD = 70
