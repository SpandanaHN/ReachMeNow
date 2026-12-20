"""AI-generated screening questions tailored to operator role + audience.

Given the operator's role (Coach, Founder, Developer, etc.) and their
free-form description of their ideal lead, ask Groq to compose 4 to 6
screening questions the chatbot should learn answers to before offering
a booking slot.

The point: the chatbot's qualifying flow is only as good as the
questions it asks. A Coach screening for leadership-coaching clients
needs different questions than a Developer screening for fractional
engineering work. Hand-curated presets cover the common case; this is
the personalised-on-demand path for everything else.
"""
from typing import List

from langchain_core.prompts import ChatPromptTemplate
from langchain_groq import ChatGroq
from pydantic import BaseModel, Field

from config import GROQ_API_KEY


class GeneratedQuestions(BaseModel):
    """Structured output Groq must return: a list of screening questions."""
    questions: List[str] = Field(
        description="Between 4 and 6 short screening questions. Each one open-ended (not yes/no), under 18 words, written in the first person as if the operator's chatbot would ask it.",
    )


_SYSTEM = """You are designing screening questions for a professional's AI chatbot.
The chatbot's job is to qualify inbound visitors before letting them book a session
with the operator. You will be given:
  - The operator's ROLE (e.g. Coach, Founder, Developer)
  - The operator's IDEAL_LEAD description (who they want to work with)

Generate 4 to 6 screening questions the chatbot should ask. The questions must:
  - Be specific to this operator's role and described audience — not generic
  - Surface fit signals the operator actually cares about (commitment, budget,
    scope, decision-maker, timing, problem clarity, depending on the role)
  - Be open-ended (not yes/no) so the visitor's answer reveals real information
  - Sound like the operator is asking, written in first person ("What are you
    building?", not "What is the visitor building?")
  - Stay under 18 words each
  - Not duplicate each other — each question should pull a different signal

Do NOT include any commentary. Return only the structured list of questions."""

_USER = """ROLE: {role}

IDEAL_LEAD:
{ideal_lead}

Generate the screening questions now."""


_llm = ChatGroq(
    groq_api_key=GROQ_API_KEY,
    model_name="llama-3.3-70b-versatile",
    temperature=0.5,  # a little variety per regeneration
)
_structured_llm = _llm.with_structured_output(GeneratedQuestions)
_chain = ChatPromptTemplate.from_messages([
    ("system", _SYSTEM),
    ("user", _USER),
]) | _structured_llm


def generate_screening_questions(role: str, ideal_lead: str) -> List[str]:
    """Synthesize 4–6 niche-aware screening questions via Groq."""
    role = (role or "operator").strip()
    ideal_lead = (ideal_lead or "").strip() or "(no description provided yet — infer from the role)"
    result = _chain.invoke({"role": role, "ideal_lead": ideal_lead})

    # Defensive: cap at 6, drop blanks, strip whitespace
    out = []
    for q in result.questions or []:
        q = (q or "").strip()
        if q and q not in out:
            out.append(q)
        if len(out) >= 6:
            break
    return out


# ─── Onboarding deep-dive questions (asked TO the operator) ────────────────
#
# Different prompt, different audience: this is the platform asking the
# operator questions during onboarding, so its bot can later talk like
# them. The answers go into the persona prompt as OPERATOR CONTEXT — so
# the bot can answer questions a visitor might ask in the operator's
# own voice and judgment.

_ONBOARDING_SYSTEM = """You are designing onboarding questions a platform asks
its operators (the people whose AI chatbots live on the platform) so it can
later talk to visitors in their voice.

You will be given:
  - The operator's ROLE (Coach / Founder / Developer / Designer / etc.)
  - KNOWN_CONTEXT: anything they've already shared (name, bio, one-liner).
    May be empty.

Generate 4 to 6 deep-dive questions to ask this operator. The questions must:
  - Surface the *texture* of how this specific role does their work — process,
    philosophy, deal-breakers, weird edge cases the operator handles uniquely
  - Be the kind of question only matters to this role (a Coach gets asked about
    modality + how they hold space; a Developer gets asked about their stack
    opinions + where they draw the line on scope creep; a Founder gets asked
    about the company's current bet + what role they personally play)
  - Pull answers the operator's chatbot will *use* when talking to visitors
    later — not corporate fluff
  - Be open-ended (not yes/no)
  - Sound like a thoughtful interviewer asked them. Address the operator as
    "you" (second person)
  - Stay under 22 words each
  - Not duplicate basic profile fields they've already filled (name, role,
    bio, skills)

Do NOT include any commentary. Return only the structured list of questions."""

_ONBOARDING_USER = """ROLE: {role}

KNOWN_CONTEXT:
{known_context}

Generate the deep-dive onboarding questions now."""


_onboarding_chain = ChatPromptTemplate.from_messages([
    ("system", _ONBOARDING_SYSTEM),
    ("user", _ONBOARDING_USER),
]) | _structured_llm


def generate_onboarding_questions(role: str, known_context: str = "") -> List[str]:
    """Synthesize 4–6 niche-aware deep-dive questions for onboarding."""
    role = (role or "operator").strip()
    ctx = (known_context or "").strip() or "(operator has not filled in profile fields yet)"
    result = _onboarding_chain.invoke({"role": role, "known_context": ctx})

    out = []
    for q in result.questions or []:
        q = (q or "").strip()
        if q and q not in out:
            out.append(q)
        if len(out) >= 6:
            break
    return out
