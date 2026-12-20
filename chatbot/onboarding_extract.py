"""Magic-onboarding extractor: turn any source (resume PDF/DOCX, LinkedIn URL,
personal website, or pasted text) into a fully-typed ReachMeNow profile in
one Groq call.

Returned shape matches what the frontend's onboarding wizard would have
collected manually across Steps 1-5, so the confirm-screen just renders
the JSON as pre-filled editable chips.

Three ingestion paths:
- extract_profile_from_text   : paste / typed input
- extract_text_from_pdf_bytes : resume PDF
- extract_text_from_docx_bytes: resume DOCX
- extract_text_from_url       : personal website / GitHub / portfolio.
                                  Best-effort for LinkedIn (often returns login wall).
"""
from __future__ import annotations

import io
import re
from typing import List, Optional

import requests
from bs4 import BeautifulSoup
from langchain_core.prompts import ChatPromptTemplate
from langchain_groq import ChatGroq
from pydantic import BaseModel, Field

from config import GROQ_API_KEY
from logging_setup import get_logger

log = get_logger("onboarding.extract", "[extract]")


# ─── Output schema: mirrors the profiles table shape ────────────────────

ROLE_VALUES = [
    "Consultant", "Creator", "Coach", "Freelancer",
    "Founder",    "Designer", "Developer", "Other",
]


class WorkItemOut(BaseModel):
    category: str = Field(description='Short uppercase label, e.g. "CASE 1", "ROLE", "PROJECT".')
    title: str = Field(description="Project / role / case study name.")
    subtitle: str = Field(description="One-line description: company + duration + outcome.")


class PortfolioItemOut(BaseModel):
    title: str = Field(description="Project name or short headline.")
    url: Optional[str] = Field(default="", description="Direct URL to the project (demo, GitHub repo, case study).")
    image: Optional[str] = Field(default="", description="Image URL if one is mentioned; usually empty.")


class CustomLinkOut(BaseModel):
    name: str = Field(description="Short label for the link, e.g. 'Newsletter', 'Calendly'.")
    url: str  = Field(description="Full URL.")


class SocialLinksOut(BaseModel):
    linkedin: Optional[str] = Field(default="", description="Full LinkedIn URL. Empty if not mentioned.")
    twitter: Optional[str]  = Field(default="", description="Full X / Twitter URL. Empty if not mentioned.")
    github: Optional[str]   = Field(default="", description="Full GitHub URL. Empty if not mentioned.")
    instagram: Optional[str] = Field(default="", description="Full Instagram URL. Empty if not mentioned.")
    youtube: Optional[str]  = Field(default="", description="Full YouTube channel URL. Empty if not mentioned.")
    website: Optional[str]  = Field(default="", description="Personal website / portfolio URL. Empty if not mentioned.")
    email: Optional[str]    = Field(default="", description="Email address if explicitly mentioned. Empty otherwise.")


class ExtractedProfile(BaseModel):
    display_name: str = Field(description="The person's full name. Best guess if not explicit.")
    pronouns: str     = Field(default="", description="Pronouns (e.g. 'she/her') if mentioned; empty otherwise.")
    one_liner: str    = Field(description="Punchy single-sentence description of what they do. <100 chars.")
    role: str         = Field(description=f"Best-fit role from this list: {', '.join(ROLE_VALUES)}.")
    bio: str          = Field(description="2-4 sentence bio in their own voice, suitable for a public profile page.")
    skills: List[str] = Field(description="5-8 relevant skill tags as short keywords (e.g. 'AI', 'Growth', 'Brand strategy').")
    work_items: List[WorkItemOut] = Field(default_factory=list, description="Up to 3 most-impressive projects/roles. Empty if not extractable.")
    portfolio_items: List[PortfolioItemOut] = Field(
        default_factory=list,
        description="Up to 4 portfolio entries: concrete pieces of work, deployed apps, papers, or named projects with their URLs. Empty if none clearly listed.",
    )
    custom_links: List[CustomLinkOut] = Field(
        default_factory=list,
        description="Other useful links the visitor might tap (newsletter, Substack, podcast, Calendly). Empty if none.",
    )
    social_links: SocialLinksOut = Field(default_factory=SocialLinksOut)
    suggested_username: str = Field(description="URL-safe lowercase username, 3-24 chars, derived from display_name (first.last or firstlast). Letters/numbers/hyphens only.")


# ─── Prompt + chain ──────────────────────────────────────────────────────

