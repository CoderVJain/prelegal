"""Foundation smoke tests: health endpoint and temporary database reset."""

import sqlite3

from fastapi.testclient import TestClient

from app.db import DB_PATH, reset_database
from app.main import app


def test_health():
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_catalog_returns_templates():
    with TestClient(app) as client:
        response = client.get("/api/catalog")
    assert response.status_code == 200
    templates = response.json()
    assert len(templates) > 0
    assert {"name", "description", "file_name"} <= templates[0].keys()


def test_template_returns_markdown():
    with TestClient(app) as client:
        response = client.get("/api/templates/psa.md")
    assert response.status_code == 200
    body = response.json()
    assert body["file_name"] == "psa.md"
    assert len(body["content"]) > 0


def test_template_rejects_unknown_file():
    with TestClient(app) as client:
        response = client.get("/api/templates/../db.py")
    assert response.status_code in (404, 400)


def test_reset_creates_empty_users_table():
    reset_database()
    with sqlite3.connect(DB_PATH) as conn:
        count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    assert count == 0
