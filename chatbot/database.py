import json
import uuid
from contextlib import contextmanager
from datetime import datetime
from typing import Optional

from langchain_postgres import PGVector
from sqlalchemy import Column, DateTime, Integer, String, Text, create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from config import COLLECTION_NAME, DATABASE_URL
from embeddings import NvidiaEmbeddings


# Vector store (used by RAG layer).
#
# Both objects are wrapped in a lazy proxy so importing this module — and
# therefore booting the server — does NOT require NVIDIA_API_KEY or eager
# pgvector setup. They construct on first real attribute access, so only the
# RAG/embedding endpoints fail (cleanly, at call time) when the key is
# absent, instead of the whole process refusing to start.
class _Lazy:
    """Defers construction of a wrapped object until first attribute access."""

    def __init__(self, factory):
        self._factory = factory
        self._obj = None

    def _resolve(self):
        if self._obj is None:
            self._obj = self._factory()
        return self._obj

    def __getattr__(self, name):
        return getattr(self._resolve(), name)


embeddings = _Lazy(NvidiaEmbeddings)
vector_store = _Lazy(lambda: PGVector(
    embeddings=embeddings._resolve(),
    collection_name=COLLECTION_NAME,
    connection=DATABASE_URL,
    use_jsonb=True,
))


# Conversation History Database Setup
Base = declarative_base()


class ConversationMessage(Base):
    __tablename__ = "conversation_messages"

    id = Column(String, primary_key=True)
    user_id = Column(String, index=True)  # Chat history ID (visitor_id or user_id)
    role = Column(String)  # "user" or "assistant"
    content = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)


class LeadQualification(Base):
    __tablename__ = "lead_qualifications"

    id = Column(String, primary_key=True)
    profile_owner_id = Column(String, index=True)
    visitor_id = Column(String, index=True)
    project_description = Column(Text, nullable=True)
    budget_range = Column(String, nullable=True)
    timeline = Column(String, nullable=True)
    requirements = Column(Text, nullable=True)
    is_qualified = Column(String, default="in_progress")
    qualification_score = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class UserQualificationSettings(Base):
    """User-defined qualification criteria for leads"""
    __tablename__ = "user_qualification_settings"

    id = Column(String, primary_key=True)
    user_id = Column(String, index=True, unique=True)
    min_budget = Column(Integer, default=1000)
    max_timeline_weeks = Column(Integer, default=12)
    qualification_score_threshold = Column(Integer, default=70)
    auto_respond = Column(String, default="manual")
    welcome_message = Column(Text, nullable=True)
    qualification_questions = Column(Text, nullable=True)  # JSON-encoded list
    booking_link = Column(String, nullable=True)
    # Free-form prose describing the operator's ideal lead. Fed into
    # the persona prompt + RAG chunks so the bot can self-screen.
    ideal_lead_description = Column(Text, nullable=True)
    # AI-driven onboarding deep-dive Q&A. List of {question, answer}
    # objects collected during the niche-aware onboarding step. Folded
    # into the persona prompt as OPERATOR CONTEXT so the bot can answer
    # nuanced visitor questions in the operator's voice.
    operator_qa = Column(Text, nullable=True)  # JSON-encoded list
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class ProspectSearch(Base):
    """A FindAll search the user has run via Parallel."""
    __tablename__ = "prospect_searches"

    id = Column(String, primary_key=True)
    user_id = Column(String, index=True)
    objective = Column(Text)
    entity_type = Column(String, nullable=True)
    findall_id = Column(String, index=True)
    status = Column(String, default="pending")  # pending | running | completed | failed
    candidates = Column(JSONB, nullable=True)   # list[{name, url, description, ...}]
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


engine = create_engine(DATABASE_URL)
Base.metadata.create_all(engine)
SessionLocal = sessionmaker(bind=engine)

# Schema changes after the initial create_all() (eg. new columns) are
# managed by SQL files in chatbot/migrations/ — run them once against
# the chatbot DB via psql or Supabase Studio. Do NOT add startup-time
# ALTER TABLEs here; they race on multi-worker boots and break if the
# DB user lacks ALTER permissions.


