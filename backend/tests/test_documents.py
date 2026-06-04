"""Tests for per-user document persistence."""

from fastapi.testclient import TestClient

from app.main import app

SAMPLE = {
    "doc_file": "Mutual-NDA.md",
    "doc_name": "Mutual Non-Disclosure Agreement",
    "title": "Acme / Beta NDA",
    "data": {"purpose": "Evaluating a partnership."},
}


def _signup(client, email="a@x.com"):
    token = client.post(
        "/api/auth/signup", json={"email": email, "password": "secret1"}
    ).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_documents_require_auth():
    with TestClient(app) as client:
        assert client.get("/api/documents").status_code == 401
        assert client.post("/api/documents", json=SAMPLE).status_code == 401


def test_create_and_list_document():
    with TestClient(app) as client:
        headers = _signup(client)
        created = client.post("/api/documents", json=SAMPLE, headers=headers)
        assert created.status_code == 200
        doc_id = created.json()["id"]

        listed = client.get("/api/documents", headers=headers).json()
    assert len(listed) == 1
    assert listed[0]["id"] == doc_id
    assert listed[0]["title"] == "Acme / Beta NDA"


def test_get_document_returns_data():
    with TestClient(app) as client:
        headers = _signup(client)
        doc_id = client.post("/api/documents", json=SAMPLE, headers=headers).json()["id"]
        fetched = client.get(f"/api/documents/{doc_id}", headers=headers)
    assert fetched.status_code == 200
    assert fetched.json()["data"] == {"purpose": "Evaluating a partnership."}


def test_update_document():
    with TestClient(app) as client:
        headers = _signup(client)
        doc_id = client.post("/api/documents", json=SAMPLE, headers=headers).json()["id"]
        updated = client.put(
            f"/api/documents/{doc_id}",
            json={**SAMPLE, "title": "Renamed", "data": {"purpose": "Updated."}},
            headers=headers,
        )
        assert updated.status_code == 200
        fetched = client.get(f"/api/documents/{doc_id}", headers=headers).json()
    assert fetched["title"] == "Renamed"
    assert fetched["data"] == {"purpose": "Updated."}


def test_documents_are_scoped_per_user():
    with TestClient(app) as client:
        alice = _signup(client, "alice@x.com")
        client.post("/api/documents", json=SAMPLE, headers=alice)
        bob = _signup(client, "bob@x.com")

        assert client.get("/api/documents", headers=bob).json() == []
        # Bob cannot read Alice's document by id.
        assert client.get("/api/documents/1", headers=bob).status_code == 404
