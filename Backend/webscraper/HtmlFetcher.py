import os
import re

import requests

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

BLOCK_MARKERS = (
    "just a moment",
    "cf-chl",
    "enable javascript",
    "javascript is required",
    "access denied",
    "captcha",
)


class HtmlFetcher:
    def __init__(self, timeout=20, min_text_chars=200):
        self.timeout = timeout
        self.min_text_chars = min_text_chars

    def fetch(self, url):
        """url -> raw html. Tries the cheapest method first and escalates only if the page isn't real.

        requests and curl_cffi are free. The ScrapingBee tiers cost credits: 1, then 5 with JS
        rendering, so a page costs at most 6. There is deliberately no premium-proxy tier (25 credits):
        the only site that needed it, atlantaga.gov, returned a block page about 3 times in 4.
        """
        for name, method in [
            ("requests", self._requests),
            ("curl_cffi", self._curl_cffi),
            ("scrapingbee", lambda u: self._scrapingbee(u)),
            ("scrapingbee+js", lambda u: self._scrapingbee(u, render_js="true")),
        ]:
            try:
                html = method(url)
            except Exception as e:
                print(f"[{name}] failed: {e}")
                continue
            if self.looks_real(html):
                return html
            print(f"[{name}] got a JS shell / block page, escalating")
        raise RuntimeError(f"All methods failed for {url}")

    # ---------- detection ----------
    def looks_real(self, html):
        """True if the html has actual content, not just a JS shell or block page."""
        if not html:
            return False
        lower = html.lower()
        text = self.visible_text(html)
        # short page that mentions a block/JS marker -> not real
        if len(text) < 2000 and any(m in lower for m in BLOCK_MARKERS):
            return False
        return len(text) >= self.min_text_chars

    @staticmethod
    def visible_text(html):
        html = re.sub(r"(?is)<(script|style|noscript|template|svg)[^>]*>.*?</\1>", " ", html)
        text = re.sub(r"(?s)<[^>]+>", " ", html)
        return re.sub(r"\s+", " ", text).strip()

    # ---------- methods ----------
    def _requests(self, url):
        r = requests.get(url, headers=HEADERS, timeout=self.timeout)
        r.raise_for_status()
        return r.text

    def _curl_cffi(self, url):
        from curl_cffi import requests as cffi_requests
        r = cffi_requests.get(url, impersonate="chrome", timeout=self.timeout)
        r.raise_for_status()
        return r.text

    def _scrapingbee(self, url, **options):
        key = os.environ.get("ScrapeAPI")
        if not key:
            raise RuntimeError("ScrapeAPI is not set")
        # Error messages from requests contain the request URL, which contains the API key,
        # so report only the status or exception type.
        try:
            r = requests.get(
                "https://app.scrapingbee.com/api/v1/",
                params={"api_key": key, "url": url, "render_js": "false", **options},
                timeout=90,  # rendering and premium proxies are slow
            )
        except requests.RequestException as e:
            raise RuntimeError(f"ScrapingBee request failed ({type(e).__name__})") from None
        if not r.ok:
            raise RuntimeError(f"ScrapingBee returned {r.status_code}")
        return r.text
