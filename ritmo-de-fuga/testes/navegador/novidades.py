# pausa, Passeio, última escolha guardada, compartilhar (copiar, WhatsApp, imagem), sirene e buzinas
import os,tempfile,urllib.parse
from playwright.sync_api import sync_playwright
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
U='file://'+os.getcwd()+'/index.html'
FIM="(async(m,e,f)=>{await RF.fuga({musica:'giro',modo:m},95,{erro:e,falha:f});await new Promise(r=>setTimeout(r,3500))})"
def abrir(c,js=''):
    pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.add_init_script(js) if js else None; pg.goto(U,wait_until='commit',timeout=120000); pg.wait_for_selector('#jogar',timeout=90000); pg.evaluate("window.Q=RF.estado().mundo.quadroEm;RF.estado().mundo.quadroEm=()=>{}"); return pg
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),args=ARGS,viewport={'width':1280,'height':720}); pg=abrir(c)
    print('primeira vez:',pg.evaluate("[RF.jogo.fase.nome,document.querySelector('#mapa h2').textContent,document.querySelectorAll('#mapa h2')[1].textContent]"))
    pg.click('#mudar'); pg.wait_for_timeout(200); print('some:',pg.evaluate("['#variacoes','#oficial','#filme','#momentosL','#filmar'].map(s=>!!document.querySelector(s))"),'| Passeio:',pg.inner_text('#fugir'))
    pg.click('#mapa [data-f=serra2]'); pg.click('#prontas [data-m="p:baile"]'); pg.wait_for_function("!document.querySelector('#fugir').disabled",timeout=30000); pg.click('#setas [data-n="2"]'); print('setas:',pg.inner_text('#setasT')); pg.click('#modos [data-d=fuga]'); print('Fuga:',pg.inner_text('#fugir')); pg.click('#modos [data-d=passeio]')
    pg.click('#fugir'); pg.wait_for_function("RF.estado().P.t>4",timeout=30000)
    print('corrida:',pg.evaluate("[RF.jogo.corrida.fase.regiao,RF.jogo.P.D.policia,RF.jogo.P.cerco,getComputedStyle(document.querySelector('#viatura')).display]"))
    E="RF.estado().estado"
    def pausar(): pg.evaluate("document.querySelector('#pausar').click()"); pg.wait_for_timeout(150); return pg.evaluate(E)
    r=[pausar(),pg.inner_text('#pausaT'),pg.inner_text('#sair')]; pg.mouse.click(640,200); pg.wait_for_timeout(100); r.append('clique '+pg.evaluate(E)); pg.wait_for_function(E+"==='jogando'")
    for t in ('Space','Enter'): pausar(); pg.keyboard.press(t); pg.wait_for_timeout(100); r.append(t+' '+pg.evaluate(E)); pg.wait_for_function(E+"==='jogando'"); r.append(pg.evaluate("RF.jogo.P.noAr"))
    pausar(); pg.focus('#ajustar2'); pg.keyboard.press('Enter'); pg.wait_for_timeout(150); r.append('outro botão '+pg.evaluate(E)+' '+str(pg.evaluate("document.querySelector('#painel').open"))); print('pausa:',r,'|',pg.inner_text('#versao')); pg.click('#fechar'); pg.click('#sair'); pg.wait_for_timeout(400)
    pg.close(); pg=abrir(c); pg.wait_for_timeout(800); print('ao voltar outro dia:',pg.evaluate("[RF.jogo.fase.id,RF.estado().G.musica,RF.estado().G.setas,RF.estado().G.rota]"),pg.inner_text('#jogarInfo'))
    # compartilhar no computador
    c.grant_permissions(['clipboard-read','clipboard-write']); pg.evaluate(FIM+"('passeio',.05,.3)"); print('fim:',pg.inner_text('#fimTit'),'|',pg.inner_text('#fimTxt'),'| nota',pg.inner_text('#nota'),'|',pg.inner_text('#fimMarca').replace('\n',' '),'| cobre a tela:',pg.evaluate("(()=>{const r=document.querySelector('#fim > div').getBoundingClientRect();return r.top<=0&&r.bottom>=innerHeight})()"))
    pg.click('#desafiarB'); pg.fill('#dNome','Diogo'); pg.click('#dCopiar'); pg.wait_for_timeout(200); t=pg.evaluate("navigator.clipboard.readText()"); print('copiado:',t.split('\n')[0],'|',t.split('\n')[1][:44],'|',t.split('\n')[2],'| link com',len(t.split('\n')[1]),'letras | modal:',pg.inner_text('#copiado p')); pg.click('#coOk')
    pg.click('#dZapB'); pg.fill('#dFone','123'); pg.click('#dAbrir'); print('número ruim:',pg.inner_text('#dEstado')); pg.fill('#dFone','(11) 91234-5678'); pg.click('#dAbrir'); pg.wait_for_timeout(2500); h=pg.get_attribute('#dLink','href'); print('wa.me:',h[:35],urllib.parse.unquote(h).endswith(t),'|',pg.inner_text('#dEstado')); pg.close(); pg=abrir(c); print('guardado:',pg.evaluate("[RF.estado().G.nome,RF.estado().G.telefone]")); 
    # quem recebe o link
    pg.goto(U+'#'+t.split('\n')[1].split('#')[1],timeout=120000); pg.wait_for_timeout(500); print('quem recebe:',pg.inner_text('#conviteT')); pg.close()
    # som: sirene por distância e volume das buzinas
    pg=abrir(c); pg.mouse.click(5,5); pg.wait_for_timeout(300); print('sirene:',pg.evaluate("""async()=>{const s=RF.estado().som,v=[];for(const d of [100,75,50,25,5]){s.perigo(1-d/100);await new Promise(r=>setTimeout(r,1300));v.push(+s.sirene.gain.value.toFixed(3))}s.perigo(0);return v}"""))
    print('buzinas:',pg.evaluate("""async()=>{const s=RF.estado().som;s.parar(0);await new Promise(r=>setTimeout(r,1500));const o={};for(const b of ['classica','bibi','caminhao','calhambeque']){RF.estado().G.buzina=b;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));let pico=0;const f=performance.now()+500,a=new Float32Array(256);while(performance.now()<f){s.analisador.getFloatTimeDomainData(a);pico=Math.max(pico,Math.sqrt(a.reduce((q,x)=>q+x*x,0)/256));await new Promise(r=>setTimeout(r,4))}o[b]=+pico.toFixed(2);await new Promise(r=>setTimeout(r,900))}return o}""")); c.close()
    # celular Android: chama o app com saída para o navegador, e oferece a imagem
    b=p.chromium.launch(args=ARGS); ap=dict(p.devices['Pixel 7']); ap.pop('default_browser_type',None); c=b.new_context(**ap); pg=abrir(c,"navigator.canShare=()=>true;navigator.share=async d=>{window.__mandou=[d.files[0].name,d.files[0].type,d.files[0].size>20000,d.text.split('\\n').length]}")
    nav=[]; c.on('request',lambda r:nav.append(r.url[:60])); pg.evaluate("RF.estado().mundo.quadroEm=Q;0"); pg.evaluate(FIM+"('fuga',.03,.05)"); pg.evaluate("document.querySelector('#desafiarB').click();document.querySelector('#dZapB').click()"); pg.wait_for_selector('#dImagem:not([hidden])',timeout=60000); pg.evaluate("document.querySelector('#dImagem').click()"); pg.wait_for_timeout(200); print('com imagem:',pg.evaluate("__mandou")); b.close()
