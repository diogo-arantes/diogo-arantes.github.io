"""Check that only the small JS wave is active in the opening and contact."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
import base64

root = Path(__file__).parent
html = root.joinpath('index.html').read_text(encoding='utf-8').replace('loading="lazy"', 'loading="eager"')
html = re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>', '', html, flags=re.I)
html = re.sub(r'<link\b[^>]*\brel="stylesheet"[^>]*>', '', html, flags=re.I)
for img in (root / 'assets').glob('*.webp'):
    html = html.replace(f'src="assets/{img.name}"', 'src="data:image/webp;base64,' + base64.b64encode(img.read_bytes()).decode() + '"')

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for width in [1440, 820, 390, 350]:
        context = browser.new_context(viewport={'width': width, 'height': 900}, reduced_motion='no-preference')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.set_content(html, wait_until='domcontentloaded')
        page.add_style_tag(content=(root / 'styles.css').read_text(encoding='utf-8'))
        page.evaluate('''() => {
          window.dotsLog = [];
          window.THREE = {};
          window.VANTA = {DOTS(opts) {
            window.dotsLog.push({ action: 'mount', id: opts.el.id, size: opts.size, opacity: getComputedStyle(opts.el).opacity, speed: opts.speed });
            return {destroy() { window.dotsLog.push({ action: 'destroy', id: opts.el.id }); }};
          }};
        }''')
        page.add_script_tag(content=(root / 'translations.js').read_text(encoding='utf-8'))
        page.add_script_tag(content=(root / 'scripts.js').read_text(encoding='utf-8'))
        page.wait_for_timeout(350)
        assert page.locator('.vanta-layer').count() == 2
        assert page.locator('#vanta-current, #vanta-ai, #vanta-halo').count() == 0
        assert page.locator('script[src*="vanta.halo"]').count() == 0
        assert page.locator('.project-card').count() == 10
        for i in ['vanta-dots', 'vanta-contact']:
            element = page.locator('#' + i)
            assert element.evaluate('(el) => getComputedStyle(el).backgroundImage') == 'none', i
            assert element.evaluate('(el) => getComputedStyle(el).animationName') == 'none', i
        assert page.evaluate('window.dotsLog.some(x => x.action === "mount" && x.id === "vanta-dots")')
        page.locator('#agora').scroll_into_view_if_needed()
        page.wait_for_timeout(220)
        page.locator('#ia').scroll_into_view_if_needed()
        page.wait_for_timeout(220)
        assert not page.evaluate('window.dotsLog.some(x => x.id === "vanta-current" || x.id === "vanta-ai")')
        page.locator('#vanta-contact').scroll_into_view_if_needed()
        page.wait_for_timeout(280)
        assert page.evaluate('window.dotsLog.some(x => x.action === "mount" && x.id === "vanta-contact")')
        log = page.evaluate('window.dotsLog')
        assert max(item['size'] for item in log if item['action'] == 'mount') <= 1.35
        assert page.evaluate('window.dotsLog.some(x => x.action === "destroy")')
        assert page.evaluate('document.documentElement.scrollWidth') <= width + 2
        assert not errors, errors
        context.close()
        print(f'PASS {width}px: 2 JS wave zones only, no CSS dots or HALO, small size, mounts/destroys')
    browser.close()

# CDN unavailable: the local JavaScript wave still draws small points.
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for width in [1440, 390]:
        context = browser.new_context(viewport={'width':width,'height':900}, reduced_motion='no-preference')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.set_content(html, wait_until='domcontentloaded')
        page.add_style_tag(content=(root / 'styles.css').read_text(encoding='utf-8'))
        page.add_script_tag(content=(root / 'translations.js').read_text(encoding='utf-8'))
        page.add_script_tag(content=(root / 'scripts.js').read_text(encoding='utf-8'))
        page.wait_for_timeout(650)
        assert page.locator('#vanta-dots canvas').count() == 1
        assert page.locator('#vanta-dots canvas').evaluate('''el => {
          const data = el.getContext('2d').getImageData(0, 0, el.width, el.height).data;
          return data.some((n, index) => index % 4 === 3 && n > 0);
        }''')
        page.locator('#vanta-contact').scroll_into_view_if_needed()
        page.wait_for_timeout(650)
        assert page.locator('#vanta-contact canvas').count() == 1
        assert page.locator('#vanta-dots canvas').count() == 0
        assert not errors, errors
        context.close()
        print(f'PASS {width}px: JS Canvas2D fallback draws and cleans up correctly')
    browser.close()
