import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); pg=b.new_page(viewport={'width':390,'height':760}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.goto('file://'+os.getcwd()+'/publicar/index.html',timeout=120000); pg.wait_for_timeout(2500); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};document.querySelector('#irLivre').click()")
    r=[]
    for i in range(15): pg.click(f'#frotaM button >> nth={i}'); pg.wait_for_timeout(120); r.append(pg.evaluate("RF.estado().G.carro===RF.estado().mundo.carro.id&&document.querySelectorAll('#frotaM [aria-pressed=true]').length===1&&RF.estado().G.carro"))
    print('trocas',r); pg.click('#pintarM'); pg.wait_for_timeout(400); print(pg.evaluate("[RF.estado().estado,document.querySelector('#cNome').textContent]")); pg.click('#frota button >> nth=3'); pg.click('#cVoltar'); pg.wait_for_timeout(400); print('voltou com:',pg.evaluate("[document.querySelector('#frotaM [aria-pressed=true]').textContent,document.querySelector('#carros h3').textContent]")); pg.click('#frotaM button >> nth=7'); pg.click('#fugir'); pg.wait_for_timeout(3500); print(pg.evaluate("[RF.estado().estado,RF.estado().P.carro.id,RF.estado().mundo.carro.id]")); b.close()
