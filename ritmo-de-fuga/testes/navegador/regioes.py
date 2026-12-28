# quatro regiões numa folha: python3 testes/navegador/regioes.py saida t [fases] [jogo|fora]
import json,subprocess,sys
from PIL import Image
out,t=sys.argv[1],sys.argv[2]; fs=(sys.argv[3] if len(sys.argv)>3 else 'litoral2,serra2,deserto2,centro1').split(',')
js="(()=>{RF.cena('%s','fuga',%s);for(const i of ['hud','campo'])document.getElementById(i).style.opacity=0;const m=RF.estado().mundo;let tri=0,ch=0;m.cena.traverse(o=>{if(o.isMesh&&o.visible){ch++;tri+=o.geometry.attributes.position.count/3*(o.isInstancedMesh?o.count:1)}});return 'tri '+(tri/1e6).toFixed(2)+'M malhas '+ch+' luzes '+m.nL})()"
jobs=[[f'/tmp/r{i}',1280,720,js%(f,t)] for i,f in enumerate(fs)]
r=subprocess.run(['python3','testes/navegador/foto.py',json.dumps(jobs)],capture_output=True,text=True);print(r.stdout,r.stderr[-600:])
im=Image.new('RGB',(1840,518*((len(fs)+1)//2)))
for k in range(len(fs)): im.paste(Image.open(f'/tmp/r{k}.jpg').resize((920,518)),((k%2)*920,k//2*518))
im.save(out)
