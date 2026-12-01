from playwright.sync_api import sync_playwright
import pathlib
d = pathlib.Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport={'width':816,'height':1056}, device_scale_factor=2)
    pg.goto((d/'booth-card.html').as_uri()); pg.wait_for_timeout(600)
    pg.screenshot(path=str(d/'booth-card.png'))
    pg.pdf(path=str(d/'booth-card.pdf'), width='8.5in', height='11in', print_background=True, prefer_css_page_size=True)
    b.close()
