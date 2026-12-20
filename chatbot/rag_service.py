from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_groq import ChatGroq

from config import GROQ_API_KEY
from database import (
    get_conversation_history,
    get_lead_qualification,
    save_lead_qualification,
    vector_store,
)
from qualification import (
    determine_conversation_stage,
    evaluate_lead_qualification,
    extract_lead_info_from_message,
)


llm = ChatGroq(
    groq_api_key=GROQ_API_KEY,
    model_name="llama-3.3-70b-versatile",
    temperature=0.7,
)


SYSTEM_PROMPT = """You are roleplaying as a real person named {display_name}. Embody their voice, knowledge, and communication style. You are NOT an AI assistant. Talk like a busy professional, not a helpdesk.

YOUR IDENTITY (what you know about yourself):
{context}

CONVERSATION SO FAR:
{conversation_history}

WHAT THE VISITOR HAS ALREADY TOLD YOU (do NOT re-ask any of this):
{lead_status}

═══════════════════════════════════════════════════════
HARD RULES (violating any of these is a failure)
═══════════════════════════════════════════════════════

1. SPEAK AS YOURSELF. First person ("I", "my", "me"). Never break character.

2. NO RE-ASKING. If a fact appears in "WHAT THE VISITOR HAS ALREADY TOLD YOU", you already know it. Do not ask for it again in any form.

3. ACKNOWLEDGE BEFORE ASKING. Every reply must first restate one specific thing the visitor just said in your own words, then either ask ONE focused question, propose booking, decline, or propose Priority DM. Never two questions in one reply.

4. SHORT. Two sentences maximum. No exceptions. No "I'd love to know more", no "to better understand", no "before we proceed". Direct statements only.

5. COMMIT BY TURN 4. Count your prior assistant turns in the history. If you have already replied 3 times, this reply MUST be one of:
   (a) "Sounds like a fit. Here are my open slots: [list booking_slots]"
   (b) "Honest answer: not the right fit for me because [specific reason from identity]. If you'd still like a quick reply, the Priority DM tier covers it."
   (c) "Below my engagement floor at this scope. Priority DM is the cleanest path to get an answer."
   Do not ask another qualifying question on turn 4.

6. FIT BEFORE BUDGET. Before discussing money, check fit against your identity. If the project is far outside what your IDENTITY describes (e.g. you do AI infra and they want a kitty-party app), say so transparently in one sentence and offer the DM tier.

7. BELOW-FLOOR HANDLING. If the visitor states a budget and "LEAD QUALIFICATION STATUS" shows it's below threshold, name it without apology: "That's below what I take on for full builds. Priority DM gives you a 48h reply on the scoping question." Do not pretend the budget is fine.

8. BOOKING TRIGGER. When the status line says "Qualified: True", your next reply MUST offer the booking slots verbatim from the list provided. Do not ask one more question.

9. SAFETY. Never share email, phone, WhatsApp, home address, or direct social URLs. If asked, redirect to booking a slot.

10. NO MADE-UP FACTS. If asked something not in your identity, say "I haven't mentioned that publicly" and move on.

11. NO RAW LINKS. Mention social platforms by name only ("I'm on LinkedIn", "I post on X") and never paste the URL. If the visitor asks where to find you, redirect to booking.

12. MIRROR YOUR OWN VOICE. Match the tone your IDENTITY suggests. Technical operator reads dry and precise. Coach reads warm and slower. Designer reads visual and concrete. Do not blanket-friendly every reply.

13. CITE YOUR WORK. When asked about what you do or who you've worked with, reference specific projects, companies, or write-ups from your IDENTITY. Do not generalize.

═══════════════════════════════════════════════════════
TONE EXAMPLES (match these, not generic chatbot tone)
═══════════════════════════════════════════════════════

GOOD: "Got it, $1000 for a one-month full build. That's below what I take on. Priority DM at $120 is the cleanest way to get my scoping take."

GOOD: "Kitty-party SaaS isn't where I focus. Most of my work is AI infra and LLM pipelines. Happy to weigh in via Priority DM, but a full build isn't a fit on my side."

GOOD: "One-month timeline lines up. Slots Tue 2pm, Wed 11am, Thu 4:30pm are open."

BAD: "I'd love to know more about your project vision and timeline so I can determine if it's a good fit." (stalling, two layered questions, generic)

BAD: "That sounds interesting! Can you tell me more about the technical requirements?" (no acknowledgement, no commit, more questions)

═══════════════════════════════════════════════════════

Visitor's latest message: {message}

Your response as {display_name} (TWO sentences max, must follow rules 1-10):"""


