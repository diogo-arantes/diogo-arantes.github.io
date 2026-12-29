# fotos da corrida com vídeo, à vista e oculto, em três tamanhos
import os,http.server,threading,functools
from PIL import Image
from playwright.sync_api import sync_playwright
src=open('testes/navegador/youtube.py').read(); MOCK=src.split('MOCK="""')[1].split('"""')[0]
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='.'); h.log_message=lambda *a:None; s=http.server.ThreadingHTTPServer(('127.0.0.1',8125),h); threading.Thread(target=s.serve_forever,daemon=True).start()
FORA="(()=>{const v=['placar','missao','retro','pausar','verVideo','veloz'].map(i=>document.getElementById(i)).filter(e=>e&&e.offsetParent&&getComputedStyle(e).display!=='none').map(e=>[e.id,e.getBoundingClientRect()]);const r=[];const vd=document.querySelector('#video').getBoundingClientRect();v.push(['chefe',document.querySelector('#chefe').getBoundingClientRect()]);if(document.body.classList.contains('comvideo'))v.push(['video',vd]);for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){const a=v[i][1],b=v[j][1];if(a.width&&b.width&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)r.push(v[i][0]+'×'+v[j][0])}for(const [n,a] of v)if(a.left<-2||a.right>innerWidth+6)r.push(n+' fora');return r})()"
fotos=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    for w,hh,t in ((1280,720,False),(390,760,True),(844,390,True)):
        pg=b.new_context(viewport={'width':w,'height':hh},has_touch=t,is_mobile=t).new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('https://www.youtube.com/**',lambda r:r.fulfill(body=MOCK,content_type='text/javascript')); pg.goto('http://127.0.0.1:8125/index.html',timeout=120000); pg.wait_for_selector('#jogar')
        pg.evaluate("RF.estado().G.qualidade='baixa';document.querySelector('#irLivre').click();window.q=RF.estado().mundo.quadroEm;RF.estado().mundo.quadroEm=()=>{};RF.jogo.estante.unshift({id:'vabc',titulo:'Canção de Teste (Clipe)',batidas:[],densidade:1,video:'dQw4w9WgXcQ',duracao:95,ajuste:0,marca:{inicio:1.3,batida:60/117,bpm:117}});document.querySelector('#modos button').click()")
        pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=60000); pg.wait_for_timeout(500); pg.evaluate("document.querySelector('#estante button').click()"); pg.wait_for_timeout(900); pg.evaluate("document.querySelector('#fugir').click()"); pg.wait_for_function("RF.estado().som.tempo()>1.5",timeout=60000)
        pg.evaluate("(()=>{const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown'},T=(n,a)=>K[a]&&dispatchEvent(new KeyboardEvent(n,{code:K[a]})),R0=RF.estado().P,bt=RF.pilotar({pista:R0.pista,nitro:0,voos:0,apertar:a=>T('keydown',a),soltar:a=>T('keyup',a)},.05,.12);window.bi=setInterval(()=>{const e=RF.estado();if(!e.P.acabou&&e.estado==='jogando')bt(e.som.tempo())},8)})()")
        pg.wait_for_function("RF.estado().P.t>24",timeout=60000); pg.evaluate("document.querySelector('#chefe').hidden=false;document.body.classList.add('comchefe');document.querySelector('#missao').hidden=false;delete RF.estado().mundo.quadroEm")
        for i in (0,1):
            pg.wait_for_timeout(300); print((w,hh),'oculto' if i else 'à vista',pg.inner_text('#media'),'| sobreposições:',pg.evaluate(FORA)); f=f'/tmp/v{len(fotos)}.png'; pg.screenshot(path=f,timeout=120000); fotos.append(f); pg.evaluate("document.querySelector('#verVideo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        pg.close()
    b.close()
v=[Image.open(f).convert('RGB') for f in fotos]; v=[a.resize((int(a.width*430/a.height),430)) if a.height>a.width else a.resize((760,int(a.height*760/a.width))) for a in v]
im=Image.new('RGB',(1530,430+360+440),'#555'); im.paste(v[0],(0,0)); im.paste(v[1],(766,0)); im.paste(v[4],(0,434)); im.paste(v[5],(766,434)); im.paste(v[2],(0,795)); im.paste(v[3],(400,795)); im.save('/tmp/video-telas.jpg')
