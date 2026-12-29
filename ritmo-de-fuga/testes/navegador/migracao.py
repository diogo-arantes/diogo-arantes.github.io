import os
from playwright.sync_api import sync_playwright
import tempfile,base64
wav=base64.b64encode(open('/tmp/Samba lento.wav','rb').read()).decode()
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],viewport={'width':700,'height':500})
    pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript')); pg.route('**/vazio.html',lambda r:r.fulfill(body='x',content_type='text/html'))
    pg.goto('file://'+os.getcwd()+'/package.json',timeout=120000)
    pg.evaluate("""async w=>{localStorage.setItem('ritmo-de-fuga',JSON.stringify({altaPadrao:true,qualidade:'alta',musica:'sua',fase:'litoral1',fichas:40,carro:'carcara',carros:['brisa','faisca','carcara'],estrelas:{litoral1:7},recordes:{},aprendeu:{}}));const b=Uint8Array.from(atob(w),x=>x.charCodeAt(0));await new Promise(ok=>{const a=indexedDB.open('ritmo-de-fuga',1);a.onupgradeneeded=()=>a.result.createObjectStore('musica');a.onsuccess=()=>{const q=[];for(let t=.5;t<58;t+=60/118)q.push(t);const r=a.result.transaction('musica','readwrite').objectStore('musica').put({arquivo:new Blob([b]),titulo:'Antiga',batidas:q},'ultima');r.onsuccess=()=>{a.result.close();ok()}}})}""",wav)
    pg.goto('file://'+os.getcwd()+'/publicar/index.html',timeout=120000); pg.wait_for_function("RF.estado().sua",timeout=60000)
    print(pg.evaluate("[RF.estado().G.musica,RF.estado().G.fichas,RF.estado().G.carro,RF.estado().G.carros,document.querySelector('#estante').textContent,RF.estado().G.estrelas.litoral1]")); c.close()
