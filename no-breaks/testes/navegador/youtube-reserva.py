# Rede ruim no YouTube: player de mentira que baixa aos poucos, com soluço e queda no meio da corrida
import http.server,threading,functools
from playwright.sync_api import sync_playwright
MOCK="""(()=>{class Player{constructor(el,o){this.o=o;const f=document.createElement('iframe');f.srcdoc='<body style="background:#234">';el.replaceWith(f);window.__p=this;this.t=0;this.lido=0;this.buf=0;this.quer=false;this.s=-1;this.rede=4;this.paradas=[];this.mudo=false;let a=performance.now();
setInterval(()=>{const g=performance.now(),d=(g-a)/1000;a=g;if(this.quer||this.t)this.buf=Math.min(95,this.t+45,this.buf+this.rede*d);
if(this.solu>g){if(this.s===1)this.st(3);return}
if(this.quer){const ha=this.buf-this.t;if(this.s!==1&&ha>(this.s===3?1:.2))this.st(1);else if(this.s===1){if(ha<=0.02){this.st(3)}else this.t+=d}else if(this.s!==3)this.st(3)}},10);
setInterval(()=>{this.lido=this.t},200);setTimeout(()=>o.events.onReady({target:this}),100)}
st(s){this.s=s;this.o.events.onStateChange({data:s})}playVideo(){this.quer=true}pauseVideo(){this.quer=false;if(this.s===1||this.s===3)this.st(2)}seekTo(t){if(t>this.buf||t<this.t-60)this.buf=t;this.t=t;this.lido=t}getCurrentTime(){return this.lido}getPlayerState(){return this.s}getDuration(){return 95}getVideoLoadedFraction(){return this.buf/95}getVideoData(){return{title:'x',author:'y'}}setVolume(){}mute(){this.mudo=true}unMute(){this.mudo=false}cueVideoById(){}}
window.YT={Player};setTimeout(()=>window.onYouTubeIframeAPIReady(),30)})()"""
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='publicar'); s=http.server.ThreadingHTTPServer(('127.0.0.1',8131),h)
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':1280,'height':720}); pg.on('pageerror',lambda e:print('ERRO',e))
    pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.route('https://www.youtube.com/**',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
    pg.goto('http://127.0.0.1:8131/index.html',timeout=120000); pg.wait_for_timeout(2500)
    # a cena não é o assunto: sem desenhar, o relógio roda liso
    pg.evaluate("RF.estado().mundo.quadroEm=()=>{};RF.estado().mundo.ancora=()=>({x:100,y:100})")
    pg.evaluate("""()=>{document.querySelector('#irLivre').click();document.querySelector('#ytNovo').click()}""")
    pg.route('https://api.deezer.com/**',lambda r:r.abort())
    pg.fill('#ytLink','https://youtu.be/dQw4w9WgXcQ'); pg.click('#ytAbrir'); pg.wait_for_function("RF.jogo.vd&&RF.jogo.vd.tocando&&__p.s===1&&!__p.mudo",timeout=60000)
    pg.evaluate("""()=>{__p.buf=__p.t;window.__log=[];window.__ini=performance.now();let antes='';setInterval(()=>{const s=RF.estado().som,e=document.querySelector('#espera'),x=e.hidden?'':(document.querySelector('#esperaT').textContent+' '+document.querySelector('#esperaN').textContent).trim();if(x!==antes){antes=x;__log.push([+((performance.now()-__ini)/1000).toFixed(1),x,+s.tempo().toFixed(2),+(__p.buf-__p.t).toFixed(1)])}},15)}""")
    pg.evaluate("""()=>new Promise(ok=>{let n=0,q=.5,alvo=Math.ceil(__p.t/q+1)*q;const k=setInterval(()=>{if(__p.t>=alvo){document.querySelector('#ytBater').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));alvo+=q;if(++n>=30||RF.estado().estado!=='video'){clearInterval(k);ok()}}},2)})""")
    pg.wait_for_function("RF.estado().estado==='menu'&&!document.querySelector('#fugir').disabled",timeout=30000); pg.evaluate("__log.length=0;document.querySelector('#fugir').click()"); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=20000)
    pg.wait_for_function("RF.estado().som.tempo()>1.5",timeout=60000)
    print('largada:',pg.evaluate("[__log,'reserva '+(__p.buf-__p.t).toFixed(0)+' s','mudo '+__p.mudo,document.querySelector('#espera').hidden]"))
    # soluço de 120 ms: o relógio não pode congelar nem a mensagem aparecer
    print('soluço:',pg.evaluate("""()=>new Promise(ok=>{const s=RF.estado().som,n=__log.length;let u=s.tempo(),uq=performance.now(),m=0;__p.solu=performance.now()+110;const f=performance.now()+1500,k=setInterval(()=>{const a=s.tempo(),g=performance.now();if(a>u+1e-4){m=Math.max(m,g-uq);uq=g;u=a}if(g>f){clearInterval(k);ok({maior_parada_ms:Math.round(m),mensagens:__log.length-n,desvio_ms:Math.round((s.tempo()-__p.t)*1000)})}},4)})"""))
    # a rede cai: uma parada só, com reserva e contagem, e volta em sincronia
    pg.evaluate("__log.length=0;__p.buf=__p.t+.5;__p.rede=0;setTimeout(()=>__p.rede=5,2500)")
    pg.wait_for_function("__log.some(l=>/Voltando/.test(l[1]))",timeout=30000); pg.screenshot(path='/tmp/reserva.jpg',type='jpeg'); pg.wait_for_timeout(5000)
    print('queda:',pg.evaluate("[__log.map(l=>l[1]),'reserva na volta '+__log.find(l=>/3/.test(l[1]))[3],'parado em '+(new Set(__log.filter(l=>l[1]).map(l=>l[2]))).size+' ponto','desvio_ms '+Math.round((RF.estado().som.tempo()-__p.t)*1000)]"))
    # pausar durante a espera e voltar
    pg.evaluate("__p.buf=__p.t+.3;__p.rede=0"); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('#pausar').click()"); pg.wait_for_timeout(300); pg.evaluate("__p.rede=6"); pg.wait_for_timeout(4000); a=pg.evaluate("[RF.estado().som.tempo(),__p.s]"); pg.wait_for_timeout(500); print('pausa segura:',a==pg.evaluate("[RF.estado().som.tempo(),__p.s]")); pg.evaluate("document.querySelector('#voltar').click()"); pg.wait_for_timeout(5000); print('voltou:',pg.evaluate("v=>[RF.estado().estado,RF.estado().som.tempo()>v+1,document.querySelector('#espera').hidden]",a[0]))
    # recomeçar no meio: a música volta ao começo, com nova contagem
    pg.keyboard.press('r'); pg.wait_for_timeout(9500); print('recomeço:',pg.evaluate("[RF.estado().estado,RF.estado().som.tempo()<6,RF.estado().som.tempo()>0,Math.abs(RF.estado().som.tempo()-__p.t)<.12]"))
    # fim da corrida: o vídeo já fica pronto para a próxima, que começa sem carregar nada
    pg.evaluate("__p.rede=15;__p.buf=95;__p.t=94.6;__p.lido=94.6"); pg.wait_for_timeout(300); pg.evaluate("__p.quer=false;__p.st(0)"); pg.wait_for_function("RF.estado().estado==='fim'",timeout=20000); pg.wait_for_timeout(3000)
    pg.evaluate("__log.length=0;window.__ini=performance.now();document.querySelector('#deNovo').click()"); pg.wait_for_function("RF.estado().som.tempo()>.1",timeout=30000); print('de novo com a música pronta:',pg.evaluate("[performance.now()-__ini<2600,__log.length,'reserva '+(__p.buf-__p.t).toFixed(0)+' s','mudo '+__p.mudo]"))
    b.close()
