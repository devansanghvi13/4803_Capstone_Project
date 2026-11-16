import json
from dataclasses import dataclass, asdict, fields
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
                    "venue": {"type": ["string", "null"]},
                    "address": {"type": ["string", "null"]},
                    "city": {"type": ["string", "null"]},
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
    "today's date. Make links absolute using the page URL. If there are no events, return an empty list."
)


class EventExtractor:
    def __init__(self, model="claude-haiku-5-5", max_chars=120_000, api_key=None):
        self.client = anthropic.Anthropic(api_key=api_key)  # defaults to ANTHROPIC_API_KEY env var
        self.model = model
        self.max_chars = max_chars

    def extract(self, html, url=""):
        text = self.clean(html)
        msg = self.client.messages.create(
            model=self.model,
            max_tokens=8000,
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
        raw = next(b.input for b in msg.content if b.type == "tool_use")
        allowed = {f.name for f in fields(Event)}
        return [Event(**{k: v for k, v in e.items() if k in allowed}) for e in raw.get("events", [])]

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


if __name__ == "__main__":
    from html_fetcher import HtmlFetcher

    url = "https://example.com/events"
    html = HtmlFetcher().fetch(url)
    events = EventExtractor().extract(html, url=url)
    print(json.dumps([asdict(e) for e in events], indent=2))