"""Teste único do portfólio (v6.3). Garante: metadados, links, entrevistas, idiomas, consentimento, eventos e layout.
Nunca acessa a internet: serve a pasta localmente e bloqueia toda requisição externa.
Uso: python3 test_site.py [PASTA_DO_SITE] [ENTREVISTAS_FIDELIDADE.md]; sem argumentos, testa a pasta page/ que o contém.
   (requer beautifulsoup4 e playwright)"""
import functools, http.server, json, os, re, sys, threading
import urllib.request, urllib.error
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
FIDELITY = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).with_name('ENTREVISTAS_FIDELIDADE.md')
SITE = 'https://hotflame.com.br/'; OTHER = ('curso', 'ritmo-de-fuga')   # publicados junto, mas fora deste pacote
VIEWPORTS = [(320, 800), (360, 800), (375, 812), (390, 844), (414, 896), (720, 450), (768, 1024), (844, 390), (1024, 768), (1280, 800), (1440, 900), (1920, 1080)]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def copyfile(self, source, target):
        try: super().copyfile(source, target)
        except (BrokenPipeError, ConnectionResetError): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}'
status = {}
def http_status(path):
    if path not in status:
        try: status[path] = urllib.request.urlopen(BASE + path).status
        except urllib.error.HTTPError as error: status[path] = error.code
    return status[path]

# 1. HTML, SEO e links
pages = {}
for path in sorted(ROOT.rglob('index.html')):
    rel = path.relative_to(ROOT).parent.as_posix()
    if rel.split('/')[0] in OTHER: continue
    pages['/' if rel == '.' else f'/{rel}/'] = path
assert len(pages) == 36, len(pages)
soups = {u: BeautifulSoup(p.read_text('utf8'), 'html.parser') for u, p in pages.items()}
titles, descriptions, links = set(), set(), 0
for url, soup in soups.items():
    raw = pages[url].read_text('utf8'); code = 'en' if url.startswith('/en/') else 'es' if url.startswith('/es/') else 'pt-BR'
    assert soup.html['lang'] == code, url
    assert len(soup.select('h1')) == 1, url
    levels = [int(h.name[1]) for h in soup.select('h1,h2,h3,h4')]
    assert all(b <= a + 1 for a, b in zip(levels, levels[1:])), (url, levels)
    assert soup.select_one('link[rel=canonical]')['href'] == SITE + url[1:], url
    alternates = {x['hreflang']: x['href'] for x in soup.select('link[rel=alternate][hreflang]')}
    assert set(alternates) == {'pt-BR', 'en', 'es', 'x-default'} and alternates[code] == SITE + url[1:], url
    for target in alternates.values():   # reciprocidade
        other = soups['/' + target[len(SITE):]]
        assert {x['hreflang']: x['href'] for x in other.select('link[rel=alternate][hreflang]')} == alternates, (url, target)
    title, description = soup.title.text, soup.select_one('meta[name=description]')['content']
    assert title not in titles and description not in descriptions, url
    titles.add(title); descriptions.add(description)
    assert description.endswith('.') and len(description) <= 160, (url, description)
    assert raw.encode().lower().index(b'charset=') < 1024, url
    for bad in ('/page/', 'GTM-', 'fonts.googleapis', 'http://robustlaw', 'homologa', 'data-i18n', 'open-project', 'Claude', '…"'):
        assert bad not in raw, (url, bad)
    if code != 'pt-BR':
        for bad in ('engenharia +', 'Página do ', 'Painel de', 'Tela do', 'Permitir análise', 'Saiba', 'Conhecer', 'Ler a '): assert bad not in raw, (url, bad)
    for block in soup.select('script[type="application/ld+json"]'): json.loads(block.string)
    for image in soup.select('img'): assert image.get('alt') and image.get('width') and image.get('height'), url
    for node in soup.select('a[target=_blank]'): assert 'noopener' in node['rel'], url
    for node in soup.select('a[href],link[href],script[src],img[src]'):
        ref = urljoin(SITE + url[1:], node.get('href') or node.get('src')); parsed = urlparse(ref)
        if parsed.netloc != 'hotflame.com.br': continue
        links += 1
        if parsed.path.split('/')[1] in OTHER and not (ROOT / parsed.path.split('/')[1]).exists(): continue
        assert http_status(parsed.path) == 200, (url, ref)
        if node.name == 'a' and parsed.path in soups:
            if parsed.fragment: assert soups[parsed.path].find(id=parsed.fragment), (url, ref)
            target = soups[parsed.path].html['lang']   # só o seletor de idioma muda de idioma
            assert target == code or node.find_parent(class_=['lang-links', 'language-menu']), (url, ref)
sitemap = {e.text for e in ET.parse(ROOT / 'sitemap.xml').iter() if e.tag.endswith('}loc')}
assert sitemap == {SITE + u[1:] for u in soups} | {SITE + o + '/' for o in OTHER}
assert http_status('/pagina-inexistente/') == 404
print(f'SEO e links OK: {len(pages)} páginas, {links} referências internas')

