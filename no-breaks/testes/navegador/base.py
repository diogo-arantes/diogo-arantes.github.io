# a base: página leve com músicas à parte, faixa que falta, teste do aparelho, jogo sem internet, arrancada quando a música acaba e gestos na música
import http.server,threading,functools,os
from playwright.sync_api import sync_playwright
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',8141),functools.partial(http.server.SimpleHTTPRequestHandler,directory='.')); threading.Thread(target=s.serve_forever,daemon=True).start()
U='http://127.0.0.1:8141/index.html'
print('primeira tela: %.1f MB, músicas fora dela: %d'%(os.path.getsize('index.html')/1e6,len(os.listdir('faixas'))))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    def abrir(c):
        pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.goto(U,timeout=120000); pg.wait_for_selector('#jogar'); return pg
    c=b.new_context(viewport={'width':640,'height':400},service_workers='block'); pg=abrir(c); pg.evaluate("window.Q=RF.estado().mundo.quadroEm;RF.estado().mundo.quadroEm=()=>{}"); pg.route('**/faixas/farol.js*',lambda r:r.abort())
    pg.click('#irLivre'); pg.click('#prontas [data-m="p:farol"]'); pg.wait_for_function("/chegou/.test(document.querySelector('#aviso').textContent)",timeout=20000); print('sem a faixa:',pg.evaluate("[document.querySelector('#aviso').textContent,!document.querySelector('#fugir').disabled]"))
    pg.evaluate("RF.estado().mundo.quadroEm=Q;0"); pg.click('#fechaBase'); pg.evaluate("document.querySelector('#ajustar').click();document.querySelector('#diagnosticar').click()"); pg.wait_for_function("document.querySelectorAll('#diaLista dt').length>0",timeout=120000); n=pg.evaluate("document.querySelectorAll('#diaLista dt').length"); t=pg.inner_text('#diaTxt'); pg.screenshot(path='/tmp/dia.jpg',type='jpeg'); pg.click('#diaFechar'); pg.wait_for_timeout(300); print('teste do aparelho:',n,'linhas |',t,'|',pg.evaluate("RF.estado().estado+' '+document.querySelector('#diagnostico').open").replace('true','True').replace('false','False')); pg.close(); c.close()
    # sem internet: o ajudante devolve a página e as músicas
    c=b.new_context(viewport={'width':640,'height':400}); pg=abrir(c); pg.evaluate("navigator.serviceWorker.ready.then(r=>r.active.postMessage('guardar-tudo'))"); pg.wait_for_function("caches.open('ritmo-de-fuga-faixas').then(c=>c.keys()).then(k=>k.length===12)",timeout=60000)
    s.shutdown(); s.server_close(); pg.close(); pg=abrir(c); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};0"); pg.wait_for_function("RF.estado().som?.noLaco&&RF.estado().musica.titulo==='No Brakes'",timeout=60000); print('servidor desligado:',str(pg.evaluate("[RF.estado().musica.titulo,RF.estado().som.noLaco]"))); print('músicas guardadas:',pg.evaluate("caches.open('ritmo-de-fuga-faixas').then(c=>c.keys()).then(k=>k.length)"))
    # a música acaba antes da chegada: silêncio e estrada 30% mais rápida
    pg.evaluate("RF.estado().mundo.ancora=()=>({x:1,y:1});document.querySelector('#jogar').click()"); pg.wait_for_function("RF.estado().estado==='jogando'&&RF.estado().P.t>1",timeout=40000)
    print('acabou antes:',pg.evaluate("""async()=>{const s=RF.estado().som,e=n=>new Promise(r=>setTimeout(r,n));s.cala=s.tempo()+.2;await e(900);const a=s.tempo(),q=performance.now();await e(1500);const v=(s.tempo()-a)/((performance.now()-q)/1000);return [s.arrancada,+v.toFixed(2),+s.mesa.gain.value.toFixed(2),RF.estado().estado==='jogando']}"""))
    pg.keyboard.press('r'); pg.wait_for_function("RF.estado().P.t>1&&RF.estado().P.t<8",timeout=40000)
    r=pg.evaluate("""async()=>{const s=RF.estado().som,e=n=>new Promise(r=>setTimeout(r,n));s.febril=false;await e(400);const a=s.brilho.gain.value;let b=a,f=1e9,v=0;const q=setInterval(()=>{b=Math.max(b,s.brilho.gain.value);f=Math.min(f,s.filtro.frequency.value);v=Math.max(v,Math.abs((s.fonte?.playbackRate.value??1)-1))},4);for(let i=0;i<6;i++){s.abrir(true);await e(60)}clearInterval(q);s.abafar();await e(120);const c=s.filtro.frequency.value;await e(1100);return [a,b,f,v,c,s.filtro.frequency.value]}"""); print(f"gestos: brilha {r[1]>r[0]+.8}, música inteira {r[2]>18000 and r[3]==0}, abafa só na batida {r[4]<4000 and r[5]>18000}",[round(x,2) for x in r])
    b.close()
