from pathlib import Path
import subprocess
import time
import re
from playwright.sync_api import sync_playwright

base=Path(__file__).parent
server = subprocess.Popen(['python3','-m','http.server','8765','--bind','127.0.0.1','--directory',str(base)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.5)
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for mode,w,h in [('desktop',1440,900),('mobile',390,844),('tablet',820,900)]:
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.route('https://**',lambda route: route.abort())
        html = (base/'index.html').read_text()
        html = re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>', '', html, flags=re.I)
        html = re.sub(r'<link\b[^>]*\brel="stylesheet"[^>]*>', '', html, flags=re.I)
        page.set_content(html, wait_until='domcontentloaded',timeout=30000)
        page.add_style_tag(content=(base/'styles.css').read_text())
        page.add_script_tag(content=(base/'scripts.js').read_text())
        page.wait_for_timeout(350)
        if mode in ('desktop','mobile'):
            page.screenshot(path=str(base/f'preview-{mode}.png'),full_page=False)
            page.locator('#projetos').screenshot(path=str(base/f'preview-projetos-{mode}.png'),timeout=30000)
        width=page.evaluate('document.documentElement.scrollWidth')
        cards=page.locator('.project-card').count()
        page.get_by_role('button',name='IA & dados').click()
        filtered=page.locator('.project-card:visible').count()
        page.get_by_role('button',name='Todos 07').click()
        # Modal for first project
        page.locator('.open-project').first.click()
        modal=page.locator('#conteudo-container')
        assert modal.get_attribute('aria-hidden')=='false','Modal not opened'
        assert modal.get_by_role('heading', name='RobustLaw').count() == 1
        page.keyboard.press('Escape')
        assert modal.get_attribute('aria-hidden')=='true','Modal not closed'
        page.get_by_role('button',name='02 Ritmo, presença e continuidade').click()
        assert page.get_by_role('button',name='02 Ritmo, presença e continuidade').get_attribute('aria-expanded')=='true'
        page.locator('.code-box .snippet').first.click()
        assert page.locator('.code-box .snippet').first.get_attribute('aria-expanded')=='true'
        if mode=='mobile':
            page.get_by_role('button',name='Abrir menu').click()
            assert page.locator('#nav-links').is_visible()
            page.locator('#nav-links a[href="#sobre"]').click()
            assert not page.locator('#nav-links').is_visible()
        print(f'{mode}: width={w}, docScrollWidth={width}, cards={cards}, iaCards={filtered}, jsErrors={errors}')
        assert width <= w+2, 'Horizontal overflow'
        assert cards == 7
        assert filtered == 3
        assert not errors, errors
        page.close()
    browser.close()

server.terminate()
server.wait(timeout=5)
