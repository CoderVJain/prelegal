"""Email and password authentication backed by the temporary SQLite database.

Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes (standard library, no
extra dependencies). A successful login issues a random session token that the
frontend sends back as a Bearer token; tokens live in the ``sessions`` table and
are cleared whenever the database is rebuilt on startup.
"""

import hashlib
import secrets
import sqlite3

from fastapi import Depends, Header, HTTPException

from app.db import connect

_ITERATIONS = 200_000


def hash_password(password: str, salt: str) -> str:
    """Return the hex PBKDF2 hash of ``password`` with the given hex ``salt``."""
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), _ITERATIONS
    )
    return digest.hex()


def create_user(email: str, password: str) -> int:
    """Register a new user, returning the new user id.

    Raises ``HTTPException`` 409 if the email is already registered.
    """
    salt = secrets.token_hex(16)
    password_hash = hash_password(password, salt)
    conn = connect()
    try:
        cursor = conn.execute(
            "INSERT INTO users (email, password_hash, password_salt) VALUES (?, ?, ?)",
            (email, password_hash, salt),
        )
        conn.commit()
        return cursor.lastrowid
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="Email already registered")
    finally:
        conn.close()


def verify_credentials(email: str, password: str) -> int:
    """Return the user id for matching credentials, else raise 401."""
    conn = connect()
    try:
        row = conn.execute(
            "SELECT id, password_hash, password_salt FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    finally:
        conn.close()
    if row is None or not secrets.compare_digest(
        row["password_hash"], hash_password(password, row["password_salt"])
    ):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return row["id"]


def create_session(user_id: int) -> str:
    """Issue and persist a new session token for the user."""
    token = secrets.token_urlsafe(32)
    conn = connect()
    try:
        conn.execute(
            "INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id)
        )
        conn.commit()
    finally:
        conn.close()
    return token


def current_user(authorization: str = Header(default="")) -> sqlite3.Row:
    """FastAPI dependency resolving the Bearer token to the signed-in user."""
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    conn = connect()
    try:
        row = conn.execute(
            """
            SELECT users.id, users.email FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token = ?
            """,
            (token,),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return row


CurrentUser = Depends(current_user)
