# YouTube com player e catálogo de mentira: o ritmo sai do título, em silêncio, e os toques vêm logo depois do link
import http.server,threading,functools,json,subprocess
from playwright.sync_api import sync_playwright
MOCK="""(()=>{class Player{constructor(el,o){this.o=o;const f=document.createElement('iframe');f.srcdoc='<body style="background:#234">';el.replaceWith(f);this.t=0;this.on=false;this.lido=0;this.mudo=false;this.alto=0;window.__p=this;setInterval(()=>{this.lido=this.real();if(this.on&&!this.mudo&&this.v>0)this.alto++},100);setTimeout(()=>o.events.onReady({target:this}),120)}
real(){return this.on?this.t+(performance.now()-this.em)/1000:this.t}st(s){this.s=s;this.o.events.onStateChange({data:s})}playVideo(){if(this.on||this.ind)return;this.ind=1;this.st(3);setTimeout(()=>{this.ind=0;this.em=performance.now();this.on=true;this.st(1)},300)}pauseVideo(){if(this.on){this.t=this.real();this.on=false;this.st(2)}}seekTo(t){this.t=t;if(this.on)this.em=performance.now()}getCurrentTime(){return this.lido}getPlayerState(){return this.s}getDuration(){return 95}getVideoLoadedFraction(){return 1}getVideoData(){return this.on||this.t?{title:window.__titulo||'Banda Azul - Noite Alta (Official Video)',author:'BandaAzulVEVO'}:{title:''}}setVolume(v){this.v=v}mute(){this.mudo=true}unMute(){this.mudo=false}cueVideoById(){this.pauseVideo();this.t=0;this.st(5)}}
window.YT={Player};setTimeout(()=>window.onYouTubeIframeAPIReady(),30)})()"""
BPM=148; Q=60/BPM; INI=1.3
subprocess.run(['ffmpeg','-v','error','-y','-ss','31.37','-t','30','-i','musicas/retrovisor.mp3','-b:a','128k','/tmp/previa.mp3'],check=True)
def catalogo(r):
    from urllib.parse import urlparse,parse_qs
    q=parse_qs(urlparse(r.request.url).query); pedidos.append(q['q'][0])
    d=[{'id':1,'title':'Noite Alta','title_short':'Noite Alta','duration':95,'artist':{'name':'Banda Azul'},'preview':'https://previa.exemplo/p.mp3'}] if 'Noite Alta' in q['q'][0] else []
    r.fulfill(body=f"{q['callback'][0]}({json.dumps({'data':d})})",content_type='text/javascript')