# 2. Entrevistas: o HTML publicado tem de ser igual ao documento de fidelidade
folders = {'PT publicado': '/projetos/', 'EN': '/en/projects/', 'ES': '/es/proyectos/'}
slugs = {'RobustLaw': 'robustlaw', 'Trevo': 'trevo', 'Petroplus/STP': 'petroplus', 'Ritmo de Fuga': 'ritmo-de-fuga'}; checked = 0
for block in re.split(r'\n## ', FIDELITY.read_text('utf8'))[1:]:
    slug = slugs[block.split('\n')[0]]
    for label, folder in folders.items():
        expected = re.findall(r'- \*\*' + label + r':\*\* (.*)', block)
        found = [' '.join(p.text for p in item.select('.pinterview-answer')) for item in soups[folder + slug + '/'].select('.pinterview-item')]
        assert found == expected, (slug, label); checked += len(found)
assert '150 vendedores' in soups['/projetos/petroplus/'].select_one('.pintro-desc').text
assert 'em produção' in soups['/projetos/robustlaw/'].select_one('.pintro-desc').text
print(f'Entrevistas OK: {checked} respostas conferidas')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
    def context(**options):
        ctx = browser.new_context(**options)
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        return ctx
    # 3. Layout e área de toque (720 px equivale a 1440 px com zoom de 200%)
    for width, height in VIEWPORTS:
        ctx = context(viewport={'width': width, 'height': height}, reduced_motion='reduce'); page = ctx.new_page()
        errors = []; page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        for url in [*pages, '/404.html']:
            page.goto(BASE + url)
            result = page.evaluate("""() => { const w = document.documentElement.clientWidth, box = e => e.getBoundingClientRect();
              const shown = e => box(e).width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden=true],.skip,.skip-link');
              const controls = [...document.querySelectorAll('a,button')].filter(e => shown(e) && !e.closest('p'));
              const overlap = []; const flat = controls.filter(e => !e.closest('.privacy-prompt'));
              flat.forEach((a, i) => flat.slice(i + 1).forEach(b => { const p = box(a), q = box(b);
                if (!a.contains(b) && !b.contains(a) && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) overlap.push(a.textContent.trim() + ' x ' + b.textContent.trim()); }));
              return { scroll: document.documentElement.scrollWidth > w,
                out: [...document.querySelectorAll('body *')].filter(e => shown(e) && (box(e).right > w + 1 || box(e).left < -1)).length,
                small: controls.filter(e => box(e).width < 43.5 || box(e).height < 43.5).map(e => e.textContent.trim().slice(0, 30)), overlap }; }""")
            assert result == {'scroll': False, 'out': 0, 'small': [], 'overlap': []}, (width, url, result)
        assert not errors, errors; ctx.close()
    print(f'Layout OK: {len(VIEWPORTS)} telas x {len(pages) + 1} páginas')
    # 4. Fluxos: consentimento, idiomas, menu e eventos
    for width in (320, 390, 1440):
        ctx = context(viewport={'width': width, 'height': 844}); page = ctx.new_page(); ext = []
        page.on('request', lambda r: None if r.url.startswith(BASE) else ext.append(r.url))
        for url in pages: page.goto(BASE + url)
        assert not ext, ext                                   # nada externo em nenhuma página antes do consentimento
        page.goto(BASE + '/'); share = page.locator('#privacy-prompt').bounding_box()['height'] / 844; assert share < .16, share
        page.click('#privacy-decline'); page.reload(); assert page.locator('#privacy-prompt').is_hidden()
        for target in ('en', 'es', 'pt-BR'):
            page.click('#language-trigger'); page.click(f'.language-option[hreflang="{target}"]')
            page.wait_for_url(BASE + ('/' if target == 'pt-BR' else f'/{target}/')); assert page.evaluate('document.documentElement.lang') == target
        if width < 981:
            page.click('#menu-toggle'); assert page.get_attribute('#menu-toggle', 'aria-expanded') == 'true'
            page.click('#nav-links a[href="#ia"]'); assert page.get_attribute('#menu-toggle', 'aria-expanded') == 'false'
        page.keyboard.press('Tab'); assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle") != 'none'
        assert not ext
        page.click('#privacy-settings'); page.click('#privacy-accept'); page.wait_for_timeout(200)
        assert ext == ['https://www.googletagmanager.com/gtag/js?id=G-QP1S7WVGEH'], ext
        page.evaluate("document.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); })")
        for selector in ('.nav-contact', '.contact-email', '#copy-email', '.project-visit', '.project-case-link'): page.locator(selector).first.click()
        log = page.evaluate("window.dataLayer.map(x => Array.from(x)).filter(x => x[0] === 'event' || x[0] === 'config').map(x => [x[0], x[1], (x[2] || {}).contact_method || (x[2] || {}).project_name || ''])")
        assert log == [['config', 'G-QP1S7WVGEH', ''], ['event', 'select_contact', 'whatsapp'], ['event', 'select_contact', 'email'], ['event', 'select_contact', 'email_copy'], ['event', 'visit_project', 'RobustLaw']], log
        page.evaluate("document.cookie='_ga=x; path=/'; document.cookie='_ga_QP1=y; path=/'; document.cookie='outro=z; path=/'")
        page.click('#privacy-settings')
        with page.expect_navigation(): page.click('#privacy-decline')
        assert page.evaluate('document.cookie') == 'outro=z'; page.wait_for_load_state(); assert len(ext) == 1, ext
        ctx.close()
    print('Fluxos OK: consentimento, idiomas, menu e eventos')
    browser.close()
print('Todos os testes passaram.')
