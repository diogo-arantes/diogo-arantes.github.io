# folha de telas do menu/garagem/jogo em vários aparelhos: python3 telas.py saida cena w,h w,h...
import json,subprocess,sys
from PIL import Image
out,cena=sys.argv[1:3]; ts=[tuple(map(int,s.split(','))) for s in sys.argv[3:]]
est="document.getElementById('estante').innerHTML='<button aria-pressed=true>♪ Samba lento</button><button>♪ Outra faixa</button><button>▶ Noite no viaduto</button>';"
C={'menu':"RF.vitrine('litoral1',8);"+est,'fundo':"RF.vitrine('serra2',8);"+est+"document.getElementById('menu').scrollTop=9999;",'garagem':"RF.vitrine('litoral1',8,2);",'jogo':"RF.cena('litoral1','fuga',16);",'novo':"RF.vitrine('centro2',8);"}
js=C[cena]+"(()=>{const f=[];for(const e of document.querySelectorAll('#menu:not([hidden]) button,#garagem:not([hidden]) button')){if(e.closest('[hidden]'))continue;const r=e.getBoundingClientRect(),p=document.getElementById(e.closest('#menu')?'menu':'garagem');if(r.left<-1||r.right>innerWidth+6)f.push(e.id||e.textContent);}return 'fora dos lados: '+f.join(',')+' | altura '+(document.querySelector('#menu:not([hidden]),#garagem:not([hidden])')?.scrollHeight)+' de '+innerHeight})()"
r=subprocess.run(['python3','testes/navegador/foto.py',json.dumps([[f'/tmp/t{i}',w,h,js] for i,(w,h) in enumerate(ts)])],capture_output=True,text=True);print(r.stdout,r.stderr[-400:])
ims=[Image.open(f'/tmp/t{i}.jpg') for i in range(len(ts))]; H=max(i.height for i in ims); im=Image.new('RGB',(sum(i.width+10 for i in ims),H),'#555'); x=0
for i in ims: im.paste(i,(x,0)); x+=i.width+10
im.save(out)