pedidos=[]
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='publicar'); http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',8123),h); threading.Thread(target=s.serve_forever,daemon=True).start()
TOCAR="""([q,ini,n])=>new Promise(ok=>{const r=RF.sorteio(4),des=()=>(r()-.5)*.05;let i=Math.ceil((__p.real()-ini)/q/4)*4,k=0,alvo=ini+i*q+des();const v=setInterval(()=>{if(__p.real()>=alvo){document.querySelector('#ytBater').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));i++;alvo=ini+i*q+des();if(++k>=n+24||RF.estado().estado!=='video'){clearInterval(v);ok(k)}}},1)})"""
VER="[RF.estado().estado,document.querySelector('#ytTit').textContent,document.querySelector('#ytConta').textContent,document.querySelector('#ytNum').textContent]"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':390,'height':664})
    def abrir(mock=True):
        pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
        pg.route('https://www.youtube.com/**',(lambda r:r.fulfill(body=MOCK,content_type='text/javascript')) if mock else (lambda r:r.abort()))
        pg.route('https://api.deezer.com/**',catalogo); pg.route('https://previa.exemplo/**',lambda r:r.fulfill(path='/tmp/previa.mp3',content_type='audio/mpeg',headers={'access-control-allow-origin':'*'}))
        pg.add_init_script("window.__pedidos=0;for(const n of ['getDisplayMedia','getUserMedia'])navigator.mediaDevices[n]=()=>{__pedidos++;return Promise.reject(new Error('não'))}")
        pg.goto('http://127.0.0.1:8123/index.html',timeout=120000); pg.wait_for_timeout(2500); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};RF.estado().mundo.ancora=()=>({x:100,y:100});document.querySelector('#irLivre').click()"); return pg
    def link(pg,l): pg.click('#ytNovo'); pg.fill('#ytLink',l); pg.click('#ytAbrir')
    pg=abrir(False); link(pg,'https://youtu.be/dQw4w9WgXcQ'); pg.wait_for_timeout(700); print('bloqueado:',pg.inner_text('#ytAviso')); pg.fill('#ytLink','abc'); pg.click('#ytAbrir'); print('inválido:',pg.inner_text('#ytAviso')); pg.close()
    pg=abrir(); print('ids',pg.evaluate("['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3','https://youtu.be/dQw4w9WgXcQ?si=x','https://youtube.com/shorts/dQw4w9WgXcQ','https://exemplo.com'].map(RF.idDoVideo)"))
    link(pg,'https://youtu.be/dQw4w9WgXcQ'); pg.wait_for_timeout(250); pg.screenshot(path='/tmp/y0.jpg',type='jpeg')
    pg.wait_for_function("RF.jogo.vd&&RF.jogo.vd.tocando",timeout=30000); print('em silêncio:',pg.evaluate("[__p.alto,'permissões '+__pedidos,'bpm '+RF.jogo.vd.r.marca.bpm,'na estante '+RF.jogo.estante.length]"),'procurou:',pedidos)
    pg.wait_for_function("__p.on&&!__p.mudo",timeout=15000); pg.wait_for_timeout(300); print('toques:',pg.evaluate(VER),pg.inner_text('#ytAviso')); pg.screenshot(path='/tmp/y1.jpg',type='jpeg')
    print('tocou',pg.evaluate(TOCAR,[Q,INI,8]),'vezes'); pg.wait_for_function("RF.estado().estado==='menu'",timeout=20000); print('pronta:',pg.inner_text('#aviso'),pg.evaluate("[RF.jogo.guardada.afinada,RF.jogo.estante.length]"))
    pg.wait_for_function("!document.querySelector('#fugir').disabled"); pg.click('#fugir'); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=20000)
    print('grade:',pg.evaluate("""([q,ini])=>{const m=RF.estado().musica,e=m.batidas.map(t=>{const d=(t-ini)/q;return Math.abs(d-Math.round(d))*q*1000});return {bpm:m.bpm,erro_ms_comeco:Math.round(e[4]),erro_ms_fim:Math.round(e[e.length-1]),um_certo:Math.round((m.batidas[0]-ini)/q)%4===0}}""",[Q,INI]))
    pg.wait_for_function("RF.estado().som.tempo()>2",timeout=30000)
    print('relógio x vídeo (ms):',pg.evaluate("()=>new Promise(ok=>{const v=[];const k=setInterval(()=>{v.push((RF.estado().som.tempo()-__p.real())*1000);if(v.length>80){clearInterval(k);v.sort((a,b)=>a-b);ok(Math.round(v[40]))}},40)})"))
    print('vídeo à vista:',pg.evaluate("[getComputedStyle(document.querySelector('#video')).opacity,!!document.querySelector('#verVideo')]")); pg.screenshot(path='/tmp/y2.jpg',type='jpeg')
    pg.click('#pausar'); pg.wait_for_timeout(500); a=pg.evaluate("[__p.real(),RF.estado().som.tempo()]"); pg.wait_for_timeout(700); print('pausa segura:',a==pg.evaluate("[__p.real(),RF.estado().som.tempo()]")); pg.click('#voltar'); pg.wait_for_timeout(5000); print('voltou:',pg.evaluate("[RF.estado().estado,Math.abs(RF.estado().som.tempo()-__p.real())<.12]"))
    pg.evaluate("__p.seekTo(93)"); pg.wait_for_timeout(1500); pg.evaluate("__p.pauseVideo();__p.st(0)"); pg.wait_for_function("RF.estado().estado==='fim'",timeout=30000); print('fim:',pg.evaluate("[RF.estado().estado,RF.estado().P.fugiu]"))
    pg.evaluate("document.querySelector('#deNovo').click()"); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=20000); print('de novo sem toques:',pg.evaluate("document.querySelector('#yt').hidden"))
    pg.reload(timeout=120000); pg.wait_for_timeout(2500); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};document.querySelector('#irLivre').click()"); print('recarregou:',pg.evaluate("[RF.estado().musica.titulo,RF.estado().musica.bpm,RF.jogo.guardada.afinada]"))
    # título que o catálogo não conhece: quinze toques, e desistir no meio não deixa nada na estante
    pg.evaluate("window.__titulo='Ensaio de garagem 7'"); link(pg,'https://youtu.be/aaaaaaaaaaa'); pg.wait_for_function("RF.jogo.vd&&RF.jogo.vd.tocando&&__p.on&&!__p.mudo",timeout=30000); print('desistiu:',pg.evaluate("document.querySelector('#ytVoltar').click(),[RF.estado().estado,RF.jogo.estante.length]"))
    link(pg,'https://youtu.be/aaaaaaaaaaa'); pg.wait_for_function("RF.jogo.vd&&RF.jogo.vd.tocando&&__p.on&&!__p.mudo",timeout=30000); pg.wait_for_timeout(300); print('desconhecida:',pg.evaluate(VER)[3],'toques pedidos'); print('tocou',pg.evaluate(TOCAR,[60/117,INI,15]),'vezes'); pg.wait_for_function("RF.estado().estado==='menu'",timeout=20000); print('bpm achado:',pg.evaluate("RF.jogo.guardada.marca.bpm"),pg.inner_text('#aviso'))
    # toques tremidos: nunca são recusados nem pedidos de novo
    pg.evaluate("window.__titulo='Ensaio torto'"); link(pg,'https://youtu.be/bbbbbbbbbbb'); pg.wait_for_function("RF.jogo.vd&&RF.jogo.vd.tocando&&__p.on&&!__p.mudo",timeout=30000); print('tortos:',pg.evaluate("""()=>new Promise(ok=>{let k=0;const r=RF.sorteio(9),f=()=>{document.querySelector('#ytBater').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));k++;if(RF.estado().estado!=='video'||k>40)return ok([k,RF.estado().estado,RF.jogo.guardada.marca.bpm>40]);setTimeout(f,350+r()*400)};f()})"""))
    # ouvir a música do YouTube nas Configurações
    pg.wait_for_timeout(600); pg.evaluate("document.querySelector('#musica [aria-pressed=true]').click()"); pg.wait_for_timeout(1500); print('amostra:',pg.evaluate("[RF.jogo.amostra,__p.on,!__p.mudo,__p.real()>25]")); pg.click('#fechaBase'); pg.wait_for_timeout(400); print('saiu:',pg.evaluate("[RF.jogo.amostra,!!RF.jogo.som.noLaco]"))
    b.close()
