# folha de cenas: python3 cenas.py saida largura,altura cena [cena...]   cenas: inicio investida auge salto fim pego jogo
import json,subprocess,sys
from PIL import Image
out,(w,h),cs=sys.argv[1],map(int,sys.argv[2].split(',')),sys.argv[3:]
F="RF.fuga({musica:'%s',modo:'%s'},%s,{%s})"
FIM="(async()=>{const G=RF.estado().G;G.filmar=false;%s;await new Promise(k=>setTimeout(k,3400));return document.querySelector('#fim > div').offsetHeight+' de '+innerHeight})()"
C={'inicio':F%('retrovisor','passeio',9.6,'novo:true'),
 'investida':"(async()=>{const c=await RF.fuga({musica:'retrovisor',modo:'fuga'},1,{});const i=RF.jogo.pista.investidas;const v=i.find(x=>x.t>30)||i[0];await RF.fuga({musica:'retrovisor',modo:'fuga'},v.t-.12,{falha:.02,dist:34,preparo:4});return JSON.stringify(v)})()",
 'auge':F%('ultima','fuga',50,''),'salto':"(async()=>{await RF.fuga({musica:'baile',modo:'passeio'},1,{});const q=RF.jogo.pista.quedas.at(-1);await RF.fuga({musica:'baile',modo:'passeio'},q+.36,{});return 'cine '+RF.estado().mundo.cine.toFixed(2)})()",
 'fim':FIM%"await RF.fuga({musica:'giro',modo:'fuga'},99,{erro:.07,falha:.05,dt:1/60})",'pego':FIM%"await RF.fuga({musica:'giro',modo:'implacavel'},99,{erro:.13,falha:.5})",
 'jogo':"RF.cena('litoral1','fuga',16,{})"}
jobs=[[f'/tmp/s{i}',w,h,C[c]] for i,c in enumerate(cs)]
r=subprocess.run(['python3','testes/navegador/foto.py',json.dumps(jobs)],capture_output=True,text=True);print(r.stdout,r.stderr[-900:])
v=[Image.open(j[0]+'.jpg') for j in jobs]; n=2 if w>h else 4; k=960/w if w>h else 460/w
W2,H2=int(w*k),int(h*k); im=Image.new('RGB',(n*(W2+6),(len(v)+n-1)//n*(H2+6)),'#555')
for i,a in enumerate(v): im.paste(a.resize((W2,H2)),(i%n*(W2+6),i//n*(H2+6)))
im.save(out)
