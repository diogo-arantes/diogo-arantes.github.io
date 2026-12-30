"""Offline QA: HTML, metadata, sitemap, assets, and responsive behavior (no network)."""
from __future__ import annotations
import base64, json, re, xml.etree.ElementTree as ET
from pathlib import Path
from bs4 import BeautifulSoup
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent
all_html=list(ROOT.glob('index.html'))+list(ROOT.glob('projetos/**/index.html'))+list(ROOT.glob('en/projects/**/index.html'))+list(ROOT.glob('es/proyectos/**/index.html'))+[ROOT/'privacidade'/'index.html',ROOT/'en/privacy/index.html',ROOT/'es/privacidad/index.html']
all_html += [ROOT/'en/index.html',ROOT/'es/index.html']
assert len(all_html)==36, len(all_html)
for f in all_html:
    soup=BeautifulSoup(f.read_text('utf8'),'html.parser')
    assert soup.html.get('lang'),f
    assert len(soup.select('h1'))==1,(f,len(soup.select('h1')))
    assert soup.select_one('meta[name="description"]'),f
    assert soup.select_one('link[rel="canonical"]'),f
    assert soup.select_one('meta[name="robots"]'),f
    assert soup.select_one('meta[property="og:image"]'),f
    assert soup.select_one('meta[name="twitter:card"]'),f
    assert soup.select_one('#privacy-prompt'),f
    assert 'G-QP1S7WVGEH' in str(soup),f
    for sc in soup.select('script[type="application/ld+json"]'):
        data=json.loads(sc.string)
        assert data['@context']=='https://schema.org'
    for alt in soup.select('link[hreflang]'):
        uri=alt['href']; assert uri.startswith('https://hotflame.com.br/')
        rel=uri.split('hotflame.com.br/',1)[-1]
        assert (ROOT/rel/'index.html').exists(),(f,uri)

home=BeautifulSoup((ROOT/'index.html').read_text(),'html.parser')
assert home.select_one('meta[property="og:url"]')['content']=='https://hotflame.com.br/'
assert len(home.select('.project-card'))==10
assert len(home.select('.project-case-link'))==9
assert len(home.select('a[href^="projetos/"]'))==18
assert home.select_one('a[href="https://hotflame.com.br/curso/"]')
assert not home.select('script[src*="three.js"]')
assert not home.select('script[src*="vanta"]')
assert len(home.select('#vanta-dots,#vanta-contact'))==2
for f in ('favicon.ico','favicon-48.png','favicon-96.png','apple-touch-icon.png','icon-192.png','icon-512.png'):
    assert (ROOT/f).is_file(),f
assert Image.open(ROOT/'favicon-48.png').size==(48,48)
assert Image.open(ROOT/'icon-192.png').size==(192,192)
assert Image.open(ROOT/'assets/og-portfolio.jpg').size==(1200,630)
ET.parse(ROOT/'sitemap.xml')
assert (ROOT/'robots.txt').read_text().count('Sitemap:')==1
assert (ROOT/'site.webmanifest').exists()