_EXTRACT_SYSTEM = """You are an onboarding assistant for ReachMeNow.app.

The user has just signed up. Your job is to extract a structured profile from the source text they provided (resume, LinkedIn About, personal site, or short description), in their voice.

Rules:
- NEVER fabricate facts. If something isn't in the input, leave it empty or omit it.
- Bio must sound like the person wrote it themselves (first-person, casual but professional, 2-4 sentences).
- one_liner must be punchy, under 100 characters, what they DO (not who they ARE).
- Skills are short keywords (1-3 words each), no full sentences.
- Work items: 1-3 most-recent or most-impressive roles/projects. Use specific titles, companies, and durations from the input.
- Portfolio items: only include concrete pieces of shipped work (apps, papers, repos, case studies) with a clear name. URLs only if explicitly in the input.
- Custom links: things like "Substack", "Newsletter", "Calendly", "Podcast", links the visitor might tap. Skip if not explicit.
- For social_links: use the URLs detected below if present. DO NOT invent URLs.
- role: pick the SINGLE best fit from the enum.
- suggested_username: lowercase, alphanumeric + hyphens only, 3-24 chars, derived from their name.

DETECTED HYPERLINKS (authoritative; use these for social_links / portfolio URLs):
{detected_links}

DETECTED EMAILS:
{detected_emails}

Input text from the user:
\"\"\"{source}\"\"\"

Source type hint: {source_type}

Respond with the structured profile."""


_llm = ChatGroq(
    groq_api_key=GROQ_API_KEY,
    model_name="llama-3.3-70b-versatile",
    temperature=0.3,  # lower temp for stable structured extraction
)
_structured_llm = _llm.with_structured_output(ExtractedProfile)
_chain = ChatPromptTemplate.from_template(_EXTRACT_SYSTEM) | _structured_llm


# ─── Public API ──────────────────────────────────────────────────────────

def _normalize_username(suggested: str, display_name: str) -> str:
    """Force the suggested_username to URL-safe, 3-24 chars, fallback to display name."""
    cleaned = re.sub(r"[^a-z0-9-]", "", (suggested or "").lower())
    if 3 <= len(cleaned) <= 24:
        return cleaned

    # Fallback: derive from display_name
    fallback = re.sub(r"[^a-z0-9-]", "", display_name.lower().replace(" ", "-"))[:24]
    if len(fallback) >= 3:
        return fallback
    return (fallback + "user")[:24] if fallback else "user"


def _normalize_role(role: str) -> str:
    """Force role to one of the canonical values."""
    if role in ROLE_VALUES:
        return role
    # Case-insensitive match
    for candidate in ROLE_VALUES:
        if candidate.lower() == (role or "").lower():
            return candidate
    return "Other"


def extract_profile_from_text(
    source: str,
    source_type: str = "description",
    detected_urls: Optional[List[str]] = None,
    detected_emails: Optional[List[str]] = None,
) -> dict:
    """Run the Groq extraction and return a dict ready to JSON-serialize.

    detected_urls / detected_emails are deterministically extracted by the caller
    (e.g. from PDF hyperlink annotations or HTML <a> tags) and are merged into the
    final profile *after* Groq returns, overriding any URLs Groq may have invented.
    """
    if not source or len(source.strip()) < 10:
        raise ValueError("Source text must be at least 10 characters.")

    # If the caller didn't pre-extract URLs/emails, scan the text now
    text_urls = _extract_urls_from_text(source)
    detected_urls = _dedupe_preserve_order((detected_urls or []) + text_urls)
    detected_emails = _dedupe_preserve_order(
        (detected_emails or []) + _extract_emails_from_text(source)
    )

    preview = source.strip()[:80].replace("\n", " ")
    log.info(
        "▶ extract  type=%s len=%d urls=%d emails=%d preview=%r",
        source_type, len(source), len(detected_urls), len(detected_emails), preview,
    )

    # Format hints for the prompt
    links_hint = "\n".join(f"- {u}" for u in detected_urls[:20]) or "(none)"
    emails_hint = ", ".join(detected_emails[:5]) or "(none)"

    result: ExtractedProfile = _chain.invoke({
        "source": source.strip()[:8000],   # safety: cap input to ~8KB
        "source_type": source_type,
        "detected_links": links_hint,
        "detected_emails": emails_hint,
    })

    # Post-process for safety
    out = result.model_dump()
    out["role"] = _normalize_role(out.get("role", ""))
    out["suggested_username"] = _normalize_username(
        out.get("suggested_username", ""),
        out.get("display_name", ""),
    )

    # Trim skills to <=10
    if isinstance(out.get("skills"), list):
        out["skills"] = [s.strip() for s in out["skills"] if s and s.strip()][:10]

    # Trim work items to <=3
    if isinstance(out.get("work_items"), list):
        out["work_items"] = out["work_items"][:3]

    # Deterministic URL/email merge: overrides anything Groq fabricated
    out = _merge_links(out, detected_urls, detected_emails)

    log.info(
        "✓ extract  name=%r role=%s skills=%d work=%d portfolio=%d custom_links=%d socials=%d",
        out.get("display_name"), out.get("role"),
        len(out.get("skills") or []), len(out.get("work_items") or []),
        len(out.get("portfolio_items") or []), len(out.get("custom_links") or []),
        sum(1 for v in (out.get("social_links") or {}).values() if v),
    )
    return out


