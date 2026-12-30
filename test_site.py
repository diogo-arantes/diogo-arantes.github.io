"""Smoke test offline do portfólio estático: python3 test_site.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
import base64

base = Path(__file__).parent
html = (base / 'index.html').read_text().replace('loading="lazy"', 'loading="eager"')
html = re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>', '', html, flags=re.I)
html = re.sub(r'<link\b[^>]*\brel="stylesheet"[^>]*>', '', html, flags=re.I)
for image_file in (base / 'assets').glob('*.webp'):
    filename = f'assets/{image_file.name}'
    data_uri = 'data:image/webp;base64,' + base64.b64encode(image_file.read_bytes()).decode()
    html = html.replace(f'src="{filename}"', f'src="{data_uri}"')
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
        for label, w, h in [('desktop', 1440, 900), ('tablet', 820, 950), ('mobile', 390, 844), ('small_mobile', 350, 740)]:
            context = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, reduced_motion='reduce', permissions=['clipboard-read', 'clipboard-write'])
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            page.route('https://**', lambda route: route.abort())  # fontes e CDN indisponíveis: fallback deve funcionar
            page.set_content(html, wait_until='domcontentloaded')
            page.add_style_tag(content=(base / 'styles.css').read_text())
            page.add_script_tag(content=(base / 'translations.js').read_text())
            page.add_script_tag(content=(base / 'scripts.js').read_text())
            page.wait_for_timeout(200)
            assert page.title() == 'Diogo Arantes — Engenharia, software e IA'
            assert page.locator('.project-card').count() == 10
            assert page.locator('.project-card--wide').count() == 5
            assert page.locator('.project-filters').count() == 0
            assert page.locator('.hero-stage').count() == 0
            assert page.locator('a[href="https://wa.me/5511986408282"]').count() == 2
            assert page.get_by_text('Mais de 30 anos').count() == 1
            assert page.get_by_text('48 anos').count() == 1
            assert page.locator('.project-card').first.locator('h3').inner_text() == 'RobustLaw'
            assert page.locator('.project-card').nth(1).locator('h3').inner_text() == 'Trevo'
            assert page.locator('.project-card').last.locator('h3').inner_text() == 'Laboratório de ideias'
            assert page.locator('.project-media img').count() == 5
            page.wait_for_function('Array.from(document.querySelectorAll(".project-media img")).every(el => el.complete && el.naturalWidth > 0)', timeout=10000)
            assert page.locator('a[href="https://hotflame.com.br/ritmo-de-fuga/"]').count() == 1
            assert page.locator('a[href="http://robustlaw.com.br/"]').count() == 1
            assert page.locator('a[href="https://trevo.eco.br/"]').count() == 1
            page.locator('#language-trigger').click()
            assert page.locator('#language-menu').is_visible()
            page.locator('[data-lang="en"]').click()
            assert page.locator('html').get_attribute('lang') == 'en'
            assert page.locator('.language-trigger-label').inner_text() == 'Idioma'
            assert page.get_by_text('Things I’ve built.').count() == 1
            page.locator('#language-trigger').click()
            page.locator('[data-lang="es"]').click()
            assert page.locator('html').get_attribute('lang') == 'es'
            assert page.locator('.language-trigger-label').inner_text() == 'Language'
            assert page.get_by_text('Cosas que construí.').count() == 1
            page.locator('#language-trigger').click()
            page.locator('[data-lang="pt"]').click()
            assert page.locator('html').get_attribute('lang') == 'pt-BR'
            first = page.locator('.open-project').first
            first.click()
            modal = page.locator('#conteudo-container')
            assert modal.get_attribute('aria-hidden') == 'false'
            assert modal.get_by_role('heading', name='RobustLaw').count() == 1
            page.keyboard.press('Escape')
            assert modal.get_attribute('aria-hidden') == 'true'
            page.locator('#copy-email').click()
            assert page.locator('#copy-feedback').inner_text() == 'E-mail copiado!'
            if w <= 980:
                page.get_by_role('button', name='Abrir menu').click()
                assert page.locator('#nav-links').is_visible()
                page.locator('#nav-links a[href="#sobre"]').click()
                assert not page.locator('#nav-links').is_visible()
            doc_width = page.evaluate('document.documentElement.scrollWidth')
            assert doc_width <= w + 2, f'horizontal overflow {doc_width} > {w}'
            assert not errors, errors
            if label in ('desktop', 'mobile'):
                page.set_content(html, wait_until='domcontentloaded')
                page.add_style_tag(content=(base / 'styles.css').read_text())
                page.add_script_tag(content=(base / 'translations.js').read_text())
                page.add_script_tag(content=(base / 'scripts.js').read_text())
                page.evaluate('window.scrollTo(0, 0)')
                page.wait_for_timeout(350)
                page.screenshot(path=str(base / f'preview-{label}.png'), full_page=True, timeout=30000)
                page.locator('#projetos').screenshot(path=str(base / f'preview-projetos-{label}.png'), timeout=30000)
            print(f'{label}: {w}px, 10 cards, 5 visuais, PT/EN/ES, modal, WhatsApp, copy, sem erros, scrollWidth={doc_width}')
            context.close()
        browser.close()
finally:
    pass
