# ao vivo: placa, buzina (W, própria, no tempo), rastro, sorteio a cada abertura, vibração no ritmo
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1280,'height':720}); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.add_init_script("window.V=[];Object.defineProperty(navigator,'vibrate',{value:x=>{V.push([performance.now(),x]);return true}})"); U='file://'+os.getcwd()+'/publicar/index.html'; m=[]
    for i in range(5):
        pg.goto(U,timeout=120000); pg.wait_for_timeout(1200); pg.evaluate("document.querySelector('#irLivre').click()"); pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=30000); m.append(pg.inner_text('#musicaT').split(': ')[1].split(',')[0])
    print('5 aberturas:',m); pg.evaluate("RF.estado().mundo.quadroEm=()=>{}")
    pg.evaluate("window.B=[];(()=>{const s=RF.estado().som,f=s.buzina.bind(s);s.buzina=x=>{B.push(x.id);f(x)}})()")
    pg.click('#abrirG'); pg.click('[data-a=placa]'); pg.fill('#placaTexto','diogo-7 ção'); print('placa:',pg.evaluate("[RF.estado().G.placa,RF.estado().mundo.visual.texto]")); pg.press('#placaTexto','w'); pg.click('#placas [data-id=preta]'); pg.click('#placas [data-id=ouro]'); print('trancada:',pg.inner_text('#cFalta'),pg.evaluate("RF.estado().G.estiloPlaca"))
    pg.click('[data-a=buzina]'); pg.click('#buzinas [data-id=caminhao]'); pg.click('#buzinas [data-id=sua]')
    for i in (0,2,4,7): pg.click(f'#teclas button >> nth={i}'); pg.wait_for_timeout(140)
    print('própria:',pg.evaluate("[RF.estado().G.buzina,JSON.stringify(RF.estado().G.buzinaSua)]")); pg.keyboard.press('w'); print('tocou:',pg.evaluate("B.join(' ')"))
    pg.click('#cVoltar'); pg.wait_for_timeout(300); pg.click('#fugir'); pg.evaluate("(()=>{V.length=0;window.t0=0;const id=setInterval(()=>{const e=RF.estado();if(e.som.tempo()>6){clearInterval(id);window.T=[performance.now(),e.som.tempo(),e.musica.bpm]}},5)})()")
    pg.wait_for_function("RF.estado().som.tempo()>1",timeout=60000); p0=pg.evaluate("RF.estado().P.pontos"); f0=pg.evaluate("RF.estado().P.faixa")
    pg.evaluate("new Promise(k=>{const id=setInterval(()=>{const e=RF.estado(),t=e.som.tempo(),b=e.musica.batidas.find(x=>x>1.2);if(t>=b-.01){clearInterval(id);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));k()}},3)})"); print('W na pista: pontos',p0,'->',pg.evaluate("RF.estado().P.pontos"),'pulou?',pg.evaluate("RF.estado().P.noAr"),pg.inner_text('#raspou'))
    pg.wait_for_function("window.T",timeout=60000); v=pg.evaluate("(()=>{const [p,t,bpm]=T,e=RF.estado(),m=30/bpm;const d=V.filter(x=>typeof x[1]==='number'&&x[0]<p).map(x=>{const s=t-(p-x[0])/1000+.025-e.musica.batidas[0];return [((s/m)%1+1)%1*m*1000,x[1]]});return {n:d.length,bpm,intervalo:Math.round(m*1000),atraso:Math.round(d.map(x=>x[0]).sort((a,b)=>a-b)[d.length>>1]),forcas:[...new Set(d.map(x=>x[1]))]}})()"); print('vibração:',v)
    pg.evaluate("RF.estado().G.vibraRitmo=false;V.length=0"); pg.wait_for_timeout(900); print('desligada:',pg.evaluate("V.filter(x=>typeof x[1]==='number').length")); b.close()
