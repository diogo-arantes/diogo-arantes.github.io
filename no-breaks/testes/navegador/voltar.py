# botão voltar do telefone: na corrida pausa, nas outras telas fecha a que está aberta, na primeira sai do jogo
import http.server,threading,functools,os
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path.startswith('/antes'): self.send_response(200); self.send_header('Content-Type','text/html'); self.end_headers(); self.wfile.write(b'<title>antes</title>')
        else: super().do_GET()
s=http.server.ThreadingHTTPServer(('127.0.0.1',8140),functools.partial(H,directory='.')); threading.Thread(target=s.serve_forever,daemon=True).start()
E="RF.estado().estado"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERRO',e))
    pg.goto('http://127.0.0.1:8140/antes.html'); pg.goto('http://127.0.0.1:8140/index.html',timeout=120000); pg.wait_for_selector('#jogar'); pg.evaluate("RF.estado().mundo.quadroEm=()=>{}")
    volta=lambda ms=250:(pg.evaluate("history.back()"),pg.wait_for_timeout(ms))
    casa="document.querySelector('#casa').hidden?'escolhas':'casa'"
    pg.click('#jogar'); pg.wait_for_function(E+"==='jogando'&&RF.estado().P.t>1",timeout=40000)
    volta(); print('corrida:',pg.evaluate(E)); volta(100); print('pausa cedo:',pg.evaluate(E)); pg.wait_for_timeout(900); volta(); print('pausa:',pg.evaluate(E),pg.evaluate(casa))
    pg.click('#jogar'); pg.wait_for_function(E+"==='jogando'&&RF.estado().P.t>0",timeout=40000); volta(); pg.click('#voltar'); pg.wait_for_timeout(100); volta(); print('voltando:',pg.evaluate(E)); pg.wait_for_timeout(900); volta()
    pg.click('#mudar'); pg.wait_for_timeout(100); volta(); print('configurações:',pg.evaluate(casa))
    pg.click('#ajustar'); pg.wait_for_timeout(100); volta(); print('ajustes:',pg.evaluate("document.querySelector('#painel').open"),pg.evaluate(E))
    pg.click('#abrirG'); pg.wait_for_timeout(200); assert pg.evaluate(E)=='garagem'; volta(); print('garagem:',pg.evaluate(E))
    pg.click('#mudar'); pg.click('#ytNovo'); pg.wait_for_timeout(200); assert pg.evaluate(E)=='video'; volta(); print('youtube:',pg.evaluate(E))
    pg.evaluate("RF.cena('litoral1','passeio',9999,{})"); pg.wait_for_function(E+"==='fim'",timeout=30000); pg.mouse.click(5,5); volta(); print('fim:',pg.evaluate(E))
    passos=[]
    while pg.evaluate("document.title")!='antes' and len(passos)<4: passos.append(pg.evaluate(casa)); volta(900)
    print('saída:',passos,pg.evaluate("location.pathname")); b.close()
