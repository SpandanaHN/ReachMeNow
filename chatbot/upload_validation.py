"""Validate uploaded files BEFORE handing the bytes to a parser.

Why this exists: pypdf and python-docx have known CVEs for malformed
input. The previous file-upload path dispatched based on the filename
extension only, so an attacker could rename a malicious payload to
`x.pdf` and force pypdf to parse arbitrary bytes.

This module:

1. Reads the file's magic bytes (via `filetype`) to determine actual
   MIME — not the filename, not the client-supplied content-type.
2. Rejects anything outside an explicit allowlist.
3. Enforces a per-type byte cap (DOCX is a zip → tighter limit to
   blunt zip-bomb attempts).
4. Returns the canonical extension so the parser dispatcher in
   onboarding_extract can route deterministically.

Plain-text files (.txt, .md) have no magic bytes, so they get a
fallback path: must be valid UTF-8 and small.
"""
from __future__ import annotations

import filetype


class UploadRejected(Exception):
    """Raised when an uploaded file fails validation. Caught by the
    endpoint and surfaced as 400 to the client."""


# (canonical extension, max byte size, list of accepted MIME types)
_ALLOWED: tuple[tuple[str, int, tuple[str, ...]], ...] = (
    ("pdf",  5 * 1024 * 1024, ("application/pdf",)),
    ("docx", 2 * 1024 * 1024, ("application/vnd.openxmlformats-officedocument.wordprocessingml.document",)),
)

_TEXT_MAX = 1 * 1024 * 1024   # 1 MB for txt/md
_TEXT_EXTS = ("txt", "md")


def validate_upload(filename: str, data: bytes) -> str:
    """Return the canonical extension if valid, else raise UploadRejected.

    Pure function — no I/O beyond reading `data`'s magic header.
    """
    if not data:
        raise UploadRejected("Empty file.")

    # Plain text first — no magic bytes. We accept it if (a) the
    # filename hints at text AND (b) it decodes as UTF-8 AND (c)
    # it's under the text size cap.
    name_lower = (filename or "").lower()
    if any(name_lower.endswith("." + ext) for ext in _TEXT_EXTS):
        if len(data) > _TEXT_MAX:
            raise UploadRejected(
                f"Text file too large ({len(data) // 1024} KB; max {_TEXT_MAX // 1024} KB)."
            )
        try:
            data.decode("utf-8")
        except UnicodeDecodeError as e:
            raise UploadRejected("Text file is not valid UTF-8.") from e
        return "md" if name_lower.endswith(".md") else "txt"

    # Binary formats — inspect magic bytes.
    kind = filetype.guess(data)
    if kind is None:
        raise UploadRejected("Unrecognised file type.")

    for ext, max_size, mimes in _ALLOWED:
        if kind.mime in mimes:
            if len(data) > max_size:
                raise UploadRejected(
                    f".{ext} too large ({len(data) // 1024} KB; max {max_size // 1024} KB)."
                )
            return ext

    raise UploadRejected(f"File type not allowed (mime={kind.mime}).")