# ─── Deterministic URL / email scanning + categorization ────────────────

_URL_RE = re.compile(
    r"""(?xi)
    \b(
      (?:https?://)?              # optional scheme
      (?:[a-z0-9-]+\.)+[a-z]{2,}  # domain
      (?:/[^\s)>\]]*)?            # path
    )\b
    """
)
_EMAIL_RE = re.compile(r"[\w\.\-+]+@[\w\-]+\.[\w\.\-]+", re.I)


def _extract_urls_from_text(text: str) -> List[str]:
    """Pull bare-text URLs out of a text blob. Forgives missing schemes."""
    if not text:
        return []
    raw = _URL_RE.findall(text)
    out = []
    for u in raw:
        u = u.strip().rstrip(".,;:)")
        if not u or "@" in u:
            continue
        if not u.startswith("http"):
            u = "https://" + u
        out.append(u)
    return out


def _extract_emails_from_text(text: str) -> List[str]:
    if not text:
        return []
    return [m.strip() for m in _EMAIL_RE.findall(text)]


def _dedupe_preserve_order(items: List[str]) -> List[str]:
    seen = set()
    out = []
    for i in items:
        key = i.strip().lower()
        if key and key not in seen:
            seen.add(key)
            out.append(i.strip())
    return out


# Domain → social_links key
_SOCIAL_PATTERNS = [
    (re.compile(r"linkedin\.com/(in|company)/", re.I), "linkedin"),
    (re.compile(r"(?:^|//)(?:www\.)?(?:twitter|x)\.com/", re.I), "twitter"),
    (re.compile(r"(?:^|//)(?:www\.)?instagram\.com/", re.I), "instagram"),
    (re.compile(r"(?:^|//)(?:www\.)?(?:youtube\.com|youtu\.be)", re.I), "youtube"),
]
_GITHUB_RE = re.compile(r"^https?://(?:www\.)?github\.com/([\w\-\.]+)(?:/([\w\-\.]+))?", re.I)


def _classify_url(url: str) -> tuple[str, dict]:
    """Return ('social', {'key':..., 'url':...})
           | ('portfolio', {'title':..., 'url':...})
           | ('custom', {'url':...})
    """
    for pat, key in _SOCIAL_PATTERNS:
        if pat.search(url):
            return "social", {"key": key, "url": url}

    gh = _GITHUB_RE.match(url)
    if gh:
        # Personal GitHub profile → social_links.github
        # Repo URL → portfolio item
        repo = gh.group(2)
        if repo:
            return "portfolio", {"title": repo.replace("-", " ").replace("_", " ").title(), "url": url}
        return "social", {"key": "github", "url": url}

    return "custom", {"url": url}


def _is_personal_website(url: str) -> bool:
    """Heuristic: it's a personal site if it's a bare domain or a top-level URL
    that isn't a known social network or a developer-host that probably is a
    project page (github.io, vercel.app, herokuapp.com, etc are fine as 'website')."""
    if any(p.search(url) for p, _ in _SOCIAL_PATTERNS):
        return False
    if _GITHUB_RE.match(url):
        return False
    # Short path → probably homepage
    try:
        path = url.split("//", 1)[-1].split("/", 1)
        return len(path) == 1 or len(path[1]) <= 1
    except Exception:
        return False


