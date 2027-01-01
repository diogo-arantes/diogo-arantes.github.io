import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':360,'height':240}); pg.on('pageerror',lambda e:print('ERRO',e))
    pg.add_init_script("window.__v=[];navigator.vibrate=p=>{window.__v.push(p);return true}")
    pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript')); pg.goto('file://'+os.getcwd()+'/publicar/index.html',timeout=120000); pg.wait_for_timeout(3000)
    BOT="""(falha)=>{clearInterval(window.__i);const {som,pista}=RF.estado(),ev=pista.eventos;let i=0,s=null;const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown'},k=(n,c)=>dispatchEvent(new KeyboardEvent(n,{code:c}));window.__i=setInterval(()=>{const t=som.tempo();if(s&&t>s[1]){k('keyup',s[0]);s=null}if(ev[i]&&t>=ev[i].t){if(ev[i].t<falha){const c=K[ev[i].acao];k('keydown',c);s=[c,ev[i].t+ev[i].segura+.05]}i++}},2)}"""
    pg.evaluate("window.__log=[];(()=>{const m=RF.estado().mundo;m.quadroEm=()=>{};m.ancora=()=>({x:100,y:100});const e=m.explodir.bind(m);m.explodir=v=>{__log.push(['explode',v,+RF.estado().P.t.toFixed(3)]);e(v)}})()")
    # jogar no mesmo instante em que troca de rota: a prévia do menu não pode entrar por cima da corrida
    pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=60000); print('pressa:',pg.evaluate("async()=>{document.querySelector('#irLivre').click();document.querySelector('#fugir').click();const a=RF.jogo.P;await new Promise(r=>setTimeout(r,900));const v=[RF.jogo.estado,RF.jogo.P===a];document.querySelector('#pausar').click();document.querySelector('#sair').click();return v}")); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('#irLivre').click();document.querySelector('#prontas [data-m=\"p:retrovisor\"]').click()"); pg.wait_for_timeout(300); pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=60000); pg.evaluate("document.querySelector('#fugir').click()"); pg.evaluate(BOT,47)
    for _ in range(400):
        pg.wait_for_timeout(250)
        if pg.evaluate("RF.estado().estado")=='fim': break
    print('quedas',pg.evaluate("RF.estado().pista.quedas"),'explosões',pg.evaluate("__log")); print('febres',pg.evaluate("RF.estado().P.febres"),'vibrações',pg.evaluate("__v.length"),pg.evaluate("JSON.stringify(__v.slice(-4))"))
    print('fim:',pg.inner_text('#fimTit'),'|',pg.inner_text('#fimTxt'))
    ms=pg.evaluate("()=>{const t=performance.now();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));return [Math.round(performance.now()-t),RF.estado().estado,RF.estado().som.tempo().toFixed(2)]}"); print('recomeço com R (ms, estado, tempo da música):',ms)
    pg.evaluate(BOT,6)
    for _ in range(1200):
        pg.wait_for_timeout(50)
        if pg.evaluate("RF.estado().P.acabou"): break
    pg.wait_for_timeout(200); pg.keyboard.press('Space'); pg.wait_for_timeout(300); print('espaço durante a captura:',pg.evaluate("[RF.estado().estado,RF.estado().P.acabou,RF.estado().P.t.toFixed(1)]"))
    pg.wait_for_timeout(2500); print('segue jogando:',pg.evaluate("[RF.estado().estado,RF.estado().P.t.toFixed(1)]")); b.close()
