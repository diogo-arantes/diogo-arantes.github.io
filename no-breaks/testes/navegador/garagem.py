# abre a garagem por clique em vários tamanhos: ela aparece, os 10 carros são visíveis e clicáveis?
import os
from playwright.sync_api import sync_playwright
from PIL import Image
T=((360,640),(390,760),(600,800),(760,900),(1000,700),(1280,720),(1440,810))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for i,(w,h) in enumerate(T):
        pg=b.new_page(viewport={'width':w,'height':h}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
        pg.goto('file://'+os.getcwd()+'/publicar/index.html',timeout=120000); pg.wait_for_timeout(2500); pg.screenshot(path=f'/tmp/g{i}a.png',timeout=90000); pg.click('#abrirG',timeout=60000); pg.wait_for_timeout(1200)
        print(w,h,pg.evaluate("(()=>{const bs=[...document.querySelectorAll('#frota button')],ok=bs.filter(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===b});return {estado:RF.estado().estado,carros:bs.length,visiveis:ok.length,altura:document.querySelector('#baseG').offsetHeight}})()")); pg.screenshot(path=f'/tmp/g{i}b.png',timeout=90000); pg.close()
    b.close()
im=Image.new('RGB',(2100,1500),'#555');x=y=0;m=0
for i,(w,h) in enumerate(T):
    for s in 'ab':
        a=Image.open(f'/tmp/g{i}{s}.png').convert('RGB');a=a.resize((int(w*480/h),480))
        if x+a.width>2100: x=0;y+=490
        im.paste(a,(x,y));x+=a.width+8
im.save('/tmp/g.jpg')
