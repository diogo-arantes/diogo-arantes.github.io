# mede no jogo montado: km/h por instante e passo de chegada das setas, com piloto usando nitro
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.add_init_script("window.requestAnimationFrame=f=>0")
    pg.goto('file://'+os.getcwd()+'/index.html',timeout=120000); pg.wait_for_selector('#jogar',state='attached')
    for v in ('calma','normal','rapida'):
        pg.evaluate("v=>{document.querySelector('#ajustar').click();const s=document.querySelector('#pressa');s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#fechar').click()}",v)
        print(v,pg.evaluate("""()=>{const r=[],m=RF.estado().mundo;let a=null,mn=1e9,mx=0,ni=0;RF.cena('centro1','fuga',60,{preparo:62,passo:(P,x)=>{if(a!==null&&x>1){const c=46*(m.k-1.1*(m.k-a)*60);mn=Math.min(mn,c);mx=Math.max(mx,c)}a=m.k;ni+=P.emNitro?1/60:0;if(Math.floor(x/10)!==Math.floor((x-1/60)/10)&&x>=0)r.push(Math.round(m.k*124))}});return 'km/h a cada 10 s: '+r.join(' ')+' | chegada '+mn.toFixed(0)+' a '+mx.toFixed(0)+' | nitro '+ni.toFixed(1)+' s | salvo '+JSON.parse(localStorage['ritmo-de-fuga']).velocidade}"""))
    b.close()
