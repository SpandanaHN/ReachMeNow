"""Shared logging configuration for the find-leads flow.

Each module that needs to log gets its logger via `get_logger(name, tag)`. The
logger writes to:
- the terminal (uvicorn output)
- chatbot/logs/find-leads.log (override path via FIND_LEADS_LOG_PATH env var)
"""
import logging
import os
import sys
from logging.handlers import RotatingFileHandler

# On Windows the console defaults to cp1252, which can't encode characters
# like "→" that appear in log messages, producing UnicodeEncodeError noise
# on every log line. Force the process streams to UTF-8 so logging is clean.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")  # type: ignore[union-attr]
    except (AttributeError, ValueError):
        pass

_LOG_DIR = os.path.join(os.path.dirname(__file__), "logs")
LOG_PATH = os.getenv("FIND_LEADS_LOG_PATH", os.path.join(_LOG_DIR, "find-leads.log"))

# Single shared file handler so all loggers append to the same file.
_file_handler: RotatingFileHandler | None = None


def _ensure_file_handler() -> RotatingFileHandler:
    global _file_handler
    if _file_handler is not None:
        return _file_handler
    os.makedirs(os.path.dirname(LOG_PATH), exist_ok=True)
    handler = RotatingFileHandler(
        LOG_PATH, maxBytes=2_000_000, backupCount=3, encoding="utf-8"
    )
    handler.setFormatter(
        logging.Formatter(
            "%(asctime)s %(tag)-9s %(levelname)-5s  %(message)s",
            "%Y-%m-%d %H:%M:%S",
        )
    )
    _file_handler = handler
    return handler


class _TagFilter(logging.Filter):
    """Injects a fixed `tag` field so the formatter can render aligned columns."""
    def __init__(self, tag: str):
        super().__init__()
        self._tag = tag

    def filter(self, record: logging.LogRecord) -> bool:
        record.tag = self._tag
        return True


def get_logger(name: str, tag: str) -> logging.Logger:
    """Return a logger that writes to both stdout and the shared log file."""
    log = logging.getLogger(name)
    if getattr(log, "_find_leads_configured", False):
        return log

    log.setLevel(logging.INFO)
    log.propagate = False
    log.addFilter(_TagFilter(tag))

    stream = logging.StreamHandler()
    stream.setFormatter(
        logging.Formatter(f"%(asctime)s {tag:<9} %(levelname)s  %(message)s", "%H:%M:%S")
    )
    log.addHandler(stream)
    log.addHandler(_ensure_file_handler())

    log._find_leads_configured = True  # type: ignore[attr-defined]
    log.info("logging initialized → %s", LOG_PATH)
    return log
