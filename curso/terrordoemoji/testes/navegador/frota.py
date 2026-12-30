# folha de contato da frota: python3 frota.py saida "ids" "angulos"
import json,subprocess,sys
from PIL import Image
out,ids,angs=sys.argv[1],list(map(int,sys.argv[2].split(','))),list(map(float,sys.argv[3].split(',')))
jobs=[[f'/tmp/k{i}_{j}',820,900,f"RF.vitrine('litoral2',4,{i});document.getElementById('garagem').style.opacity=0;const e=RF.estado();e.mundo.quadroEm({a/.35},.001,e.P,{{garagem:true}})"] for i in ids for j,a in enumerate(angs)]
print(subprocess.run(['python3','testes/navegador/foto.py',json.dumps(jobs)],capture_output=True,text=True).stdout.replace(' None',''))
W=620;H=360;im=Image.new('RGB',(W*3,H*((len(jobs)+2)//3)))
for k,j in enumerate(jobs): im.paste(Image.open(j[0]+'.jpg').crop((0,40,820,516)).resize((W,H)),((k%3)*W,k//3*H))
im.save(out)
