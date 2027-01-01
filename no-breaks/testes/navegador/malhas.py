# as sete regiões e a cena da prisão: nenhuma malha com número inválido, e o peso de cada cena
import os
from playwright.sync_api import sync_playwright
JS="""id=>{RF.cena(id,'fuga',40,{});if(id==='serradomar1')RF.prisao(id,6,40);const w=RF.estado().mundo;let ruim=[],n=0;w.grupo.traverse(m=>{const g=m.geometry;if(!g)return;n++;for(const k of ['position','normal']){const a=g.attributes[k]?.array;if(!a)continue;let q=0;for(let i=0;i<a.length;i++)if(a[i]!==a[i])q++;if(q)ruim.push(k+' '+q+' '+(m.name||g.type)+' '+a.length)}});
w.r.info.autoReset=false;w.r.info.reset();w.quadroEm(RF.jogo.P.t,1/60,RF.jogo.P);return {malhas:n,ruins:ruim,mil_triangulos:Math.round(w.r.info.render.triangles/1e3),desenhos:w.r.info.render.calls}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':640,'height':360}); pg.on('pageerror',lambda e:print('ERRO',e)); pg.add_init_script("window.requestAnimationFrame=f=>0;")
    pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='text/javascript'))
    pg.goto('file://'+os.getcwd()+'/publicar/index.html',wait_until='load',timeout=120000)
    ruins=0
    for r in ['litoral','serra','deserto','centro','neve','futuro','serradomar']:
        v=pg.evaluate(JS,r+'1'); ruins+=len(v['ruins']); print(f"{r:<11}",v)
    print('malhas ruins:',ruins); b.close()
