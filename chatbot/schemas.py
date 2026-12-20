"""Pydantic request/response schemas.

Every value here that originates from an HTTP client has a max length
or numeric range. Bounds are not just defensive — they're the cheapest
form of input validation in FastAPI, and they keep the LLM cost,
external API cost (Parallel, Groq, NVIDIA), and DB row size predictable.

When adding a new field, default to imposing a limit. The cost of being
slightly too strict is a 422 the user can recover from; the cost of
unbounded input is a quota burn, a DoS vector, or a slow OOM.
"""
from typing import Any, Dict, Optional

from pydantic import BaseModel, Field

# ── Shared bounds ───────────────────────────────────────────────────
# Centralised so reviewers can find every limit in one place.

UUID_MAX = 80                  # visitor_id is "visitor_<ts>_<rand>", longer than a UUID
MESSAGE_MAX = 2_000            # chat message body cap (~500 tokens-ish)
PROMPT_MAX = 8_000             # operator-supplied prompts / bios
SOURCE_MAX = 20_000            # raw text the operator pastes during onboarding
URL_MAX = 2_000                # generous to allow signed-URL-style query strings
OBJECTIVE_MAX = 500            # FindLeads search objective
ENTITY_TYPE_MAX = 80           # FindLeads entity-type label
ROLE_MAX = 80                  # operator role used for question generation
IDEAL_LEAD_MAX = 4_000         # ideal-lead description
MATCH_LIMIT_MAX = 25           # cap on FindLeads candidates per search


class PersonaCreate(BaseModel):
    """Body of POST /create-persona."""
    user_id: str = Field(..., min_length=1, max_length=UUID_MAX)
    personality_prompt: str = Field(..., min_length=1, max_length=PROMPT_MAX)


class ChatRequest(BaseModel):
    """Body of POST /chat. user_id identifies the operator whose persona
    the visitor is chatting with; visitor_id (optional) keeps per-visitor
    threads distinct. message is the visitor's latest text."""
    user_id: str = Field(..., min_length=1, max_length=UUID_MAX)
    message: str = Field(..., min_length=1, max_length=MESSAGE_MAX)
    visitor_id: Optional[str] = Field(None, max_length=UUID_MAX)


class ChatResponse(BaseModel):
    """Response shape for POST /chat. response is the operator persona's reply."""
    response: str
    user_id: str
    visitor_id: Optional[str] = None


class ProfileIngestRequest(BaseModel):
    """Body of POST /ingest-profile. profile_data is a free-form JSON
    blob mirroring the Supabase `profiles` row; the backend extracts
    bio/skills/work_items/etc. into vector-store chunks."""
    user_id: str = Field(..., min_length=1, max_length=UUID_MAX)
    profile_data: Dict[str, Any]


class FindLeadsRequest(BaseModel):
    """Body of POST /find-leads/search. objective is what the operator
    is looking for ('founders building AI agents in NYC') and flows to
    the external Parallel FindAll API."""
    user_id: str = Field(..., min_length=1, max_length=UUID_MAX)
    objective: str = Field(..., min_length=3, max_length=OBJECTIVE_MAX)
    entity_type: Optional[str] = Field(None, max_length=ENTITY_TYPE_MAX)
    match_limit: Optional[int] = Field(5, ge=1, le=MATCH_LIMIT_MAX)


class EnrichCandidateRequest(BaseModel):
    """Body of POST /find-leads/enrich. Pairs a candidate (by index)
    with the search it belongs to."""
    findall_id: str = Field(..., min_length=1, max_length=UUID_MAX)
    candidate_index: int = Field(..., ge=0, le=200)


class OnboardingExtractRequest(BaseModel):
    """Source text the user pasted in the magic-input step.

    source_type is informational ('linkedin' | 'resume' | 'description');
    the backend uses the same Groq extraction prompt for all three.
    """
    source: str = Field(..., min_length=1, max_length=SOURCE_MAX)
    source_type: Optional[str] = Field("description", max_length=40)


class OnboardingUrlRequest(BaseModel):
    """Body of POST /onboarding/extract/url. The backend fetches the
    URL and runs the same extraction pipeline as the paste path."""
    url: str = Field(..., min_length=8, max_length=URL_MAX)


class GenerateOnboardingQuestionsRequest(BaseModel):
    """Body of POST /generate-onboarding-questions."""
    role: str = Field(..., min_length=1, max_length=ROLE_MAX)
    known_context: Optional[str] = Field("", max_length=PROMPT_MAX)


class GenerateQuestionsRequest(BaseModel):
    """Body of POST /generate-screening-questions."""
    role: str = Field(..., min_length=1, max_length=ROLE_MAX)
    ideal_lead_description: Optional[str] = Field("", max_length=IDEAL_LEAD_MAX)
