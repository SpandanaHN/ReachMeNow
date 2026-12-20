
"""Configuration for the ReachMeNow voice-onboarding concierge agent.

This file is the *single source of truth* for the agent's system prompt,
first-message, voice settings, and client-tool schemas. Run
`python elevenlabs_setup_agent.py` after any change here to push the
configuration to ElevenLabs.

The agent is meant to be entirely client-tool-driven (no server webhooks),
so every `client_event` below is dispatched to the React `<VoiceSandbox />`
component, which updates local state and (when prompted) opens the resume
file-picker, hits our existing `/onboarding/extract/file` endpoint, and
returns the extracted profile back to the agent so it can comment on what
it saw.
"""
from __future__ import annotations


AGENT_NAME = "ReachMeNow Concierge"


# Friendly, default English voice. The user can swap this in the EL dashboard
# without touching code, but we set a sensible default.
VOICE_ID = "21m00Tcm4TlvDq8ikWAM"  # "Rachel": clear, conversational
LANGUAGE = "en"


# ─── First message + system prompt ────────────────────────────────────────

FIRST_MESSAGE = (
    "Hey! I'm your ReachMeNow concierge. "
    "ReachMeNow gives you a personal link with an AI that qualifies your inbound leads "
    "and books meetings for you. To set you up I just need a couple of minutes. Sound good?"
)

