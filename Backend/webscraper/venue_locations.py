"""Venue resolution for the single-worker event scraper."""
import logging
import os
import re
import threading
import time
from collections import defaultdict
from urllib.parse import urlparse

import requests

if __package__:
    from .location import haversine_km
else:
    from location import haversine_km

PUBLIC_SEARCH = "https://nominatim.openstreetmap.org/search"
MAX_SPREAD_KM = 0.3  # matches closer than this count as the same place
_lookup_lock = threading.Lock()
_last_lookup = None


def normalize(value):
    return " ".join((value or "").casefold().split())


def city_name(city):
    """'Atlanta, GA' and 'Atlanta' are the same city."""
    return normalize((city or "").split(",")[0])


def venue_name(venue):
    """Drop ticketing-site decoration so 'Vinyl - GA' and 'Vinyl' are the same venue."""
    name = normalize(venue)
    name = re.sub(r"\(.*?\)|\bpresented by .*", "", name)
    name = re.sub(r"\s+[-–—]\s+(ga|georgia|atlanta(,? ga)?)$", "", name)
    name = re.sub(r"^the\s+", "", name)
    return " ".join(name.split())


def names_match(found, wanted):
    """Equal, or the shorter name (2+ words) is contained in the longer: 'Fox Theatre' ~ 'Fabulous Fox Theatre'."""
    a, b = set(venue_name(found).split()), set(venue_name(wanted).split())
    short, long_ = sorted((a, b), key=len)
    return bool(short) and (short == long_ or (len(short) >= 2 and short <= long_))


def address_key(address, city):
    return f"address|{city_name(city)}|{normalize(address)}"


def venue_key(venue, city):
    return f"venue|{city_name(city)}|{venue_name(venue)}"


def locality(parts):
    return next((parts[k] for k in ("city", "town", "village", "municipality") if parts.get(k)), "")


def street_address(parts):
    """Build '660 Peachtree St NE, Atlanta, Georgia 30308' from a geocoder result, or None."""
    if not (parts.get("house_number") and parts.get("road")):
        return None
    state_zip = " ".join(filter(None, [parts.get("state"), parts.get("postcode")]))
    return ", ".join(filter(None, [f"{parts['house_number']} {parts['road']}", locality(parts), state_zip]))


def street_id(address):
    """Street number + first road word, so '1280 Peachtree St' and '1280 Peachtree Street NE' collapse."""
    return " ".join(street_words(address).split()[:2])


def geocoder_get(path, params):
    """One rate-limited request to the geocoder (the public server allows 1 per second)."""
    global _last_lookup
    endpoint = os.getenv("GEOCODER_SEARCH_URL", PUBLIC_SEARCH).removesuffix("/search") + path
    interval = 1
    with _lookup_lock:
        if _last_lookup is not None:
            time.sleep(max(0, interval - (time.monotonic() - _last_lookup)))
        _last_lookup = time.monotonic()
        response = requests.get(
            endpoint,
            params={**params, "format": "jsonv2", "addressdetails": 1},
            headers={"User-Agent": "Stocksavvy/1.0 (+https://trystocksavvy.com)"},
            timeout=15,
        )
        response.raise_for_status()
    return response.json()


def reverse_address(lat, lon, city):
    """Nearest street address to a point, or None. For venues OSM can place but has no street number on."""
    result = geocoder_get("/reverse", {"lat": lat, "lon": lon, "zoom": 18})
    parts = result.get("address", {}) if isinstance(result, dict) else {}
    if city_name(city) and city_name(city) != normalize(locality(parts)):
        return None
    return street_address(parts)


def lookup_coordinates(address, venue, city):
    """Return (lat, lon, street_address or None) only for one matching street address or named venue."""
    results = geocoder_get("/search", {"q": ", ".join(filter(None, [address or venue_name(venue), city])), "limit": 5})
    matches = []
    expected_city = city_name(city)
    if not expected_city and address and "," in address:
        expected_city = normalize(address.split(",")[1])
    for result in results:
        parts = result.get("address", {})
        if expected_city and expected_city != normalize(locality(parts)):
            continue
        if address:
            number = normalize(parts.get("house_number"))
            road = normalize(parts.get("road"))
            if not number or not road:
                continue
            # Compare the street part only, and allow either side to lack a direction ("... St" vs "... St NW").
            wanted = street_words(address.split(",")[0])
            found = street_words(f"{number} {road}")
            if not (wanted.startswith(found) or found.startswith(wanted)):
                continue
        elif not names_match(result.get("name"), venue) or result.get("category") in {"boundary", "place"}:
            continue
        matches.append((float(result["lat"]), float(result["lon"]), street_address(parts)))
    if not matches:
        return None
    # One address often comes back as several OSM objects (a building, a node, an entrance) a few
    # metres apart. That is still one place; matches in different places are ambiguous.
    lat, lon, found = matches[0]
    if any(haversine_km(lat, lon, other_lat, other_lon) > MAX_SPREAD_KM for other_lat, other_lon, _ in matches):
        return None
    return lat, lon, found


