# ao vivo: cada visita abre com som ligado em Giro Vermelho, mesmo depois de sair mudo; o sorteio segue nas outras; música escolhida continua; com o navegador bloqueando, entra no primeiro toque
import os
from playwright.sync_api import sync_playwright
E="(()=>{const e=RF.estado();return [document.querySelector('#fNome')?.innerText.split('\\n')[0],e.jogo?.sorteada??'',e.musica.titulo,e.G.mudo,!!e.som.tocando,e.som.ctx.state,+e.som.volume.gain.value.toFixed(2)]})()"
U='file://'+os.getcwd()+'/index.html'
def abrir(pg): pg.goto(U,wait_until='commit',timeout=120000); pg.wait_for_selector('#jogar',timeout=120000); pg.evaluate("RF.estado().mundo.quadroEm=()=>{};0"); pg.wait_for_timeout(3500)
with sync_playwright() as p:
    for nome,pol in (('livre','no-user-gesture-required'),('bloqueado','document-user-activation-required')):
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy='+pol]); c=b.new_context(viewport={'width':1000,'height':640}); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERRO',e))
        abrir(pg); print(nome,'abriu:',pg.evaluate(E)); pg.mouse.click(5,300); pg.wait_for_timeout(1500); print(nome,'tocou:',pg.evaluate(E))
        if nome=='livre':
            pg.evaluate("RF.estado().G.mudo||document.querySelector('.mudo').click()"); pg.wait_for_timeout(300); print('saiu mudo:',pg.evaluate("JSON.parse(localStorage.getItem('ritmo-de-fuga')).mudo")); abrir(pg); print('voltou:',pg.evaluate(E))
            pg.click('#irLivre'); pg.click('#prontas [data-m="p:baile"]'); pg.wait_for_timeout(1500); abrir(pg); print('escolhida continua:',pg.evaluate(E))
        b.close()