def _merge_links(profile: dict, urls: List[str], emails: List[str]) -> dict:
    """Override profile.social_links / portfolio_items / custom_links with
    deterministically-categorized URLs. URLs in the resume/HTML are
    authoritative; Groq's guess is overridden only when we have proof."""
    social = dict(profile.get("social_links") or {})
    portfolio = list(profile.get("portfolio_items") or [])
    custom = list(profile.get("custom_links") or [])

    portfolio_urls = {p.get("url") for p in portfolio if p.get("url")}
    custom_urls = {c.get("url") for c in custom if c.get("url")}

    for u in urls:
        kind, payload = _classify_url(u)
        if kind == "social":
            key = payload["key"]
            if not social.get(key):
                social[key] = payload["url"]
        elif kind == "portfolio":
            if payload["url"] not in portfolio_urls:
                portfolio.append({"title": payload["title"], "url": payload["url"], "image": ""})
                portfolio_urls.add(payload["url"])
        else:  # custom
            url = payload["url"]
            if _is_personal_website(url):
                if not social.get("website"):
                    social["website"] = url
                    continue
            if url not in custom_urls and url not in portfolio_urls:
                # Try to derive a name from the host
                host = url.split("//", 1)[-1].split("/", 1)[0].replace("www.", "")
                name = host.split(".")[0].capitalize() if host else "Link"
                custom.append({"name": name, "url": url})
                custom_urls.add(url)

    if emails and not social.get("email"):
        social["email"] = emails[0]

    profile["social_links"] = social
    profile["portfolio_items"] = portfolio[:4]   # cap
    profile["custom_links"] = custom[:6]         # cap
    return profile


# ─── File extraction helpers ─────────────────────────────────────────────

# Reasonable safety caps
MAX_FILE_BYTES = 8 * 1024 * 1024     # 8 MB
MAX_EXTRACTED_CHARS = 12_000          # ~3 pages of dense text, plenty for Groq


class ExtractionError(Exception):
    """Raised when a file/URL cannot be turned into usable text."""


def extract_text_from_pdf_bytes(data: bytes) -> str:
    """Extract plain text from a PDF byte stream."""
    try:
        from pypdf import PdfReader
    except ImportError as e:  # pragma: no cover
        raise ExtractionError(f"pypdf not installed: {e}")

    if len(data) > MAX_FILE_BYTES:
        raise ExtractionError(f"PDF too large ({len(data)} bytes; max {MAX_FILE_BYTES}).")

    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as e:
        raise ExtractionError(f"Could not parse PDF: {e}")

    pages_text: list[str] = []
    for page in reader.pages:
        try:
            pages_text.append(page.extract_text() or "")
        except Exception as e:
            log.warning("pdf page extract failed: %s", e)

    text = "\n".join(pages_text).strip()
    if not text:
        raise ExtractionError(
            "Couldn't read any text from this PDF. It might be a scanned image. "
            "Try a text-based PDF or paste your resume content instead."
        )
    return text[:MAX_EXTRACTED_CHARS]


def extract_text_from_docx_bytes(data: bytes) -> str:
    """Extract plain text from a DOCX byte stream."""
    try:
        from docx import Document  # python-docx
    except ImportError as e:  # pragma: no cover
        raise ExtractionError(f"python-docx not installed: {e}")

    if len(data) > MAX_FILE_BYTES:
        raise ExtractionError(f"DOCX too large ({len(data)} bytes; max {MAX_FILE_BYTES}).")

    try:
        doc = Document(io.BytesIO(data))
    except Exception as e:
        raise ExtractionError(f"Could not parse DOCX: {e}")

    paragraphs = [p.text for p in doc.paragraphs if p.text and p.text.strip()]
    text = "\n".join(paragraphs).strip()
    if not text:
        raise ExtractionError("DOCX appears to be empty.")
    return text[:MAX_EXTRACTED_CHARS]


def extract_text_from_file(filename: str, data: bytes) -> str:
    """Dispatch by file extension. Returns extracted plain text."""
    name = (filename or "").lower()
    if name.endswith(".pdf"):
        return extract_text_from_pdf_bytes(data)
    if name.endswith(".docx"):
        return extract_text_from_docx_bytes(data)
    if name.endswith(".doc"):
        raise ExtractionError(
            "Legacy .doc files aren't supported. Please save as .docx or .pdf."
        )
    if name.endswith(".txt") or name.endswith(".md"):
        text = data.decode("utf-8", errors="ignore").strip()
        if not text:
            raise ExtractionError("File appears to be empty.")
        return text[:MAX_EXTRACTED_CHARS]
    raise ExtractionError(
        f"Unsupported file type: {filename}. Use PDF, DOCX, TXT, or MD."
    )


