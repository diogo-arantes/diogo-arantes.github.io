# fluxo ao vivo: música no menu, estante, quantidade de setas, garagem e recarga
import os
from playwright.sync_api import sync_playwright
import tempfile
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'],viewport={'width':1100,'height':700})
    def abrir():
        pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
        pg.goto('file://'+os.getcwd()+'/publicar/index.html',timeout=120000); pg.wait_for_timeout(2500); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};document.querySelector('#irLivre').click()"); return pg
    S="(()=>{const e=RF.estado(),s=e.som;return {estado:e.estado,ctx:s.ctx.state,toca:s.tocando,mus:s.musica&&s.musica.titulo,t:+s.tempo().toFixed(1),P:+e.P.t.toFixed(1),chip:document.querySelector('#topo .mudo').textContent,ev:e.pista.eventos.length,G:e.G.musica,aviso:document.querySelector('#aviso').textContent,nivel:+Math.max(...(()=>{const a=new Float32Array(1024);s.analisador.getFloatTimeDomainData(a);return a})()).toFixed(2)}})()"
    pg=abrir(); print('ao abrir      ',pg.evaluate(S))
    pg.mouse.click(300,200); pg.wait_for_timeout(1500); print('1º clique     ',pg.evaluate(S))
    pg.wait_for_timeout(1500); print('depois        ',pg.evaluate(S))
    pg.click('#mapa button[data-f=litoral1]'); pg.click('#abrirG'); pg.wait_for_timeout(600); print('garagem       ',pg.evaluate(S))
    pg.click('#frota button[data-i="4"]'); pg.click('#tintas button[data-nome="Mata"]'); pg.click('#tintas button[data-nome="Limão"]'); print('pintura cara  ',pg.inner_text('#cFalta')); pg.click('#cVoltar'); pg.wait_for_timeout(400)
    print('carro         ',pg.evaluate("[RF.estado().G.carro,JSON.stringify(RF.estado().G.cores),RF.estado().mundo.carro.cor]"))
    for n in ('Samba lento','Outra faixa'):
        pg.set_input_files('#arquivo',f'/tmp/{n}.wav'); pg.wait_for_function("RF.estado().sua&&RF.estado().sua.titulo=='%s'"%n,timeout=60000); pg.wait_for_timeout(1500); print('subiu         ',pg.evaluate(S),'| tela de batida aberta:',pg.evaluate("document.querySelector('#batida').open"))
    print('estante       ',pg.evaluate("[...document.querySelectorAll('#estante button')].map(b=>b.textContent+(b.getAttribute('aria-pressed')=='true'?' *':''))"))
    for d in ('.5','2','1'): pg.click(f'#setas [data-n="{d}"]'); pg.wait_for_timeout(300); print('setas',d,'      ',pg.evaluate("[RF.estado().pista.eventos.length,RF.estado().som.tocando]"))
    pg.click('#estante button:has-text("Samba")'); pg.wait_for_function("RF.estado().sua.titulo=='Samba lento'",timeout=60000); pg.wait_for_timeout(1200); print('trocou        ',pg.evaluate(S))
    pg.click('#conferir'); pg.wait_for_timeout(700); print('ajustar batida',pg.evaluate(S)); pg.click('#bCancelar'); pg.wait_for_timeout(1200); print('cancelou      ',pg.evaluate(S))
    pg.evaluate("document.querySelector('#modos button').click()"); pg.click('#fugir'); pg.wait_for_timeout(3500); print('jogando       ',pg.evaluate(S)); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); pg.click('#sair'); pg.wait_for_timeout(1500); print('de volta      ',pg.evaluate(S))
    pg.click('#topo .mudo'); pg.wait_for_timeout(600); print('desligou      ',pg.evaluate(S)); pg.click('#topo .mudo'); pg.wait_for_timeout(900); print('religou       ',pg.evaluate(S))
    pg.evaluate("()=>{const d=new DataTransfer();d.setData('text','https://youtu.be/dQw4w9WgXcQ');dispatchEvent(new ClipboardEvent('paste',{clipboardData:d}))}"); pg.wait_for_timeout(300); print('youtube       ',pg.evaluate('RF.estado().estado'),pg.inner_text('#ytAviso')); pg.click('#ytVoltar'); pg.wait_for_timeout(500)
    pg.close(); pg=abrir(); pg.mouse.click(300,200); pg.wait_for_function("RF.estado().sua",timeout=60000); pg.wait_for_timeout(1500); print('recarregou    ',pg.evaluate(S),pg.evaluate("[document.querySelectorAll('#estante button').length,RF.estado().G.carro]"))
    pg.click('#conferir'); pg.wait_for_timeout(300); pg.click('#bRemover'); pg.wait_for_timeout(800); print('removeu       ',pg.evaluate(S),pg.evaluate("document.querySelectorAll('#estante button').length")); c.close()