def street_words(address):
    aliases = {"street": "st", "avenue": "ave", "northwest": "nw", "southwest": "sw",
               "northeast": "ne", "southeast": "se", "road": "rd", "boulevard": "blvd",
               "drive": "dr", "lane": "ln", "parkway": "pkwy", "north": "n", "south": "s", "east": "e", "west": "w", "place": "pl", "court": "ct"}
    return " ".join(aliases.get(w, w) for w in re.findall(r"\w+", normalize(address))) + " "


def cached_rows(table, column, values):
    values = sorted(set(values))
    rows = []
    for i in range(0, len(values), 50):
        rows.extend(table.select("*").in_(column, values[i:i + 50]).execute().data)
    return rows


def geocode(event, key, address, table):
    """Look the event up once and cache the result. Returns the cache row, or None."""
    try:
        found = lookup_coordinates(address, event.venue, event.city)
    except (requests.RequestException, ValueError) as error:
        logging.warning("Venue lookup failed for %s: %s", key, error)
        return None
    if not found:
        return None
    row = {"lookup_key": key, "venue_name": venue_name(event.venue) or None,
           "city": event.city, "street_address": address or found[2],  # else the geocoder's address
           "latitude": found[0], "longitude": found[1]}
    table.upsert(row, on_conflict="lookup_key").execute()
    return row


def add_street_address(row, table):
    try:
        address = reverse_address(row["latitude"], row["longitude"], row["city"])
    except (requests.RequestException, ValueError) as error:
        logging.warning("Reverse lookup failed for %s: %s", row["lookup_key"], error)
        return row
    if not address:
        return row
    row = {**row, "street_address": address}
    table.upsert(row, on_conflict="lookup_key").execute()
    return row


def resolve_venues(events, table):
    """Return one resolved cache row (or None) per listing. Run in a worker thread."""
    names = {venue_name(e.venue) for e in events if e.venue and e.city}
    keys = {address_key(e.address, e.city) for e in events if e.address}
    keys.update(venue_key(e.venue, e.city) for e in events if e.venue and e.city)
    rows = cached_rows(table, "lookup_key", keys) + cached_rows(table, "venue_name", names)
    cache = {row["lookup_key"]: row for row in rows}
    addresses = defaultdict(dict)
    mentions = [(e.venue, e.city, e.address) for e in events]
    mentions.extend((r["venue_name"], r["city"], r["street_address"]) for r in rows)
    for venue, city, address in mentions:
        if venue and city and address:
            known = addresses[venue_key(venue, city)]
            if len(address) > len(known.get(street_id(address), "")):
                known[street_id(address)] = address  # keep the most detailed spelling

    resolved = []
    reversed_keys = set()  # one reverse lookup per venue per run, even when it finds nothing
    for event in events:
        named = venue_key(event.venue, event.city) if event.venue and event.city else None
        known = addresses.get(named, {})
        if not event.address and len(known) == 1:
            event.address = next(iter(known.values()))
        key = address_key(event.address, event.city) if event.address else named
        if key not in cache and cache.get(named):
            key = named  # the venue was already resolved; don't geocode it again by address
        if not key or event.is_online is True:
            resolved.append(None)
            continue
        if key not in cache:
            row = geocode(event, key, event.address, table)
            if not row and event.address and named and named not in cache:
                # The address was unusable (an intersection, a range): try the venue name instead.
                row = cache[named] = geocode(event, named, None, table)
            cache[key] = row
            if row:
                event.address = event.address or row["street_address"]
        row = cache[key]
        if row and not row["street_address"] and not event.address and key not in reversed_keys:
            # OSM knows where the venue is but has no street number on it: use the nearest address.
            reversed_keys.add(key)
            row = cache[key] = add_street_address(row, table)
        if row and not event.address:
            event.address = row["street_address"]
        if row and named and event.address and not row["venue_name"]:
            row = {**row, "venue_name": venue_name(event.venue)}
            table.upsert(row, on_conflict="lookup_key").execute()
            cache[key] = row
        resolved.append(row)
    return resolved
