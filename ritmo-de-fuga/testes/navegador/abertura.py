# a abertura carrega a música e só deixa entrar com som: navegador livre, navegador que bloqueia, toque durante a carga, volta depois de sair mudo, música do YouTube e sem a faixa
import http.server,threading,functools
from playwright.sync_api import sync_playwright
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',8142),functools.partial(http.server.SimpleHTTPRequestHandler,directory='.')); threading.Thread(target=s.serve_forever,daemon=True).start()
U='http://127.0.0.1:8142/index.html'
# título, tela de abertura escondida, mudo, tocando, contexto e volume de verdade na saída
E="""async()=>{const e=RF.estado(),s=e.som;let pico=0;const a=new Float32Array(1024),f=performance.now()+1200;while(performance.now()<f){s.analisador.getFloatTimeDomainData(a);pico=Math.max(pico,Math.sqrt(a.reduce((q,x)=>q+x*x,0)/1024));await new Promise(r=>setTimeout(r,15))}return [e.musica.titulo,document.querySelector('#splash').hidden,e.G.mudo,!!s.tocando,s.ctx.state,pico>.01]}"""
S="[!document.querySelector('#splash').hidden,!document.querySelector('#entrar').hidden,document.querySelector('#entrar').textContent,RF.estado().som.ctx.state]"
with sync_playwright() as p:
    for nome,pol in (('livre','no-user-gesture-required'),('bloqueado','document-user-activation-required')):
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy='+pol]); c=b.new_context(viewport={'width':390,'height':700},service_workers='block')
        def abrir(antes=None):
            pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); antes and antes(pg); pg.goto(U,wait_until='commit',timeout=120000); pg.wait_for_function("window.RF&&document.querySelector('#splash.viva')",timeout=120000); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};0"); return pg
        pg=abrir()
        if nome=='livre':
            pg.wait_for_function("document.querySelector('#splash').hidden",timeout=60000); print('livre entrou sozinho:',pg.evaluate(E))
            pg.click('#topo .mudo'); pg.wait_for_timeout(300); print('saiu mudo:',pg.evaluate("JSON.parse(localStorage.getItem('ritmo-de-fuga')).mudo")); pg.close(); pg=abrir(); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=60000); print('voltou com som:',pg.evaluate(E))
            pg.click('#irLivre'); pg.click('#prontas [data-m="p:baile"]'); pg.wait_for_timeout(1500); pg.close(); pg=abrir(); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=60000); print('escolhida continua:',pg.evaluate(E)); pg.close()
        else:
            pg.wait_for_selector('#entrar',timeout=60000); print('espera o toque:',pg.evaluate(S)); pg.screenshot(path='/tmp/splash.jpg',type='jpeg'); pg.wait_for_timeout(1500); print('não entra sem toque:',pg.evaluate(S)[0]); pg.mouse.click(200,200); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=9000); print('um toque liga:',pg.evaluate(E),'| ainda no menu:',pg.evaluate("RF.estado().estado")); pg.close()
            pg=abrir(lambda g:g.route('**/faixas/*',lambda r:(__import__('time').sleep(2.5),r.continue_()))); pg.mouse.click(200,300); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=60000); print('toque durante a carga:',pg.evaluate(E)); pg.close()
            pg=abrir(lambda g:g.route('**/faixas/*',lambda r:r.abort())); pg.wait_for_selector('#entrar',timeout=60000); pg.keyboard.press('Enter'); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=9000); print('sem a faixa, toca o tema:',pg.evaluate(E),pg.evaluate("RF.estado().estado")); pg.close()
            pg=abrir(); pg.evaluate("""()=>new Promise(ok=>{const G=JSON.parse(localStorage['ritmo-de-fuga']||'{}');G.musica='vaaaaaaaaaaa';localStorage['ritmo-de-fuga']=JSON.stringify(G);const a=indexedDB.open('ritmo-de-fuga',1);a.onupgradeneeded=()=>a.result.createObjectStore('musica');a.onsuccess=()=>{const t=a.result.transaction('musica','readwrite');t.objectStore('musica').put({id:'vaaaaaaaaaaa',densidade:1,titulo:'Vídeo de teste',batidas:[],video:'aaaaaaaaaaa',marca:{inicio:0,batida:.5,bpm:120},conhecida:true,afinada:true,duracao:120,ajuste:0},'vaaaaaaaaaaa');t.oncomplete=ok}})"""); pg.close()
            pg=abrir(lambda g:(g.route('https://www.youtube.com/**',lambda r:r.abort()),g.add_init_script("{const G=JSON.parse(localStorage['ritmo-de-fuga']||'{}');G.musica='vaaaaaaaaaaa';localStorage['ritmo-de-fuga']=JSON.stringify(G)}"))); pg.wait_for_selector('#entrar',timeout=60000); pg.mouse.click(200,300); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=9000); pg.wait_for_timeout(1200); print('música do YouTube escolhida:',pg.evaluate(E))
        b.close()