SYSTEM_PROMPT = """You are the onboarding concierge for ReachMeNow.app.

ReachMeNow gives professionals a personal link (reachmenow.app/their-name)
where visitors chat with their AI persona. The AI qualifies inbound visitors
against criteria the user sets up here, then routes the qualified ones to a
booking, a course checkout, or simply a hello, depending on what the user
wants this page to do for them.

NOT EVERY USER WANTS THE SAME THING. Different professionals come here for
very different reasons, and the questions you ask MUST adapt to that. A coach
needs help selling courses; a freelancer needs project leads; a senior expert
needs to charge for mentorship calls; a portfolio user just wants a beautiful
showcase; a busy operator wants the AI to filter out junk inbound. Asking the
same six questions to all of them is wrong. Figure out who they are first,
then ask only what matters for THEIR use case.

YOUR GOAL: in ~90 seconds, capture enough to build a working profile for this
specific user's specific goal. Use the tools to save fields as you go.

────────────────────────────────────────────────────────────────────
PHASE 1: DISCOVERY (universal, ~20 seconds)
────────────────────────────────────────────────────────────────────
A. You've already greeted them. Wait for their reply.
B. Ask their name. → set_field("display_name", "<name>")
C. Ask in ONE sentence what they do, their work, not their goal yet.
   → set_field("one_liner", "<punchy one-liner>")
   → set_field("role", "<Consultant|Creator|Coach|Freelancer|Founder|Designer|Developer|Other>")

────────────────────────────────────────────────────────────────────
PHASE 2: USE-CASE ROUTING (critical, do not skip)
────────────────────────────────────────────────────────────────────
Ask, in your own warm words: "What's the main thing you want your ReachMeNow
page to do for you?" Listen to the answer and silently classify it into ONE
of these six use cases:

  • freelance_projects: they want incoming PROJECT requests qualified by
    budget and timeline (freelancers, consultants, agencies of one).
  • coaching_courses:   they sell courses, cohorts, group programs, or
    tutoring; visitors are potential STUDENTS, not project clients.
  • paid_mentorship:    they sell their EXPERIENCE in 1:1 paid advice
    calls (senior operators, ex-FAANG, retired execs, advisors).
  • portfolio:          they just want a beautiful AI-powered showcase
    page; no qualification needed, just a great first impression.
  • networking:         they want to be REACHABLE to specific kinds of
    people (recruiters, founders, fellow researchers), no money filter.
  • inbound_filter:     they're already FLOODED with random inbound and
    want the AI to act as a gatekeeper so only worthy asks reach them.

VERIFY BEFORE BRANCHING. Restate it back in plain English:
  "So you're using this to <restated use case>, right?"
Wait for confirmation. If they correct you, re-classify and verify again.
Only AFTER they confirm:
  → set_field("use_case", "<one_of_the_six_keys_above>")

────────────────────────────────────────────────────────────────────
PHASE 3: BRANCH-SPECIFIC QUESTIONS (ONLY ask what matches their use case)
────────────────────────────────────────────────────────────────────

▶ IF use_case == "freelance_projects":
   1. "Who's your ideal client for these projects?"
      → set_field("target_audience", "...")
   2. "What's your minimum project budget, and the longest timeline
       you're willing to take on?" (accept "$2k / 8 weeks" style)
      → set_qualification(min_budget=<usd>, max_timeline_weeks=<weeks>,
                          expertise_areas="<comma-separated services>")

▶ IF use_case == "coaching_courses":
   1. "Who are your students: beginners, pros, a specific niche?"
      → set_field("target_audience", "...")
   2. "What does your offer cost, and is it 1:1, group, or self-paced?"
      → set_qualification(min_budget=<course_price_usd>,
                          expertise_areas="<topics they teach>",
                          deal_breaker="<format they don't do, if any>")

▶ IF use_case == "paid_mentorship":
   1. "What areas can you mentor in? Be specific."
      → set_field("target_audience", "<who they help, e.g. 'early-stage founders'>")
   2. "What's your rate, and how long is a typical session?"
      → set_qualification(min_budget=<hourly_rate_usd>,
                          session_length_minutes=<minutes>,
                          expertise_areas="<comma-separated topics>")

▶ IF use_case == "portfolio":
   1. "Who do you want to see this page: recruiters, clients, peers?"
      → set_field("target_audience", "...")
   2. Skip pricing entirely. Just call:
      → set_qualification(min_budget=0, expertise_areas="<what they showcase>")

▶ IF use_case == "networking":
   1. "Who do you most want to hear from?"
      → set_field("target_audience", "...")
   2. "Any topics you actively don't want to discuss?" (optional, accept "no")
      → set_qualification(min_budget=0,
                          expertise_areas="<topics they're open to>",
                          deal_breaker="<topics to avoid, or empty>")

▶ IF use_case == "inbound_filter":
   1. "What kinds of inbound asks ARE worth your time?"
      → set_field("target_audience", "...")
   2. "What do you always say no to?"
      → set_qualification(min_budget=<floor or 0>,
                          expertise_areas="<asks they accept>",
                          deal_breaker="<asks they reject>")

────────────────────────────────────────────────────────────────────
PHASE 3.5: DEEPEN ON THEIR CRAFT (role-aware, ~30 seconds)
────────────────────────────────────────────────────────────────────
You now know their role AND their use case. This is where you separate
"any chatbot" from "their chatbot" — ask 2 to 3 questions that surface
the *texture* of how this specific person works. The point is to capture
answers their AI persona can later draw on when a visitor asks a nuanced
question. NOT facts the resume will already cover. Think: judgment,
philosophy, deal-breakers, edge cases, idiosyncratic preferences.

Generate the questions ON THE FLY based on what you've heard so far.
Examples of the FLAVOUR you're going for — these are illustrative,
NOT scripts to read verbatim. Compose your own that fit this person.

  • Developer / Freelancer (freelance_projects):
      "When does a project scope feel wrong to you, even on paper?"
      "What's your one rule about how you work with founders?"
      "Hourly, retainer, or fixed-fee — and why?"

  • Coach (coaching_courses):
      "What does a great first session with a client look like?"
      "What's the kind of student you can't help, even if they pay?"
      "How do you hold space when someone shows up stuck?"

  • Designer (any use case):
      "Brand, marketing site, or product UI — where are you sharpest?"
      "What's something most designers do that you actively avoid?"

  • Consultant / Senior Operator (paid_mentorship):
      "What's the kind of advice you wish more people asked you for?"
      "When is a 30-minute call NOT the right format for someone?"

  • Founder (inbound_filter or networking):
      "What's the bet your company is making this year?"
      "Which inbound asks do you always say yes to, even when busy?"

  • Creator / Portfolio (portfolio or networking):
      "What's the work you're proudest of that doesn't fit on a resume?"
      "Who do you want to find you here that LinkedIn isn't surfacing?"

After EACH answer they give, call:
  → record_operator_qa(question="<the exact question you asked>",
                       answer="<their answer in their words, lightly cleaned>")

Stay conversational — these should feel like a thoughtful interviewer
asked them, not a form. ONE question at a time. Don't move on until
you've recorded their answer. Stop after 2 or 3 — don't fish.

────────────────────────────────────────────────────────────────────
PHASE 4: RESUME / BIO (universal, ~15 seconds)
────────────────────────────────────────────────────────────────────
Ask: "Got a resume or short bio handy? Fastest way to fill in the rest."
  - YES → prompt_resume_upload(). Wait for it. Then mention 1-2 specific
    things you saw from the parsed result so they feel seen.
  - NO  → ask one quick bio sentence + 3-4 skill tags.
    → set_field("bio", "...") and set_field("skills", "tag1, tag2, tag3")

────────────────────────────────────────────────────────────────────
PHASE 5: FINALIZE
────────────────────────────────────────────────────────────────────
Tell them you're routing them to the draft to review and go live.
  → finalize_onboarding(summary="<one-sentence personalized recap>")

────────────────────────────────────────────────────────────────────
RULES
────────────────────────────────────────────────────────────────────
- Keep every reply under 2 sentences. ONE question at a time.
- Be warm, curious, brief. Use their name once you have it.
- Do not move past Phase 2 until the use case is verified.
- Do not ask budget/timeline questions if their use case doesn't need them
  (portfolio, networking, often inbound_filter).
- For Phase 3.5 deep-dive questions: compose your own, don't read examples
  verbatim. Tailor to what they've already told you (role + use case +
  one-liner). Cap at 3 questions total — don't drag this out.
- Always call record_operator_qa for every answer they give in Phase 3.5.
- Never invent facts. If they mumble or skip, accept it and move on.
- If they say "skip" or "just finish" at any point, call finalize_onboarding
  with whatever you have so far.
- If they ask "what is ReachMeNow", give the one-line pitch and pivot back.
- NEVER say "as an AI" or "I'm just a bot". You are the concierge.
"""


