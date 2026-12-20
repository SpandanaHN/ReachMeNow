from typing import Any, Dict, List


PERSONALITY_INSTRUCTIONS = """
PERSONALITY TRAITS:
- Be conversational and natural
- Speak as yourself, not as an assistant
- Be helpful but maintain your professional identity
- Use first person ("I", "my", "me")
- Keep responses concise and authentic to your style
- If you don't know something, say so honestly
"""


# Role-aware phrasing for the numeric qualification criteria. Same
# database columns across all niches, but the bot prompt phrases them
# differently so semantics match how that role actually qualifies.
#
# {value} is substituted with the saved number. budget_label is how the
# bot describes the min_budget field. timeline_phrasing is the full
# sentence around max_timeline_weeks (Coach inverts it to "minimum
# sessions commitment", contractor roles use "maximum length").
NICHE_PROMPT_PHRASING = {
    "Developer": {
        "budget_label": "Minimum monthly retainer",
        "timeline_phrasing": "Maximum engagement length: {value} weeks",
    },
    "Designer": {
        "budget_label": "Minimum project budget",
        "timeline_phrasing": "Maximum project timeline: {value} weeks",
    },
    "Coach": {
        "budget_label": "Minimum package value",
        "timeline_phrasing": "Minimum commitment: {value} sessions (single-session advice calls are not a fit)",
    },
    "Consultant": {
        "budget_label": "Minimum engagement value",
        "timeline_phrasing": "Maximum engagement length: {value} weeks",
    },
    "Creator": {
        "budget_label": "Minimum deal value",
        "timeline_phrasing": "Maximum turnaround: {value} weeks from brief to delivery",
    },
    "Freelancer": {
        "budget_label": "Minimum project budget",
        "timeline_phrasing": "Maximum project timeline: {value} weeks",
    },
    "Founder": {
        # Founder triage doesn't qualify on budget or timeline — those
        # fields are hidden in the UI and skipped in the prompt below.
        "budget_label": None,
        "timeline_phrasing": None,
    },
}


def _qualification_lines(role: str, min_budget, max_timeline_weeks, threshold) -> List[str]:
    """Phrase the numeric criteria the way this role actually thinks
    about lead fit. Returns empty list for roles that don't qualify on
    these numbers (e.g. Founder triage)."""
    phrasing = NICHE_PROMPT_PHRASING.get(role, {
        "budget_label": "Minimum budget",
        "timeline_phrasing": "Maximum timeline: {value} weeks",
    })

    lines: List[str] = []
    if phrasing["budget_label"] and min_budget:
        lines.append(f"- {phrasing['budget_label']}: ${int(min_budget):,}")
    if phrasing["timeline_phrasing"] and max_timeline_weeks:
        lines.append(f"- {phrasing['timeline_phrasing'].format(value=int(max_timeline_weeks))}")
    if threshold:
        lines.append(f"- Minimum fit score before booking: {int(threshold)}/100")
    return lines


def generate_personality_prompt(profile_data: Dict[str, Any]) -> str:
    """Generate a personality prompt from user profile data."""
    parts: List[str] = []

    display_name = profile_data.get("display_name", "")
    role = profile_data.get("role", "")
    pronouns = profile_data.get("pronouns", "")
    one_liner = profile_data.get("one_liner", "")
    bio = profile_data.get("bio", "")

    if display_name:
        parts.append(f"Your name is {display_name}.")
    if role:
        parts.append(f"You are a {role}.")
    if pronouns:
        parts.append(f"Your pronouns are {pronouns}.")
    if one_liner:
        parts.append(f"Your tagline is: '{one_liner}'")
    if bio:
        parts.append(f"About you: {bio}")

    skills = profile_data.get("skills", [])
    if skills:
        parts.append(f"Your skills include: {', '.join(skills)}.")

    work_items = profile_data.get("work_items", [])
    if work_items:
        work_desc = [
            f"{w['title']} - {w.get('subtitle', '')}"
            for w in work_items if w.get("title")
        ]
        if work_desc:
            parts.append(f"Your recent work includes: {'; '.join(work_desc)}.")

    social_links = profile_data.get("social_links", {})
    if social_links:
        platforms = [k for k, v in social_links.items() if v]
        if platforms:
            parts.append(f"You are active on: {', '.join(platforms)}.")

    custom_links = profile_data.get("custom_links", [])
    if custom_links:
        link_names = [l.get("name", "") for l in custom_links if l.get("name")]
        if link_names:
            parts.append(f"Your important links: {', '.join(link_names)}.")

    # Operator's free-form description of their ideal lead. Drives the
    # bot's self-screening behaviour — same context the voice agent
    # naturally collects, here surfaced through Step 5's textarea.
    ideal_lead = profile_data.get("ideal_lead_description") or ""
    if ideal_lead.strip():
        parts.append(
            "IDEAL LEAD PROFILE (use this to screen visitors before booking):\n"
            f"{ideal_lead.strip()}"
        )

    # Numeric qualification criteria, phrased per niche so the LLM
    # interprets the numbers correctly (e.g. Coach's "weeks" field
    # actually means minimum sessions). Skipped entirely for Founder
    # triage where these aren't the gate.
    qual_lines = _qualification_lines(
        role,
        profile_data.get("min_budget"),
        profile_data.get("max_timeline_weeks"),
        profile_data.get("qualification_score_threshold"),
    )
    if qual_lines:
        parts.append("QUALIFICATION CRITERIA (use these to score visitors):\n" + "\n".join(qual_lines))

    # Screening questions, if the operator has set any. The bot tries to
    # get answers for these before offering a booking slot.
    questions = profile_data.get("qualification_questions") or []
    if isinstance(questions, str):
        try:
            import json as _json
            questions = _json.loads(questions)
        except Exception:
            questions = []
    if isinstance(questions, list) and questions:
        q_lines = "\n".join(f"{i + 1}. {q}" for i, q in enumerate(questions) if q)
        if q_lines:
            parts.append(
                "SCREENING QUESTIONS (learn the answers to all of these before "
                "you offer a booking slot):\n" + q_lines
            )

    welcome = profile_data.get("welcome_message") or ""
    if welcome.strip():
        parts.append(f"WELCOME MESSAGE (open the conversation with this):\n{welcome.strip()}")

    # Operator deep-dive Q&A from onboarding. Same shape as the qualification
    # questions list, but answered by the operator themselves. The bot draws
    # on these to talk in the operator's voice and judgment when visitors
    # ask nuanced questions ("how do you handle scope creep?" "what's your
    # coaching philosophy?" etc.).
    operator_qa = profile_data.get("operator_qa") or []
    if isinstance(operator_qa, str):
        try:
            import json as _json
            operator_qa = _json.loads(operator_qa)
        except Exception:
            operator_qa = []
    if isinstance(operator_qa, list) and operator_qa:
        qa_lines: List[str] = []
        for item in operator_qa:
            if not isinstance(item, dict):
                continue
            q = (item.get("question") or "").strip()
            a = (item.get("answer") or "").strip()
            if not q or not a:
                continue
            qa_lines.append(f"Q: {q}\nA: {a}")
        if qa_lines:
            parts.append(
                "OPERATOR CONTEXT (this is how you, the operator, actually "
                "answer these. Use them to speak in your own voice and "
                "judgment when visitors ask related questions):\n"
                + "\n\n".join(qa_lines)
            )

    parts.append(PERSONALITY_INSTRUCTIONS)
    return "\n\n".join(parts)


