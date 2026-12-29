import os
import sys,json
from playwright.sync_api import sync_playwright
# uso: foto.py saida largura altura "js" [toque]
jobs=json.loads(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    for out,w,h,js in jobs:
        pg=b.new_page(viewport={'width':w,'height':h}); pg.on('console',lambda m:None if 'GL Driver' in m.text or 'keyframe' in m.text else print('C',m.text[:900])); pg.on('pageerror',lambda e:print('ERRO',e))
        pg.add_init_script("window.requestAnimationFrame=f=>0;")
        pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
        F='node_modules/@fontsource/'
        css=''.join("@font-face{font-family:'%s';font-style:%s;font-weight:%s;src:url(https://fonts.gstatic.com/%s)}"%(n,st,w0,f'{d}/files/{d}-latin-{w0}-{st}.woff2') for n,d,w0,st in [('Barlow Condensed','barlow-condensed',600,'normal'),('Barlow Condensed','barlow-condensed',800,'normal'),('Barlow Condensed','barlow-condensed',700,'italic'),('Barlow Condensed','barlow-condensed',800,'italic'),('Barlow','barlow',500,'normal'),('Barlow','barlow',600,'normal')])
        pg.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body=css,content_type='text/css'))
        pg.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(path=F+r.request.url.split('gstatic.com/')[1],headers={'access-control-allow-origin':'*'}))
        pg.goto('file://'+os.getcwd()+'/publicar/index.html',wait_until='load',timeout=120000); pg.wait_for_timeout(300)
        print(out,pg.evaluate(js)); pg.screenshot(path=out+'.jpg',type='jpeg',quality=85,animations='allow'); pg.close()
    b.close()
