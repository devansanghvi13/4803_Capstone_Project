"""Short-lived email sessions. Only an opaque random ID leaves the server."""
import hashlib
import os
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from pathlib import Path


@contextmanager
def database():
    directory = Path(os.getenv("STOCKSAVVY_SESSION_DIR", Path.home() / ".stocksavvy"))
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(directory / "sessions.sqlite3")) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("""CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token TEXT NOT NULL,
            expires INTEGER NOT NULL, pending_phone TEXT
        )""")
        yield db


def digest(cookie):
    return hashlib.sha256(cookie.encode()).hexdigest()


def create(user_id, token, expires, previous):
    cookie = secrets.token_urlsafe(32)
    with database() as db:
        db.execute("DELETE FROM sessions WHERE expires <= ? OR id = ?", (time.time(), digest(previous)))
        db.execute("INSERT INTO sessions VALUES (?, ?, ?, ?, NULL)", (digest(cookie), user_id, token, expires))
    return cookie


def lookup(cookie):
    with database() as db:
        return db.execute("SELECT * FROM sessions WHERE id = ? AND expires > ?",
                          (digest(cookie), time.time())).fetchone()


def set_pending_phone(session_id, phone):
    with database() as db:
        db.execute("UPDATE sessions SET pending_phone = ? WHERE id = ?", (phone, session_id))


def remove(cookie):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE id = ?", (digest(cookie),))
