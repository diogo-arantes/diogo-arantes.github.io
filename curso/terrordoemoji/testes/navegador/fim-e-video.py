# ao vivo: termina uma corrida, abre a caixa, grava o melhor momento e confere o arquivo
import os
from playwright.sync_api import sync_playwright
import base64,subprocess,sys
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '1280,720').split(','))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); pg=b.new_page(viewport={'width':W,'height':H}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.goto('file://'+os.getcwd()+'/entrega/index.html'); pg.wait_for_timeout(3000)
    pg.evaluate("(()=>{const m=RF.estado().mundo;m.qualidade(0);window.desenha=m.quadroEm;m.quadroEm=()=>{};document.querySelector('#irLivre').click()})()")
    pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=60000); print('música:',pg.inner_text('#musicaT')); pg.click('#fugir')
    pg.evaluate("(()=>{const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown',nitro:'ShiftLeft',voo:'KeyX'},T=(n,a)=>dispatchEvent(new KeyboardEvent(n,{code:K[a]})),R0=RF.estado().P,b=RF.pilotar({pista:R0.pista,get nitro(){return R0.nitro},get voos(){return R0.voos},apertar:a=>T('keydown',a),soltar:a=>T('keyup',a)});window.bt=setInterval(()=>{const e=RF.estado();if(!e.P.acabou&&e.estado==='jogando')b(e.som.tempo())},8)})()")
    pg.wait_for_function("document.querySelector('#fim').hidden===false",timeout=130000); pg.wait_for_timeout(600)
    print(pg.evaluate("(()=>{const e=RF.estado();return {fugiu:e.P.fugiu,caixas:e.G.caixas,filme:document.querySelector('#filme').dataset.e,filmando:!!RF.jogo.filmando,t0:RF.jogo.filmando&&RF.jogo.filmando.t0,pontos:RF.jogo.filmando&&[RF.jogo.filmando.final.pontos,RF.jogo.P.pontos,RF.jogo.P.combo]}})()"))
    pg.evaluate("delete RF.estado().mundo.quadroEm"); pg.wait_for_timeout(6000); print('durante:',pg.evaluate("(()=>{const m=RF.estado().mundo,P=RF.jogo.P;return {t:P.t,pontos:P.pontos,k:m.k,exp:m.exposicao,w:m.w,h:m.h,rt:[m.rt.width,m.rt.height],acabou:P.acabou}})()")); pg.screenshot(path='/tmp/fim1.png',timeout=90000)
    pg.wait_for_function("document.querySelector('#filme').dataset.e!=='gravando'",timeout=200000); print('filme:',pg.evaluate("[document.querySelector('#filme').dataset.e,document.querySelector('#filmeV').src.slice(0,20),RF.jogo.P.fugiu]"))
    d=pg.evaluate("fetch(document.querySelector('#filmeV').src).then(r=>r.blob()).then(b=>new Promise(k=>{const f=new FileReader();f.onload=()=>k([b.type,f.result.split(',')[1]]);f.readAsDataURL(b)}))"); open('/tmp/filme.bin','wb').write(base64.b64decode(d[1])); print(d[0],len(d[1])*3//4)
    print(subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,nb_read_frames:format=duration','-count_frames','/tmp/filme.bin'],capture_output=True,text=True).stdout)
    pg.evaluate("RF.estado().mundo.quadroEm=()=>{}"); pg.click('#caixaB'); pg.wait_for_timeout(1500); print('prêmio:',pg.inner_text('#premio').replace('\n',' | '),pg.evaluate("[RF.estado().G.caixas,RF.estado().G.colecao,RF.estado().G.pinturas,RF.estado().G.fichas]")); pg.evaluate("delete RF.estado().mundo.quadroEm"); pg.wait_for_timeout(1200); pg.screenshot(path='/tmp/fim2.png',timeout=90000)
    pg.evaluate("RF.estado().mundo.quadroEm=()=>{}"); pg.click('#outra'); pg.wait_for_timeout(1500); print('menu:',pg.evaluate("RF.estado().estado"),pg.inner_text('#musicaT')); b.close()