@contextmanager
def db_session():
    """Context manager that opens a SQLAlchemy session and ensures it closes."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def _lead_to_dict(lead: LeadQualification) -> dict:
    return {
        "id": lead.id,
        "visitor_id": lead.visitor_id,
        "project_description": lead.project_description,
        "budget_range": lead.budget_range,
        "timeline": lead.timeline,
        "requirements": lead.requirements,
        "is_qualified": lead.is_qualified,
        "qualification_score": lead.qualification_score,
        "created_at": lead.created_at.isoformat() if lead.created_at else None,
    }


def save_message(user_id: str, role: str, content: str) -> None:
    """Save a message to conversation history."""
    with db_session() as session:
        session.add(ConversationMessage(
            id=str(uuid.uuid4()),
            user_id=user_id,
            role=role,
            content=content,
        ))
        session.commit()


def get_conversation_history(chat_id: str, limit: int = 10) -> list:
    """Retrieve conversation history in chronological order."""
    with db_session() as session:
        messages = (
            session.query(ConversationMessage)
            .filter(ConversationMessage.user_id == chat_id)
            .order_by(ConversationMessage.timestamp.desc())
            .limit(limit)
            .all()
        )
        return [{"role": m.role, "content": m.content} for m in reversed(messages)]


def save_lead_qualification(profile_owner_id: str, visitor_id: str, data: dict) -> None:
    """Insert or update lead qualification data."""
    with db_session() as session:
        existing = session.query(LeadQualification).filter(
            LeadQualification.profile_owner_id == profile_owner_id,
            LeadQualification.visitor_id == visitor_id,
        ).first()

        if existing:
            for key, value in data.items():
                if hasattr(existing, key):
                    setattr(existing, key, value)
            existing.updated_at = datetime.utcnow()
        else:
            session.add(LeadQualification(
                id=str(uuid.uuid4()),
                profile_owner_id=profile_owner_id,
                visitor_id=visitor_id,
                **data,
            ))
        session.commit()


def get_lead_qualification(profile_owner_id: str, visitor_id: str) -> Optional[dict]:
    """Get lead qualification data for a visitor (or None)."""
    with db_session() as session:
        lead = session.query(LeadQualification).filter(
            LeadQualification.profile_owner_id == profile_owner_id,
            LeadQualification.visitor_id == visitor_id,
        ).first()
        return _lead_to_dict(lead) if lead else None


_SETTINGS_FIELDS = (
    "min_budget",
    "max_timeline_weeks",
    "qualification_score_threshold",
    "auto_respond",
    "welcome_message",
    "booking_link",
    "ideal_lead_description",
)


def save_user_qualification_settings(user_id: str, settings: dict) -> None:
    """Save or update user qualification settings."""
    with db_session() as session:
        existing = session.query(UserQualificationSettings).filter(
            UserQualificationSettings.user_id == user_id
        ).first()

        if existing:
            for field in _SETTINGS_FIELDS:
                if field in settings:
                    setattr(existing, field, settings[field])
            if "qualification_questions" in settings:
                existing.qualification_questions = json.dumps(settings["qualification_questions"])
            if "operator_qa" in settings:
                existing.operator_qa = json.dumps(settings["operator_qa"] or [])
            existing.updated_at = datetime.utcnow()
        else:
            session.add(UserQualificationSettings(
                id=str(uuid.uuid4()),
                user_id=user_id,
                min_budget=settings.get("min_budget", 1000),
                max_timeline_weeks=settings.get("max_timeline_weeks", 12),
                qualification_score_threshold=settings.get("qualification_score_threshold", 70),
                auto_respond=settings.get("auto_respond", "manual"),
                welcome_message=settings.get("welcome_message"),
                qualification_questions=json.dumps(settings.get("qualification_questions", [])),
                booking_link=settings.get("booking_link"),
                ideal_lead_description=settings.get("ideal_lead_description"),
                operator_qa=json.dumps(settings.get("operator_qa") or []),
            ))
        session.commit()


def get_user_qualification_settings(user_id: str) -> Optional[dict]:
    """Get user qualification settings (or None)."""
    with db_session() as session:
        settings = session.query(UserQualificationSettings).filter(
            UserQualificationSettings.user_id == user_id
        ).first()
        if not settings:
            return None
        try:
            operator_qa = json.loads(settings.operator_qa) if settings.operator_qa else []
        except Exception:
            operator_qa = []
        return {
            "user_id": settings.user_id,
            "min_budget": settings.min_budget,
            "max_timeline_weeks": settings.max_timeline_weeks,
            "qualification_score_threshold": settings.qualification_score_threshold,
            "auto_respond": settings.auto_respond,
            "welcome_message": settings.welcome_message,
            "qualification_questions": json.loads(settings.qualification_questions) if settings.qualification_questions else [],
            "booking_link": settings.booking_link,
            "ideal_lead_description": settings.ideal_lead_description,
            "operator_qa": operator_qa,
        }


def get_all_leads_for_user(user_id: str, status: Optional[str] = None) -> list:
    """Get all leads for a user (for dashboard)."""
    with db_session() as session:
        query = session.query(LeadQualification).filter(
            LeadQualification.profile_owner_id == user_id
        )
        if status:
            query = query.filter(LeadQualification.is_qualified == status)
        leads = query.order_by(LeadQualification.created_at.desc()).all()
        return [_lead_to_dict(lead) for lead in leads]


def _search_to_dict(s: ProspectSearch) -> dict:
    return {
        "id": s.id,
        "user_id": s.user_id,
        "objective": s.objective,
        "entity_type": s.entity_type,
        "findall_id": s.findall_id,
        "status": s.status,
        "candidates": s.candidates or [],
        "error": s.error,
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "updated_at": s.updated_at.isoformat() if s.updated_at else None,
    }


def create_prospect_search(
    search_id: str, user_id: str, objective: str, entity_type: Optional[str], findall_id: str
) -> dict:
    """Insert a new prospect search row in 'running' state."""
    with db_session() as session:
        row = ProspectSearch(
            id=search_id,
            user_id=user_id,
            objective=objective,
            entity_type=entity_type,
            findall_id=findall_id,
            status="running",
        )
        session.add(row)
        session.commit()
        session.refresh(row)
        return _search_to_dict(row)


def update_prospect_search(
    findall_id: str,
    status: str,
    candidates: Optional[list] = None,
    error: Optional[str] = None,
) -> Optional[dict]:
    """Update a prospect search by Parallel findall_id."""
    with db_session() as session:
        row = session.query(ProspectSearch).filter(
            ProspectSearch.findall_id == findall_id
        ).first()
        if not row:
            return None
        row.status = status
        if candidates is not None:
            row.candidates = candidates
        if error is not None:
            row.error = error
        row.updated_at = datetime.utcnow()
        session.commit()
        session.refresh(row)
        return _search_to_dict(row)


def get_prospect_search_by_findall_id(findall_id: str) -> Optional[dict]:
    with db_session() as session:
        row = session.query(ProspectSearch).filter(
            ProspectSearch.findall_id == findall_id
        ).first()
        return _search_to_dict(row) if row else None


def get_prospect_searches_for_user(user_id: str) -> list:
    with db_session() as session:
        rows = (
            session.query(ProspectSearch)
            .filter(ProspectSearch.user_id == user_id)
            .order_by(ProspectSearch.created_at.desc())
            .all()
        )
        return [_search_to_dict(r) for r in rows]


def update_candidate_enrichment(
    findall_id: str, candidate_index: int, enrichment: dict
) -> Optional[dict]:
    """Merge enrichment data onto a single candidate inside a ProspectSearch.

    Mutates the JSONB list in place via reassignment so SQLAlchemy detects the
    change (assigning a new list is the safest pattern for mutable JSONB columns).
    """
    with db_session() as session:
        row = session.query(ProspectSearch).filter(
            ProspectSearch.findall_id == findall_id
        ).first()
        if not row or not row.candidates:
            return None
        candidates = list(row.candidates)
        if candidate_index < 0 or candidate_index >= len(candidates):
            return None
        existing = dict(candidates[candidate_index] or {})
        existing_enrichment = dict(existing.get("enrichment") or {})
        existing_enrichment.update(enrichment)
        existing["enrichment"] = existing_enrichment
        candidates[candidate_index] = existing
        row.candidates = candidates
        row.updated_at = datetime.utcnow()
        session.commit()
        session.refresh(row)
        return _search_to_dict(row)


def find_candidate_index_by_run_id(findall_id: str, run_id: str) -> Optional[int]:
    """Locate which candidate inside a ProspectSearch owns a given task_run_id."""
    with db_session() as session:
        row = session.query(ProspectSearch).filter(
            ProspectSearch.findall_id == findall_id
        ).first()
        if not row or not row.candidates:
            return None
        for i, c in enumerate(row.candidates):
            enr = (c or {}).get("enrichment") or {}
            if enr.get("task_run_id") == run_id:
                return i
        return None


def count_user_enrichments(user_id: str) -> int:
    """Count enrichments the user has ever started/completed (anything not failed).

    Used to enforce the free-tier hard cap. Walks every ProspectSearch the user
    owns and tallies candidates whose enrichment.status is 'running' or
    'completed'.
    """
    with db_session() as session:
        rows = session.query(ProspectSearch).filter(
            ProspectSearch.user_id == user_id
        ).all()
        total = 0
        for r in rows:
            for c in (r.candidates or []):
                status = ((c or {}).get("enrichment") or {}).get("status")
                if status in ("running", "completed"):
                    total += 1
        return total
