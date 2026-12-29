# detecção sozinha com som de verdade: o player de mentira toca uma música do jogo, e o jogo a ouve pela aba (precisa de tela: xvfb-run)
import os,sys,json,http.server,threading,functools,subprocess
from playwright.sync_api import sync_playwright
ID=sys.argv[1] if len(sys.argv)>1 else 'retrovisor'
MOCK="""(()=>{class Player{constructor(el,o){this.o=o;const f=document.createElement('iframe');f.allow='autoplay';f.src='/player.html';f.style.cssText='width:100%;height:100%;border:0';el.replaceWith(f);this.s=-1;this.lido=0;window.__p=this;f.onload=()=>{this.a=f.contentDocument.querySelector('audio');for(const [n,s] of [['playing',1],['pause',2],['waiting',3],['ended',0]])this.a.addEventListener(n,()=>this.st(s));setInterval(()=>{this.lido=this.a.currentTime},250);o.events.onReady({target:this})}}
real(){return this.a.currentTime}st(s){this.s=s;this.o.events.onStateChange({data:s})}playVideo(){this.a.play()}pauseVideo(){this.a.pause()}seekTo(t){this.a.currentTime=t}getCurrentTime(){return this.lido}getDuration(){return this.a.duration||0}getVideoData(){return{title:'Música do Vídeo'}}setVolume(v){if(this.a)this.a.volume=v/100}cueVideoById(){this.a.pause();this.a.currentTime=0}}
window.YT={Player};setTimeout(()=>window.onYouTubeIframeAPIReady(),30)})()"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path=='/player.html':
            c=b'<!DOCTYPE html><body style="margin:0;background:#234"><audio src="/som.wav" preload="auto"></audio>'; self.send_response(200); self.send_header('Content-Type','text/html'); self.send_header('Content-Length',str(len(c))); self.end_headers(); self.wfile.write(c)
        elif self.path=='/som.wav':
            d=open('/tmp/som.wav','rb').read(); r=self.headers.get('Range'); i=int(r.split('=')[1].split('-')[0]) if r else 0; self.send_response(206 if r else 200); self.send_header('Content-Type','audio/wav'); self.send_header('Accept-Ranges','bytes'); self.send_header('Content-Length',str(len(d)-i))
            if r: self.send_header('Content-Range',f'bytes {i}-{len(d)-1}/{len(d)}')
            self.end_headers()
            try: self.wfile.write(d[i:])
            except OSError: pass
        else: super().do_GET()
subprocess.run(['ffmpeg','-v','error','-y','-i',f'musicas/{ID}.mp3','/tmp/som.wav'],check=True)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),functools.partial(H,directory='.')); threading.Thread(target=srv.serve_forever,daemon=True).start()
g=json.load(open(f'musicas/{ID}.json'))
# onde a primeira batida cai de verdade no arquivo
t0=float(subprocess.run(['node','-e',"import('./testes/rf.js').then(({RF})=>{const c=require('child_process').spawnSync('ffmpeg',['-v','error','-i','/tmp/som.wav','-ac','1','-ar','24000','-f','f32le','-'],{maxBuffer:1<<28}).stdout,x=new Float32Array(c.buffer.slice(c.byteOffset,c.byteOffset+(c.length&~3))),g=JSON.parse(require('fs').readFileSync('musicas/"+ID+".json'));console.log(g.ini+RF.atrasoDoArquivo({sampleRate:24000,length:x.length,getChannelData:()=>x},g.primeiro))})"],capture_output=True,text=True).stdout)
def rodar(modo):
    with sync_playwright() as p:
        fl=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--auto-accept-this-tab-capture','--no-first-run']
        b=p.chromium.launch(headless=False,channel='chromium',ignore_default_args=['--mute-audio'],args=fl); c=b.new_context(viewport={'width':900,'height':640}); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.on('console',lambda m:print('C',m.text[:200]) if m.type=='error' else None)
        pg.route('https://www.youtube.com/**',lambda r:r.fulfill(body=MOCK,content_type='text/javascript'))
        pg.add_init_script("window.__faixas=[];for(const n of ['getDisplayMedia','getUserMedia']){const v=navigator.mediaDevices[n].bind(navigator.mediaDevices);navigator.mediaDevices[n]=async o=>{const s=await v(o);__faixas.push(...s.getTracks());return s}}")
        # microfone: aparelho de toque, que não deixa ouvir a aba; o "microfone" recebe o som do próprio player
        if modo=='microfone': pg.add_init_script("window.matchMedia=(m=>q=>/coarse/.test(q)?{matches:true,addEventListener(){}}:m(q))(window.matchMedia.bind(window));navigator.mediaDevices.getUserMedia=async()=>{const c=new AudioContext(),d=c.createMediaStreamDestination(),g=c.createGain();g.gain.value=.05;const liga=()=>window.__p&&__p.a?c.createMediaStreamSource(__p.a.captureStream()).connect(g).connect(d):setTimeout(liga,50);liga();__faixas.push(...d.stream.getTracks());return d.stream}")
        if modo=='negado': pg.add_init_script("navigator.mediaDevices.getDisplayMedia=()=>Promise.reject(new DOMException('não','NotAllowedError'))")
        pg.goto('http://127.0.0.1:8124/index.html',timeout=120000); pg.wait_for_selector('#jogar'); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};document.querySelector('#irLivre').click()"); pg.wait_for_timeout(1500)
        pg.click('#ytNovo'); print('convite:',pg.inner_text('#ytAviso')); pg.fill('#ytLink','https://youtu.be/dQw4w9WgXcQ'); pg.click('#ytAbrir')
        if modo=='negado':
            pg.wait_for_selector('#ytPasso',state='visible'); print('negado:',pg.inner_text('#ytAviso')); print('botões:',pg.evaluate("[...document.querySelectorAll('#yt button')].filter(e=>e.offsetParent).map(e=>e.textContent.trim())")); b.close(); return
        ini=__import__('time').time()
        for _ in range(150):
            pg.wait_for_timeout(1000); e=pg.evaluate("[RF.estado().estado,document.querySelector('#ytFalta').textContent,document.querySelector('#ytAviso').textContent]")
            if _%4==1: print('  ',e[1],pg.evaluate("[getComputedStyle(document.querySelector('#video')).opacity,(window.__faixas||[]).filter(t=>t.kind==='audio').map(t=>t.getSettings().suppressLocalAudioPlayback)]"))
            if _==6: pg.screenshot(path=f'/tmp/escuta-{modo}.jpg',type='jpeg',quality=85)
            if e[0]!='video' or pg.is_visible('#ytPasso'): break
        print('segundos ao todo:',round(__import__('time').time()-ini)); print('fim da detecção:',e,'|',pg.inner_text('#aviso'))
        print('batida:',pg.evaluate("""([t0,bpm])=>{const m=RF.jogo.guardada?.marca;if(!m)return null;const q=Math.min(60/bpm,m.batida),e=t=>{const b=m.inicio+m.batida*Math.round((t-m.inicio)/m.batida),k=(b-t0)/q;return Math.round((k-Math.round(k))*q*1000)};return {bpm:m.bpm,de:bpm,erro_ms_comeco:e(3),erro_ms_fim:e(80),padrao:!!m.padrao,som_solto:(window.__faixas||[]).every(t=>t.readyState==='ended')&&window.__faixas.length>0}}""",[t0,g['bpm']]))
        pg.wait_for_timeout(600); pg.wait_for_function("!document.querySelector('#fugir').disabled"); pg.click('#fugir'); pg.wait_for_function("RF.estado().som.tempo()>3",timeout=30000); pg.wait_for_timeout(300)
        v="(()=>{const e=document.querySelector('#video'),s=getComputedStyle(e),r=document.querySelector('#verVideo').getBoundingClientRect();return {opaco:s.opacity,texto:document.querySelector('#verVideo span').textContent,visto:document.body.className,botao:[r.x,r.y,r.width,r.height].map(Math.round),andando:!__p.a.paused,media:document.querySelector('#media').textContent}})()"
        print('na corrida:',pg.evaluate(v)); pg.click('#verVideo'); pg.wait_for_timeout(400); print('ocultou:',pg.evaluate(v)); pg.evaluate("__p.a.pause()"); pg.wait_for_function("getComputedStyle(document.querySelector('#video')).opacity>.9",timeout=6000); print('parado, reaparece:',pg.evaluate("getComputedStyle(document.querySelector('#video')).opacity")); pg.evaluate("__p.a.play()"); pg.wait_for_timeout(600); pg.keyboard.press('v'); pg.wait_for_timeout(200); print('tecla V:',pg.evaluate(v)['texto'])
        b.close()
rodar('aba'); rodar('microfone'); rodar('negado')
