"""Refresh the events table for the configured stores."""
import asyncio
import json
import os
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from supabase import create_client

if __package__:
    from .events import LocalEvent, events
else:
    from events import LocalEvent, events

load_dotenv()


def timestamp(value, zone):
    if not value or len(value) == 10:
        return None  # A date alone doesn't tell us the time.

    dt = datetime.fromisoformat(value)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=zone)
    return dt.astimezone(timezone.utc).isoformat()


async def save_events(listings: list[LocalEvent], db) -> None:
    last_seen = datetime.now(timezone.utc).isoformat()

    for event in listings:
        if event.is_online is True or not event.start:
            continue

        # The current scraper covers Atlanta.
        zone = ZoneInfo(event.timezone or "America/New_York")
        starts_at = timestamp(event.start, zone)
        local_date = event.start[:10]
        if date.fromisoformat(local_date) < datetime.now(zone).date():
            continue  # Keep future events however far out, but never past ones.

        # Identify an occurrence across repeat scrapes and nearby stores.
        place = event.venue or event.address or event.url
        if not place:
            continue

        identity = [event.name, starts_at or local_date, place, event.city or ""]
        normalized = [" ".join(part.casefold().split()) for part in identity]
        event_id = uuid5(NAMESPACE_URL, "stocksavvy:event:" + json.dumps(normalized))

        row = {
            "id": str(event_id),
            "name": event.name,
            "local_date": local_date,
            "starts_at": starts_at,
            "ends_at": timestamp(event.end, zone),
            "timezone": event.timezone,
            "venue": event.venue,
            "address": event.address,
            "city": event.city,
            "venue_lookup_key": event.venue_lookup_key,
            "is_online": event.is_online,
            "price": event.price,
            "organizer": event.organizer,
            "url": event.url,
            "description": event.description,
            "last_seen_at": last_seen,
        }

        # A sparse listing shouldn't erase details saved by a richer source.
        row = {key: value for key, value in row.items() if value is not None}

        query = db.table("events").upsert(row, on_conflict="id")
        await asyncio.to_thread(query.execute)


async def start_scrape():  # Main entry point for webscraping

    # run this function and it will:
    # Automatically pull all store addresses
    # Do the google search
    # Extract HTML
    # Clean up and get venue name, address, check local db for cached coordinates
    # Clean up duplicates and does as much error chceking to make results accurate
    # Finally adds the entries in the events table

    db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET"])
    query = db.table("store_data").select("store_address")
    addresses = await asyncio.to_thread(query.execute)

    for row in addresses.data:
        listings = await events(row["store_address"])
        await save_events(listings, db)


if __name__ == "__main__":
    asyncio.run(start_scrape())

    # db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET"])

    # data = db.table("events").select(*["address", "venue_lookup_key"]).execute()

    # print(data)
