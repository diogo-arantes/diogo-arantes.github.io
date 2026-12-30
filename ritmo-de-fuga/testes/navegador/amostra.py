# nas Configurações, clicar numa música liga o som e toca essa música; clicar em outra troca; sair devolve o tema
import http.server,threading,functools,subprocess
from playwright.sync_api import sync_playwright
subprocess.run(['ffmpeg','-v','error','-y','-ss','20','-t','40','-i','musicas/retrovisor.mp3','-b:a','128k','/tmp/minha musica.mp3'],check=True)
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='publicar'); http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',8131),h); threading.Thread(target=s.serve_forever,daemon=True).start()
VER="[RF.jogo.amostra,RF.estado().som.tocando?RF.estado().som.musica.titulo:'',!!RF.estado().som.noLaco,'mudo '+RF.jogo.som.volume.gain.value.toFixed(1),RF.jogo.musica.titulo]"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.goto('http://127.0.0.1:8131/index.html',timeout=120000); pg.wait_for_function("document.querySelector('#splash').hidden",timeout=60000); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};RF.estado().mundo.ancora=()=>({x:100,y:100})")
    def ouvir(sel,ms=0):
        pg.evaluate(f"document.querySelector(`{sel}`).click()"); pg.wait_for_function("RF.jogo.amostra==='toca'&&!document.querySelector('#fugir').disabled",timeout=60000); pg.wait_for_timeout(500+ms); return pg.evaluate(VER)
    print('tema nas telas:',pg.evaluate(VER)[:3]); pg.evaluate("document.querySelector('#mudar').click()"); pg.wait_for_timeout(300); print('abriu:',pg.evaluate(VER)[:3])
    pg.evaluate("document.querySelector('.mudo').click()"); print('mudo:',pg.evaluate("RF.jogo.som.volume.gain.value===0"))
    ids=pg.evaluate("[...document.querySelectorAll('#prontas button')].map(b=>b.dataset.m)"); print('opções',len(ids))
    certas=0
    for i in [x for x in ids if x.startswith('p:')]:
        v=ouvir(f'#prontas [data-m="{i}"]'); nome=pg.evaluate("document.querySelector('#prontas [aria-pressed=true]').textContent"); certas+=v[0]=='toca' and v[1]==nome and v[4]==nome and not v[2] and v[3]!='mudo 0.0'
        if v[1]!=nome: print('ERRADA',nome,v)
    print('tocou a clicada:',certas,'de',len([x for x in ids if x.startswith('p:')]))
    print('tema da fase:',ouvir('#prontas [data-m="fase"]')[:3]); print('aleatória:',ouvir('#prontas [data-m="sorteio"]')[0])
    # dois cliques seguidos: vale o último
    pg.evaluate("document.querySelector('#prontas [data-m=\"p:retrovisor\"]').click();document.querySelector('#prontas [data-m=\"p:no_brakes\"]').click()"); pg.wait_for_timeout(300); pg.wait_for_function("RF.jogo.amostra==='toca'&&!document.querySelector('#fugir').disabled",timeout=60000); pg.wait_for_timeout(1500); print('dois cliques:',pg.evaluate(VER)[:3])
    pg.set_input_files('#arquivo','/tmp/minha musica.mp3'); pg.wait_for_timeout(300); pg.wait_for_function("RF.jogo.amostra==='toca'&&!document.querySelector('#fugir').disabled",timeout=90000); pg.wait_for_timeout(400); print('mp3:',pg.evaluate(VER),pg.inner_text('#aviso'))
    print('ao clicar em outra e voltar:',ouvir('#prontas [data-m="p:no_brakes"]')[1],ouvir('#estante button')[1])
    pg.evaluate("document.querySelector('#fechaBase').click()"); pg.wait_for_timeout(500); print('saiu:',pg.evaluate(VER)[:3])
    pg.evaluate("document.querySelector('#mudar').click()"); ouvir('#prontas [data-m="p:no_brakes"]'); pg.evaluate("document.querySelector('#fugir').click()"); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=60000); pg.wait_for_timeout(500); print('correndo:',pg.evaluate("[RF.jogo.amostra,RF.estado().som.musica===RF.jogo.musica,!!RF.estado().som.noLaco,RF.estado().som.tempo()<2]"))
    b.close()
