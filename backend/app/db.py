"""Temporary SQLite database for the V1 foundation.

The database is rebuilt from scratch on every backend startup, matching the
"temporary database, created from scratch each time" requirement. The login
flow is fake for now, so nothing writes to the users table yet.
"""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "prelegal.db"


def reset_database() -> None:
    """Drop any existing database file and recreate the schema.

    The connection is closed explicitly: a sqlite3 connection context manager
    only commits the transaction, it does not close the connection, which would
    leave the file locked on Windows.
    """
    DB_PATH.unlink(missing_ok=True)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.execute(
            """
            CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        conn.commit()
    finally:
        conn.close()
