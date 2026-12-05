from dataclasses import dataclass, fields
from datetime import date

import anthropic
from bs4 import BeautifulSoup


@dataclass
class Event:
    name: str
    start: str | None = None          # ISO 8601, e.g. 2026-11-14T19:00:00-05:00 (or 2026-11-14 if no time)
    end: str | None = None
    timezone: str | None = None       # IANA, e.g. America/New_York
    venue: str | None = None
    address: str | None = None
    city: str | None = None
    is_online: bool | None = None
    price: str | None = None          # as written, e.g. "Free", "$15-25"
    organizer: str | None = None
    url: str | None = None            # event detail / ticket link
    description: str | None = None    # 1-2 sentences max


EVENT_SCHEMA = {
    "type": "object",
    "properties": {
        "events": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "start": {"type": ["string", "null"], "description": "ISO 8601. Date only if no time given."},
                    "end": {"type": ["string", "null"], "description": "ISO 8601, null if not stated."},
                    "timezone": {"type": ["string", "null"], "description": "IANA tz name if inferable."},
                    "venue": {"type": ["string", "null"], "description": "Name of the place only, e.g. 'Fox Theatre'. No address, no city."},
                    "address": {"type": ["string", "null"], "description": "Street address as written, e.g. '660 Peachtree St NE, Atlanta, GA 30308'. No venue name."},
                    "city": {"type": ["string", "null"], "description": "City name only, e.g. 'Atlanta'."},
                    "is_online": {"type": ["boolean", "null"]},
                    "price": {"type": ["string", "null"]},
                    "organizer": {"type": ["string", "null"]},
                    "url": {"type": ["string", "null"], "description": "Absolute URL."},
                    "description": {"type": ["string", "null"], "description": "1-2 sentences."},
                },
                "required": ["name"],
            },
        }
    },
    "required": ["events"],
}

SYSTEM = (
    "You extract events from web page text. Return every distinct event on the page via the "
    "save_events tool. Only use information present on the page; use null for anything missing. "
    "Never invent dates, times, or locations. Resolve relative dates (e.g. 'this Saturday') using "
    "today's date. Make links absolute using the page URL. If there are no events, return an empty list.\n\n"
    "Locations matter most, so look for them carefully:\n"
    "- Check the STRUCTURED DATA first. A schema.org 'location' holds the venue 'name' and a 'address' "
    "that is either a string or a PostalAddress; join streetAddress, addressLocality, addressRegion and "
    "postalCode into one address string.\n"
    "- In the page text, look for labels such as Where, Location, Venue, Address, Place or Meeting point, "
    "and for a street address next to the event's date or title.\n"
    "- On a listing page, each event has its own venue; do not copy one event's location onto another.\n"
    "- If the whole page is about one venue (a park, theatre, museum or city calendar) and an event gives "
    "no other location, use that venue as the event's venue, and its street address if the page states one.\n"
    "- Put only the place name in venue and only the street address in address; never repeat the venue "
    "name inside address. Set city to the city name alone.\n"
    "- Never guess an address from your own knowledge of a venue; if the page does not state it, use null. "
    "Return the venue name even when the address is missing."
)


class EventExtractor:
    def __init__(self, model="claude-haiku-5-5", max_chars=120_000, api_key=None):
        self.client = anthropic.Anthropic(api_key=api_key)  # defaults to ANTHROPIC_API_KEY env var
        self.model = model
        self.max_chars = max_chars

    def extract(self, html, url=""):
        return self._extract(self.clean(html), url)

    def _extract(self, text, url, depth=0):
        msg = self.client.messages.create(
            model=self.model,
            max_tokens=16000,  # the SDK refuses non-streaming requests much above ~21k
            system=SYSTEM,
            tools=[{
                "name": "save_events",
                "description": "Save the events found on the page.",
                "input_schema": EVENT_SCHEMA,
            }],
            tool_choice={"type": "tool", "name": "save_events"},
            messages=[{
                "role": "user",
                "content": f"Today: {date.today().isoformat()}\nPage URL: {url}\n\n<page>\n{text}\n</page>",
            }],
        )
        if msg.stop_reason == "max_tokens":
            # A big calendar page: the event list was cut off and its JSON is incomplete. Extract each
            # half separately rather than losing the page. Events cut across the split are deduplicated later.
            cut = text.rfind("\n", 0, len(text) // 2)
            if depth >= 3 or cut <= 0:
                raise ValueError("Page has too many events to extract.")
            return self._extract(text[:cut], url, depth + 1) + self._extract(text[cut:], url, depth + 1)

        raw = next(
            (block.input for block in msg.content if block.type == "tool_use" and block.name == "save_events"),
            None,
        )
        events = raw.get("events") if isinstance(raw, dict) else None
        if not isinstance(events, list) or any(
            not isinstance(event, dict) or not isinstance(event.get("name"), str)
            for event in events
        ):
            raise ValueError("Claude returned an invalid event list.")

        allowed = {f.name for f in fields(Event)}
        return [Event(**{key: value for key, value in event.items() if key in allowed}) for event in events]

    def clean(self, html):
        """Strip html to text, keeping links and any schema.org JSON-LD (often has exact event data)."""
        soup = BeautifulSoup(html, "html.parser")

        # Pull JSON-LD before stripping scripts -- many event sites embed structured Event data here
        jsonld = []
        for s in soup.find_all("script", type="application/ld+json"):
            if s.string and "event" in s.string.lower():
                jsonld.append(s.string.strip())

        for tag in soup(["script", "style", "noscript", "svg", "iframe", "head", "footer", "nav"]):
            tag.decompose()

        # Keep hrefs inline so Claude can return event URLs
        for a in soup.find_all("a", href=True):
            a.replace_with(f"{a.get_text(' ', strip=True)} ({a['href']})")

        lines = (ln.strip() for ln in soup.get_text("\n").splitlines())
        text = "\n".join(ln for ln in lines if ln)

        if jsonld:
            text = "STRUCTURED DATA:\n" + "\n".join(jsonld) + "\n\nPAGE TEXT:\n" + text
        return text[: self.max_chars]