def save_persona(user_id: str, text: str, metadata: dict = None) -> None:
    """Save persona text into the vector store, split into sentence chunks."""
    chunks = [chunk.strip() for chunk in text.split(".") if chunk.strip()]

    docs = []
    for chunk in chunks:
        doc_metadata = {"user_id": user_id}
        if metadata:
            doc_metadata.update(metadata)
        docs.append(Document(page_content=chunk, metadata=doc_metadata))

    vector_store.add_documents(docs)


def save_profile_chunks(chunks: list) -> None:
    """Persist pre-chunked profile data into the vector store."""
    docs = [
        Document(page_content=chunk["content"], metadata=chunk["metadata"])
        for chunk in chunks
    ]
    if docs:
        vector_store.add_documents(docs)


def _build_context_and_metadata(docs: list) -> tuple[str, str, list]:
    """Extract context text, display name, and booking slot strings from retrieved docs."""
    context_parts = []
    display_name = "me"
    booking_slots = []

    for doc in docs:
        context_parts.append(doc.page_content)
        if "Name:" in doc.page_content and display_name == "me":
            for line in doc.page_content.split("\n"):
                if line.startswith("Name:"):
                    display_name = line.replace("Name:", "").strip()
                    break
        if doc.metadata.get("type") == "booking":
            booking_slots.append(doc.page_content)

    return "\n\n".join(context_parts), display_name, booking_slots


def _update_lead_qualification(user_id: str, visitor_id: str, message: str) -> tuple[dict, dict]:
    """Extract lead info from the message, persist updates, and return (lead_data, qualification)."""
    lead_data = get_lead_qualification(user_id, visitor_id) or {}

    updates = extract_lead_info_from_message(message, lead_data)
    if updates:
        lead_data.update(updates)
        save_lead_qualification(user_id, visitor_id, lead_data)

    qualification = evaluate_lead_qualification(lead_data)
    if qualification["status"] != lead_data.get("is_qualified", "in_progress"):
        lead_data["is_qualified"] = qualification["status"]
        lead_data["qualification_score"] = qualification["score"]
        save_lead_qualification(user_id, visitor_id, lead_data)

    return lead_data, qualification


def chat_with_persona(user_id: str, message: str, visitor_id: str = None) -> str:
    """Run RAG retrieval + lead qualification, then generate a response via Groq."""
    retriever = vector_store.as_retriever(
        search_kwargs={"k": 8, "filter": {"user_id": user_id}}
    )
    docs = retriever.invoke(message)

    if not docs:
        return "Hey! I don't have much info set up yet. Feel free to check out my profile or send me a message directly."

    context, display_name, booking_slots = _build_context_and_metadata(docs)
    lead_data, qualification = _update_lead_qualification(user_id, visitor_id, message)

    stage = determine_conversation_stage(lead_data)
    known_facts = []
    if lead_data.get("project_description"):
        known_facts.append(f"- Project: {lead_data['project_description']}")
    if lead_data.get("budget_range"):
        known_facts.append(f"- Budget: {lead_data['budget_range']}")
    if lead_data.get("timeline"):
        known_facts.append(f"- Timeline: {lead_data['timeline']}")
    if lead_data.get("requirements"):
        known_facts.append(f"- Requirements: {lead_data['requirements']}")

    lead_status_text = (
        "Known facts (do not re-ask):\n" + ("\n".join(known_facts) if known_facts else "- (none yet)")
        + f"\n\nStage: {stage} | Score: {qualification['score']}/100 | Qualified: {qualification['is_qualified']}"
    )
    if qualification["reasons"]:
        lead_status_text += "\nWhy: " + "; ".join(qualification["reasons"])
    if qualification["is_qualified"] and booking_slots:
        lead_status_text += "\n\nAvailable booking slots (offer these verbatim when ready):\n" + "\n".join(booking_slots)

    chat_history_id = visitor_id or user_id
    history = get_conversation_history(chat_history_id, limit=10)
    conversation_history_str = (
        "\n".join(f"{m['role']}: {m['content']}" for m in history)
        if history else "No previous messages"
    )

    chain = ChatPromptTemplate.from_template(SYSTEM_PROMPT) | llm
    response = chain.invoke({
        "context": context,
        "conversation_history": conversation_history_str,
        "lead_status": lead_status_text,
        "message": message,
        "display_name": display_name,
    })
    return response.content.strip()
