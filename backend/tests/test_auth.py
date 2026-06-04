"""Tests for email/password authentication.

Each test uses TestClient as a context manager so the lifespan handler rebuilds
the database, giving every test a clean users table.
"""

from fastapi.testclient import TestClient

from app.main import app


def test_signup_returns_token():
    with TestClient(app) as client:
        res = client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "secret1"}
        )
    assert res.status_code == 200
    body = res.json()
    assert body["token"]
    assert body["email"] == "a@x.com"


def test_signup_rejects_short_password():
    with TestClient(app) as client:
        res = client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "short"}
        )
    assert res.status_code == 400


def test_signup_rejects_duplicate_email():
    with TestClient(app) as client:
        client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "secret1"}
        )
        res = client.post(
            "/api/auth/signup", json={"email": "A@X.com", "password": "secret2"}
        )
    assert res.status_code == 409


def test_login_succeeds_with_correct_password():
    with TestClient(app) as client:
        client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "secret1"}
        )
        res = client.post(
            "/api/auth/login", json={"email": "a@x.com", "password": "secret1"}
        )
    assert res.status_code == 200
    assert res.json()["token"]


def test_login_fails_with_wrong_password():
    with TestClient(app) as client:
        client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "secret1"}
        )
        res = client.post(
            "/api/auth/login", json={"email": "a@x.com", "password": "wrongpw"}
        )
    assert res.status_code == 401


def test_me_requires_token():
    with TestClient(app) as client:
        res = client.get("/api/auth/me")
    assert res.status_code == 401


def test_me_returns_email_for_valid_token():
    with TestClient(app) as client:
        token = client.post(
            "/api/auth/signup", json={"email": "a@x.com", "password": "secret1"}
        ).json()["token"]
        res = client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
    assert res.status_code == 200
    assert res.json()["email"] == "a@x.com"
