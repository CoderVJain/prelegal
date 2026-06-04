"""Persistence for the documents a user has generated.

Each document stores the structured cover-page field values (as JSON) along with
the template it was drafted from, so the editor can reload and re-render it. All
queries are scoped to the owning user.
"""

import json

from app.db import connect


def create_document(
    user_id: int, doc_file: str, doc_name: str, title: str, data: dict
) -> int:
    """Save a new document for the user and return its id."""
    conn = connect()
    try:
        cursor = conn.execute(
            """
            INSERT INTO documents (user_id, doc_file, doc_name, title, data)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, doc_file, doc_name, title, json.dumps(data)),
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()


def update_document(doc_id: int, user_id: int, title: str, data: dict) -> bool:
    """Update an existing document the user owns; return False if not found."""
    conn = connect()
    try:
        cursor = conn.execute(
            """
            UPDATE documents
            SET title = ?, data = ?, updated_at = datetime('now')
            WHERE id = ? AND user_id = ?
            """,
            (title, json.dumps(data), doc_id, user_id),
        )
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()


def list_documents(user_id: int) -> list[dict]:
    """Return the user's saved documents, most recently updated first."""
    conn = connect()
    try:
        rows = conn.execute(
            """
            SELECT id, doc_file, doc_name, title, updated_at FROM documents
            WHERE user_id = ? ORDER BY updated_at DESC
            """,
            (user_id,),
        ).fetchall()
    finally:
        conn.close()
    return [dict(row) for row in rows]


def get_document(doc_id: int, user_id: int) -> dict | None:
    """Return a single document the user owns, or None."""
    conn = connect()
    try:
        row = conn.execute(
            "SELECT * FROM documents WHERE id = ? AND user_id = ?",
            (doc_id, user_id),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        return None
    document = dict(row)
    document["data"] = json.loads(document["data"])
    return document
