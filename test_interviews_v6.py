"""Checks case-study content, international homepages, metadata and responsive layout.
Run: python3 test_interviews_v6.py  (requires bs4, Pillow and Playwright+Chromium)
"""
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import base64,xml.etree.ElementTree as ET,json
ROOT=Path(__file__).resolve().parent
cases=('robustlaw','trevo','petroplus','ritmo-de-fuga')
loc={'pt':('projetos','pt-BR'),'en':('en/projects','en'),'es':('es/proyectos','es')}
for lang,(prefix,code) in loc.items():
    home=ROOT/('index.html' if lang=='pt' else f'{lang}/index.html')
    soup=BeautifulSoup(home.read_text('utf8'),'html.parser')
    assert soup.html.get('lang')==code
    assert len(soup.select('link[hreflang]'))==4
    assert soup.select_one('link[rel="canonical"]')['href']==f'https://hotflame.com.br/{lang}/' if lang!='pt' else soup.select_one('link[rel="canonical"]')['href']=='https://hotflame.com.br/'
    assert len(soup.select('.project-card'))==10
    career=soup.select_one('.journey-case-link')
    assert career and career['href'].endswith('/petroplus/')
    for slug in cases:
        f=ROOT/prefix/slug/'index.html'
        s=BeautifulSoup(f.read_text('utf8'),'html.parser')
        assert s.html.get('lang')==code
        interview=s.select_one('#entrevista')
        assert interview, f
        items=interview.select('.pinterview-item')
        assert len(items)==8,(f,len(items))
        assert len(interview.select('h3'))==8
        assert all(len(x.get_text(' ',strip=True))>70 for x in items)
        assert not interview.select('img,svg,pre,code,details'),f
        assert s.select_one('link[rel="canonical"]')['href']==f'https://hotflame.com.br/{prefix}/{slug}/'
        assert {x['hreflang'] for x in s.select('link[hreflang]')}=={'pt-BR','en','es','x-default'}
        assert not any('Claude' in t for t in [f.read_text('utf8')])
        if slug=='petroplus':
            text=interview.get_text(' ',strip=True)
            assert '150' in text and '200' not in text
            assert not s.select('.pvisual')

sm=ET.parse(ROOT/'sitemap.xml').getroot()
locs={e.text for e in sm.iter() if e.tag.endswith('}loc')}
assert len(locs)==38,len(locs)
for lang,(prefix,_) in loc.items():
    assert f'https://hotflame.com.br/{prefix}/petroplus/' in locs
    if lang!='pt':assert f'https://hotflame.com.br/{lang}/' in locs
assert (ROOT/'assets/og-portfolio.jpg').exists()
assert 'G-QP1S7WVGEH' in (ROOT/'index.html').read_text()

def offline(path):
    s=BeautifulSoup(path.read_text('utf8'),'html.parser')
    for script in s.select('script[src]'):script.decompose()
    for css in s.select('link[rel="stylesheet"]'):css.decompose()
    main=ROOT/'styles.css' if path in (ROOT/'index.html',ROOT/'en/index.html',ROOT/'es/index.html') else ROOT/'project-pages.css'
    css=main.read_text('utf8')+(ROOT/'privacy.css').read_text('utf8')
    if main.name=='styles.css':css+=(ROOT/'mobile-refinements.css').read_text('utf8')
    x=s.new_tag('style');x.string=css;s.head.append(x)
    for image in s.select('img[src]'):
        target=ROOT/image['src'].lstrip('/')
        if target.is_file() and target.suffix=='.webp':image['src']='data:image/webp;base64,'+base64.b64encode(target.read_bytes()).decode()
    return str(s)
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for lang in ('en','es'):
        for width in (320,390,768,1440):
            page=b.new_page(viewport={'width':width,'height':844});page.route('**/*',lambda r:r.abort())
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_content(offline(ROOT/lang/'index.html'))
            for fn in ('translations.js','scripts.js','privacy.js'):page.add_script_tag(content=(ROOT/fn).read_text('utf8'))
            page.wait_for_timeout(420)
            result=page.evaluate('''() => ({lang:document.documentElement.lang,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,first:document.querySelector('.project-card h3').innerText,career:document.querySelector('.journey-case-link').getAttribute('href')})''')
            assert result['lang']==lang,(lang,width,result)
            assert result['scroll']<=result['client']+1,(lang,width,result)
            assert result['career'].startswith('/'+('en/projects/' if lang=='en' else 'es/proyectos/'))
            assert not errors,(lang,width,errors)
            print('HOME',lang,width,'OK')
            page.close()
    for lang,(prefix,_) in loc.items():
        for slug in cases:
            page=b.new_page(viewport={'width':390,'height':844});page.route('**/*',lambda r:r.abort())
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_content(offline(ROOT/prefix/slug/'index.html'))
            page.add_script_tag(content=(ROOT/'privacy.js').read_text('utf8'))
            page.wait_for_timeout(200)
            x=page.evaluate('''()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,items:document.querySelectorAll('.pinterview-item').length})''')
            assert x['scroll']<=x['client']+1,(lang,slug,x)
            assert x['items']==8 and not errors,(lang,slug,errors)
            if lang=='pt' and slug=='petroplus':
                page.locator('.pinterview-item').first.scroll_into_view_if_needed()
                page.screenshot(path=str(ROOT/'preview-petroplus-mobile.png'))
            if lang=='en' and slug=='robustlaw':
                page.locator('.pinterview-item').first.scroll_into_view_if_needed()
                page.screenshot(path=str(ROOT/'preview-robustlaw-interview-en.png'))
            print('INTERVIEW',lang,slug,'OK')
            page.close()
    b.close()
print('ALL V6 INTERVIEW & LANGUAGE CHECKS PASSED')