def offline_html(path):
    soup=BeautifulSoup(path.read_text('utf8'),'html.parser')
    for script in soup.select('script[src]'): script.decompose()
    for link in soup.select('link[rel="stylesheet"]'):link.decompose()
    root_css=ROOT/'styles.css' if path==ROOT/'index.html' else ROOT/'project-pages.css'
    extra=ROOT/'mobile-refinements.css' if path==ROOT/'index.html' else None
    css=root_css.read_text('utf8') + (extra.read_text('utf8') if extra else '') + (ROOT/'privacy.css').read_text('utf8')
    style=soup.new_tag('style');style.string=css;soup.head.append(style)
    for image in soup.select('img[src]'):
        name=image['src'].lstrip('/')
        p=ROOT/name
        if p.exists() and p.suffix.lower()=='.webp':
            image['src']='data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
    return str(soup)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width in [320,360,390,430,768,1024,1440]:
        page=browser.new_page(viewport={'width':width,'height':844},device_scale_factor=1)
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.route('**/*', lambda route: route.abort())
        page.set_content(offline_html(ROOT/'index.html'),wait_until='domcontentloaded')
        page.add_script_tag(content=(ROOT/'translations.js').read_text('utf8'))
        page.add_script_tag(content=(ROOT/'scripts.js').read_text('utf8'))
        page.add_script_tag(content=(ROOT/'privacy.js').read_text('utf8'))
        page.wait_for_timeout(650)
        dimensions=page.evaluate('''() => ({screen:innerWidth, doc:document.documentElement.scrollWidth, client:document.documentElement.clientWidth, cards:document.querySelectorAll('.project-card').length, prompt:!document.getElementById('privacy-prompt').hidden})''')
        print('HOME',width,dimensions,'errors=',errors[:2])
        assert dimensions['cards']==10
        assert dimensions['doc'] <= dimensions['client']+1,('overflow',width,dimensions)
        assert dimensions['prompt'] is True
        assert not errors,(width,errors)
        if width in (390,1440):
            page.screenshot(path=str(ROOT/f'preview-hero-{width}.png'))
            page.locator('.project-card').first.scroll_into_view_if_needed()
            page.wait_for_timeout(250)
            page.screenshot(path=str(ROOT/f'preview-projects-{width}.png'))
            page.locator('#contato').scroll_into_view_if_needed()
            page.wait_for_timeout(350)
            page.screenshot(path=str(ROOT/f'preview-contact-{width}.png'))
        if width==390:
            page.locator('#privacy-decline').click()
            assert page.locator('#privacy-prompt').is_hidden()
            assert page.evaluate("() => !Array.from(document.scripts).some(s=>s.src.includes('googletagmanager'))")
            page.locator('#privacy-settings').click()
            assert page.locator('#privacy-prompt').is_visible()
            page.locator('#privacy-accept').click()
            assert page.locator('#privacy-prompt').is_hidden()
            assert page.evaluate("() => Array.from(document.scripts).some(s=>s.src.includes('G-QP1S7WVGEH'))")
            page.locator('#language-trigger').click()
            page.locator('[data-lang="en"]').click()
            assert page.locator('html').get_attribute('lang')=='en'
            page.locator('#menu-toggle').click()
            assert page.locator('#menu-toggle').get_attribute('aria-expanded')=='true'
            page.locator('a[href="#projetos"][data-i18n="nav.projects"]').click()
            assert page.locator('#menu-toggle').get_attribute('aria-expanded')=='false'
            page.locator('.open-project').first.click()
            page.wait_for_timeout(400)  # Wait for CSS visibility transition before checking visible text.
            assert page.locator('#conteudo-container').get_attribute('aria-hidden')=='false'
            assert page.locator('#conteudo-container h2').inner_text()=='RobustLaw'
            page.keyboard.press('Escape')
            assert page.locator('#conteudo-container').get_attribute('aria-hidden')=='true'
            assert page.locator('#copy-email').is_visible()
        page.close()
    for path in [ROOT/'projetos/robustlaw/index.html',ROOT/'en/projects/ritmo-de-fuga/index.html',ROOT/'es/proyectos/trevo/index.html',ROOT/'privacidade/index.html']:
        page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*', lambda route: route.abort())
        page.set_content(offline_html(path),wait_until='domcontentloaded')
        page.add_script_tag(content=(ROOT/'privacy.js').read_text('utf8'))
        page.wait_for_timeout(140)
        x=page.evaluate('''() => ({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})''')
        print('DETAIL',path.relative_to(ROOT),x,errors)
        assert x['scroll']<=x['client']+1,(path,x)
        assert not errors,errors
        if path==ROOT/'projetos/robustlaw/index.html':page.screenshot(path=str(ROOT/'preview-detail-mobile.png'))
        page.close()
    browser.close()
print('QA: all checks passed')
