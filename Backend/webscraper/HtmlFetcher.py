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
        self.method_used = None

    def fetch(self, url):
        """url -> raw html. Tries requests, then curl_cffi, then playwright."""
        for name, method in [
            ("requests", self._requests),
            ("curl_cffi", self._curl_cffi),
            ("playwright", self._playwright),
        ]:
            try:
                html = method(url)
            except Exception as e:
                print(f"[{name}] failed: {e}")
                continue
            if self.looks_real(html):
                self.method_used = name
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

    def _playwright(self, url):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                page = browser.new_page(user_agent=HEADERS["User-Agent"])
                page.goto(url, wait_until="domcontentloaded", timeout=self.timeout * 1000)
                try:
                    page.wait_for_load_state("networkidle", timeout=self.timeout * 1000)
                except Exception:
                    pass  # some sites never go idle (polling, websockets)
                return page.content()
            finally:
                browser.close()


if __name__ == "__main__":
    f = HtmlFetcher()
    html = f.fetch("https://example.com")
    print(f.method_used, len(html))