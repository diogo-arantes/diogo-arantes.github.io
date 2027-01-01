# a música da pessoa: continua escolhida, entra na Fuga Perfeita, não vai no desafio
import os
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); pg=b.new_context(viewport={'width':1100,'height':700}).new_page(); pg.on('pageerror',lambda e:print('ERRO',e)); pg.goto('file://'+os.getcwd()+'/index.html',timeout=120000); pg.wait_for_selector('#jogar'); pg.evaluate("RF.estado().mundo.quadroEm=()=>{}")
    pg.set_input_files('#arquivo','/tmp/Samba lento.wav'); pg.wait_for_function("RF.estado().sua",timeout=60000); pg.wait_for_timeout(500); print('tela inicial:',pg.evaluate('RF.estado().musica.titulo'))
    pg.click('#jogar'); pg.wait_for_function("RF.estado().estado==='jogando'",timeout=30000); print('corrida:',pg.evaluate("[RF.jogo.corrida.musica.titulo,+RF.jogo.corrida.musica.duracao.toFixed(1),RF.jogo.corrida.chave,RF.jogo.pista.eventos.length]"))
    pg.evaluate("(()=>{const K={esq:'ArrowLeft',dir:'ArrowRight',pulo:'ArrowUp',baixo:'ArrowDown'},T=(n,a)=>K[a]&&dispatchEvent(new KeyboardEvent(n,{code:K[a]})),R0=RF.estado().P,bt=RF.pilotar({pista:R0.pista,nitro:0,voos:0,apertar:a=>T('keydown',a),soltar:a=>T('keyup',a)});setInterval(()=>{const e=RF.estado();if(!e.P.acabou&&e.estado==='jogando')bt(e.som.tempo())},8)})()")
    pg.wait_for_function("document.querySelector('#fim').hidden===false",timeout=150000); pg.wait_for_timeout(1500); print('fim:',pg.inner_text('#fimTit')); pg.click('#desafiarB'); print('desafio:',pg.inner_text('#dAviso'),'|',pg.input_value('#dTexto').split('\n')[0]); b.close()
