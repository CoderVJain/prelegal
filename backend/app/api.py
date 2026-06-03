"""API routes for the V1 foundation.

A health check plus a read-only catalog of available document types. Drafting
and chat features arrive in later tickets.
"""

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.chat import ChatRequest, run_chat

router = APIRouter(prefix="/api")

ROOT = Path(__file__).resolve().parent.parent.parent
CATALOG_PATH = ROOT / "category.json"
TEMPLATES_DIR = ROOT / "templates"


def _load_templates() -> list[dict[str, str]]:
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))["templates"]


@router.get("/health")
def health() -> dict[str, str]:
    """Liveness probe used by the start scripts and the frontend."""
    return {"status": "ok"}


@router.get("/catalog")
def catalog() -> list[dict[str, str]]:
    """Return the available document templates (name and description)."""
    return _load_templates()


@router.get("/templates/{file_name}")
def template(file_name: str) -> dict[str, str]:
    """Return the raw markdown for a catalog template.

    Only file names listed in the catalog are served, which also prevents path
    traversal outside the templates directory.
    """
    valid = {t["file_name"] for t in _load_templates()}
    if file_name not in valid:
        raise HTTPException(status_code=404, detail="Unknown template")
    content = (TEMPLATES_DIR / file_name).read_text(encoding="utf-8")
    return {"file_name": file_name, "content": content}


@router.post("/chat")
def chat(request: ChatRequest) -> dict:
    """Advance the drafting conversation and return updated NDA field values."""
    try:
        return run_chat(request)
    except Exception as exc:  # surface upstream LLM failures as a gateway error
        raise HTTPException(
            status_code=502, detail="The AI service is unavailable right now."
        ) from exc
