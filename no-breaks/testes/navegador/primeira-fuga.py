# ao vivo: abre, UM toque em JOGAR AGORA, corre com teclado de verdade, resultado, revanche, desafio e métricas
import os
from playwright.sync_api import sync_playwright
import sys,time
ARQ=sys.argv[1] if len(sys.argv)>1 else '.'
DIRIGIR="""(ate)=>{ate=ate||999;clearInterval(window.bt);const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown',nitro:'ShiftLeft',voo:'KeyX'},T=(n,a)=>dispatchEvent(new KeyboardEvent(n,{code:K[a]})),R0=RF.estado().P,b=RF.pilotar({pista:R0.pista,get nitro(){return R0.nitro},get voos(){return 0},apertar:a=>T('keydown',a),soltar:a=>T('keyup',a)});window.bt=setInterval(()=>{const e=RF.estado();if(!e.P.acabou&&e.estado==='jogando'&&e.som.tempo()<ate)b(e.som.tempo())},8)}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1280,'height':720}); pg=c.new_page(); erros=[]; pg.on('pageerror',lambda e:(erros.append(str(e)),print('ERRO',e))); fora=[]; pg.on('request',lambda r:fora.append(r.url[:80]) if not r.url.startswith(('file:','data:','blob:')) else None)
    t0=time.time(); pg.goto(f'file://{os.getcwd()}/{ARQ}/index.html',wait_until='commit',timeout=120000); pg.wait_for_selector('#jogar',timeout=60000); print('até poder jogar: %.1f s'%(time.time()-t0))
    pg.evaluate("RF.estado().mundo.quadroEm=()=>{}"); pg.wait_for_timeout(400); t0=time.time(); pg.click('#jogar'); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=30000); print('toque -> corrida: %.1f s'%(time.time()-t0),pg.evaluate("[RF.jogo.corrida.titulo,RF.jogo.corrida.modo,RF.jogo.corrida.musica.titulo,RF.jogo.corrida.musica.duracao]"))
    pg.evaluate(DIRIGIR); hud="[...document.querySelectorAll('#hud > *')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>4&&r.height>4&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'&&!['borda','aneis','tarjas','zonas','carta','grande','juizo','raspou','rival','clarao'].includes(e.id)}).map(e=>e.id).join(' ')"
    pg.wait_for_function("RF.estado().P.t>5.5"); print('painel no começo:',pg.evaluate(hud),'| dica:',pg.inner_text('#dica').replace('\n',' '))
    pg.wait_for_function("document.querySelector('#fim').hidden===false",timeout=150000); pg.wait_for_timeout(500)
    print('fim:',pg.inner_text('#fimCorpo').replace('\n',' | '))
    print('foco:',pg.evaluate("document.activeElement.id"),'| salvo:',pg.evaluate("(()=>{const G=RF.estado().G;return [G.xp,G.metas,Object.keys(G.quadro),G.caixas,G.fichas]})()"))
    pg.click('#pedidoSim'); print('métricas gravadas:',pg.evaluate("localStorage.getItem('ritmo-de-fuga-metricas')"))
    pg.click('#desafiarB'); pg.fill('#dNome','Ana <b>x</b>'); txt=pg.input_value('#dTexto'); print('desafio:',txt[:120].replace('\n',' / '),'...',len(txt),'letras |',pg.inner_text('#dAviso')); pontos=pg.evaluate("RF.estado().P.pontos"); pg.click('#dFechar')
    t0=time.time(); pg.click('#deNovo'); print('tentar de novo: %.0f ms'%((time.time()-t0)*1000),pg.evaluate("[RF.estado().estado,RF.jogo.corrida.recorde]")); pg.evaluate(DIRIGIR,14)
    pg.wait_for_function("document.querySelector('#fim').hidden===false",timeout=150000); pg.wait_for_timeout(500); print('segunda:',pg.inner_text('#fimTit'),'|',pg.inner_text('#fimRec'),'| foi pego em',pg.evaluate("RF.estado().P.t.toFixed(1)"),'| quadro',pg.evaluate("Object.values(RF.estado().G.quadro).map(v=>v.length)"))
    pg.click('#outra'); pg.wait_for_timeout(600); print('menu:',pg.evaluate("RF.estado().estado"),pg.is_visible('#jogar'))
    # outra pessoa, outro aparelho
    c2=b.new_context(viewport={'width':1280,'height':720}); p2=c2.new_page(); p2.on('pageerror',lambda e:(erros.append(str(e)),print('ERRO2',e))); p2.goto(f'file://{os.getcwd()}/{ARQ}/index.html',timeout=120000); p2.wait_for_selector('#jogar'); p2.evaluate("RF.estado().mundo.quadroEm=()=>{}")
    p2.click('#tenhoDesafio'); p2.fill('#cCodigo','RF1.abc.def lixo <img src=x onerror=alert(1)>'); p2.click('#cAbrir'); print('código ruim:',p2.inner_text('#cAviso')); p2.fill('#cCodigo',txt); p2.click('#cAbrir'); print('convite:',p2.inner_text('#convite').replace('\n',' | '),'|',p2.inner_text('#jogar'))
    p2.click('#jogar'); p2.wait_for_function("RF.estado().estado==='jogando'",timeout=30000); p2.evaluate(DIRIGIR); p2.wait_for_function("RF.estado().P.t>11"); print('ao vivo:',p2.inner_text('#rival'))
    p2.wait_for_function("document.querySelector('#fim').hidden===false",timeout=150000); p2.wait_for_timeout(300); print('duelo:',p2.inner_text('#duelo'),'| pontos',pontos,p2.evaluate("RF.estado().P.pontos"),'| sem permissão, métricas gravadas:',p2.evaluate("localStorage.getItem('ritmo-de-fuga-metricas')"))
    # endereço com desafio e endereço estragado
    import re; cod=re.search(r'RF2\.\S+',txt).group(0); p3=c2.new_page(); p3.goto(f'file://{os.getcwd()}/{ARQ}/index.html#'+cod,timeout=120000); p3.wait_for_selector('#jogar'); print('pelo endereço:',p3.is_visible('#convite'),'| endereço limpo:',p3.evaluate("location.hash===''")); p3.close(); p3=c2.new_page(); p3.goto(f'file://{os.getcwd()}/{ARQ}/index.html#'+cod[:-3]+'zz9',timeout=120000); p3.wait_for_selector('#jogar'); print('endereço estragado:',p3.is_visible('#conviteErro'),p3.is_visible('#convite'))
    print('pedidos para fora:',fora,'| erros:',len(erros)); b.close()