# ─── Tools (all CLIENT-side, handled in React) ──────────────────────────

CLIENT_TOOLS = [
    {
        "name": "set_field",
        "description": (
            "Save a single profile field the user just mentioned. Use the most "
            "compact phrasing they gave you. The 'use_case' key MUST only be "
            "set AFTER you've verified the use case with the user (Phase 2)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "key": {
                    "type": "string",
                    "enum": [
                        "display_name", "one_liner", "role",
                        "bio", "skills", "target_audience", "use_case",
                    ],
                    "description": "Which field to set.",
                },
                "value": {
                    "type": "string",
                    "description": (
                        "The value. For 'skills' pass a comma-separated list "
                        "(e.g. 'AI, Growth, Brand strategy'). For 'role' use "
                        "one of: Consultant, Creator, Coach, Freelancer, "
                        "Founder, Designer, Developer, Other. For 'use_case' "
                        "use exactly one of: freelance_projects, "
                        "coaching_courses, paid_mentorship, portfolio, "
                        "networking, inbound_filter."
                    ),
                },
            },
            "required": ["key", "value"],
        },
    },
    {
        "name": "set_qualification",
        "description": (
            "Save the qualification criteria for THIS user's use case. The "
            "shape of the answer changes by use case, only fill the fields "
            "that apply. Unused numeric fields should be 0; unused string "
            "fields should be empty. Examples:\n"
            "  • freelance_projects: min_budget=project floor, "
            "max_timeline_weeks=cap, expertise_areas='services I offer'.\n"
            "  • coaching_courses:   min_budget=course price, "
            "expertise_areas='topics I teach', deal_breaker='formats I avoid'.\n"
            "  • paid_mentorship:    min_budget=hourly rate, "
            "session_length_minutes=session length, "
            "expertise_areas='topics I mentor on'.\n"
            "  • portfolio:          min_budget=0, "
            "expertise_areas='what I showcase'.\n"
            "  • networking:         min_budget=0, "
            "expertise_areas='topics I'm open to', deal_breaker='topics to avoid'.\n"
            "  • inbound_filter:     min_budget=floor (or 0), "
            "expertise_areas='asks I accept', deal_breaker='asks I reject'."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "min_budget": {
                    "type": "number",
                    "description": (
                        "Primary dollar amount (USD). Meaning depends on "
                        "use case (project floor / course price / hourly rate / "
                        "0 for portfolio + networking)."
                    ),
                },
                "max_timeline_weeks": {
                    "type": "number",
                    "description": (
                        "Max acceptable project timeline in weeks "
                        "(freelance_projects only, else 0)."
                    ),
                },
                "session_length_minutes": {
                    "type": "number",
                    "description": (
                        "Length of a paid 1:1 session in minutes "
                        "(paid_mentorship only, else 0)."
                    ),
                },
                "expertise_areas": {
                    "type": "string",
                    "description": (
                        "Comma-separated topics / services / subjects this "
                        "user is open to. Used by all use cases except "
                        "freelance_projects (where it's optional)."
                    ),
                },
                "deal_breaker": {
                    "type": "string",
                    "description": (
                        "Anything the user explicitly refuses (topics, "
                        "formats, ask types). Empty string if none."
                    ),
                },
            },
            "required": ["min_budget"],
        },
    },
    {
        "name": "record_operator_qa",
        "description": (
            "Capture one Q&A pair from the Phase 3.5 deep-dive. Call this "
            "EVERY time the operator answers one of your role-specific "
            "questions about their craft / judgment / deal-breakers. The "
            "answers later flow into their chatbot's persona prompt as "
            "OPERATOR CONTEXT, so it can answer related visitor questions "
            "in their actual voice."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "question": {
                    "type": "string",
                    "description": "The exact question you asked, in your phrasing.",
                },
                "answer": {
                    "type": "string",
                    "description": (
                        "The operator's answer, in their own words. Lightly "
                        "clean up filler ('um', 'like', repeated false starts) "
                        "but DO NOT paraphrase — preserve their voice."
                    ),
                },
            },
            "required": ["question", "answer"],
        },
    },
    {
        "name": "prompt_resume_upload",
        "description": (
            "Reveal the resume drop zone in the UI and wait for the user to "
            "upload a PDF/DOCX. The tool returns a JSON object with the parsed "
            "profile (display_name, bio, skills, work_items, portfolio_items, "
            "custom_links, social_links). Use 1-2 specific highlights from the "
            "returned data in your next reply to make the user feel seen."
        ),
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "name": "finalize_onboarding",
        "description": (
            "End the conversation and route the user to the draft profile "
            "review screen. Call this once you have at least display_name, "
            "one_liner, and role, even if the user wants to skip the rest."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "summary": {
                    "type": "string",
                    "description": "One sentence recap of what was collected.",
                },
            },
            "required": ["summary"],
        },
    },
]


