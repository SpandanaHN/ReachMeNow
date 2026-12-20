import re
from typing import Any, Dict

from config import (
    DEFAULT_MAX_TIMELINE_WEEKS,
    DEFAULT_MIN_BUDGET,
    DEFAULT_QUALIFICATION_THRESHOLD,
)


BUDGET_PATTERNS = [
    r'\$?(\d{3,5})',
    r'(?:budget|cost|price|around|about)\s*:?\s*\$?(\d+)',
    r'(\d+)\s*(?:usd|dollars|k|thousand)',
]

TIMELINE_PATTERNS = [
    r'(\d+)\s*(?:week|weeks)',
    r'(\d+)\s*(?:month|months)',
    r'(?:timeline|deadline|when|completion)\s*:?\s*(\d+)',
]

PROJECT_KEYWORDS = [
    'project', 'build', 'develop', 'create', 'need', 'want',
    'looking for', 'app', 'website', 'ai', 'system', 'solution',
]


def extract_lead_info_from_message(message: str, current_lead: dict) -> dict:
    """Extract lead qualification info (budget/timeline/project) from a message."""
    updates: Dict[str, Any] = {}
    msg_lower = message.lower()

    if not current_lead.get("budget_range"):
        for pattern in BUDGET_PATTERNS:
            match = re.search(pattern, msg_lower.replace(',', ''))
            if match:
                amount = int(match.group(1))
                if amount < 100:  # interpret bare small numbers as thousands
                    amount *= 1000
                updates["budget_range"] = f"${amount}"
                break

    if not current_lead.get("timeline"):
        for pattern in TIMELINE_PATTERNS:
            match = re.search(pattern, msg_lower)
            if match:
                updates["timeline"] = match.group(0)
                break

    if not current_lead.get("project_description") and len(message) > 30:
        if any(kw in msg_lower for kw in PROJECT_KEYWORDS):
            updates["project_description"] = message

    return updates


def determine_conversation_stage(lead_data: dict) -> str:
    """Determine which qualification stage we're at."""
    if not lead_data.get("project_description"):
        return "project_description"
    if not lead_data.get("budget_range"):
        return "budget"
    if not lead_data.get("timeline"):
        return "timeline"
    return "evaluation"


def evaluate_lead_qualification(
    lead_data: Dict[str, Any],
    min_budget: int = DEFAULT_MIN_BUDGET,
    max_timeline_weeks: int = DEFAULT_MAX_TIMELINE_WEEKS,
    threshold: int = DEFAULT_QUALIFICATION_THRESHOLD,
) -> Dict[str, Any]:
    """Score a lead and decide whether it qualifies."""
    score = 0
    reasons = []

    budget = (lead_data.get("budget_range") or "").lower()
    timeline = (lead_data.get("timeline") or "").lower()
    project = lead_data.get("project_description") or ""

    budget_numbers = re.findall(r'\d+', budget.replace(',', ''))
    if budget_numbers:
        if int(budget_numbers[0]) >= min_budget:
            score += 40
            reasons.append("Budget meets minimum requirement")
        else:
            reasons.append("Budget below minimum threshold")
    else:
        reasons.append("Budget not specified")

    timeline_numbers = re.findall(r'\d+', timeline)
    if timeline_numbers:
        if int(timeline_numbers[0]) <= max_timeline_weeks:
            score += 30
            reasons.append("Timeline is reasonable")
        else:
            reasons.append("Timeline may be too long")
    else:
        reasons.append("Timeline not specified")

    if project and len(project) > 50:
        score += 30
        reasons.append("Project well described")
    elif project:
        score += 15
        reasons.append("Project description brief")
    else:
        reasons.append("Project description missing")

    is_qualified = score >= threshold
    if is_qualified:
        status = "qualified"
    elif score >= 40:
        status = "in_progress"
    else:
        status = "not_qualified"

    return {
        "score": score,
        "is_qualified": is_qualified,
        "status": status,
        "reasons": reasons,
        "next_action": "offer_booking" if is_qualified else "ask_more_info",
    }
