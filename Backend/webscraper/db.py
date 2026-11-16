import sqlite3
from dataclasses import asdict, is_dataclass
from datetime import date, datetime, timedelta

import pandas as pd

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    dedupe_key  TEXT UNIQUE NOT NULL,      -- name|start date|venue, lowercased
    name        TEXT NOT NULL,
    start       TEXT,                      -- ISO 8601
    end         TEXT,
    timezone    TEXT,
    venue       TEXT,
    address     TEXT,
    city        TEXT,
    is_online   INTEGER,
    price       TEXT,
    organizer   TEXT,
    url         TEXT,
    description TEXT,
    source_url  TEXT,                      -- page it was scraped from
    scraped_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start);
"""

COLS = ["name", "start", "end", "timezone", "venue", "address", "city", "is_online",
        "price", "organizer", "url", "description"]


class EventStore:
    def __init__(self, path="events.db"):
        self.conn = sqlite3.connect(path)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)

    def save(self, events, source_url=None):
        """Insert events; if the same event already exists, update its fields. Returns count saved."""
        now = datetime.now().isoformat(timespec="seconds")
        rows = []
        for e in events:
            d = asdict(e) if is_dataclass(e) else dict(e)
            key = "|".join([
                (d.get("name") or "").strip().lower(),
                (d.get("start") or "")[:10],
                (d.get("venue") or "").strip().lower(),
            ])
            rows.append([key] + [d.get(c) for c in COLS] + [source_url, now])

        cols = ["dedupe_key"] + COLS + ["source_url", "scraped_at"]
        updates = ", ".join(f'"{c}"=excluded."{c}"' for c in cols[1:])
        sql = (
            f'INSERT INTO events ({", ".join(f"{chr(34)}{c}{chr(34)}" for c in cols)}) '
            f'VALUES ({", ".join("?" * len(cols))}) '
            f"ON CONFLICT(dedupe_key) DO UPDATE SET {updates}"
        )
        with self.conn:
            self.conn.executemany(sql, rows)
        return len(rows)

    def upcoming(self, days=7, city=None, as_df=True):
        """Events starting between today and today + n days (by the event's local date).
        Returns a DataFrame by default; as_df=False returns a list of dicts."""
        today = date.today()
        sql = "SELECT * FROM events WHERE substr(start, 1, 10) BETWEEN ? AND ?"
        params = [today.isoformat(), (today + timedelta(days=days)).isoformat()]
        if city:
            sql += " AND lower(city) = lower(?)"
            params.append(city)
        sql += " ORDER BY start"
        if as_df:
            return pd.read_sql_query(sql, self.conn, params=params)
        return [dict(r) for r in self.conn.execute(sql, params)]

    def close(self):
        self.conn.close()