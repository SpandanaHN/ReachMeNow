"""ReachMeNow chatbot API — FastAPI entrypoint.

Wires up middlewares, exception handlers, rate limiter, and every
HTTP endpoint. Business logic lives in adjacent modules; this file is
mainly composition.

Layered concerns (in execution order on a request):
  1. SecurityHeadersMiddleware — defensive HTTP headers
  2. CORSMiddleware             — origin allowlist
  3. RequestIdMiddleware        — UUID per request, returned + logged
  4. slowapi limiter            — IP / JWT-keyed rate limits
  5. Auth deps (see auth.py)    — JWT verification on protected routes
  6. Ownership checks           — resource-level authz (see ownership.py)
  7. Handler                    — actual business logic
  8. errors.py handler          — catches anything that leaks, returns
                                  a sanitized {detail, request_id}

Run: `uvicorn app:app --reload --port 8000`
"""
from __future__ import annotations

import logging
import time
import uuid

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from auth import require_user, require_user_matches, require_user_matches_body
from config import (
    CORS_ALLOWED_ORIGINS,
    DEFAULT_MAX_TIMELINE_WEEKS,
    DEFAULT_MIN_BUDGET,
    DEFAULT_QUALIFICATION_THRESHOLD,
)
from database import (
    count_user_enrichments,
    create_prospect_search,
    find_candidate_index_by_run_id,
    get_all_leads_for_user,
    get_lead_qualification,
    get_prospect_searches_for_user,
    get_user_qualification_settings,
    save_message,
    save_user_qualification_settings,
    update_candidate_enrichment,
    update_prospect_search,
    vector_store,
)
from errors import install_exception_handlers
from rate_limits import (
    RATE_CHAT,
    RATE_EXTRACT,
    RATE_FIND_LEADS_ENRICH,
    RATE_FIND_LEADS_SEARCH,
    RATE_GENERATE,
    limiter,
)
from logging_setup import get_logger
from middleware import RequestIdMiddleware, SecurityHeadersMiddleware
from onboarding_extract import (
    ExtractionError,
    extract_links_from_file,
    extract_profile_from_text,
    extract_text_from_file,
    extract_text_from_url,
)
from ownership import assert_owns_prospect_search
from parallel_enrich import get_enrichment_status, start_enrichment
from parallel_service import get_findall_status, start_findall
from personality import chunk_profile_data, generate_personality_prompt
from published_profile import is_published_profile
from question_generator import generate_onboarding_questions, generate_screening_questions
from rag_service import chat_with_persona, save_persona, save_profile_chunks
from schemas import (
    ChatRequest,
    ChatResponse,
    EnrichCandidateRequest,
    FindLeadsRequest,
    GenerateOnboardingQuestionsRequest,
    GenerateQuestionsRequest,
    OnboardingExtractRequest,
    OnboardingUrlRequest,
    PersonaCreate,
    ProfileIngestRequest,
)
from upload_validation import UploadRejected, validate_upload

api_log = get_logger("find-leads.api", "[api]")
log = logging.getLogger("chatbot.app")

# Free-tier hard cap on FindLeads enrichments per user. Lives here
# rather than config.py because it's a product decision, not a
# deploy-time tunable.
FREE_ENRICHMENT_LIMIT = 10


# ─── App + middleware stack ──────────────────────────────────────────

app = FastAPI(
    title="ReachMeNow Chatbot API",
    description="Persona-driven chat + lead qualification + outbound lead discovery.",
)

# Middlewares execute in REVERSE order of registration on the way IN,
# and FORWARD order on the way OUT. Order chosen so security headers
# land on every response (including CORS preflights), and the request
# id is set before any business logic logs.
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-Id"],
    expose_headers=["X-Request-Id"],
)
app.add_middleware(RequestIdMiddleware)

