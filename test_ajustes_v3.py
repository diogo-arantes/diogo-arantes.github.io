"""Regressão v3: ordem, links, textos/traduções, modais, efeitos e hover.
    Execução sem internet: python3 test_ajustes_v3.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
import base64
base = Path(__file__).parent
html = (base / 'index.html').read_text(encoding='utf-8').replace('loading="lazy"', 'loading="eager"')
html = re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>', '', html, flags=re.I)
html = re.sub(r'<link\b[^>]*\brel="stylesheet"[^>]*>', '', html, flags=re.I)
for img in (base / 'assets').glob('*.webp'):
    html = html.replace(f'src="assets/{img.name}"', 'src="data:image/webp;base64,' + base64.b64encode(img.read_bytes()).decode() + '"')
order = ['RobustLaw','Trevo','Ritmo de Fuga','Meu Quintal','HotFlame','Hórus','Phoenix','Scraping inteligente','Crypto','Laboratório de ideias']
links = {
    'robustlaw':'http://robustlaw.com.br/',
    'trevo':'https://trevo.eco.br/',
    'ritmo':'https://hotflame.com.br/ritmo-de-fuga/',
    'quintal':'https://meuquintalsabonetes.com.br/',
    'hotflame':'https://hotflame.com.br/'
}
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    context = browser.new_context(viewport={'width':1440,'height':900}, reduced_motion='no-preference')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html, wait_until='domcontentloaded')
    page.add_style_tag(content=(base / 'styles.css').read_text())
    page.evaluate('''() => {
        window.calls=[];window.THREE={};
        window.VANTA={DOTS: opts=> {
          window.calls.push({ action:'mount',id:opts.el.id,speed:opts.speed,size:opts.size,spacing:opts.spacing });
          return {destroy(){window.calls.push({action:'destroy',id:opts.el.id})}};
        }};
    }''')
    page.add_script_tag(content=(base / 'translations.js').read_text())
    page.add_script_tag(content=(base / 'scripts.js').read_text())
    page.wait_for_timeout(200)

    assert page.locator('script[src*="vanta.halo"]').count()==0
    assert page.locator('#vanta-halo').count()==0
    assert page.locator('.project-card').count()==10
    actual = page.locator('.project-card h3').all_inner_texts()
    assert actual == order, (actual, order)
    for i, card in enumerate(page.locator('.project-card').all(), 1):
        assert card.locator('.project-index').inner_text() == f'{i:02d} / 10'
    assert page.locator('.project-media img').count()==5
    for key,url in links.items():
        link=page.locator(f'.project-card:has(button[data-project="{key}"]) a.project-visit')
        assert link.count()==1, key
        assert link.get_attribute('href')==url, key
        assert link.get_attribute('target')=='_blank'
        assert 'noopener' in link.get_attribute('rel')
    assert page.get_by_text('bem feito, bem testado e se resolveu o problema.', exact=False).count()==1
    assert 'filosofia' in page.locator('.about-interests').inner_text().lower()
    assert 'vídeos' in page.locator('[data-i18n="projects.labText"]').inner_text().lower()
    assert 'vídeos' in page.locator('[data-i18n="projects.tagVideo"]').inner_text().lower()
    assert 'interface limpa e intuitiva' in page.locator('[data-i18n="skills.dataText"]').inner_text()

    # Modal: close X is styled in the final theme, with SVG and accessible focus.
    button=page.locator('.project-card').first.locator('button.open-project')
    button.click()
    close=page.locator('.fechar-conteudo')
    assert close.is_visible()
    assert close.locator('svg').count()==1
    props=close.evaluate('(el)=>({bg:getComputedStyle(el).backgroundColor,size:getComputedStyle(el).width,rad:getComputedStyle(el).borderRadius})')
    assert props['bg'] == 'rgb(56, 53, 48)', props
    assert props['size'] == '42px',props
    close.click()
    assert page.locator('#conteudo-container').get_attribute('aria-hidden')=='true'
    
    # Card visually rises on hover; mouse cannot actually hover a transformed closed modal.
    card=page.locator('.project-card').first
    card.scroll_into_view_if_needed()
    page.wait_for_timeout(950)
    before=card.evaluate('(el)=>el.getBoundingClientRect().top')
    card.hover()
    page.wait_for_timeout(400)
    after=card.evaluate('(el)=>el.getBoundingClientRect().top')
    assert after <= before - 4, (before,after)
    
    # Language consistency, including newly added personal interests and 'video'.
    for lang,expected in [('en','philosophy'),('es','filosofía')]:
        page.locator('#language-trigger').click()
        page.locator(f'[data-lang="{lang}"]').click()
        assert expected in page.locator('.about-interests').inner_text().lower()
        assert page.locator('[data-i18n="projects.tagVideo"]').inner_text().lower() in ('videos','vídeos')
        assert '10' in page.locator('.project-index').first.inner_text()
    page.locator('#language-trigger').click()
    page.locator('[data-lang="pt"]').click()

    # Speed/canvas: mount on scroll and ensure only DOTS is called.
    page.evaluate('window.scrollTo(0,0)')
    page.wait_for_timeout(250)
    hero=page.evaluate('window.calls.filter(c=>c.action==="mount" && c.id==="vanta-dots")')
    assert hero and hero[-1]['speed'] > 1.4 and hero[-1]['size'] >= 2,hero
    for effect in ['vanta-current','vanta-ai','vanta-contact']:
        page.locator('#'+effect).scroll_into_view_if_needed()
        page.wait_for_timeout(220)
        assert page.evaluate('(id)=>window.calls.some(c=>c.id===id && c.action==="mount")', effect),effect
    assert page.evaluate('window.calls.some(c=>c.action==="destroy")')
    assert not errors, errors
    context.close()
    browser.close()
print('V3_INTERACTIONS_OK: 10 projects, 5 URLs, translations, modal close, hover, DOTS (no HALO), no JS errors')