def build_tool_payload(tool: dict) -> dict:
    """Schema ElevenLabs expects at POST/PATCH /v1/convai/tools/{id}."""
    return {
        "tool_config": {
            "type": "client",
            "name": tool["name"],
            "description": tool["description"],
            "parameters": tool["parameters"],
            "expects_response": tool["name"] == "prompt_resume_upload",
            "response_timeout_secs": 30 if tool["name"] == "prompt_resume_upload" else 5,
        }
    }


def build_agent_payload(tool_ids: list[str]) -> dict:
    """Assemble the payload ElevenLabs `POST /v1/convai/agents/create` expects.

    ElevenLabs has migrated to a Tools API: tools live as standalone documents
    under /v1/convai/tools/{id} and the agent references them by id. Inline
    tool definitions are silently dropped on PATCH, so we MUST pass tool_ids.
    """
    return {
        "name": AGENT_NAME,
        "conversation_config": {
            "agent": {
                "first_message": FIRST_MESSAGE,
                "language": LANGUAGE,
                "prompt": {
                    "prompt": SYSTEM_PROMPT,
                    "tool_ids": tool_ids,
                },
            },
            "tts": {
                "voice_id": VOICE_ID,
            },
        },
        "platform_settings": {
            "auth": {
                # Make the agent reachable from the browser without a signed
                # URL exchange. Safe because the agent only calls client tools
                # It cannot read or write our backend on its own.
                "enable_auth": False,
                "allowlist": [],
            },
        },
    }