def extract_links_from_pdf_bytes(data: bytes) -> List[str]:
    """Walk PDF /Annots and collect every hyperlink URL.

    These are the URLs hidden behind clickable icons / "LinkedIn" labels in a
    designed resume. pypdf.extract_text() doesn't return them, but they live
    in the page's annotation tree as /Subtype /Link with /A /URI.
    """
    try:
        from pypdf import PdfReader
    except ImportError:
        return []

    urls: List[str] = []
    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as e:
        log.warning("pdf link scan: reader open failed: %s", e)
        return []

    for page_idx, page in enumerate(reader.pages):
        try:
            annots = page.get("/Annots")
            if not annots:
                continue
            for ref in annots:
                try:
                    annot = ref.get_object() if hasattr(ref, "get_object") else ref
                    if annot.get("/Subtype") != "/Link":
                        continue
                    action = annot.get("/A")
                    if not action:
                        continue
                    uri = action.get("/URI")
                    if not uri:
                        continue
                    url = str(uri).strip()
                    if url:
                        urls.append(url)
                except Exception as e:
                    log.debug("pdf annot skipped (page %d): %s", page_idx, e)
                    continue
        except Exception as e:
            log.debug("pdf page annots failed (page %d): %s", page_idx, e)
            continue
    return _dedupe_preserve_order(urls)


def extract_links_from_docx_bytes(data: bytes) -> List[str]:
    """Pull every hyperlink target out of a DOCX's word/_rels/document.xml.rels."""
    try:
        import zipfile
        from xml.etree import ElementTree as ET
    except ImportError:
        return []

    urls: List[str] = []
    try:
        with zipfile.ZipFile(io.BytesIO(data), "r") as z:
            if "word/_rels/document.xml.rels" not in z.namelist():
                return []
            rels_xml = z.read("word/_rels/document.xml.rels")
            root = ET.fromstring(rels_xml)
            ns = "{http://schemas.openxmlformats.org/package/2006/relationships}"
            for rel in root.findall(f"{ns}Relationship"):
                if rel.attrib.get("Type", "").endswith("/hyperlink"):
                    target = rel.attrib.get("Target")
                    if target:
                        urls.append(target.strip())
    except Exception as e:
        log.warning("docx link scan failed: %s", e)
        return []
    return _dedupe_preserve_order(urls)


def extract_links_from_file(filename: str, data: bytes) -> List[str]:
    """Dispatch hyperlink extraction by file extension."""
    name = (filename or "").lower()
    if name.endswith(".pdf"):
        return extract_links_from_pdf_bytes(data)
    if name.endswith(".docx"):
        return extract_links_from_docx_bytes(data)
    return []  # txt/md links are already in the plaintext, regex catches them


# ─── URL fetcher (best-effort) ───────────────────────────────────────────

_BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def _strip_html_to_text(html: str) -> str:
    """Strip HTML and collapse whitespace to plain text."""
    soup = BeautifulSoup(html, "html.parser")
    # Kill obvious noise nodes
    for tag in soup(["script", "style", "noscript", "header", "footer", "nav", "svg"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    # Collapse whitespace
    lines = [ln.strip() for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    return "\n".join(lines)


def extract_text_from_url(url: str) -> str:
    """Best-effort fetch + strip-to-text.

    Works well for personal sites, GitHub profiles, Notion pages, portfolios.
    For LinkedIn, often returns a login wall; we detect that and raise a
    helpful ExtractionError so the frontend can ask the user to paste instead.
    """
    if not url or not url.strip():
        raise ExtractionError("URL is empty.")

    url = url.strip()
    if not (url.startswith("http://") or url.startswith("https://")):
        url = "https://" + url

    log.info("▶ fetch    url=%s", url[:120])
    try:
        resp = requests.get(url, headers=_BROWSER_HEADERS, timeout=20, allow_redirects=True)
    except requests.RequestException as e:
        raise ExtractionError(f"Could not reach {url}: {e}")

    if resp.status_code >= 400:
        raise ExtractionError(
            f"Site returned status {resp.status_code}. "
            "Try a different URL or paste your bio text instead."
        )

    text = _strip_html_to_text(resp.text or "")

    # LinkedIn / hard auth-wall heuristic
    lowered = text.lower()
    if "linkedin.com" in url.lower():
        wall_signals = (
            "sign in" in lowered and "to continue" in lowered
        ) or "join now to see" in lowered or "we couldn't find" in lowered
        if wall_signals or len(text) < 400:
            raise ExtractionError(
                "LinkedIn blocked the fetch (login wall). "
                "Open your LinkedIn → click your About → select all → paste it into the Paste tab instead."
            )

    if len(text) < 200:
        raise ExtractionError(
            "Couldn't extract enough text from that URL. "
            "Try a different page or paste your bio text directly."
        )

    log.info("✓ fetch    url=%s chars=%d", url[:80], len(text))
    return text[:MAX_EXTRACTED_CHARS]
