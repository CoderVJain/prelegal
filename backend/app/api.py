"""API routes.

A health check, the read-only template catalog, the drafting chat, plus email
and password authentication and per-user document persistence.
"""

import json
import sqlite3
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app import documents
from app.auth import (
    CurrentUser,
    create_session,
    create_user,
    verify_credentials,
)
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


# ---- Authentication ----


class Credentials(BaseModel):
    email: str
    password: str


def _auth_response(user_id: int, email: str) -> dict:
    return {"token": create_session(user_id), "email": email}


@router.post("/auth/signup")
def signup(body: Credentials) -> dict:
    """Register a new user and start a session."""
    if not body.email.strip() or len(body.password) < 6:
        raise HTTPException(
            status_code=400, detail="Email and a password of 6+ characters are required"
        )
    user_id = create_user(body.email.strip().lower(), body.password)
    return _auth_response(user_id, body.email.strip().lower())


@router.post("/auth/login")
def login(body: Credentials) -> dict:
    """Verify credentials and start a session."""
    email = body.email.strip().lower()
    user_id = verify_credentials(email, body.password)
    return _auth_response(user_id, email)


@router.get("/auth/me")
def me(user: sqlite3.Row = CurrentUser) -> dict:
    """Return the signed-in user's email (used to validate a stored token)."""
    return {"email": user["email"]}


# ---- Documents ----


class DocumentIn(BaseModel):
    doc_file: str
    doc_name: str
    title: str
    data: dict


@router.get("/documents")
def list_documents(user: sqlite3.Row = CurrentUser) -> list[dict]:
    """List the signed-in user's saved documents."""
    return documents.list_documents(user["id"])


@router.post("/documents")
def create_document(body: DocumentIn, user: sqlite3.Row = CurrentUser) -> dict:
    """Save a new document for the signed-in user."""
    doc_id = documents.create_document(
        user["id"], body.doc_file, body.doc_name, body.title, body.data
    )
    return {"id": doc_id}


@router.get("/documents/{doc_id}")
def get_document(doc_id: int, user: sqlite3.Row = CurrentUser) -> dict:
    """Load one of the signed-in user's saved documents."""
    document = documents.get_document(doc_id, user["id"])
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.put("/documents/{doc_id}")
def update_document(
    doc_id: int, body: DocumentIn, user: sqlite3.Row = CurrentUser
) -> dict:
    """Update one of the signed-in user's saved documents."""
    if not documents.update_document(doc_id, user["id"], body.title, body.data):
        raise HTTPException(status_code=404, detail="Document not found")
    return {"id": doc_id}
