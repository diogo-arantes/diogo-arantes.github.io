# sincronia com aparelhos atrasados: a mão acerta o som, e o som chega 0, 90 ou 180 ms depois; o ajuste automático precisa alcançar
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    for atraso in (0,90,180):
        pg=b.new_context(viewport={'width':500,'height':400}).new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.goto('file://'+os.getcwd()+'/index.html',timeout=120000); pg.wait_for_selector('#jogar'); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};RF.estado().G.filmar=false;RF.estado().G.modoFuga='fuga'"); pg.click('#jogar'); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=30000)
        pg.evaluate("""d=>{const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown'},e=RF.estado(),r=RF.sorteio(5);let i=0;window.meio=0;const des=()=>(r()-.5)*.04;let x=des();setInterval(()=>{const s=RF.estado().som,ev=RF.estado().pista.eventos[i];if(!ev||RF.estado().P.acabou)return;const puro=s.tempo()+s.ajuste;/* relógio sem o ajuste */if(puro>=ev.t+d/1000+x){dispatchEvent(new KeyboardEvent('keydown',{code:K[ev.acao]}));const q=ev.segura*1000+60;setTimeout(()=>dispatchEvent(new KeyboardEvent('keyup',{code:K[ev.acao]})),q);i++;x=des();if(ev.t<30)window.meio=RF.estado().P.precisao}},3)}""",atraso)
        pg.wait_for_function("RF.estado().P.t>66||RF.estado().P.acabou",timeout=120000)
        print(f'atraso {atraso:3d} ms ->',pg.evaluate("(()=>{const P=RF.estado().P,j=P.juizos.filter(Boolean),f=j.slice(j.length>>1),c={};for(const x of f)c[x]=(c[x]||0)+1;return {ajuste_ms:Math.round(RF.estado().G.ajuste),aos_30s:Math.round(meio*100)+'%',fim:Math.round(P.precisao*100)+'%',segunda_metade:c,pego:P.acabou&&!P.fugiu}})()")); pg.close()
    b.close()