# Rate limiter — slowapi attaches to app.state for the decorators to
# discover, and registers its own 429 handler.
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Catch-all + validation handlers (must be registered AFTER slowapi
# so its 429 handler keeps its specific shape).
install_exception_handlers(app)


@app.on_event("startup")
async def startup_event() -> None:
    """Log a one-line env summary on boot. Helps catch the classic
    'forgot to export NVIDIA_API_KEY on the VPS' mistake."""
    from config import DATABASE_URL, ENVIRONMENT, GROQ_API_KEY, NVIDIA_API_KEY
    log.info(
        "ReachMeNow chatbot starting [env=%s db=%s groq=%s nvidia=%s]",
        ENVIRONMENT,
        "ok" if DATABASE_URL else "MISSING",
        "ok" if GROQ_API_KEY else "MISSING",
        "ok" if NVIDIA_API_KEY else "MISSING",
    )


# ─── Health / diagnostic ─────────────────────────────────────────────

@app.get("/")
async def health() -> dict:
    """Liveness probe. Returns 200 if the process is alive."""
    return {"status": "running", "service": "persona-chatbot"}


@app.get("/test-nvidia")
async def test_nvidia(_: str = Depends(require_user)) -> dict:
    """Verify NVIDIA API connectivity for the embeddings provider.

    Authenticated so we don't expose the embedding cost to anonymous
    callers. The response is intentionally small (length, not vector).
    """
    from embeddings import NvidiaEmbeddings
    result = NvidiaEmbeddings().embed_query("test")
    return {
        "status": "success",
        "embedding_length": len(result),
        "message": "NVIDIA API is working",
    }


# ─── Persona ingest ──────────────────────────────────────────────────

@app.post("/create-persona")
async def create_persona(
    data: PersonaCreate,
    auth_user_id: str = Depends(require_user_matches_body),
) -> dict:
    """Create a persona from raw text. Legacy endpoint, kept for the
    older manual onboarding path that bypassed magic extraction."""
    if data.user_id != auth_user_id:
        raise HTTPException(status_code=403, detail="You can't modify another user's data.")
    save_persona(data.user_id, data.personality_prompt)
    return {"message": "persona saved successfully"}


@app.post("/ingest-profile")
async def ingest_profile(
    data: ProfileIngestRequest,
    auth_user_id: str = Depends(require_user_matches_body),
) -> dict:
    """Ingest a user profile after onboarding: chunk + store in pgvector.

    Also folds in the operator's qualification settings (ideal-lead
    description in particular) so the bot has the same context the
    voice agent collects during conversation.
    """
    if data.user_id != auth_user_id:
        raise HTTPException(status_code=403, detail="You can't modify another user's data.")

    user_id = data.user_id
    profile_data = data.profile_data
    profile_data["id"] = user_id

    # Merge qualification settings (lives in the chatbot DB, not
    # Supabase) so the full knowledge base — ideal-lead description,
    # numeric criteria, screening questions, welcome message —
    # reaches the persona prompt and RAG chunks. Failures here are
    # non-fatal: operators who skipped Step 5 still get a working bot
    # from profile data alone.
    try:
        qual = get_user_qualification_settings(user_id) or {}
        for key in (
            "ideal_lead_description",
            "min_budget",
            "max_timeline_weeks",
            "qualification_score_threshold",
            "qualification_questions",
            "welcome_message",
            "operator_qa",
        ):
            if qual.get(key) is not None:
                profile_data[key] = qual[key]
    except Exception as e:
        log.warning("ingest-profile: could not merge qualification settings: %s", e)

    personality_prompt = generate_personality_prompt(profile_data)
    chunks = chunk_profile_data(profile_data)

    save_persona(user_id, personality_prompt, metadata={"type": "personality"})
    save_profile_chunks(chunks)

    return {
        "message": "Profile ingested successfully",
        "user_id": user_id,
        "chunks_created": len(chunks),
        "personality_summary": (
            personality_prompt[:200] + "..."
            if len(personality_prompt) > 200 else personality_prompt
        ),
    }


# ─── Onboarding extraction ───────────────────────────────────────────

@app.post("/onboarding/extract")
@limiter.limit(RATE_EXTRACT)
async def onboarding_extract(
    request: Request,
    data: OnboardingExtractRequest,
    _: str = Depends(require_user),
) -> dict:
    """Magic-input: turn pasted text into a typed ReachMeNow profile."""
    try:
        profile = extract_profile_from_text(
            source=data.source,
            source_type=data.source_type or "description",
        )
        return {"profile": profile}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except ExtractionError as ee:
        raise HTTPException(status_code=400, detail=str(ee))


@app.post("/onboarding/extract/file")
@limiter.limit(RATE_EXTRACT)
async def onboarding_extract_file(
    request: Request,
    file: UploadFile = File(...),
    _: str = Depends(require_user),
) -> dict:
    """Magic-input: upload PDF/DOCX/TXT, validate, extract text, run Groq.

    File validation happens BEFORE the parser sees the bytes — magic
    bytes via `filetype`, per-type byte cap, UTF-8 check for text. See
    upload_validation.py for the allowlist.
    """
    data = await file.read()
    filename = file.filename or ""

    try:
        ext = validate_upload(filename, data)
    except UploadRejected as ur:
        raise HTTPException(status_code=400, detail=str(ur))

    # Re-stamp the filename so the downstream dispatcher sees the
    # canonical extension, not whatever the client uploaded as.
    safe_filename = f"upload.{ext}"
    try:
        text = extract_text_from_file(safe_filename, data)
        hyperlinks = extract_links_from_file(safe_filename, data)
    except ExtractionError as ee:
        raise HTTPException(status_code=400, detail=str(ee))

    profile = extract_profile_from_text(
        source=text,
        source_type="resume",
        detected_urls=hyperlinks,
    )
    return {"profile": profile, "source_chars": len(text), "hyperlinks_found": len(hyperlinks)}


@app.post("/onboarding/extract/url")
@limiter.limit(RATE_EXTRACT)
async def onboarding_extract_url(
    request: Request,
    data: OnboardingUrlRequest,
    _: str = Depends(require_user),
) -> dict:
    """Magic-input: fetch a URL, strip HTML→text, run Groq extraction.

    LinkedIn typically hits a login wall; we return a clear 400 in
    that case so the frontend can ask the user to paste their About
    section instead.
    """
    try:
        text = extract_text_from_url(data.url)
    except ExtractionError as ee:
        raise HTTPException(status_code=400, detail=str(ee))
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

    source_type = "linkedin" if "linkedin.com" in (data.url or "").lower() else "description"
    profile = extract_profile_from_text(source=text, source_type=source_type)
    return {"profile": profile, "source_chars": len(text)}


# ─── Chat (visitor-facing, intentionally unauthenticated) ────────────

@app.post("/chat")
@limiter.limit(RATE_CHAT)
async def chat(request: Request, data: ChatRequest) -> ChatResponse:
    """Chat with an operator's persona.

    Anonymous endpoint by design — visitors don't have a Supabase JWT.
    Two layers of protection apply instead:

      1. The `user_id` MUST belong to a published profile (verified
         via Supabase RLS through the public anon key). Blocks
         scripted abuse against unpublished UUIDs.
      2. Rate limited per IP via `limits.RATE_CHAT`.

    Length caps on `message` are enforced by the Pydantic schema.
    """
    if not is_published_profile(data.user_id):
        raise HTTPException(status_code=404, detail="Profile not available.")

    chat_history_id = data.visitor_id or data.user_id
    save_message(chat_history_id, "user", data.message)

    response = chat_with_persona(
        data.user_id, data.message, visitor_id=chat_history_id
    )

    save_message(chat_history_id, "assistant", response)
    return ChatResponse(
        response=response,
        user_id=data.user_id,
        visitor_id=data.visitor_id,
    )


# ─── Persona maintenance ─────────────────────────────────────────────

@app.delete("/clear-persona/{user_id}")
async def clear_persona(user_id: str, _: str = Depends(require_user_matches)) -> dict:
    """Clear all persona vectors for a user. Used during account deletion."""
    vector_store.delete(filter={"user_id": user_id})
    return {"message": f"Persona data cleared for user {user_id}"}


@app.get("/profile-status/{user_id}")
async def profile_status(user_id: str, _: str = Depends(require_user_matches)) -> dict:
    """Whether a user has any persona vectors ingested."""
    retriever = vector_store.as_retriever(
        search_kwargs={"k": 1, "filter": {"user_id": user_id}}
    )
    docs = retriever.invoke("test")
    return {
        "user_id": user_id,
        "has_persona_data": len(docs) > 0,
        "document_count": len(docs),
    }


# ─── Lead qualification ──────────────────────────────────────────────

@app.get("/lead-status/{user_id}/{visitor_id}")
async def lead_status(
    user_id: str,
    visitor_id: str,
    _: str = Depends(require_user_matches),
) -> dict:
    """Lead qualification snapshot for one visitor → one operator."""
    lead = get_lead_qualification(user_id, visitor_id)
    return {"has_lead_data": bool(lead), "lead": lead}


@app.post("/qualification-settings/{user_id}")
async def save_qualification_settings(
    user_id: str,
    settings: dict,
    _: str = Depends(require_user_matches),
) -> dict:
    """Persist the operator's qualification config."""
    save_user_qualification_settings(user_id, settings)
    return {"message": "Qualification settings saved successfully"}


@app.post("/generate-onboarding-questions")
@limiter.limit(RATE_GENERATE)
async def generate_onboarding(
    request: Request,
    data: GenerateOnboardingQuestionsRequest,
    _: str = Depends(require_user),
) -> dict:
    """Synthesize niche-aware deep-dive questions for onboarding.

    Called by manual Step 4 and by MagicConfirm so the platform asks
    role-specific follow-ups (Coach vs Developer vs Founder).
    """
    questions = generate_onboarding_questions(
        role=data.role,
        known_context=data.known_context or "",
    )
    return {"questions": questions}


@app.post("/generate-screening-questions")
@limiter.limit(RATE_GENERATE)
async def generate_questions(
    request: Request,
    data: GenerateQuestionsRequest,
    _: str = Depends(require_user),
) -> dict:
    """Synthesize niche-aware screening questions from role + ideal-lead prose."""
    questions = generate_screening_questions(
        role=data.role,
        ideal_lead=data.ideal_lead_description or "",
    )
    return {"questions": questions}


@app.get("/qualification-settings/{user_id}")
async def get_qualification_settings(
    user_id: str,
    _: str = Depends(require_user_matches),
) -> dict:
    """Get qualification settings, returning sensible defaults if unset."""
    settings = get_user_qualification_settings(user_id)
    if settings:
        return settings
    return {
        "min_budget": DEFAULT_MIN_BUDGET,
        "max_timeline_weeks": DEFAULT_MAX_TIMELINE_WEEKS,
        "qualification_score_threshold": DEFAULT_QUALIFICATION_THRESHOLD,
        "auto_respond": "manual",
        "welcome_message": None,
        "qualification_questions": [],
        "booking_link": None,
    }


@app.get("/leads/{user_id}")
async def get_user_leads(
    user_id: str,
    status: str = None,
    _: str = Depends(require_user_matches),
) -> dict:
    """List all leads for a user (dashboard view)."""
    leads = get_all_leads_for_user(user_id, status)
    return {"user_id": user_id, "leads": leads, "count": len(leads)}


# ─── FindAll lead discovery (Parallel) ───────────────────────────────

@app.post("/find-leads/search")
@limiter.limit(RATE_FIND_LEADS_SEARCH)
async def find_leads_search(
    request: Request,
    data: FindLeadsRequest,
    auth_user_id: str = Depends(require_user_matches_body),
) -> dict:
    """Kick off a Parallel FindAll run and persist the search row."""
    if data.user_id != auth_user_id:
        raise HTTPException(status_code=403, detail="You can't search for another user.")

    t0 = time.monotonic()
    api_log.info(
        "POST /find-leads/search  user=%s objective=%r",
        data.user_id, data.objective[:60],
    )
    findall_id = start_findall(
        objective=data.objective,
        entity_type=data.entity_type,
        # Free tier hard cap: 5 leads per search.
        match_limit=min(data.match_limit or 5, 5),
    )
    row = create_prospect_search(
        search_id=str(uuid.uuid4()),
        user_id=data.user_id,
        objective=data.objective,
        entity_type=data.entity_type,
        findall_id=findall_id,
    )
    api_log.info(
        "POST /find-leads/search  → 200  findall_id=%s in %.2fs",
        findall_id, time.monotonic() - t0,
    )
    return row


@app.get("/find-leads/status/{findall_id}")
async def find_leads_status(
    findall_id: str,
    auth_user_id: str = Depends(require_user),
) -> dict:
    """Poll a FindAll run. Ownership-checked: callers can only poll
    their own searches (audit H2)."""
    row = assert_owns_prospect_search(findall_id, auth_user_id)

    # Already finished: return cached (no Parallel hit).
    if row["status"] in ("completed", "failed"):
        return row

    poll = get_findall_status(findall_id)
    updated = update_prospect_search(
        findall_id=findall_id,
        status=poll["status"],
        candidates=poll["candidates"] if poll["status"] == "completed" else None,
        error=poll.get("error"),
    )
    return updated or row


@app.get("/find-leads/history/{user_id}")
async def find_leads_history(
    user_id: str,
    _: str = Depends(require_user_matches),
) -> dict:
    """List every prospect search the user has run."""
    searches = get_prospect_searches_for_user(user_id)
    return {"searches": searches}


@app.post("/find-leads/enrich")
@limiter.limit(RATE_FIND_LEADS_ENRICH)
async def find_leads_enrich(
    request: Request,
    data: EnrichCandidateRequest,
    auth_user_id: str = Depends(require_user),
) -> dict:
    """Kick off enrichment for a single candidate inside a search.

    Ownership-checked: the caller must own the search (audit H2).
    Quota-checked: free-tier hard cap on total enrichments per user.
    """
    search = assert_owns_prospect_search(data.findall_id, auth_user_id)
    candidates = search.get("candidates") or []
    if data.candidate_index < 0 or data.candidate_index >= len(candidates):
        raise HTTPException(status_code=400, detail="candidate_index out of range")

    # Free-tier hard cap. Only blocks rows the user hasn't already started.
    existing = ((candidates[data.candidate_index] or {}).get("enrichment") or {}).get("status")
    if existing not in ("running", "completed"):
        used = count_user_enrichments(search["user_id"])
        if used >= FREE_ENRICHMENT_LIMIT:
            raise HTTPException(
                status_code=429,
                detail=(
                    f"Enrichment limit reached ({FREE_ENRICHMENT_LIMIT} on the free plan). "
                    "Upgrade to enrich more leads."
                ),
            )

    candidate = candidates[data.candidate_index]
    run_id = start_enrichment(candidate=candidate, objective=search.get("objective") or "")
    updated = update_candidate_enrichment(
        findall_id=data.findall_id,
        candidate_index=data.candidate_index,
        enrichment={"status": "running", "task_run_id": run_id, "error": None},
    )
    return {"task_run_id": run_id, "search": updated}


@app.get("/find-leads/enrich/quota/{user_id}")
async def find_leads_enrich_quota(
    user_id: str,
    _: str = Depends(require_user_matches),
) -> dict:
    """Current free-tier enrichment usage for a user."""
    used = count_user_enrichments(user_id)
    return {
        "used": used,
        "limit": FREE_ENRICHMENT_LIMIT,
        "remaining": max(0, FREE_ENRICHMENT_LIMIT - used),
    }


@app.get("/find-leads/enrich/status/{findall_id}/{run_id}")
async def find_leads_enrich_status(
    findall_id: str,
    run_id: str,
    auth_user_id: str = Depends(require_user),
) -> dict:
    """Poll enrichment for a candidate. Ownership-checked (audit H2)."""
    assert_owns_prospect_search(findall_id, auth_user_id)

    idx = find_candidate_index_by_run_id(findall_id, run_id)
    if idx is None:
        raise HTTPException(status_code=404, detail="Enrichment run not found")

    poll = get_enrichment_status(run_id)
    enrichment: dict = {
        "status": poll["status"],
        "task_run_id": run_id,
        "error": poll.get("error"),
    }
    if poll["status"] == "completed":
        enrichment.update(poll.get("data") or {})
    updated = update_candidate_enrichment(findall_id, idx, enrichment)
    return {"task_run_id": run_id, "status": poll["status"], "search": updated}
