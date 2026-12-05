"""Find local event listings and identify occurrences relevant to the prep forecast."""
import asyncio
import os
from collections import defaultdict
from dataclasses import dataclass, fields
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from dotenv import load_dotenv
from supabase import create_client

if __package__:
    from .EventExtractor import Event, EventExtractor
    from .HtmlFetcher import HtmlFetcher
    from .location import haversine_km
    from .venue_locations import address_key, normalize, resolve_venues, venue_key
else:  # refresh_events.py was launched directly.
    from EventExtractor import Event, EventExtractor
    from HtmlFetcher import HtmlFetcher
    from location import haversine_km
    from venue_locations import address_key, normalize, resolve_venues, venue_key


@dataclass
class LocalEvent(Event):
    distance_km: float | None = None
    eligible_for_forecast: bool = False
    venue_lookup_key: str | None = None


def merge_details(event, other):
    for field in fields(Event):
        if getattr(event, field.name) is None:
            setattr(event, field.name, getattr(other, field.name))


def forecast_events(listings, locations, store, first_day, last_day):
    groups = defaultdict(dict)
    for index, (listing, location) in enumerate(zip(listings, locations, strict=True)):
        event = LocalEvent(**vars(listing))
        key = None
        if location:
            key = location["lookup_key"]
            event.venue_lookup_key = key
            event.distance_km = haversine_km(*store, location["latitude"], location["longitude"])
        elif event.address:
            key = address_key(event.address, event.city)
        elif event.venue and event.city:
            key = venue_key(event.venue, event.city)

        try:
            start = datetime.fromisoformat(event.start or "")
        except ValueError:
            start = None
        day = start.date() if start else None
        showtime = start if start and len(event.start) > 10 else None
        group_key = (normalize(event.name), day, key, event.is_online is True)
        occurrences = groups[group_key if key and day else index]
        if showtime in occurrences:
            merge_details(occurrences[showtime], event)
        else:
            occurrences[showtime] = event
        event.eligible_for_forecast = bool(
            day and first_day <= day <= last_day and event.is_online is not True
            and event.distance_km is not None and event.distance_km <= 10
        )

    result = []
    for occurrences in groups.values():
        if None in occurrences and len(occurrences) == 2:
            partial = occurrences.pop(None)
            merge_details(next(iter(occurrences.values())), partial)
        elif None in occurrences and len(occurrences) > 2:
            occurrences[None].eligible_for_forecast = False
        result.extend(occurrences.values())
    return result


def store_coordinates(address, table):
    # A store address uses the same persistent address cache and rate limit as a venue.
    row, = resolve_venues([Event(name="Store", address=address)], table)
    if row is None:
        raise ValueError("Could not resolve the store address to a unique location.")
    return row["latitude"], row["longitude"]


async def events(address: str) -> list[LocalEvent]:
    """Return deduplicated event candidates for the store, with forecast eligibility."""
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET"])
    table = db.table("event_venues")
    store = await asyncio.to_thread(store_coordinates, address, table)
    extractor = EventExtractor(api_key=os.environ["AnthropicAPI"])

    # The current scraper searches the Atlanta pilot market.
    start = datetime.now(ZoneInfo("America/New_York")).date()
    end = start + timedelta(days=6)
    response = await asyncio.to_thread(
        requests.get, "https://app.scrapingbee.com/api/v1/google",
        params={"search": f"public events concerts festivals Atlanta, GA {start:%b %d} to {end:%b %d, %Y}",
                "latitude": store[0], "longitude": store[1], "radius": 10000, "light_request": True},
        headers={"authorization": f"Bearer {os.environ['ScrapeAPI']}"},
        timeout=60,
    )
    response.raise_for_status()
    listings = []
    urls = dict.fromkeys(result["url"] for result in response.json()["organic_results"])
    for url in urls:
        try:
            html = await asyncio.to_thread(HtmlFetcher().fetch, url)
            page_events = await asyncio.to_thread(extractor.extract, html, url=url)
        except (RuntimeError, ValueError) as exc:
            print(f"{url}: {exc}")
            continue

        listings.extend(event for event in page_events if event.is_online is not True)

    for listing in listings:
        listing.city = listing.city or "Atlanta"  # Big calendar pages rarely repeat the city per event.
    locations = await asyncio.to_thread(resolve_venues, listings, table)
    return forecast_events(listings, locations, store, start, end)