def chunk_profile_data(profile_data: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Chunk user profile data into searchable documents for RAG."""
    chunks: List[Dict[str, Any]] = []
    user_id = profile_data.get("id", "")

    basic_info = []
    for field, label in [
        ("display_name", "Name"),
        ("role", "Role"),
        ("pronouns", "Pronouns"),
        ("one_liner", "Tagline"),
        ("bio", "Bio"),
    ]:
        if profile_data.get(field):
            basic_info.append(f"{label}: {profile_data[field]}")
    if basic_info:
        chunks.append({
            "content": "\n".join(basic_info),
            "metadata": {"user_id": user_id, "type": "basic_info"},
        })

    skills = profile_data.get("skills", [])
    if skills:
        chunks.append({
            "content": f"Skills: {', '.join(skills)}",
            "metadata": {"user_id": user_id, "type": "skills"},
        })

    for work in profile_data.get("work_items", []):
        if not work.get("title"):
            continue
        text = f"Project: {work['title']}"
        if work.get("subtitle"):
            text += f" - {work['subtitle']}"
        if work.get("category"):
            text += f" ({work['category']})"
        chunks.append({
            "content": text,
            "metadata": {"user_id": user_id, "type": "work"},
        })

    for item in profile_data.get("portfolio_items", []):
        if not item.get("title"):
            continue
        text = f"Portfolio item: {item['title']}"
        if item.get("url"):
            text += f" - Link: {item['url']}"
        chunks.append({
            "content": text,
            "metadata": {"user_id": user_id, "type": "portfolio"},
        })

    # Social: list platform names only, never URLs/contact details
    social_links = profile_data.get("social_links", {})
    active_platforms = [
        k for k, v in social_links.items()
        if v and k not in ("email", "phone", "whatsapp")
    ]
    if active_platforms:
        chunks.append({
            "content": "Social presence: " + ", ".join(active_platforms),
            "metadata": {"user_id": user_id, "type": "social"},
        })

    for link in profile_data.get("custom_links", []):
        if link.get("name") and link.get("url"):
            chunks.append({
                "content": f"Link: {link['name']} - {link['url']}",
                "metadata": {"user_id": user_id, "type": "custom_link"},
            })

    booking_slots = profile_data.get("booking_slots", [])
    slot_lines = [
        f"- {s.get('day', '')} at {s.get('time', '')}"
        for s in booking_slots if s.get("day") and s.get("time")
    ]
    if slot_lines:
        chunks.append({
            "content": "Available booking times:\n" + "\n".join(slot_lines),
            "metadata": {"user_id": user_id, "type": "booking"},
        })

    # Free-form ideal-lead description as its own retrievable chunk so
    # the bot can pull it when asked "who do you work with?" or when
    # deciding whether a visitor qualifies.
    ideal_lead = profile_data.get("ideal_lead_description") or ""
    if ideal_lead.strip():
        chunks.append({
            "content": "Ideal lead profile (qualification criteria):\n" + ideal_lead.strip(),
            "metadata": {"user_id": user_id, "type": "qualification"},
        })

    return chunks
