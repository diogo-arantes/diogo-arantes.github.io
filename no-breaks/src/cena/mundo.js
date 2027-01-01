/*
 * MUNDO — desenha a fuga em 3D (three.js r128): céu, terreno, tráfego, polícia, luz e acabamento de imagem.
 * Garante: só projeta o estado recebido; todo objeto na posição S = V·t chega à mira na nota certa, em qualquer velocidade visual.
 * Nunca: decide colisão, pontos ou tempo.
 * Eixos: jogador em z = 0, frente é -z. Curvas (`dobra`) e morros (`terra`) são aplicados no vertex shader, não na posição dos objetos.
 * Cor: tudo é linear e em HDR até o passo final, que aplica brilho, raios de sol, tom ACES e converte para sRGB.
 */
import { LARGADA, proxima } from './velocidade.js';
import * as M from './modelos/index.js';
import { CORES_ACAO, DIA, MOMENTOS, MORROS, NOMES_COR, REGIOES, URBANAS } from './regioes.js';
import { montarFuturo } from './regiao-futuro.js';
import { montarNeve } from './regiao-neve.js';
import { montarMata } from './regiao-mata.js';
import { D0, DP, FRENTE, G_FRAG, G_VERT, LUZES, LUZES_AMB, NB, passe } from './shaders.js';
import { Final } from './final.js';
import { Policia } from './policia.js';
import { Prisao } from './prisao.js';
import { pesoDoCinema, posicionar } from './camera.js';
import { ITENS } from '../jogo/catalogo.js';
import { PASSO, T0, V, xFaixa } from '../jogo/pista.js';
import { chuvaEm, luzEm, molhadoEm, podeChover } from './tempo.js';
import { sorteio } from '../nucleo/sorteio.js';

const T = /** @type {any} */ (globalThis).THREE,
  cor = M.cor;

/** Postes de luz: metros entre eles, em lados alternados, e distância da lâmpada ao eixo. */
const POSTES = { centro: [17, 7], serra: [44, 6.6], futuro: [21, 7.2], serradomar: [60, 6.6] };
/** Cor da luz dos postes; as outras regiões usam a de sódio. */ const LUZ_POSTE = { futuro: [0.42, 0.85, 1] };
export const Mundo = class {
  /** @param {HTMLCanvasElement} tela @param {HTMLElement} espelho elemento que marca a posição do retrovisor */
  constructor(tela, espelho) {
    this.tela = tela;
    this.espelho = espelho;
    this.calmo = false;
    this.verEspelho = false;
    /** px cobertos pela interface no menu: embaixo e à direita */ this.recuo = this.recuoLado = 0;
    const r = (this.r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false }));
    r.autoClear = false;
    this.hdr = !!r.extensions.get('EXT_color_buffer_float') || !!r.extensions.get('EXT_color_buffer_half_float');
    this.nivel = 2;
    this.tx = M.texturas();
    this.cena = new T.Scene();
    this.cam = new T.PerspectiveCamera(62, 1, 0.25, 1400);
    this.camE = new T.PerspectiveCamera(24, 3.6, 0.5, 500);
    const v = x => ({ value: x }),
      c = () => v(new T.Color()),
      v3 = () => v(new T.Vector3(0, 0, -1));
    this.U = {
      uDobra: v(Array.from({ length: NB }, () => new T.Vector2())),
      uS: v(0),
      uK: v(1),
      uTerra: v(0),
      uMar: v(0),
      uSolV: v3(),
      uSolM: v3(),
      uSolCor: c(),
      uNevoa: c(),
      uNevoaSol: c(),
      uAmb: c(),
      uAmbChao: c(),
      uEncosta: v(0),
      uDens: v(0.004),
      uPulso: v(0),
      uNoite: v(0),
      uChuva: v(0),
      uFarol: v(0),
      uCarroX: v(0),
      uLamp: v(0),
      uPoste: v(new T.Vector2()),
      uPosteC: v(new T.Vector3(1, 0.68, 0.36)),
      uFloco: v(0),
      uTempo: v(0),
      uBanda: v(new Float32Array(8)),
      uRuido: v(this.tx.ruido),
      uCeu: v(null),
      uSomb: v(null),
      uSombM: v(new T.Matrix4()),
      uSombOn: v(0),
      uSombPx: v(new T.Vector2()),
      uTun: v(new T.Vector2()),
      uBS: v(24),
      uFebre: v(0),
      uFebA: c(),
      uFebB: c(),
      uBat: v(0)
    };
    this.bandas = this.U.uBanda.value;
    this.solL = new T.DirectionalLight('#fff', 1);
    this.costas = new T.DirectionalLight('#fff', 0.5);
    this.costas.position.set(0.4, 0.7, 1);
    this.hemi = new T.HemisphereLight('#fff', '#888', 0.4);
    this.cena.add(this.solL, this.costas, this.hemi);
    this.mSolido = this.#solido();
    this.mSombra = this.#dobrar(
      new T.MeshBasicMaterial({ map: this.tx.sombra, color: '#000', transparent: true, opacity: 0.62, depthWrite: false })
    );
    this.grupo = new T.Group();
    this.cena.add(this.grupo);
    this.#ceu();
    this.#chao();
    this.#sombras();
    this.#pos();
    this.#luzinhas();
    this.#chuva();
    /** velocidade visual da estrada; 1 = 124 km/h */ this.k = 1;
    /** velocidade que a pessoa escolheu em Ajustes, ver velocidade.js */ this.pressa = 1;
    this.x = 0;
    this.vx = 0;
    this.embalo = 0;
    this.tremor = 0;
    this.rumo = 0;
    /** curvatura da estrada sob o carro, sem tremor */ this.dobraCurva = 0;
    /** para onde a estrada vai logo adiante: lado e altura, por metro */ this.adiante = [0, 0];
    this.quadro = 0;
    this.giro = 0;
    this.o = new T.Object3D();
    this.queda = 0;
    this.febre = 0;
    this.tensao = 0;
    this.onda = 9;
    this.soco = 0;
    /** pancada de chuva desta corrida, posta por quem começa a corrida @type {import('./tempo.js').Chuva|null} */ this.chuva = null;
    /** momento de cinema pedido e o quanto ele vale agora */ this.momentoAtual = null;
    this.cine = 0;
    this.pupila = 1; /* adaptação do olho ao túnel */
    this.pintura = Object.fromEntries(
      ['#8f2f22', '#2d4f6b', '#d8d2c4', '#3a3d42', '#c08a2e', '#4c6152'].map(k => [k, this.#solido({ tinta: k })])
    );
    this.G = {
      hatch: M.carro('hatch'),
      seda: M.carro('seda'),
      van: M.van(),
      caminhao: M.caminhao(),
      onibus: M.onibus(),
      moto: M.moto(),
      obra: M.obra(),
      espinhos: M.espinhos(),
      barreira: M.barreira(),
      carreta: M.carreta(),
      policia: M.carro('seda', { policia: true }),
      azul: M.giroflex(-1),
      vermelho: M.giroflex(1),
      seta: M.seta(),
      fita: M.fita(),
      estrela: M.estrela(),
      asaE: M.asa(-1),
      asaD: M.asa(1),
      ...Object.fromEntries(Object.keys(ITENS).map(k => ['i_' + k, M.item(k)])),
      heli: M.helicoptero(),
      gaviao: M.gaviao(),
      arraia: M.arraia(),
      rotor: M.rotor(),
      helice: M.helice(),
      portico: M.portico()
    };
    this.fixas = new Set(Object.values(this.G));
    this.forma = null;
    this.visual = { texto: 'FUG 4D98', tinta: '#1c2a52', fundo: '#efece2', rastro: '' };
    this.corR = new T.Color();
    this.medir();
  }

  // ---------- materiais ----------
  /** Acrescenta dobra, terreno, névoa e (opcional) posição por S a um material do three. */
  #dobrar(
    m,
    { porS = false, mat = false, janelas = false, tinta = null, plano = false, brilho = false, danca = false, fora = false } = {}
  ) {
    m.rf = { porS, plano, mat };
    const uT = { value: cor(tinta || '#ffffff') };
    m.tinta = uT.value;
    m.defines = {
      ...(m.defines || {}),
      ...(porS ? { RF_S: 1 } : {}),
      ...(mat ? { RF_MAT: 1 } : {}),
      ...(janelas ? { RF_JANELA: 1 } : {}),
      ...(plano ? { RF_PLANO: 1 } : {}),
      ...(brilho ? { RF_BRILHO: 1 } : {}),
      ...(danca ? { RF_DANCA: 1 } : {}),
      ...(fora ? { RF_FORA: 1 } : {}) // o morro por onde o túnel passa: a luz de dentro não chega nele
    };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.U, { uTinta: uT });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\n${G_VERT}\nvarying vec3 vMv,vL,vMundo;varying float vSx,vXp;flat varying float vSem;\n#ifdef RF_MAT\nattribute vec4 mat;varying vec4 vMat;\n#endif\n#ifdef RF_DANCA\nuniform float uBat;\n#endif`
        )
        .replace(
          '#include <project_vertex>',
          `
          #ifdef RF_DANCA
            {float sD=fract(instanceMatrix[3].z*.37),gD=3.14159*uBat;transformed.y+=pow(abs(sin(gD)),.7)*.13*(.35+sD);transformed.x+=sin(gD+step(.5,sD)*3.14159)*.07*transformed.y;}
          #endif
          vec4 w=vec4(transformed,1.);vL=w.xyz;vSem=0.;
          #ifdef RF_MAT
            vMat=mat;
          #endif
          #ifdef USE_INSTANCING
            float oS=instanceMatrix[3].z,oX=instanceMatrix[3].x;vSem=fract(oS*.137+oX*.31);
            vL*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            w=instanceMatrix*w;
            #ifdef RF_S
              #ifndef RF_PLANO
              w.y+=terra(oX,oS);
              #endif
              w.z=(w.z-oS)-((oS-uS)*uK+${FRENTE.toFixed(1)});
            #endif
          #endif
          w=modelMatrix*w;vXp=w.x;vSx=(-w.z-${FRENTE.toFixed(1)})/uK+uS;w.xy+=dobra(-w.z);vMundo=w.xyz;vec4 mvPosition=viewMatrix*w;vMv=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;`
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\n${G_FRAG}\nuniform float uS;varying vec3 vMv,vL,vMundo;varying float vSx,vXp;flat varying float vSem;uniform vec3 uTinta;\n#ifdef RF_MAT\nvarying vec4 vMat;\n#endif`
        )
        .replace(
          '#include <fog_fragment>',
          '#ifdef RF_FORA\ngl_FragColor.rgb=nevoar(gl_FragColor.rgb,vMv);\n#else\ngl_FragColor.rgb=nevoarT(gl_FragColor.rgb,vMv,tunel(vSx)*step(abs(vXp),9.));\n#endif'
        );
      if (mat)
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <color_fragment>',
            'diffuseColor.rgb*=vColor*mix(vec3(1.),uTinta,step(.75,vMat.w));\n#ifdef RF_S\nif(vMat.w>.55&&vMat.w<.7){float hC=vSem*7.;diffuseColor.rgb*=hC<1.?vec3(.62,.13,.07):hC<2.?vec3(.78,.45,.09):hC<3.?vec3(.08,.3,.38):hC<4.?vec3(.66,.26,.28):hC<5.?vec3(.2,.38,.2):hC<6.?vec3(.74,.66,.5):vec3(.16,.2,.42);}\ndiffuseColor.rgb*=.72+.56*mix(texture2D(uRuido,vL.xz*.13+vL.y*.09).r,texture2D(uRuido,vL.xy*.9+vL.z*.7).a,.4);\n#endif'
          )
          .replace('#include <lights_fragment_begin>', LUZES)
          .replace('#include <lights_fragment_maps>', LUZES_AMB)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
          .replace(
            '#include <emissivemap_fragment>',
            `totalEmissiveRadiance+=diffuseColor.rgb*vMat.z*mix(.6,1.,uNoite)*(vMat.w>.25&&vMat.w<.36?.25+1.5*uBanda[int(mod(floor(vL.x*3.+vL.y*2.)+80.,8.))]:1.);
          totalEmissiveRadiance+=diffuseColor.rgb*luzNoite(vXp,vSx,-vMundo.z,vL.y)*(.35+.65*max(dot(normal,normalize(-vMv)),0.))*1.6;
          #ifdef RF_S
          if(vMat.w>.36&&vMat.w<.45){vec2 qT=vec2((vL.x+3.4)/6.8*16.,(vL.y-6.6)/4.8*14.),gT=fract(qT)-.5;float cT=floor(qT.x),bT=uBanda[int(min(7.,abs(cT-7.5)))],aT=step(floor(qT.y)/14.,bT*1.05),fT=max(fwidth(qT.x),fwidth(qT.y));diffuseColor.rgb=vec3(.012);totalEmissiveRadiance=mix(uFebA,uFebB,qT.y/14.)*(aT*2.4+.05)*mix(1.,1.-smoothstep(.36,.46,max(abs(gT.x),abs(gT.y))),1.-smoothstep(.3,.8,fT));}
          #endif
          #ifdef RF_JANELA
            if(vMat.w<.25&&vL.y>4.6){vec2 q=vec2(vL.x+vL.z,vL.y-1.2)/vec2(2.1+vSem*.8,3.1),c=floor(q),g=fract(q),fw=fwidth(q);float h=fract(sin(dot(c,vec2(12.98,78.2))+vSem*91.)*43758.5);float topo=step(.5,normal.y);
              vec2 b=smoothstep(vec2(.14,.26)-fw,vec2(.14,.26)+fw,g)*(1.-smoothstep(vec2(.86,.84)-fw,vec2(.86,.84)+fw,g));float jan=b.x*b.y*step(.0,c.y);float perto=1.-smoothstep(.25,.7,max(fw.x,fw.y));jan=mix(.42,jan,perto);
              float caix=smoothstep(.03,.0,abs(g.x-.5)-.01)*jan*perto;
              vec3 muro=mix(vec3(.30,.25,.24),mix(vec3(.42,.36,.31),vec3(.22,.24,.29),step(.5,fract(vSem*7.))),step(.4,vSem));muro*=.75+.5*texture2D(uRuido,vL.xy*.03+vL.zy*.03).r;muro*=1.-.35*smoothstep(.9,1.,g.y)*perto;
              float ace=step(mix(.88,.56,uNoite)-.16*uBanda[int(mod(c.x+c.y*3.+40.,8.))],h);vec3 lz=mix(vec3(1.,.62,.28),mix(vec3(1.,.85,.62),vec3(.55,.75,1.),step(.9,fract(h*31.))),fract(h*13.));
              lz*=.55+.6*fract(h*57.);lz*=mix(1.,.6+.6*g.y,perto);
              diffuseColor.rgb=mix(muro,vec3(.03,.035,.05),jan);roughnessFactor=mix(.9,.12,jan*perto);metalnessFactor=mix(0.,.6,jan*perto);totalEmissiveRadiance=lz*jan*ace*(1.-caix)*mix(.32,.8,uNoite);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1),topo);totalEmissiveRadiance*=1.-topo;}
            else if(vMat.w<.25&&abs(normal.y)<.5){float u=vL.x+vL.z,lj=floor(u/6.+vSem*9.),f=fract(u/6.+vSem*9.),h=fract(sin(lj*41.3+vSem*17.)*43758.5),fw=fwidth(u)*.3;vec3 cs=.5+.5*cos(6.28318*(h+vec3(0.,.33,.62)));float vit=smoothstep(.06-fw,.06+fw,f)*(1.-smoothstep(.94-fw,.94+fw,f))*smoothstep(.45,.55,vL.y)*(1.-smoothstep(3.2,3.3,vL.y)),let_=smoothstep(3.45,3.5,vL.y)*(1.-smoothstep(4.3,4.35,vL.y))*smoothstep(.03,.05,f)*(1.-smoothstep(.95,.97,f)),aberta=step(.22,h);
              diffuseColor.rgb=mix(vec3(.16,.14,.13),vec3(.03),vit);roughnessFactor=mix(.8,.08,vit);float cx=fract(f*4.),obj=smoothstep(.2,.3,cx)*(1.-smoothstep(.7,.8,cx))*step(vL.y,1.2+fract(h*9.+floor(f*4.)*.37)*1.3);totalEmissiveRadiance=vit*aberta*mix(vec3(1.,.72,.42),vec3(.8,.95,1.),step(.6,fract(h*7.)))*(1.-.72*obj)*(.45+.55*vL.y/3.2)*mix(.35,.55,uNoite)+let_*cs*mix(.5,1.5,uNoite)*(.55+.45*step(.35,fract(f*7.+h)))*(.8+.4*uPulso);}
          #endif`
          );
    };
    return m;
  }
  #solido(o = {}) {
    return this.#dobrar(new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 }), { mat: true, ...o });
  }
  /** Folhagem: luz difusa envolvente mais translucidez contra o sol. */
  #folha(mapa, vento) {
    const m = new T.ShaderMaterial({
      uniforms: { ...this.U, mapa: { value: mapa }, vento: { value: vento } },
      side: T.DoubleSide,
      alphaToCoverage: true,
      extensions: { derivatives: true },
      vertexShader: `${G_VERT}attribute vec3 color;uniform float uTempo,vento;varying vec3 vMv,vN,vC,vMundo,vP;varying vec2 vU;varying float vAo;void main(){vU=uv;vC=color;vec4 w=vec4(position,1.);float oS=instanceMatrix[3].z,oX=instanceMatrix[3].x;vAo=clamp(.45+length(position.xz)*.28,0.,1.);
          w=instanceMatrix*w;vN=normalize(mat3(instanceMatrix)*normal);float h=position.y;w.x+=sin(uTempo*1.7+oS*.3+position.x*2.+h)*vento*h*.03;w.z+=cos(uTempo*1.3+oS*.2+position.z*2.)*vento*h*.02;
          w.y+=terra(oX,oS);w.z=(w.z-oS)-((oS-uS)*uK+${FRENTE.toFixed(1)});w=modelMatrix*w;vP=vec3(w.x,position.y,oS);w.xy+=dobra(-w.z);vMundo=w.xyz;vec4 mv=viewMatrix*w;vMv=mv.xyz;gl_Position=dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz)<1e-6?vec4(9.,9.,9.,1.):projectionMatrix*mv;}`, // cópia escondida (escala 0): o vento não pode trazê-la de volta
      fragmentShader: `${G_FRAG}uniform sampler2D mapa;varying vec3 vMv,vN,vC,vMundo,vP;varying vec2 vU;varying float vAo;void main(){vec4 t=texture2D(mapa,vU);float a=t.a;a=clamp((a-.42)/max(fwidth(a),.0001)+.5,0.,1.);if(a<.02)discard;
          vec3 al=t.rgb*t.rgb*vC*1.35,n=normalize(vN);float sb=sombra(vMundo);vec3 sl=uSolCor*mix(.25,1.,sb);float s=max(dot(normalize(vMv),uSolV),0.);
          vec3 c=al*(mix(uAmbChao,uAmb,n.y*.5+.5)*.95*vAo+sl*(max(dot(n,uSolM)*.6+.4,0.)*.32));c+=al*sl*(pow(s,4.)*.2+pow(s,30.)*.5)*vAo;c+=al*luzNoite(vP.x,vP.z,-vMundo.z,vP.y)*1.3*vAo;
          gl_FragColor=vec4(nevoar(c,vMv),a);}`
    });
    m.rf = { porS: true, mapa: vento < 2 ? mapa : null, folha: true };
    return m;
  }
  /** Água que cai pela rocha, ou bruma parada no vale: cartões translúcidos sem sombra. @param {boolean} bruma */
  #agua(bruma) {
    const m = new T.ShaderMaterial({
      uniforms: this.U,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      defines: bruma ? { BRUMA: 1 } : {},
      vertexShader: `${G_VERT}varying vec3 vMv,vMundo;varying vec2 vU;varying float vSem;void main(){vU=uv;vec4 w=vec4(position,1.);vSem=.37;
          #ifdef USE_INSTANCING
            float oS=instanceMatrix[3].z,oX=instanceMatrix[3].x;vSem=fract(oS*.137+oX*.31);w=instanceMatrix*w;w.y+=terra(oX,oS);w.z=(w.z-oS)-((oS-uS)*uK+${FRENTE.toFixed(1)});
          #endif
          w=modelMatrix*w;w.xy+=dobra(-w.z);vMundo=w.xyz;vec4 mv=viewMatrix*w;vMv=mv.xyz;gl_Position=projectionMatrix*mv;
          #ifdef USE_INSTANCING
            if(dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz)<1e-6)gl_Position=vec4(9.,9.,9.,1.);
          #endif
          }`,
      fragmentShader: `${G_FRAG}varying vec3 vMv,vMundo;varying vec2 vU;varying float vSem;void main(){
          #ifdef BRUMA
            vec2 q=vU*2.-1.;float n=texture2D(uRuido,vec2(vU.x*.5+vSem*7.+uTempo*.006,vU.y*.24+vSem)).r,a=smoothstep(1.,.15,length(q*vec2(1.,1.1)))*smoothstep(.22,.68,n)*.62*smoothstep(12.,45.,-vMv.z);
            gl_FragColor=vec4(mix(uNevoa,uNevoaSol,.35)*1.12+uAmb*.1,a);
          #else
            float t=uTempo*.62,n=texture2D(uRuido,vec2(vU.x*.55+vSem,vU.y*.028-t*.5)).r,f=texture2D(uRuido,vec2(vU.x*2.3+vSem*3.,vU.y*.05-t)).a,g=texture2D(uRuido,vec2(vU.x*4.7,vU.y*.11-t*1.7)).r;
            float beira=smoothstep(0.,.16,vU.x+(f-.5)*.18)*smoothstep(1.,.84,vU.x+(n-.5)*.18),branco=clamp(n*.55+f*.5+g*.35-.18,0.,1.2),sb=sombra(vMundo);
            vec3 c=mix(vec3(.24,.42,.46),vec3(1.),smoothstep(.2,.75,branco))*(uAmb*1.25+uSolCor*(.2+.34*sb)+.1);
            gl_FragColor=vec4(nevoar(c,vMv),beira*smoothstep(.12,.5,branco)*.95);
          #endif
        }`
    });
    return m;
  }
  #malha(geo, mat, pai = this.cena) {
    const m = new T.Mesh(geo, mat);
    m.frustumCulled = false;
    pai.add(m);
    return m;
  }
  #inst(geo, mat, n, pai = this.cena) {
    const m = new T.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    const z = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) m.setMatrixAt(i, z);
    pai.add(m);
    return m;
  }

  // ---------- céu ----------
  #ceu() {
    const v = x => ({ value: x }),
      u = (this.uC = {
        ruido: v(this.tx.ruido),
        tempo: v(0),
        cob: v(0.5),
        solD: v(new T.Vector3()),
        noite: v(0),
        chuva: this.U.uChuva,
        giro: v(0),
        /** inclinação da estrada, em radianos */ rampa: v(0),
        serra: v(new T.Color()),
        nev: this.U.uNevoa,
        nevSol: this.U.uNevoaSol,
        tipo: v(0),
        forca: v(1),
        uCeu: this.U.uCeu,
        uFebre: this.U.uFebre,
        uFebA: this.U.uFebA,
        uFebB: this.U.uFebB,
        uPulso: this.U.uPulso
      });
    for (const k of NOMES_COR) u[k] = v(new T.Color());
    this.rtCeu = new T.WebGLRenderTarget(this.nivel > 1 ? 2048 : 1024, this.nivel > 1 ? 1024 : 512, {
      type: this.hdr ? T.HalfFloatType : T.UnsignedByteType,
      format: T.RGBAFormat,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      wrapS: T.RepeatWrapping,
      depthBuffer: false
    });
    this.U.uCeu.value = this.rtCeu.texture;
    // 1. mapa do céu: gradiente, brilho do sol e nuvens iluminadas por baixo
    this.pCeu = passe(
      `varying vec2 u;uniform sampler2D ruido;uniform vec3 zen,med,hor,sol,luzN,somN,solD;uniform float tempo,cob,noite,chuva,forca;
        float nu(vec2 p){return textureLod(ruido,p*.021+tempo*.0006,0.).r*.5+textureLod(ruido,p*.06-tempo*.0009,0.).a*.28+textureLod(ruido,p*.17,0.).r*.14+textureLod(ruido,p*.43,0.).a*.08+(textureLod(ruido,p*1.1,0.).r-.5)*.05;}
        void main(){float az=(u.x-.5)*6.28318,el=u.y*1.67-.1;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));float e=max(d.y,0.),s=dot(d,normalize(solD)),lado=s*.5+.5;
          vec3 c=mix(hor,med,smoothstep(0.,.17,e));c=mix(c,zen,smoothstep(.07,.46,e));c=mix(mix(c,zen,.45)*.72,c,smoothstep(0.,.85,lado));
          float g=max(s,0.);c+=sol*(pow(g,6.)*.1+pow(g,30.)*.26+pow(g,200.)*.9)*forca*(1.-chuva*.8);
          vec2 p=d.xz/(e+.16);vec2 L=normalize(solD.xz)*.42;float n=nu(p),n2=nu(p+L),den=smoothstep(cob,cob+.13,n)*smoothstep(.02,.1,e);
          float lit=clamp((n-n2)*7.+.45,0.,1.);vec3 nc=mix(somN,luzN*1.12,lit);nc+=sol*pow(g,9.)*(1.-den*.55)*1.5*forca;nc+=luzN*pow(1.-abs(den*2.-1.),2.)*(.12+.5*pow(g,4.))*forca;nc=mix(nc,hor*.9,smoothstep(.3,.0,e)*.45);
          float ci=smoothstep(.5,.85,textureLod(ruido,vec2(p.x*.012+p.y*.006,p.y*.055+3.),0.).a)*smoothstep(.08,.3,e);c=mix(c,mix(luzN,c,.35),ci*.5*(1.-chuva));
          c=mix(c,nc,den*mix(.88,.97,chuva));c*=1.-.25*chuva;
          gl_FragColor=vec4(c,1.);}`,
      u
    );
    // 2. esfera visível: mapa + disco do sol + estrelas + serras distantes
    const esfera = amb =>
      new T.ShaderMaterial({
        uniforms: u,
        side: T.BackSide,
        depthWrite: false,
        depthTest: false,
        extensions: { derivatives: true },
        defines: amb ? { AMB: 1 } : {},
        vertexShader:
          'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
        fragmentShader: `varying vec3 v;uniform sampler2D ruido,uCeu;uniform vec3 solD,sol,hor,serra,nev,nevSol,chao;uniform float giro,rampa,noite,tempo,tipo,forca,chuva,uFebre,uPulso;uniform vec3 uFebA,uFebB;
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float cr(float x,float k){return textureLod(ruido,vec2(x,k),0.).r;}
        float crista(float a,float q,float k){float s=cr(a*q*.05,k)*.46+cr(a*q*.17,k+.3)*.29+cr(a*q*.47,k+.6)*.16+cr(a*q*1.5,k+.1)*.09;if(tipo>1.5&&tipo<2.5){float t=cr(a*q*.045,k+.2);return smoothstep(.45,.53,t)*.62+smoothstep(.62,.66,t)*.25+s*.25;}if(tipo>2.5)return h2(vec2(floor(a*q*6.),k))*.75+.12;return smoothstep(.3,.72,s);}
        void main(){vec3 d=normalize(v);
          #ifndef AMB
            d.yz=mat2(cos(rampa),sin(rampa),-sin(rampa),cos(rampa))*d.yz;
          #endif
          float a=d.z<0.?atan(d.x,-d.z):atan(d.x,d.z)+3.14159;float el=asin(d.y),az=atan(d.x,-d.z)+giro;
          vec3 c=textureLod(uCeu,vec2(az/6.28318+.5,clamp((el+.1)/1.67,.002,.998)),0.).rgb;
          vec3 dg=vec3(sin(az)*cos(el),d.y,-cos(az)*cos(el));float s=dot(dg,normalize(solD));
          #ifdef AMB
            c+=sol*smoothstep(.985,.999,s)*14.*forca*(1.-chuva);if(d.y<0.)c=mix(c,chao*.5,smoothstep(0.,-.15,d.y));gl_FragColor=vec4(min(c,vec3(60.)),1.);
            #include <encodings_fragment>
          #else
            float r=acos(clamp(s,-1.,1.)),px=fwidth(r);c+=vec3(1.,.72,.42)*sol*(1.-smoothstep(.034,.034+px*1.5+.001,r))*(9.*forca)*(1.-chuva)*(1.-.35*smoothstep(.0,.034,r));
            vec2 q=vec2(az*60.,el*60.),i=floor(q);float st=h2(i);vec2 f=fract(q)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.7;c+=vec3(.8,.88,1.)*step(.93,st)*smoothstep(.09,.0,length(f))*noite*(1.-chuva)*(.5+.5*sin(tempo*3.+st*90.))*smoothstep(.12,.5,el)*1.4;
            {float lu=length(vec2(az+.62,(el-.30)));vec2 lp=vec2(az+.62,el-.30);float ld=smoothstep(.0215,.0195,lu)*smoothstep(.0205,.0225,length(lp-vec2(.0115,.006)));c+=vec3(1.,.95,.86)*ld*noite*(1.-chuva)*2.6;}
            if(uFebre>.001){float aw=mod(az+3.14159,6.28318)-3.14159;aw*=1.-smoothstep(1.9,3.14159,abs(aw));float n1=textureLod(ruido,vec2(aw*.13+tempo*.016,tempo*.011),0.).r,n2=textureLod(ruido,vec2(aw*.21-tempo*.021,.4+tempo*.013),0.).a,fi=.62+.38*sin(aw*46.+n2*26.+tempo*2.2)*sin(aw*19.-tempo*1.3);
              float b1=el-.05-n1*.34,b2=el-.16-n2*.42;vec3 au=uFebA*exp(-max(b1,0.)*7.)*smoothstep(-.03,.02,b1)*fi+uFebB*exp(-max(b2,0.)*5.5)*smoothstep(-.03,.025,b2)*(1.35-fi)+mix(uFebA,uFebB,.5)*.12;
              c=mix(c,c*vec3(.34,.3,.5)+au*(1.15+.55*uPulso),uFebre);}
            float w=fwidth(el);vec3 nv=mix(nev,nevSol,pow(max(s,0.),6.));nv=mix(nv,nv*.3+mix(uFebA,uFebB,.5+.5*sin(az*3.))*.3,uFebre*.85);for(int k=0;k<4;k++){float fk=float(k),h=crista(a+giro*(1.+fk*.12)+fk*3.7+20.,1.6+fk*.8,fk*.23+.05)*(.17-fk*.034)-.002;vec3 m=mix(serra*(.35+.3*max(s,0.)),nv,.62-fk*.16);m=mix(m,nv,smoothstep(.06,-.01,el)*.6);c=mix(c,m,1.-smoothstep(h-w,h+w,el));vec2 vq=vec2(az*170.,el*230.);float vh=h2(floor(vq)+fk*9.);c+=vec3(1.,.66,.3)*step(.965-.05*step(2.5,tipo),vh)*smoothstep(.42,.1,length(fract(vq)-.5))*step(el,h-.004)*step(.004,el)*step(.5,fk)*smoothstep(.35,.95,noite)*1.3;}
            c=mix(c,nv,smoothstep(.004,-.01,el));gl_FragColor=vec4(c,1.);
          #endif
        }`
      });
    const s = (this.mCeu = this.#malha(new T.SphereGeometry(10, 48, 32), esfera(false)));
    s.renderOrder = -10;
    this.cenaAmb = new T.Scene();
    this.cenaAmb.add(new T.Mesh(s.geometry, esfera(true)));
    this.pmrem = new T.PMREMGenerator(this.r);
    this.ambientes = [];
  }
  /** Ajusta toda a luz para o instante m (-1 dia claro .. 0 dourado .. 2 crepúsculo .. 3 noite). @param {number} m @param {number} chuva 0 a 1 */
  #iluminar(m, chuva) {
    m = Math.max(-1, Math.min(MOMENTOS.length - 1.001, m));
    const i = Math.floor(m),
      f = m - i,
      a = MOMENTOS[i] || DIA,
      b = MOMENTOS[i + 1],
      R = this.reg,
      u = this.uC,
      mix = k => a[k] + (b[k] - a[k]) * f,
      tom = new T.Color(...R.tom);
    for (const k of NOMES_COR) {
      u[k].value.copy(cor(a[k])).lerp(cor(b[k]), f).multiply(tom);
      if (chuva && k !== 'sol') {
        const c = u[k].value,
          l = c.r * 0.3 + c.g * 0.5 + c.b * 0.2;
        c.lerp(new T.Color(l, l, l * 1.15), 0.45 * chuva).multiplyScalar(1 - 0.15 * chuva);
      }
    }
    const alt = mix('alt'),
      forca = mix('forca') * (1 - 0.88 * chuva),
      U = this.U;
    u.solD.value.set(0.12, Math.sin(alt), -Math.cos(alt)).normalize();
    u.noite.value = U.uNoite.value = mix('noite');
    this.escuro = Math.max(0, m - 2);
    u.forca.value = Math.min(1, 0.35 + mix('forca') * 0.28);
    U.uChuva.value = chuva;
    const limpo = { litoral: 0.53, serra: 0.52, deserto: 0.56, centro: 0.51, neve: 0.5, futuro: 0.6, serradomar: 0.55 }[this.fase.regiao];
    u.cob.value = limpo + (0.28 - limpo) * chuva;
    U.uSolCor.value.copy(u.sol.value).multiplyScalar(forca);
    U.uNevoa.value.copy(u.nev.value).lerp(u.hor.value, 0.25).multiplyScalar(0.82);
    U.uNevoaSol.value.copy(u.hor.value).lerp(u.sol.value, 0.4).multiplyScalar(0.8);
    U.uAmb.value.copy(u.amb.value).lerp(u.zen.value, 0.2);
    U.uAmbChao.value.copy(u.chao.value);
    const c = this.fase.clima;
    if (c === 'poeira') {
      const p = cor('#c98a55');
      U.uNevoa.value.lerp(p, 0.6);
      U.uNevoaSol.value.lerp(cor('#ffb060'), 0.5);
    }
    if (c === 'nevasca') U.uNevoa.value.lerp(cor('#c8d4e8'), 0.5);
    if (c === 'neblina') U.uNevoa.value.lerp(cor('#c9b8a4'), 0.35);
    const ar =
      { '': 0.0021, neblina: 0.0115, poeira: 0.0085, chuva: 0.0045, nevasca: 0.0078 }[c] * (this.fase.regiao === 'serra' && !c ? 1.15 : 1);
    U.uDens.value = ar + Math.max(0, 0.0045 - ar) * chuva;
    this.solL.color.copy(u.sol.value);
    this.solL.intensity = forca * 0.8;
    this.costas.color.copy(u.amb.value).lerp(u.med.value, 0.4);
    this.costas.intensity = 0.5 + 0.1 * (1 - U.uNoite.value);
    this.hemi.color.copy(U.uAmb.value);
    this.hemi.groundColor.copy(U.uAmbChao.value);
    this.hemi.intensity = 0.5;
    u.serra.value.copy(cor(R.serra));
    this.exposicao = 1.02 + Math.max(0, -m) * 0.22 + U.uNoite.value * 0.62 + chuva * 0.15 - this.escuro * 0.1;
  }
  #assarCeu() {
    const q = this.quad;
    q.material = this.pCeu;
    this.r.setRenderTarget(this.rtCeu);
    this.r.render(this.cenaP, this.camP);
    this.r.setRenderTarget(null);
  }

  // ---------- chão, estrada e mar ----------
  #chao() {
    const zs = 190,
      p = [],
      idx = [],
      m = [6.1, 7.4, 9, 11, 14, 18, 23, 29, 36, 45, 58, 75, 100, 140, 210, 420],
      xs = [
        ...m
          .slice()
          .reverse()
          .map(x => -x),
        -5.2,
        -1.7,
        1.7,
        5.2,
        ...m
      ];
    for (let i = 0; i <= zs; i++) {
      const d = i < 30 ? -95 + i * 3.3 : 4 + (i - 30) * 2 * (1 + (i - 30) * 0.012);
      for (const x of xs) p.push(x, 0, -d);
    }
    const w = xs.length;
    for (let i = 0; i < zs; i++)
      for (let j = 0; j < w - 1; j++) {
        const a = i * w + j;
        idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    this.tab = new T.DataTexture(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType);
    const C = () => ({ value: new T.Color() }),
      v = x => ({ value: x });
    this.uChao = {
      ...this.U,
      tab: v(this.tab),
      /** a linha da música: 1 acesa, 0 apagada */ linha: v(1),
      tw: v(1),
      bd: v(24),
      nitro: v(0),
      uRefl: v(null),
      uReflOn: v(0),
      uRes: v(new T.Vector2(1, 1)),
      molhado: v(0),
      cidade: v(0),
      nevada: v(0),
      falha: v(0),
      c0: C(),
      c1: C(),
      mt: C(),
      ac: C()
    };
    const mt = new T.ShaderMaterial({
      uniforms: this.uChao,
      extensions: { derivatives: true },
      vertexShader: `${G_VERT}varying float vX,vD,vS;varying vec3 vMv,vW,vN;void main(){vec4 w=vec4(position,1.);vX=w.x;vD=-w.z;vS=(vD-${FRENTE.toFixed(1)})/uK+uS;w.y=terra(vX,vS);vN=normalize(vec3(terra(vX-1.5,vS)-terra(vX+1.5,vS),3.,terra(vX,vS+1.5)-terra(vX,vS-1.5)));w.xy+=dobra(vD);vW=w.xyz;vec4 mv=viewMatrix*w;vMv=mv.xyz;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `precision highp float;precision highp sampler2D;${G_FRAG}varying float vX,vD,vS;varying vec3 vMv,vW,vN;uniform sampler2D tab,uRefl;uniform float linha,tw,bd,nitro,molhado,cidade,nevada,falha,uMar,uChuva,uReflOn;uniform vec2 uRes;uniform vec3 c0,c1,mt,ac;
        vec4 le(float t){float f=max(0.,(t-(${T0}.))/${PASSO});float i=floor(f);vec4 a=texelFetch(tab,ivec2(int(mod(i,tw)),int(i/tw)),0),b=texelFetch(tab,ivec2(int(mod(i+1.,tw)),int((i+1.)/tw)),0);return mix(a,b,f-i);}
        float fx(float d,float h,float w){return 1.-smoothstep(h-w*.5,h+w*.5,abs(d));}
        void main(){float t=vS/${V}.;vec4 q=le(t);float b=q.y,ax=abs(vX),wx=fwidth(vX)*1.2,wd=fwidth(vD)*1.2,dist=length(vMv);vec3 V=normalize(cameraPosition-vW);vec2 pe=vec2(vX,vS);
          vec4 n1=texture2D(uRuido,pe*.017),n2=texture2D(uRuido,pe*.11),n3=texture2D(uRuido,pe*.83),n4=texture2D(uRuido,pe*2.9);float perto=exp(-dist*.035);
          vec3 N=normalize(vN),al,emi=vec3(0.);float tn=tunel(vS)*step(abs(vX),8.2),sb=sombra(vW)*(1.-tn);vec3 sol=uSolCor*sb;float ref=0.,liso=0.;
          float borda=mix(6.15+(n2.r-.5)*.7,8.4,cidade);
          if(uMar>.5&&vX<-14.){ // areia molhada e mar
            float mg=-23.-2.2*sin(vS*.035+uTempo*.5)-1.4*n1.r;float mar=smoothstep(mg+.5,mg-.5,vX);
            vec2 o=vec2(vX*.05,vS*.05);vec2 a1=texture2D(uRuido,o*1.3+uTempo*vec2(.021,.012)).ra-.5,a2=texture2D(uRuido,o*3.7-uTempo*vec2(.03,.022)).ar-.5;float cal=exp(-dist*.006);
            vec3 Nm=normalize(vec3((a1.x*.55+a2.x*.4)*cal,1.,(a1.y*.7+a2.y*.5)*cal));al=mix(c0*.95,c0*.42,smoothstep(mg+7.,mg+1.,vX));
            vec3 R=reflect(-V,Nm);R.y=abs(R.y)+.01;float F=.03+.97*pow(1.-max(dot(Nm,V),0.),5.);vec3 ag=mix(vec3(.012,.07,.085),vec3(.03,.16,.16),smoothstep(-60.,-24.,vX))*(uAmb+uSolCor*.12);
            float es=max(dot(R,uSolM),0.);ag=mix(ag,ceuEm(R,2.),F)+uSolCor*(pow(es,260.)*7.+pow(es,30.)*.35);
            float esp=smoothstep(.55,.75,n2.r+a2.x*.6)*fx(vX-mg+1.2,1.5,2.4)+smoothstep(.62,.72,n2.r)*fx(vX-mg+7.+2.*sin(uTempo*.6),.9,1.6)*.7;ag=mix(ag,vec3(.85)*(uAmb+uSolCor*.35),clamp(esp,0.,1.));
            vec3 ar=al*(uAmb*.95+sol*(max(dot(N,uSolM),0.)+.1)*1.2);float um=smoothstep(mg+5.,mg,vX);ar=mix(ar,ceuEm(reflect(-V,N),4.),um*.55);
            vec3 c=mix(ar,ag,mar);gl_FragColor=vec4(nevoarT(c,vMv,tn),1.);return;}
          float pista=1.-smoothstep(borda-.12,borda+.12,ax);
          // terreno
          float mo=smoothstep(.38,.62,n1.r*.6+n2.a*.5);vec3 te=mix(c0,c1,mo)*(.62+.55*n3.a+.25*(n3.g-.5)*perto);te=mix(te,mt*(.6+.7*n3.a),smoothstep(.52,.7,n1.a*.6+n2.r*.45)*.55*(1.-cidade));
          vec3 brita=vec3(.32,.28,.24)*(.55+.9*n3.g);te=mix(te,brita,(1.-smoothstep(borda,borda+1.4+n2.r,ax))*.8*(1.-cidade));
          if(cidade>.5){vec2 lj=abs(fract(pe/vec2(1.1,1.1))-.5);float ju=smoothstep(.47,.5,max(lj.x,lj.y))*perto;te=mix(vec3(.24,.225,.22),vec3(.17),step(.5,fract(floor(vX/1.1)*.5+floor(vS/1.1)*.5)))*(.7+.5*n3.a)*(1.-.5*ju);te=mix(vec3(.42,.4,.38),te,smoothstep(8.55,8.7,ax));}
          if(uMar>.5&&vX<-6.35&&vX>-10.7){float on=vX+.42*sin(vS*1.15),fw=fwidth(on)*1.4,li=abs(fract(on/1.5)-.5)*2.,pd=mix(smoothstep(.5-fw,.5+fw,li),.5,smoothstep(.25,.9,fw));vec2 pb=abs(fract(pe*vec2(7.,7.))-.5);te=mix(vec3(.6,.55,.47),vec3(.045,.043,.05),pd)*(.8+.35*n3.a)*(1.-.25*smoothstep(.38,.5,max(pb.x,pb.y))*perto);te=mix(vec3(.5,.47,.42),te,smoothstep(6.5,6.6,ax)*(1.-smoothstep(10.35,10.45,ax)));}
          // asfalto
          float as=mix(.036,.07,n1.r)+(n4.g-.5)*.06*perto+(n4.r-.5)*.03*perto+(n3.a-.5)*.006;float tr=abs(fract((vX+5.1)/3.4)-.5)*3.4;as*=1.-.24*exp(-pow((tr-.82)*2.6,2.));as*=1.-.75*n2.b*smoothstep(.5,.66,n1.a)*exp(-dist*.02);as*=1.-.35*fx(tr,.3,.7)*smoothstep(.4,.7,n1.r);
          float rem=step(.86,fract(sin(floor(vS/9.)*12.9+floor((vX+5.1)/3.4)*7.)*437.5))*fx(tr,1.25,.1);as=mix(as,.028+(n3.g-.5)*.02*perto,rem*.75);
          vec3 a=vec3(as)*vec3(1.02,1.,.98);float gas=smoothstep(.22,.42,n2.a+.25*n3.g);vec3 tinta=vec3(.62,.6,.55)*(.75+.35*n3.a);
          float db=(fract(b+.5)-.5)*bd,forte=step(mod(floor(b+.5),4.),.5);
          a=mix(a,tinta,fx(ax-1.7,.065,wx)*step(.5,fract(b))*gas);a=mix(a,tinta,fx(ax-5.25,.075,wx)*gas);a=mix(a,mix(vec3(.62,.6,.55),vec3(.7,.42,.05),0.)*.8,fx(db,mix(.09,.2,forte),wd)*gas*step(ax,5.2)*.45*exp(-dist*.012));
          float olho=exp(-pow((ax-1.7)*9.,2.)-db*db*7.)+exp(-pow((ax-5.55)*9.,2.)-db*db*7.);emi+=mix(vec3(1.,.72,.35),ac,.55)*olho*(.7+2.2*uPulso)*exp(-dist*.012);
          if(nevada>.5){te=mix(te,vec3(.8,.86,.95),.72)*(.92+.16*n2.a);float lim=smoothstep(3.6,6.2,ax+(n2.r-.5)*3.4+(n3.a-.5)*.9),tri=smoothstep(.35,.8,abs(fract((vX+5.1)/3.4)-.5)*2.)*smoothstep(.5,.68,n1.r+(n3.g-.5)*.3);a=mix(a,vec3(.74,.8,.9)*(.85+.25*n3.a),clamp(lim+tri*.55,0.,.94));}
          al=mix(te,a,pista);
          // reflexo do céu e do sol no asfalto
          float poca=molhado*smoothstep(.5,.62,n1.r*.55+n2.r*.5);liso=mix(.35,mix(.7,1.,poca),molhado);vec3 Np=normalize(N+vec3((n4.g-.5),0.,(n4.a-.5))*.3*(1.-liso)*perto+vec3(n2.r-.5,0.,n2.a-.5)*.05*(1.-poca));
          if(uChuva>.02&&perto>.02){vec2 g=fract(pe*1.3+vec2(0.,0.))-.5;float f=fract(uTempo*1.6+n2.g),r=length(g);Np.xz+=normalize(g+.001)*sin((r-f*.5)*40.)*exp(-abs(r-f*.5)*18.)*.12*poca*(1.-f)*uChuva;}
          vec3 R=reflect(-V,Np);R.y=abs(R.y)+.004;float F=.035+.965*pow(1.-max(dot(Np,V),0.),5.);ref=mix(.05,mix(.38,1.,liso)*F,pista);
          vec3 Nt=normalize(N+vec3(n2.a-.5,0.,n2.r-.5)*.5*(1.-pista)*exp(-dist*.012)+vec3(n3.a-.5,0.,n3.g-.5)*.35*perto*(1.-pista));vec3 c=al*(mix(uAmbChao,uAmb,Nt.y*.5+.5)*.95*(1.-.93*tn)+luzTunel(vS)*tn*1.5+sol*(max(dot(Nt,uSolM),0.)*mix(1.5,.9,pista)+.05));
          c+=al*luzNoite(vX,vS,vD,0.)*5.;
          vec3 rf=ceuEm(R,mix(5.,1.5,liso))*(1.-.93*tn)*mix(.75,1.,sb);if(uReflOn>.01){vec4 rl=textureLod(uRefl,gl_FragCoord.xy/uRes+vec2(Np.x,Np.z*.5)*.05,mix(4.2,.6,liso));rf=mix(rf,rl.rgb+rf*(1.-rl.a),uReflOn);ref=max(ref,mix(.04,.3,poca)*pista*uReflOn);}c=mix(c,rf,ref*mix(.0,1.,pista));float es=max(dot(R,uSolM),0.);c+=luzTunel(vS+9.)*tn*pista*.05*(.5+n3.a);c+=sol*pista*(pow(es,mix(34.,220.,liso))*mix(.13,1.6,liso)*(.4+n3.a));
          // linha da música
          float fr=smoothstep(-1.5,2.5,vD)*linha,hl=mix(.11+.07*uFebre,.95,q.z),dx=vX-q.x,ap=mix(1.,step(.45,fract(b*.25)),falha);float ch=q.z*smoothstep(.45,.5,fract(b*4.-abs(dx)*.55));float lin=fx(dx,hl,wx+.02)*fr*ap*exp(-dist*.004);
          c*=1.-.6*fx(dx,hl+.16,.12)*fr*ap*pista*exp(-dist*.004);vec3 acF=mix(ac,mix(uFebA,uFebB,.5+.5*sin(b*3.1416))*1.6,uFebre);vec3 luz=acF*(1.05+uPulso*.5+nitro*.6+uFebre*.7);emi+=uFebre*mix(uFebA,uFebB,step(.5,fract(b*.5)))*(exp(-pow((ax-5.25)*5.,2.))*1.6+exp(-pow((ax-1.7)*7.,2.))*.5)*(.35+1.4*exp(-pow((fract(b-uBat*2.)-.5)*5.,2.)));c=mix(c,luz,lin*mix(.95,.25+.6*ch,q.z)*pista);c+=ac*exp(-dx*dx*1.1)*.11*fr*ap*(1.+nitro+uPulso)*pista;
          if(uFebre>.001){float ux=vX-uCarroX,uz=vD+.2;c+=mix(uFebA,uFebB,step(.5,fract(uBat*.5)))*uFebre*(.24+.4*uPulso)*exp(-ux*ux*.34-uz*uz*.075);}
          c+=emi*pista;gl_FragColor=vec4(nevoarT(c,vMv,tn),1.);}`
    });
    this.mChao = this.#malha(g, mt);
    this.mChao.renderOrder = -5;
  }

  // ---------- sombras do sol e reflexo no asfalto ----------
  #sombras() {
    this.camS = new T.OrthographicCamera(-46, 46, 24, -13, 1, 360);
    this.camS.layers.set(1);
    this.lanca = [];
    this.profund = new Map();
    this.rtS = null;
  }
  /** Material de profundidade que acompanha a mesma dobra e o mesmo recorte do original. */
  #profundidade(rf) {
    const k = `${rf.porS}|${rf.plano}|${rf.mapa?.uuid || ''}`;
    let m = this.profund.get(k);
    if (m) return m;
    m = new T.ShaderMaterial({
      uniforms: { ...this.U, mapa: { value: rf.mapa || null } },
      side: T.DoubleSide,
      blending: T.NoBlending,
      defines: { ...(rf.porS ? { RF_S: 1 } : {}), ...(rf.plano ? { RF_PLANO: 1 } : {}), ...(rf.mapa ? { RF_MAPA: 1 } : {}) },
      vertexShader: `${G_VERT}varying vec2 vU;void main(){vU=uv;vec4 w=vec4(position,1.);
          #ifdef USE_INSTANCING
            float oS=instanceMatrix[3].z,oX=instanceMatrix[3].x;w=instanceMatrix*w;
            #ifdef RF_S
              #ifndef RF_PLANO
              w.y+=terra(oX,oS);
              #endif
              w.z=(w.z-oS)-((oS-uS)*uK+${FRENTE.toFixed(1)});
            #endif
          #endif
          w=modelMatrix*w;w.xy+=dobra(-w.z);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 vU;uniform sampler2D mapa;void main(){
          #ifdef RF_MAPA
            if(texture2D(mapa,vU).a<.4)discard;
          #endif
          vec4 e=fract(min(gl_FragCoord.z,.99999)*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`
    });
    this.profund.set(k, m);
    return m;
  }
  /** Refaz a lista de quem projeta sombra. Chamar sempre que o grupo mudar. */
  #marcar() {
    this.lanca = [];
    this.grupo.traverse(m => {
      const f = m.material?.rf;
      if (!f || !(f.mat || f.mapa) || m.material.defines?.RF_SETA || m.semSombra) return;
      m.layers.enable(1);
      this.lanca.push([m, m.material, this.#profundidade(f)]);
    });
  }
  #sombrear() {
    const U = this.U,
      alt = this.uC.solD.value.y,
      on = this.nivel
        ? Math.max(0, Math.min(1, (alt + 0.02) / 0.05)) *
          { '': 1, neblina: 0.45, poeira: 0.5, chuva: 0, nevasca: 0.4 }[this.fase.clima] *
          (1 - U.uChuva.value)
        : 0;
    U.uSombOn.value = on;
    if (on < 0.01) return;
    const W = this.nivel > 1 ? 2048 : 1024;
    if (!this.rtS || this.rtS.width !== W) {
      this.rtS?.dispose();
      this.rtS = new T.WebGLRenderTarget(W, W / 2, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      U.uSomb.value = this.rtS.texture;
      U.uSombPx.value.set(1 / W, 2 / W);
    }
    const c = this.camS,
      d = U.uSolM.value.clone();
    d.y = Math.max(0.1, d.y);
    d.normalize();
    c.position.set(0, 0, -50).addScaledVector(d, 170);
    c.lookAt(0, 0, -50);
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.uSombM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    for (const q of this.lanca) q[0].material = q[2];
    const r = this.r;
    r.setRenderTarget(this.rtS);
    r.setClearColor(0xffffff, 1);
    r.clear();
    r.render(this.cena, c);
    for (const q of this.lanca) q[0].material = q[1];
  }
  /** Desenha a cena espelhada no plano da estrada; o chão usa o resultado como reflexo. */
  #refletir() {
    const u = this.uChao,
      on = !this.nivel ? 0 : this.nivel > 1 && URBANAS.includes(this.fase.regiao) ? 1 : Math.min(1, u.molhado.value * 3);
    u.uReflOn.value = on;
    if (on < 0.01) return;
    const W = this.rt.width >> 1,
      H = this.rt.height >> 1;
    if (!this.rtR || this.rtR.width !== W || this.rtR.height !== H) {
      this.rtR?.dispose();
      this.rtR = new T.WebGLRenderTarget(W, H, {
        type: this.hdr ? T.HalfFloatType : T.UnsignedByteType,
        format: T.RGBAFormat,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter
      });
    }
    u.uRefl.value = null;
    const r = this.r,
      some = [this.mCeu, this.mChao, this.gotas, this.flocos, this.mira, ...this.hastes].map(m => [m, m.visible]),
      s = this.U.uSombOn.value;
    for (const [m] of some) m.visible = false;
    this.U.uSombOn.value = 0;
    this.grupo.scale.y = this.mLuzes.scale.y = -1;
    r.setRenderTarget(this.rtR);
    r.setClearColor(0, 0);
    r.clear();
    r.render(this.cena, this.cam);
    this.grupo.scale.y = this.mLuzes.scale.y = 1;
    for (const [m, v] of some) m.visible = v;
    this.U.uSombOn.value = s;
    u.uRefl.value = this.rtR.texture;
  }

  // ---------- acabamento ----------
  #pos() {
    this.cenaP = new T.Scene();
    this.camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null);
    this.quad.frustumCulled = false;
    this.cenaP.add(this.quad);
    const v = x => ({ value: x }),
      dois = () => v(new T.Vector2());
    this.pClaro = passe(
      'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 s=min(max(texture2D(t,u+o*px).rgb,vec3(0.)),vec3(24.));c+=s;}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.9,l),1.);}',
      { t: v(null), px: dois() }
    );
    this.pBorra = passe(
      'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316;c+=(texture2D(t,u+px*3.231).rgb+texture2D(t,u-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
      { t: v(null), px: dois() }
    );
    this.pRaios = passe(
      'varying vec2 u;uniform sampler2D t;uniform vec2 sol;void main(){vec2 d=(sol-u)/20.;vec2 p=u+d*fract(sin(dot(u,vec2(12.9,78.2)))*43758.5);vec3 c=vec3(0.);float k=1.;for(int i=0;i<20;i++){p+=d;vec3 s=min(max(texture2D(t,p).rgb,vec3(0.)),vec3(24.));c+=s*smoothstep(3.,8.,max(s.r,s.g))*k;k*=.94;}gl_FragColor=vec4(c/20.,1.);}',
      { t: v(null), sol: dois() }
    );
    const TOM = `vec3 tom(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}`;
    this.pFinal = passe(
      `varying vec2 u;uniform sampler2D t,b1,b2,b3,ra;uniform vec2 px,sol;uniform float brSol;uniform float febre,tens,onda,pulso;uniform vec3 fa,fb;uniform float exp0,vel,raio,tempo,perigo,asp,cor0;uniform vec2 centro;${TOM}
        void main(){vec2 u0=u;vec2 dd0=(u0-centro)*vec2(asp,1.);float r0=length(dd0),an=(r0-onda*1.5),fo=onda<1.?exp(-an*an*170.)*(1.-onda):0.;vec2 u=centro+(u0-centro)*(1.-tens*.045)-dd0/max(r0,.001)/vec2(asp,1.)*fo*.05;vec2 d=u-centro;float r=length(d*vec2(asp,1.));vec3 c;if(vel>.02){c=vec3(0.);float j=fract(sin(dot(u,vec2(12.9,78.2))+tempo)*43758.5);for(int i=0;i<7;i++){float k=(float(i)+j)/7.*vel*.055*smoothstep(.16,.85,r);c+=texture2D(t,u-d*k).rgb;}c/=7.;}else{c=texture2D(t,u).rgb;vec3 vz=min(texture2D(t,u+vec2(px.x,0.)).rgb,c*3.+.1)+min(texture2D(t,u-vec2(px.x,0.)).rgb,c*3.+.1)+min(texture2D(t,u+vec2(0.,px.y)).rgb,c*3.+.1)+min(texture2D(t,u-vec2(0.,px.y)).rgb,c*3.+.1);c=max(c+(c-vz*.25)*.32,c*.6);}
          c=min(max(c,vec3(0.)),vec3(400.));float ab=cor0*.0009*r*r;if(ab>0.){c.r=texture2D(t,u-d*ab).r*.6+c.r*.4;c.b=texture2D(t,u+d*ab).b*.6+c.b*.4;}
          c+=texture2D(b1,u).rgb*.16+texture2D(b2,u).rgb*.2+texture2D(b3,u).rgb*.24;c+=texture2D(ra,u).rgb*raio;if(brSol>.01){vec3 ls=min(texture2D(b2,sol).rgb,vec3(3.))*brSol;vec2 e=(vec2(.5)-sol);for(int i=0;i<4;i++){float k=.55+float(i)*.42,rr=.028+.022*float(i);float dd=length((u-sol-e*k)*vec2(asp,1.));c+=ls*mix(vec3(1.,.5,.2),vec3(.25,.7,1.),float(i)/3.)*smoothstep(rr,rr*.82,dd)*.018*(1.-.6*smoothstep(rr*.8,0.,dd));}c+=ls*vec3(1.,.6,.35)*exp(-abs(u.y-sol.y)*160.)*exp(-abs(u.x-sol.x)*3.4)*.035;}
          c+=c*fo*1.6+mix(fa,fb,.5)*fo*.35;c+=mix(fa,fb,.5+.5*sin(atan(d.y,d.x)*2.+tempo*2.))*febre*smoothstep(.5,1.15,r)*(.1+.16*pulso);
          c*=exp0*(1.-.3*tens);c=tom(c);c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),tens*.75);{float lm=dot(c,vec3(.3,.59,.11));c=mix(vec3(lm),c,1.07+.2*febre);c+=vec3(-.012,.002,.026)*(1.-smoothstep(0.,.38,lm))+vec3(.016,.004,-.014)*smoothstep(.45,1.,lm);}c=mix(c,c*c*(3.-2.*c),.22);c*=1.-(.34+.6*tens)*smoothstep(.45-.2*tens,1.15-.2*tens,r);c*=1.-smoothstep(.5-.07*tens,.503-.07*tens,abs(u0.y-.5))*step(.01,tens);c=mix(c,vec3(.75,.03,.04),perigo*smoothstep(.5,1.1,r)*.55);
          c=srgb(c);c+=(fract(sin(dot(u*vec2(1.3,1.7)+fract(tempo),vec2(12.9898,78.233)))*43758.5)-.5)*.016;gl_FragColor=vec4(c,1.);}`,
      {
        febre: this.U.uFebre,
        fa: this.U.uFebA,
        fb: this.U.uFebB,
        pulso: this.U.uPulso,
        tens: v(0),
        onda: v(9),
        t: v(null),
        b1: v(null),
        b2: v(null),
        b3: v(null),
        ra: v(null),
        exp0: v(1),
        vel: v(0),
        raio: v(0.5),
        tempo: v(0),
        perigo: v(0),
        asp: v(1),
        cor0: v(1),
        px: v(new T.Vector2()),
        sol: v(new T.Vector2()),
        brSol: v(0),
        centro: v(new T.Vector2(0.5, 0.52))
      }
    );
    const tipo = this.hdr ? T.HalfFloatType : T.UnsignedByteType;
    this.rtE = new T.WebGLRenderTarget(640, 176, { type: tipo });
    this.camO = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.cenaE = new T.Scene();
    this.qE = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthTest: false,
        uniforms: { t: v(this.rtE.texture), tam: v(new T.Vector2(300, 80)), raio: v(14), e: v(1) },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 tam;uniform float raio,e;${TOM}void main(){vec2 p=abs(u-.5)*tam-tam*.5+raio;float d=length(max(p,0.))-raio;vec3 c=srgb(tom(texture2D(t,vec2(1.-u.x,u.y)).rgb*e))*(1.-.25*smoothstep(.3,.5,abs(u.x-.5)));gl_FragColor=vec4(c,1.-smoothstep(-1.,0.,d));}`
      })
    );
    this.cenaE.add(this.qE);
  }
  #passar(mat, alvo) {
    this.quad.material = mat;
    this.r.setRenderTarget(alvo);
    this.r.render(this.cenaP, this.camP);
  }
  /** Níveis: 2 alta, 1 média, 0 leve. A nitidez nunca cai abaixo da resolução da tela em CSS. */
  qualidade(n) {
    this.nivel = Math.max(0, Math.min(2, n));
    this.medir();
  }
  /** Fixa o tamanho do quadro em pixels, para filmar; null volta a seguir a tela. @param {[number,number]|null} f */
  enquadrar(f) {
    this.forma = f;
    this.medir();
  }
  medir() {
    const [w, h] = this.forma || [this.tela.clientWidth || 1, this.tela.clientHeight || 1],
      d = this.forma ? 1 : globalThis.devicePixelRatio || 1;
    this.w = w;
    this.h = h;
    const lim = [1.7e6, 2.6e6, 4.4e6][this.nivel],
      dpr = Math.max(1, Math.min(d, 2, Math.sqrt(lim / (w * h))));
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.camO.right = w;
    this.camO.top = h;
    this.camO.updateProjectionMatrix();
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    if (this.rt && this.rt.width === W && this.rt.height === H && this.rtNivel === this.nivel) return;
    for (const r of [this.rt, ...(this.bl || [])]) r?.dispose();
    const o = { type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, stencilBuffer: false };
    this.rt = new T.WebGLMultisampleRenderTarget(W, H, o);
    this.rt.samples = [2, 4, 4][this.nivel];
    this.rtNivel = this.nivel;
    this.bl = [4, 4, 8, 8, 20, 20, 4].map(
      k => new T.WebGLRenderTarget(Math.max(2, (W / k) | 0), Math.max(2, (H / k) | 0), { ...o, depthBuffer: false })
    );
  }
  #revelar(vel, perigo) {
    const [a, a2, b, b2, c, c2, ra] = this.bl,
      f = this.pFinal.uniforms,
      B = this.pBorra.uniforms;
    this.pClaro.uniforms.t.value = this.rt.texture;
    this.pClaro.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height);
    this.#passar(this.pClaro, a);
    const borra = (o, x, y) => {
      B.t.value = o.texture;
      B.px.value.set(1 / x.width, 0);
      this.#passar(this.pBorra, x);
      B.t.value = x.texture;
      B.px.value.set(0, 1 / y.height);
      this.#passar(this.pBorra, y);
    };
    const s = this.uC.solD.value,
      dir = new T.Vector3(Math.sin(Math.atan2(s.x, -s.z) - this.uC.giro.value), s.y, -Math.cos(Math.atan2(s.x, -s.z) - this.uC.giro.value))
        .applyAxisAngle(new T.Vector3(1, 0, 0), -this.uC.rampa.value)
        .multiplyScalar(500)
        .add(this.cam.position)
        .project(this.cam),
      vis = dir.z < 1 && Math.abs(dir.x) < 1.6 ? Math.max(0, 1 - Math.max(0, Math.abs(dir.x) - 1) / 0.6) : 0;
    if (vis && this.nivel) {
      this.pRaios.uniforms.t.value = a.texture;
      this.pRaios.uniforms.sol.value.set(dir.x * 0.5 + 0.5, dir.y * 0.5 + 0.5);
      this.#passar(this.pRaios, ra);
      borra(ra, a2, ra);
    }
    borra(a, a2, a);
    borra(a, b2, b);
    borra(b, c2, c);
    f.t.value = this.rt.texture;
    f.b1.value = a.texture;
    f.b2.value = b.texture;
    f.b3.value = c.texture;
    f.ra.value = ra.texture;
    f.raio.value = this.nivel ? vis * 0.3 : 0;
    f.tens.value = this.tensao;
    f.onda.value = this.calmo ? 9 : this.onda;
    f.exp0.value = this.exposicao * this.pupila;
    f.px.value.set(1 / this.rt.width, 1 / this.rt.height);
    f.sol.value.set(dir.x * 0.5 + 0.5, dir.y * 0.5 + 0.5);
    f.brSol.value = this.nivel && !this.calmo ? vis * (Math.abs(dir.x) < 1 ? 1 : 0) : 0;
    f.vel.value = this.calmo ? 0 : vel;
    f.perigo.value = perigo;
    f.tempo.value = this.U.uTempo.value % 10;
    f.asp.value = this.w / this.h;
    f.cor0.value = this.calmo ? 0 : 1 + vel * 2;
    this.#passar(this.pFinal, null);
  }

  // ---------- brilhos, faíscas, fumaça e chuva ----------
  #luzinhas() {
    const N = (this.maxL = 1000),
      g = new T.InstancedBufferGeometry(),
      q = new T.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    g.setAttribute('uv', q.attributes.uv);
    const at = (n, k) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(N * k), k);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(n, a);
      return a;
    };
    this.lP = at('iP', 3);
    this.lC = at('iC', 4);
    this.lT = at('iT', 3);
    this.gL = g;
    this.nL = 0;
    this.mLuzes = this.#malha(
      g,
      new T.ShaderMaterial({
        uniforms: this.U,
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        vertexShader: `${G_VERT}attribute vec3 iP,iT;attribute vec4 iC;varying vec2 vU;varying vec4 vC;varying vec3 vMv;void main(){vU=uv*2.-1.;vC=iC;vec4 w=modelMatrix*vec4(iP,1.);w.xy+=dobra(-w.z);vec4 mv=viewMatrix*w;float c=cos(iT.z),s=sin(iT.z);vec2 p=position.xy*iT.xy;mv.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c);vMv=mv.xyz;gl_Position=projectionMatrix*mv;}`,
        fragmentShader: `uniform float uDens;varying vec2 vU;varying vec4 vC;varying vec3 vMv;void main(){float r=length(vU);if(r>1.)discard;float a=vC.w>0.?pow(1.-r,1.4):pow(1.-r,3.)+.35*exp(-r*r*90.);a*=exp(-pow(length(vMv)*uDens*.8,1.45));gl_FragColor=vec4(vC.rgb*a*(vC.w>0.?vC.w:1.),a*vC.w);}`
      })
    );
    this.mLuzes.renderOrder = 20;
    this.ps = Array.from({ length: 620 }, () => ({
      v: 0,
      d: 1,
      x: 0,
      y: 0,
      z: 0,
      a: 0,
      b: 0,
      c: 0,
      s: 0,
      op: 0,
      r: 0,
      g: 0,
      l: 0,
      gr: 0,
      solta: false
    }));
    this.ip = 0;
  }
  /** Uma luz neste quadro. op 0 = aditiva (brilho); op > 0 = opaca (fumaça). */
  luz(x, y, z, r, g, b, w, h = w, op = 0, giro = 0) {
    const i = this.nL;
    if (i >= this.maxL) return;
    this.nL++;
    this.lP.setXYZ(i, x, y, z);
    this.lC.setXYZW(i, r, g, b, op);
    this.lT.setXYZ(i, w, h, giro);
  }
  #soltar(n, x, y, z, k, forca, { op = 0, s = 0.1, vida = 0.5, grav = 14, sobe = 0.7, solta = false } = {}) {
    if (this.calmo) n = Math.ceil(n / 3);
    const R = Math.random;
    for (let i = 0; i < n; i++) {
      const p = this.ps[this.ip++ % this.ps.length];
      p.v = p.d = vida * (0.6 + R() * 0.8);
      p.x = x + (R() - 0.5) * 0.4;
      p.y = y;
      p.z = z;
      p.a = (R() - 0.5) * forca;
      p.b = R() * forca * sobe;
      p.c = (R() - 0.3) * forca * 0.4;
      p.s = s * (0.6 + R() * 0.8);
      p.op = op;
      p.r = k.r;
      p.g = k.g;
      p.b2 = k.b;
      p.gr = grav;
      p.solta = solta;
    }
  }
  /** @param {number} n @param {[number,number,number]} p @param {string} c @param {number} forca */
  faiscas(n, p, c, forca) {
    this.#soltar(n, ...p, cor(c).multiplyScalar(5), forca, { s: 0.12 });
  }
  /** @param {number} n @param {[number,number,number]} p */
  fumaca(n, p, tom = 0.5, s = 1.1) {
    const c = this.U.uAmb.value.clone().multiplyScalar(tom).lerp(this.U.uSolCor.value, 0.08);
    this.#soltar(n, ...p, c, 2.2, { op: 0.28, s, vida: 0.8, grav: -1.2 });
  }
  /** Papel picado que cai à frente do carro. @param {number} n */
  confete(n) {
    const R = Math.random,
      P = [this.reg.febre[0], this.reg.febre[1], '#ffffff', '#ffd24a'];
    for (let i = 0; i < (this.calmo ? n / 3 : n); i++) {
      const p = this.ps[this.ip++ % this.ps.length],
        k = cor(P[(R() * 4) | 0]).multiplyScalar(1.5);
      Object.assign(p, {
        v: 2.6,
        d: 2.6,
        x: (R() - 0.5) * 17,
        y: 5 + R() * 6,
        z: -8 - R() * 34,
        a: (R() - 0.5) * 5,
        b: R() * 4,
        c: 9 + R() * 8,
        s: 0.1 + R() * 0.13,
        op: 0.95,
        r: k.r,
        g: k.g,
        b2: k.b,
        gr: 3.4,
        solta: true
      });
    }
  }
  /** O instante em que a música cai: onda de choque, soco de câmera, fogos e confete. @param {boolean} voo acertou o salto */
  explodir(voo) {
    this.onda = 0;
    this.soco = 1;
    this.tensao = 0;
    this.tremor = Math.max(this.tremor, 0.55);
    this.confete(voo ? 90 : 45);
    for (let i = 0; i < (voo ? 5 : 2); i++) this.fogos();
    if (voo) this.faiscas(50, [this.x, 0.4, 0], this.reg.febre[1], 20);
  }
  /** Pede um momento de cinema; a câmera só obedece se a leitura das setas deixar. @param {'salto'|'chefe'|'voo'} tipo @param {number} t @param {number} dura */
  momento(tipo, t, dura) {
    this.momentoAtual = { tipo, t, dura };
  }
  /** Material de água corrente para peças que não se repetem. */
  aguaSolta() {
    return this.#agua(false);
  }
  /** Material das peças vistas pelos dois lados. */
  duasFaces() {
    const m = this.#solido();
    m.side = T.DoubleSide;
    return m;
  }
  /** Volta ao começo da mesma pista sem remontar a cena. */
  reiniciar() {
    this.final.limpar();
    this.ch = null;
    this.tiros = [];
    for (const k in this.chefesM) this.chefesM[k].visible = false;
    this.k = LARGADA * this.pressa;
    this.rumo = 0;
    this.x = 0;
    this.embalo = 0;
    this.vx = 0;
    this.giro = 0;
    this.pupila = 1;
    this.febre = this.tensao = this.soco = this.tremor = 0;
    this.onda = 9;
    this.momentoAtual = null;
    this.policia.reiniciar();
    this.prisao.reiniciar();
    for (const p of this.ps) p.v = p.s = 0;
  }
  /** Está chovendo para valer agora? */
  get chove() {
    return this.U.uChuva.value > 0.35;
  }
  /** Fogos de artifício sobre a fronteira. */
  fogos() {
    const x = (Math.random() - 0.5) * 46,
      y = 15 + Math.random() * 16,
      k = cor(['#ffd24a', '#ff5a4a', '#4affd2', '#ff7ae0', '#ffffff'][(Math.random() * 5) | 0]).multiplyScalar(7),
      R = Math.random;
    for (let i = 0; i < 46; i++) {
      const p = this.ps[this.ip++ % this.ps.length],
        a = R() * 6.283,
        e = Math.acos(2 * R() - 1),
        f = 9 + R() * 3;
      Object.assign(p, {
        v: 1.5,
        d: 1.5,
        x,
        y,
        z: -62,
        a: Math.sin(e) * Math.cos(a) * f,
        b: Math.cos(e) * f,
        c: Math.sin(e) * Math.sin(a) * f,
        s: 0.7,
        op: 0,
        r: k.r,
        g: k.g,
        b2: k.b,
        gr: 5,
        solta: true
      });
    }
  }
  #chuva() {
    const n = 1500,
      p = new Float32Array(n * 6),
      q = new Float32Array(n * 2),
      r = sorteio(9);
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * 34,
        y = r() * 15,
        z = r() * 44;
      p.set([x, y, z, x, y, z], i * 6);
      q[i * 2 + 1] = 1;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('pt', new T.BufferAttribute(q, 1));
    this.gotas = new T.LineSegments(
      g,
      new T.ShaderMaterial({
        uniforms: this.U,
        transparent: true,
        depthWrite: false,
        vertexShader:
          'attribute float pt;uniform float uTempo,uS,uK,uChuva;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uTempo*21.,15.)-.5+pt*.75;p.z=9.-mod(p.z-uS*uK,44.)-pt*1.1;p.z=9.-mod(position.z-uS*uK*.6,44.)-pt*1.4*uK;vec4 m=viewMatrix*vec4(p,1.);a=.32*uChuva*(1.-pt)*smoothstep(-1.,-5.,m.z);gl_Position=projectionMatrix*m;}',
        fragmentShader: 'varying float a;uniform vec3 uAmb;void main(){gl_FragColor=vec4(uAmb*1.8+.12,a);}'
      })
    );
    this.gotas.frustumCulled = false;
    this.gotas.visible = false;
    this.cena.add(this.gotas);
    // flocos: descem devagar, balançando, e passam pelo carro na velocidade da pista
    const nf = 1700,
      pf = new Float32Array(nf * 3);
    for (let i = 0; i < nf; i++) pf.set([(r() - 0.5) * 44, r() * 16, r() * 60], i * 3);
    const gf = new T.BufferGeometry();
    gf.setAttribute('position', new T.BufferAttribute(pf, 3));
    this.flocos = new T.Points(
      gf,
      new T.ShaderMaterial({
        uniforms: { ...this.U, forca: { value: 0 }, alt: { value: 700 } },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'uniform float uTempo,uS,uK,forca,alt;varying float a;void main(){vec3 p=position;float f=fract(p.x*7.31);p.x+=sin(uTempo*(.7+f)+p.z)*.7;p.y=mod(p.y-uTempo*(1.5+f*1.4),16.)-.4;p.z=9.-mod(p.z-uS*uK*.8,60.);vec4 m=viewMatrix*vec4(p,1.);a=(.35+.6*f)*smoothstep(-.8,-3.,m.z)*smoothstep(-52.,-34.,m.z)*step(fract(p.x*13.7+f),forca);gl_Position=projectionMatrix*m;gl_PointSize=a<=0.?0.:clamp((.05+.06*f)*alt/-m.z,1.2,16.);}',
        fragmentShader:
          'varying float a;uniform vec3 uAmb;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uAmb*1.5+.35,a*smoothstep(.5,.12,d));}'
      })
    );
    this.flocos.frustumCulled = this.flocos.visible = false;
    this.cena.add(this.flocos);
  }

  // ---------- montagem da fase ----------
  /** @param {Musica} musica @param {Pista} pista @param {Fase} fase @param {Carro} carro */
  carregar(musica, pista, fase, carro) {
    const R = (this.reg = REGIOES[fase.regiao]);
    this.musica = musica;
    this.pista = pista;
    this.fase = fase;
    this.carro = carro;
    for (const m of [...this.grupo.children]) {
      this.grupo.remove(m);
      m.traverse(o => {
        if (o.geometry && !this.fixas.has(o.geometry)) o.geometry.dispose();
        const k = o.material;
        if (k && k !== this.mSolido && k !== this.mSombra && !Object.values(this.pintura).includes(k)) {
          if (k.map && !Object.values(this.tx).includes(k.map)) k.map.dispose();
          k.dispose();
        }
      });
    }
    const h = this.uChao,
      U = this.U;
    h.c0.value.copy(cor(R.chao[0]));
    h.c1.value.copy(cor(R.chao[1]));
    h.mt.value.copy(cor(R.mato));
    h.ac.value.copy(cor(R.acento));
    U.uFebA.value.copy(cor(R.febre[0]));
    U.uFebB.value.copy(cor(R.febre[1]));
    h.bd.value = (60 / musica.bpm) * V;
    this.chuva = null;
    h.cidade.value = URBANAS.includes(fase.regiao) ? 1 : 0;
    h.nevada.value = U.uFloco.value = fase.regiao === 'neve' ? 1 : 0;
    U.uPosteC.value.set(...(LUZ_POSTE[fase.regiao] || [1, 0.68, 0.36]));
    h.falha.value = fase.falha ? 1 : 0;
    U.uTerra.value = R.terra;
    U.uPoste.value.set(...(POSTES[fase.regiao] || [0, 0]));
    U.uMar.value = fase.regiao === 'litoral' ? 1 : 0;
    U.uEncosta.value = fase.regiao === 'serradomar' ? 1 : 0;
    this.uC.tipo.value = { litoral: 0, serra: 1, deserto: 2, centro: 3, neve: 1, futuro: 3, serradomar: 1 }[fase.regiao];
    const w = 512,
      alt = Math.ceil(pista.amostras / w) + 1,
      dados = new Float32Array(w * alt * 4);
    dados.set(pista.tabela);
    this.tab.dispose();
    this.tab = new T.DataTexture(dados, w, alt, T.RGBAFormat, T.FloatType);
    this.tab.needsUpdate = true;
    h.tab.value = this.tab;
    h.tw.value = w;
    for (const a of this.ambientes) a.dispose();
    this.uC.giro.value = 0;
    const [cedo, tarde] = fase.luz,
      assar = (n, chuva) =>
        Array.from({ length: n }, (_, i) => {
          this.#iluminar(cedo + ((tarde - cedo) * i) / (n - 1), chuva);
          this.#assarCeu();
          return this.pmrem.fromScene(this.cenaAmb, 0, 0.1, 100);
        });
    this.ambSeco = fase.clima === 'chuva' ? [] : assar(tarde > 2 ? 5 : 3, 0);
    this.ambChuva = fase.clima === 'chuva' || podeChover(fase) ? assar(3, 1) : [];
    this.ambientes = [...this.ambSeco, ...this.ambChuva];
    this.cena.environment = this.ambientes[0].texture;

    const G = this.grupo,
      S = this.G,
      planoS = (l, c, z) => {
        const s = new T.Mesh(new T.PlaneGeometry(l, c), this.mSombra);
        s.frustumCulled = false;
        s.rotation.x = -Math.PI / 2;
        s.position.set(0, 0.035, z);
        return s;
      };
    const veiculo = (geo, mat, l, c, z = 0) => {
      const g = new T.Group();
      this.#malha(geo, mat, g);
      if (l) {
        g.sombra = planoS(l, c, z);
        g.add(g.sombra);
      }
      G.add(g);
      return g;
    };
    this.trocarCarro(carro);
    const viaturas = [0, 1, 2].map(() => {
      const g = veiculo(S.policia, this.mSolido, 2.7, 6.2, 0.6);
      g.az = this.#malha(S.azul, this.mSolido, g);
      g.vm = this.#malha(S.vermelho, this.mSolido, g);
      g.az.position.set(0, 1.5, 0.4);
      g.vm.position.set(0, 1.5, 0.4);
      return g;
    });
    this.policia = new Policia(viaturas, (...v) => this.luz(...v));
    this.prisao = new Prisao(this);
    const tintas = Object.values(this.pintura),
      P = (this.piscina = {});
    const qts = {
      hatch: 8,
      seda: 8,
      van: 6,
      caminhao: 5,
      onibus: 5,
      moto: 5,
      contramao: 5,
      obra: 8,
      espinhos: 6,
      oleo: 6,
      barreira: 4,
      carreta: 4
    };
    const sm = {
      hatch: [2.6, 5.6, 0.6],
      seda: [2.7, 6.2, 0.6],
      van: [2.8, 6.2, 0.6],
      caminhao: [3.6, 12, -1.5],
      onibus: [3.7, 12, -1.5],
      moto: [1.3, 3.2, 0.3],
      contramao: [2.7, 6.2, -0.4],
      obra: [0],
      espinhos: [0],
      barreira: [11, 3, 0.3],
      carreta: [16, 5, 0.4]
    };
    const mOleo = this.#dobrar(
      new T.MeshStandardMaterial({
        map: this.tx.mancha,
        color: '#050507',
        roughness: 0.06,
        metalness: 0.8,
        transparent: true,
        depthWrite: false
      })
    );
    for (const k in qts)
      P[k] = Array.from({ length: qts[k] }, (_, i) => {
        if (k === 'oleo') {
          const g = new T.Group(),
            m = this.#malha(new T.PlaneGeometry(3.3, 5.4), mOleo, g);
          m.rotation.x = -Math.PI / 2;
          m.position.y = 0.04;
          G.add(g);
          return g;
        }
        const g = veiculo(
          S[k === 'contramao' ? 'policia' : k],
          k === 'contramao' || k === 'obra' || k === 'espinhos' || k === 'barreira'
            ? this.mSolido
            : tintas[(i + k.length * 2) % tintas.length],
          sm[k][0],
          sm[k][1],
          sm[k][2]
        );
        if (k === 'caminhao') {
          const l = M.letreiro(2, 0.32, '#1a1208', '#ffcf3a');
          l.pinta('MANTENHA DISTÂNCIA');
          this.#cartaz(g, l.textura, 2, 0.32, 0, 1.35, 2.16);
        }
        return g;
      });
    const mSeta = c => this.#solido({ tinta: c }),
      mats = {
        esq: mSeta(R.acento),
        pulo: mSeta(CORES_ACAO.pulo),
        baixo: mSeta(CORES_ACAO.baixo),
        rajada: mSeta('#' + new T.Color(R.acento).lerp(new T.Color('#ffffff'), 0.62).getHexString())
      };
    mats.dir = mats.esq;
    for (const k in mats) {
      mats[k].onBeforeCompile = (f => s => {
        f(s);
        s.fragmentShader = s.fragmentShader
          .replace('vMat.z*mix(.6,1.,uNoite)', '2.6')
          .replace('diffuseColor.rgb*=vColor*mix(vec3(1.),uTinta,step(.75,vMat.w))', 'diffuseColor.rgb*=uTinta');
      })(mats[k].onBeforeCompile);
      mats[k].defines.RF_SETA = 1;
    }
    this.mSetas = mats;
    this.setas = Array.from({ length: 24 }, () => {
      const m = this.#malha(S.seta, mats.esq, G);
      m.visible = false;
      return m;
    });
    // mira: colchetes no asfalto e duas hastes que se fecham na hora do toque
    const claro = new T.MeshBasicMaterial({
        color: cor('#ffffff').multiplyScalar(1.6),
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      }),
      chapa = (x, z, l, c) => {
        const g = new T.PlaneGeometry(l, c);
        g.rotateX(-Math.PI / 2);
        g.translate(x, 0.06, z);
        return g;
      },
      une = gs => {
        const g = new T.BufferGeometry(),
          p = [],
          ix = [];
        for (const q of gs) {
          const o = p.length / 3;
          p.push(...q.attributes.position.array);
          for (const i of q.index.array) ix.push(i + o);
        }
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setIndex(ix);
        return g;
      };
    this.#dobrar(claro);
    this.mira = this.#malha(
      une([-1, 1].flatMap(s => [chapa(s * 1.24, 0, 0.07, 1.7), chapa(s * 1.02, -0.85, 0.5, 0.07), chapa(s * 1.02, 0.85, 0.5, 0.07)])),
      claro,
      G
    );
    this.mHaste = this.#dobrar(new T.MeshBasicMaterial({ color: cor(R.acento).multiplyScalar(2), transparent: true, depthWrite: false }));
    this.hastes = [-1, 1].map(s => {
      const m = this.#malha(une([chapa(0, 0, 0.1, 1.3), chapa(-s * 0.16, 0, 0.34, 0.1)]), this.mHaste, G);
      m.lado = s;
      return m;
    });
    const moeda = new T.CylinderGeometry(0.27, 0.27, 0.06, 22);
    moeda.rotateX(Math.PI / 2);
    this.fichas = this.#inst(
      new M.Peca()
        .por(moeda, '#ffc23a', { r: 0.22, m: 1, e: 0.5 })
        .por(M.bloco(0.12, 0.28, 0.08, 0.02), '#fff0b8', { r: 0.3, m: 0.6, e: 0.9 })
        .fim(),
      this.mSolido,
      90,
      G
    );
    this.fitasM = [0, 1, 2].map(() => this.#malha(S.fita, this.mSolido, G));
    this.itensM = Object.fromEntries(Object.keys(ITENS).map(k => [k, [0, 1].map(() => this.#malha(S['i_' + k], this.mSolido, G))]));
    this.estrelasM = this.#inst(S.estrela, this.mSolido, 48, G);
    this.alvo = this.#malha(
      une(
        [0, 1, 2].flatMap(i =>
          [-1, 1].map(s => {
            const g = new T.PlaneGeometry(1.5, 0.3);
            g.rotateX(-Math.PI / 2);
            g.rotateY(s * -0.62);
            g.translate(s * 0.56, 0.07, i * 1.15);
            return g;
          })
        )
      ),
      new T.MeshBasicMaterial({ color: cor('#7dffcf').multiplyScalar(2), transparent: true, depthWrite: false, side: T.DoubleSide }),
      G
    );
    this.#dobrar(this.alvo.material);
    this.heli = new T.Group();
    this.#malha(S.heli, this.mSolido, this.heli);
    this.helice = this.#malha(S.helice, this.mSolido, this.heli);
    this.helice.position.y = 1.25;
    G.add(this.heli);
    this.chefesM = {};
    for (const k of ['gaviao', 'arraia']) {
      const g = (this.chefesM[k] = new T.Group());
      this.#malha(S[k], this.mSolido, g);
      if (k === 'gaviao')
        g.rotores = [-1, 1].map(s => {
          const m = this.#malha(S.rotor, this.mSolido, g);
          m.position.set(s * 3.6, 1.78, -0.2);
          return m;
        });
      g.visible = false;
      G.add(g);
    }
    this.ch = null;
    this.tiros = [];
    const facho = new T.ConeGeometry(2.1, 13, 28, 1, true);
    facho.translate(0, -6.5, 0);
    this.facho = this.#malha(
      facho,
      new T.ShaderMaterial({
        uniforms: { ...this.U, c: { value: cor('#fff2d8') } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader: `${G_VERT}varying float h;void main(){h=-position.y/13.;vec4 w=modelMatrix*vec4(position,1.);w.xy+=dobra(-w.z);gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: 'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*mix(.5,.04,h),1.);}'
      }),
      G
    );
    U.uTun.value.set(0, 0);
    U.uBS.value = (60 / musica.bpm) * V;
    /** começo e fim de cada túnel, em metros de música @type {[number,number][]} */ this.tuneis = pista.tuneis.map(([a, b]) => [
      a * V,
      b * V
    ]);
    this.pupila = 1;
    this.final = new Final(this, fase.regiao, musica.duracao);
    this.#cenario(fase.regiao);
    // peças únicas presas a um ponto da estrada: bocas do túnel, turbos e radares
    this.marcos = [];
    const marco = (geo, mat, S, x = 0, ry = 0) => {
      const m = this.#malha(geo, mat, G);
      m.position.x = x;
      m.rotation.y = ry;
      this.marcos.push({ m, S });
      return m;
    };
    // morros e pedras que a estrada atravessa: cada boca traz o seu
    if (this.tuneis.length) {
      const [forma, rocha, mato] = MORROS[fase.regiao],
        mt = this.#solido({ porS: false, fora: true }),
        bocas = [0, 1].map(k => M.portal(rocha, mato, forma, k));
      this.tuneis.forEach(([a, b], i) => {
        marco(bocas[i % 2], mt, a);
        marco(bocas[(i + 1) % 2], mt, b, 0, Math.PI);
      });
    }
    const mT = this.#solido({ tinta: R.acento }),
      gT = M.turbo(),
      gR = M.radar();
    for (const q of pista.turbos) marco(gT, mT, q.t * V, xFaixa(q.faixa)).semSombra = true;
    for (const q of pista.radares) marco(gR, this.mSolido, q * V + 9, 6.9);
    const verde = '#0f5a3c';
    this.porticos = [0, 1, 2].map(() => {
      const g = new T.Group(),
        l = M.letreiro(9.2, 2.3, '#f4f1e6', verde);
      this.#malha(S.portico, this.mSolido, g);
      this.#cartaz(g, l.textura, 9.2, 2.3, 0, 7.1, 0.5);
      g.pinta = l.pinta;
      G.add(g);
      g.i = -1;
      return g;
    });
    this.#marcar();
    this.k = LARGADA * this.pressa;
    this.rumo = 0;
    this.x = 0;
    this.embalo = 0;
    this.vx = 0;
    this.giro = 0;
    this.momentoAtual = null;
    this.fim = 0;
    for (const p of this.ps) p.v = p.s = 0;
  }
  #cartaz(pai, textura, w, h, x, y, z, ry = 0) {
    const m = this.#malha(
      new T.PlaneGeometry(w, h),
      this.#dobrar(new T.MeshBasicMaterial({ map: textura, color: new T.Color(0.78, 0.78, 0.78) })),
      pai
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    return m;
  }
  /** Personalização do carro. @param {{texto:string, tinta:string, fundo:string, rastro:string}} v  rastro = cor, 'arco' ou '' para a cor da pista */
  vestir(v) {
    this.visual = v;
    if (this.placaJ) {
      const l = M.letreiro(0.46, 0.15, v.tinta, v.fundo);
      l.pinta(v.texto || 'FUGA');
      this.placaJ.material.map?.dispose();
      this.placaJ.material.map = l.textura;
      this.placaJ.material.needsUpdate = true;
    }
  }
  // ---- chefe do refrão: as regras decidem quando; aqui só se mostra
  /** @param {'gaviao'|'arraia'} tipo */
  chefeChega(tipo) {
    for (const k in this.chefesM) this.chefesM[k].visible = k === tipo;
    this.ch = { g: this.chefesM[tipo], tipo, estado: 'vivo', u: 0, dor: 0, x: 0 };
    this.tiros = [];
  }
  chefeCai() {
    if (this.ch) {
      this.ch.estado = 'cai';
      this.ch.u = 0;
    }
  }
  chefeFoge() {
    if (this.ch) {
      this.ch.estado = 'foge';
      this.ch.u = 0;
    }
  }
  /** Dardo de luz do carro até o chefe, um por acerto. @param {string} c */
  disparar(c) {
    if (this.ch?.estado === 'vivo') this.tiros.push({ u: 0, c: cor(c), lado: this.tiros.length % 2 ? 1 : -1 });
  }
  /** Move e desenha o chefe e os dardos. @param {number} dt @param {number} t @param {number} pulso @param {number} y altura do carro */
  #chefe(dt, t, pulso, y) {
    const c = this.ch;
    if (!c) return;
    c.u += dt;
    c.dor = Math.max(0, c.dor - dt * 4);
    const g = c.g,
      e = Math.min(1, c.u / 1.1),
      entra = c.estado === 'vivo' ? 1 - (1 - e) ** 3 : 1;
    const pe = this.w / this.h,
      larg = Math.min(1, pe),
      z = -34 - (1 - larg) * 12,
      voo = 5.3 + (1 - larg) * 3.4; // entre o retrovisor e as setas; mais alto com a tela em pé
    if (c.estado === 'vivo') {
      c.x = Math.sin(t * 0.75) * 5.4 * larg + Math.sin(t * 1.9) * 0.7;
      g.position.set(
        c.x + Math.sin(t * 60) * c.dor * 0.22,
        voo + (1 - entra) * 16 + Math.sin(t * 1.4) * 0.5 + pulso * 0.3,
        z - (1 - entra) * 60
      );
      g.rotation.set(0.16 + c.dor * 0.22, Math.sin(t * 0.6) * 0.12, Math.cos(t * 0.75) * -0.16 + Math.sin(t * 47) * c.dor * 0.06);
    } else if (c.estado === 'cai') {
      const u = c.u;
      g.position.set(c.x + u * 5, voo + 2 * u - 9.5 * u * u, z - u * 12);
      g.rotation.set(0.3 + u * 1.7, u * 3.4, u * 2.6);
      if (Math.random() < dt * 90) {
        this.fumaca(2, [g.position.x, g.position.y, g.position.z], 2.2, 1.6);
        this.faiscas(5, [g.position.x, g.position.y, g.position.z], '#ff9a3a', 12);
      }
      if (g.position.y < 1.2) {
        this.explodir(true);
        this.faiscas(90, [g.position.x, 1.5, g.position.z], '#ffb04a', 24);
        this.confete(120);
        g.visible = false;
        this.ch = null;
        return;
      }
    } else {
      const u = c.u;
      g.position.set(c.x + u * u * 14, voo + u * u * 12, z - u * u * 60);
      g.rotation.set(-0.5 * Math.min(1, u), u * 0.6, -0.5 * Math.min(1, u));
      if (u > 2) {
        g.visible = false;
        this.ch = null;
        return;
      }
    }
    g.rotores?.forEach((r, i) => {
      r.rotation.y = t * (i ? -29 : 29);
    });
    g.scale.setScalar(1.35);
    const { x, y: gy, z: gz } = g.position,
      f = 1 + c.dor * 5;
    for (const s of [-1, 1])
      this.luz(
        x + s * (c.tipo === 'gaviao' ? 4.9 : 2),
        gy + 0.2,
        gz + 1.4,
        4 * f,
        0.5 * f,
        (c.tipo === 'gaviao' ? 0.2 : 1.6) * f,
        2.6 + pulso
      );
    this.luz(x, gy, gz + 3, 3 * f, 0.4 * f, 0.5 * f, 3.6 + pulso * 1.6);
    if (c.estado === 'vivo') this.luz(this.x + (x - this.x) * 0.2, 0.1, -9, 1.6, 0.12, 0.1, 5.5, 0.8);
    for (const q of this.tiros) {
      q.u += dt / 0.17;
      const k = Math.min(1, q.u),
        x0 = this.x + q.lado * 0.7,
        y0 = y + 0.7;
      for (let i = 0; i < 5; i++) {
        const w = Math.max(0, k - i * 0.05),
          a = 1 - i * 0.18;
        this.luz(
          x0 + (x - x0) * w,
          y0 + (gy - y0) * w + Math.sin(w * 3.14) * 1.2,
          -2 + (gz + 2) * w,
          q.c.r * 5 * a,
          q.c.g * 5 * a,
          q.c.b * 5 * a,
          1.1 * a
        );
      }
      if (q.u >= 1) {
        c.dor = 1;
        this.faiscas(12, [x, gy, gz + 2], '#ffd9a0', 13);
      }
    }
    this.tiros = this.tiros.filter(q => q.u < 1);
  }
  /** @param {Carro} carro */
  trocarCarro(carro) {
    this.carro = carro;
    const E = M.eixos(carro.id);
    if (this.jog) {
      this.grupo.remove(this.jog);
      this.jog.traverse(o => o.geometry && !this.fixas.has(o.geometry) && o.geometry.dispose());
    }
    const g = (this.jog = new T.Group()),
      mat = this.#solido({ tinta: carro.cor, brilho: true });
    mat.envMapIntensity = 1.65;
    /* duas cópias próprias, para o carro inteiro poder ficar translúcido */ const mr = this.#solido();
    this.mCarro = [mat, mr];
    this.casco = new T.Group();
    g.add(this.casco);
    this.#malha(M.carro(carro.id, { rodas: false }), mat, this.casco);
    const rds = E.rs.map(r => M.rodaSolta(r, E.aro, E.raios));
    this.mBorrao?.map.dispose();
    this.mBorrao = this.#dobrar(
      new T.MeshStandardMaterial({
        map: M.borraoDaRoda(E.aro || '#b9bcc2', E.raios),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        roughness: 0.45,
        metalness: 0.35
      })
    );
    this.rodas = [-1, 1].flatMap(s =>
      E.z.map((z, i) => {
        const p = new T.Group();
        p.position.set(s * (E.x + 0.02), E.rs[i], z);
        if (s < 0) p.scale.x = -1;
        p.gira = new T.Group();
        p.add(p.gira);
        this.#malha(rds[i].pneu, mr, p.gira);
        p.miolo = this.#malha(rds[i].miolo, mr, p.gira);
        p.borrao = this.#malha(rds[i].borrao, this.mBorrao, p);
        p.borrao.semSombra = true;
        p.dianteira = i === 0;
        g.add(p);
        return p;
      })
    );
    this.raioRoda = E.r;
    this.E = E;
    const mA = this.#solido({ tinta: this.reg?.acento || '#ffffff' });
    g.asas = [this.#malha(this.G.asaE, mA, this.casco), this.#malha(this.G.asaD, mA, this.casco)];
    g.asas.forEach((m, i) => {
      m.position.set((i ? 1 : -1) * (E.largura * 0.86), 0.78, 0.1);
      m.visible = false;
    });
    g.sombra = new T.Mesh(new T.PlaneGeometry(2.8, 6.4), this.mSombra);
    g.sombra.frustumCulled = false;
    g.sombra.rotation.x = -Math.PI / 2;
    g.add(g.sombra);
    const v = this.visual,
      l = M.letreiro(0.46, 0.15, v.tinta, v.fundo);
    l.pinta(v.texto || 'FUGA');
    this.placaJ = this.#cartaz(this.casco, l.textura, 0.43, 0.135, 0, E.placa, E.zPlaca + 0.02);
    this.grupo.add(g);
    if (this.lanca.length) this.#marcar();
  }
  /** O ponto S da estrada está num túnel, ou a até `antes` metros da entrada e `depois` da saída? @param {number} S */
  #noTunel(S, antes = 0, depois = 0) {
    return this.tuneis.some(([a, b]) => S > a - antes && S < b + depois);
  }
  /** Trem que vai e volta ao lado da pista. @param {any} geo @param {number} n vagões @param {number} x @param {number} y @param {number} ritmo */
  #comboio(geo, n, x, y, ritmo) {
    return { malha: this.#inst(geo, this.mSolido, n, this.grupo), n, x, y, ritmo };
  }
  /** Cenário reciclável: cada camada é uma malha instanciada cujos elementos reaparecem à frente. */
  #cenario(id) {
    const L = (this.camadas = []),
      G = this.grupo,
      tx = this.tx,
      lado = g => (g % 2 ? 1 : -1),
      dens = [1.7, 1.25, 1][this.nivel];
    /** @param {any[]} pecas pares [geometria, material] que compartilham as mesmas posições @param {number} passo metros de S @param {(r:()=>number,g:number)=>number[]} poe [x, y, giroY, escala, escalaY, escalaZ] */
    const camada = (pecas, passo, poe, extra = {}) => {
      const n = Math.ceil((extra.alcance || 640) / passo);
      /* alcance: metros de S em que itens miúdos aparecem */ L.push({
        ms: pecas.map(([g, m]) => this.#inst(g, m, n, G)),
        passo,
        n,
        poe,
        vistos: new Int32Array(n).fill(-1e6),
        sem: L.length * 977 + 13,
        ...extra
      });
    };
    const solido = this.#solido({ porS: true }),
      fF = this.#folha(tx.folhas, 1),
      fP = this.#folha(tx.fronde, 1.3),
      fC = this.#folha(tx.capim, 2.4),
      mS = this.#dobrar(new T.MeshBasicMaterial({ map: tx.sombra, color: '#000', transparent: true, opacity: 0.5, depthWrite: false }), {
        porS: true
      });
    const sombra = (l, c) => {
        const g = new T.PlaneGeometry(l, c);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0.07, c * 0.36);
        return [g, mS];
      },
      arv = (a, f) => [
        [a.tronco, solido],
        [a.folha, f]
      ],
      batS = (V * 60) / this.musica.bpm;
    const liso = this.#solido({ porS: true, plano: true }),
      povo = this.#solido({ porS: true, danca: true }),
      urbano = URBANAS.includes(id),
      letra = (tex, br = 0.8) => this.#dobrar(new T.MeshBasicMaterial({ map: tex, color: new T.Color(br, br, br) }), { porS: true });
    const placa = (tipo, passo, x) => {
      const q = new T.PlaneGeometry(1.05, 1.05);
      q.translate(0, 2.7, 0.02);
      const m = letra(M.sinal(tipo));
      m.transparent = true;
      m.alphaTest = 0.4;
      camada(
        [
          [M.placaPoste(), solido],
          [q, m]
        ],
        passo,
        () => [x, 0, 0, 1],
        { liso: 1 }
      );
    };
    /** Fachada virada para a pista. */ const frente = x => (x > 0 ? -Math.PI / 2 : Math.PI / 2),
      some = [0, 0, 0, 0];
    /** Repete em quarteirões: `cheios` seguidos a cada `ciclo`. */ const quadra = (g, cheios, ciclo, d = 0) =>
      (((g + d) % ciclo) + ciclo) % ciclo < cheios;
    placa('limite', 211, urbano ? 9.3 : 7.9);
    placa('curva', 163, urbano ? -9.3 : -7.9);
    if (this.tuneis.length) {
      camada([[M.tunel(11), liso]], 6, () => [0, 0, 0, 1], { liso: 1, tunel: [-1, -7] });
      camada([[M.lampadaTunel(), liso]], batS, () => [0, 0, 0, 1], {
        liso: 1,
        tunel: [4, -4],
        luz: (x, S) => [0, 6.9, S, 1.5, 0.85, 0.4, 5]
      });
      for (const m of L[L.length - 2].ms) m.semSombra = true;
    }
    /** Quem está de braço erguido dança no tempo da música. */
    const gente = (passo, poe, braco = 0) =>
      [
        ['#d94f3a', '#2b3242'],
        ['#f0e6d2', '#4a3a5a'],
        ['#2f7f8e', '#d8cbb0'],
        ['#e2b23a', '#1f2430']
      ].forEach(([a, b], i) =>
        camada([[M.pessoa(a, b, braco && i % 2), braco ? povo : solido]], passo * (1 + i * 0.23), poe, passo < 100 ? { alcance: 260 } : {})
      );
    if (!urbano)
      camada([[M.baliza(), solido]], batS, (r, g) => [lado(g) * 6.7, 0, 0, 1], { luz: (x, S) => [x, 0.7, S, 1.4, 0.7, 0.25, 0.55] });
    /** Nenhum salto de refrão passa por `S`: ali cabe algo por cima da pista. */
    const livre = S => this.pista.quedas.every(q => S < q * V - 6 || S > (q + 1.8) * V);
    this.trem = null;
    const oficina = { camada, solido, liso, janelas: null, sombra, gente, letra, quadra, some, lado, dens, batS, livre };
    const capim = (x0, x1, passo, so = 0) =>
      camada([[M.capim(), fC]], passo * dens, (r, g) => [(so || lado(g)) * (x0 + r() ** 1.6 * (x1 - x0)), 0, r() * 6, 0.7 + r() * 0.9], {
        alcance: 320
      });
    camada([[M.gaivota(), solido]], 90, r => [(r() - 0.5) * 90, 16 + r() * 16, r() * 6, 1.1 + r()], { voa: 1 });
    if (id === 'litoral') {
      // lado do mar: calçadão, areia cheia, barcos
      camada([...arv(M.palmeira(), fP), sombra(5, 10)], 17 * dens, r => [-(11.2 + r() * 2.2), 0, r() * 6, 0.85 + r() * 0.45]);
      camada([[M.lampiao(), solido]], batS * 4, () => [-7.15, 0, Math.PI / 2, 1], {
        liso: 1,
        luz: (x, S) => [x, 3.7, S, 2.4, 1.5, 0.7, 1.9]
      });
      camada([[M.quiosque(), solido], sombra(6, 8)], 78, r => [-(13.4 + r()), 0, r() * 6, 1], {
        luz: (x, S) => [x, 2.2, S, 2.4, 1.3, 0.5, 2.6]
      });
      for (const [c, p] of [
        ['#c8402e', 15],
        ['#1f7d86', 19],
        ['#d99a1c', 27]
      ])
        camada([[M.guardaSol(c), solido], sombra(3, 4)], p, r => [-(13 + r() * 7), 0, r() * 6, 0.95 + r() * 0.2], { alcance: 420 });
      camada([[M.pranchas(), solido]], 47, r => [-(11.8 + r() * 2), 0, 0.5 + r() * 0.8, 1]);
      camada([[M.salvaVidas(), solido], sombra(4, 7)], 170, () => [-17.5, 0, Math.PI / 2, 1.1], { desl: 40 });
      camada([[M.volei(), solido]], 122, () => [-17, 0, 0.2, 1], { desl: 80 });
      camada([[M.jangada(), solido]], 74, r => [-(20.5 + r() * 2), -0.35, 1.2 + r() * 0.9, 1]);
      camada([[M.pipa(), solido]], 58, r => [-(16 + r() * 16), 11 + r() * 9, 0, 1.3 + r() * 0.5], { voa: 1 });
      gente(13, r => [-(12 + r() * 9), 0, r() * 6, 0.95 + r() * 0.12], 1);
      gente(16, r => [-(7.6 + r() * 2.5), 0, r() < 0.5 ? 0 : Math.PI, 0.95 + r() * 0.12]);
      camada([[M.barco(), solido]], 88, r => [-(48 + r() * 120), 0.1, 0.6 + r() * 2, 1.2 + r()]);
      camada([[M.navio(), solido]], 900, () => [-230, -1, 0.25, 1.15], { desl: 420, alcance: 900 });
      camada([[M.pedra('#5a4a48', 2), solido]], 64, r => [-(26 + r() * 14), -0.4, r() * 6, 0.9 + r() * 1.8]);
      camada([[M.farol(), solido]], 430, () => [-62, 0, 0, 1.25], {
        luz: (x, S) => [x, 20.4, S, 5, 3.6, 1.6, 16 + 12 * Math.max(0, Math.sin(this.U.uTempo.value * 1.6))]
      });
      camada([[M.rodaGigante(), solido]], 520, () => [-44, 0, 0.5, 1.1], { desl: 250 });
      // lado da vila: casario colorido, hotel, jardim
      for (const v of [0, 1])
        camada([[M.sobrado(v), solido]], 12.6, (r, g) => (quadra(g, 8, 11) ? [15.6, 0, -Math.PI / 2, 1, 0.92 + r() * 0.22, 1] : some), {
          liso: 1,
          desl: v * 6.3,
          alcance: 480
        });
      {
        const l = M.letreiro(7, 1.7, '#fff3df', '#b3261c');
        l.pinta('HOTEL MARÉ');
        const q = new T.PlaneGeometry(7, 1.7);
        q.translate(0, 28.6, 3);
        camada(
          [
            [M.hotel(), solido],
            [q, letra(l.textura, 1.7)]
          ],
          252,
          () => [38, 0, -1.1, 1],
          { desl: 150 }
        );
      }
      camada([...arv(M.palmeira(), fP), sombra(5, 10)], 19 * dens, r => [9.2 + r() * 2.4, 0, r() * 6, 0.85 + r() * 0.4]);
      camada(arv(M.palmeira(), fP), 13 * dens, r => [28 + r() * 50, 0, r() * 6, 0.8 + r() * 0.7]);
      camada([[M.casa(), solido]], 61, r => [44 + r() * 14, 0, -1.3, 1 + r() * 0.35]);
      camada(
        [[M.estacionado('seda'), solido], sombra(2.6, 5)],
        33,
        (r, g) => (quadra(g, 3, 4) ? [10.6, 0, 1.57 + (r() - 0.5) * 0.1, 1] : some),
        { alcance: 380 }
      );
      camada(
        [[M.estacionado('tatu'), solido], sombra(2.6, 5)],
        33,
        (r, g) => (quadra(g, 3, 4, 1) ? [10.6, 0, -1.57 + (r() - 0.5) * 0.1, 1] : some),
        { alcance: 380, desl: 8 }
      );
      camada([[M.van(), solido], sombra(3, 5)], 118, r => [10.4, 0, 1.5, 1]);
      gente(22, r => [12.9 + r() * 0.7, 0, r() * 6, 0.95 + r() * 0.12]);
      camada([[M.moita(), fF]], 6 * dens, r => [8 + r() ** 2 * 30, 0, r() * 6, 0.7 + r() * 0.8]);
      camada([[M.hortensia(), fF]], 9 * dens, r => [8 + r() * 1.2, 0, r() * 6, 0.7 + r() * 0.3], { alcance: 300 });
      capim(6.8, 13, 2.6, 1);
    }
    if (id === 'serra') {
      camada([...arv(M.araucaria(), fF), sombra(5, 12)], 24 * dens, (r, g) => [lado(g) * (10.8 + r() * 9), 0, r() * 6, 0.9 + r() * 0.35]);
      camada(arv(M.araucaria(), fF), 13 * dens, (r, g) => [lado(g) * (26 + r() * 70), -0.4, r() * 6, 1 + r() * 0.7]);
      camada([...arv(M.arvore(2), fF), sombra(6, 8)], 12 * dens, (r, g) => [lado(g) * (11.5 + r() * 14), 0, r() * 6, 0.85 + r() * 0.6]);
      camada(arv(M.arvore(5), fF), 6 * dens, (r, g) => [lado(g) * (26 + r() * 60), -0.3, r() * 6, 1 + r() * 0.9]);
      camada(
        [[M.hortensia(), fF]],
        2.1 * dens,
        (r, g) => (quadra(Math.floor(g / 2), 20, 26) ? [lado(g) * (8.15 + r() * 1.1), 0, r() * 6, 0.85 + r() * 0.45] : some),
        { alcance: 360 }
      );
      camada([[M.moita(), fF]], 4 * dens, (r, g) => [lado(g) * (9 + r() ** 2 * 26), 0, r() * 6, 0.7 + r()]);
      camada([[M.guardrail(5.4), solido]], 4, () => [7.35, 0, Math.PI, 1], { liso: 1, alcance: 400 });
      camada([[M.guardrail(5.4), solido]], 4, () => [-7.35, 0, 0, 1], { liso: 1, alcance: 400 });
      camada([[M.chale(), solido]], 86, r => [19.5 + r() * 2, 0, -1.15, 1.05], { luz: (x, S) => [x - 5, 2.5, S, 2.4, 1.5, 0.7, 3] });
      camada([[M.chale(), solido]], 143, r => [-(23 + r() * 4), 0, 1.1, 1], { desl: 70 });
      camada([[M.poste(), solido]], POSTES.serra[0], (r, g) => [lado(g) * 8.5, 0, g % 2 ? 0 : Math.PI, 1], {
        liso: 1,
        luz: (x, S) => [x * 0.77, 7.85, S, 2.6, 1.6, 0.75, 3]
      });
      camada([[M.igreja(), solido]], 330, () => [30, 0, -1.2, 1.15], { desl: 130 });
      camada([[M.varal('bandeiras'), solido]], 173, () => [0, 0, 0, 1], { liso: 1, desl: 60 });
      camada([[M.bancaFrutas(), solido], sombra(4, 5)], 137, () => [10.4, 0, -1.1, 1], {
        desl: 30,
        luz: (x, S) => [x, 2.2, S, 2.2, 1.4, 0.6, 1.8]
      });
      for (let i = 0; i < 4; i++)
        camada(
          [
            [M.vinhaEstaca(6), solido],
            [M.vinhaFolha(6), fF]
          ],
          6,
          (r, g) => (quadra(g, 20, 38) ? [-(13.5 + i * 2.6), 0, 0, 1] : some),
          { liso: 1, alcance: 460 }
        );
      camada(
        [[M.girassol(), solido]],
        1.5,
        (r, g) => (quadra(g, 80, 150) ? [12 + r() * 13, 0, (r() - 0.5) * 0.8, 0.85 + r() * 0.4] : some),
        { alcance: 330 }
      );
      camada([[M.feno(), solido]], 21, (r, g) => (quadra(g, 5, 9) ? [lado(g) * (14 + r() * 12), 0, r() * 6, 1] : some));
      camada([[M.vaca(), solido]], 13, (r, g) => (quadra(g, 14, 22, 6) ? [-(17 + r() * 24), 0, r() * 6, 0.95 + r() * 0.2] : some));
      camada([[M.cerca(6), solido]], 6, () => [-11.6, 0, 0, 1], { liso: 1 });
      gente(41, r => [9.2 + r() * 3, 0, r() * 6, 0.95 + r() * 0.12], 1);
      camada([[M.pedra('#6a665c', 4), solido]], 27, (r, g) => [lado(g) * (9.5 + r() * 16), -0.2, r() * 6, 0.6 + r() * 1.5]);
      camada([[M.capivara(), solido]], 73, (r, g) => [lado(g) * (8.6 + r() * 2), 0, r() * 6, 0.9 + r() * 0.3]);
      capim(7.8, 16, 1.5);
    }
    if (id === 'deserto') {
      camada([[M.agave(), solido]], 5.5 * dens, (r, g) => [lado(g) * (8.2 + r() ** 1.6 * 16), 0, r() * 6, 0.7 + r() * 0.7], {
        alcance: 330
      });
      camada([[M.cerca(6), solido]], 6, (r, g) => (quadra(g, 34, 60) ? [10.9, 0, 0, 1] : some), { liso: 1 });
      camada([[M.cacto(), solido], sombra(2.4, 9)], 11, (r, g) => [lado(g) * (9.5 + r() * 26), 0, r() * 6, 0.8 + r() * 0.8]);
      camada([[M.chapada(1), solido]], 95, (r, g) => [lado(g) * (75 + r() * 90), -1, r() * 6, 0.8 + r() * 1.1]);
      camada([[M.chapada(4), solido]], 125, (r, g) => [-lado(g) * (52 + r() * 40), -1, r() * 6, 0.5 + r() * 0.5]);
      camada([[M.pedra('#9a5a3c', 1), solido]], 9, (r, g) => [lado(g) * (8.8 + r() ** 1.5 * 40), -0.15, r() * 6, 0.35 + r() * 1.3]);
      camada(
        [[M.pedra((_, y) => ['#7c3d28', '#91492f', '#6d3424', '#9c573a'][Math.abs(Math.floor(y * 9 + Math.sin(y * 21))) % 4], 6), solido]],
        46,
        (r, g) => [lado(g) * (15 + r() * 12), -0.5, r() * 6, 2.2 + r() * 2.4]
      );
      camada([[M.arcoRocha(), solido]], 720, () => [0, 0, 0, 1], { liso: 1, desl: 260, alcance: 800 });
      {
        const l = M.letreiro(5, 1.95, '#ff6a8a', '#1d1420');
        l.pinta('POUSADA', 'do Lagarto');
        const q = new T.PlaneGeometry(5, 1.95);
        q.translate(0, 7.6, 0.22);
        camada(
          [
            [M.placaMotel(), solido],
            [q, letra(l.textura, 1.5)]
          ],
          410,
          () => [12.6, 0, -0.15, 1],
          { desl: 190, luz: (x, S) => [x, 7, S + 1, 3, 1, 0.8, 6] }
        );
      }
      camada([[M.casa(), solido]], 410, () => [25, 0, -Math.PI / 2, 1.3], { desl: 208, liso: 1 });
      camada([[M.dino(), solido], sombra(6, 16)], 530, () => [-16.5, 0, 2.5, 1], { desl: 330 });
      camada([[M.bombaPetroleo(), solido]], 88, (r, g) => (quadra(g, 3, 5) ? [-(33 + r() * 26), 0, r() * 6, 1] : some));
      camada([[M.estacionado('caravela', true), solido], sombra(2.6, 5)], 150, (r, g) => [lado(g) * (10 + r() * 3), -0.1, r() * 6, 1]);
      camada([[M.bancaFrutas(), solido], sombra(4, 5)], 233, () => [-10.6, 0, 1.1, 1], {
        desl: 100,
        luz: (x, S) => [x, 2.2, S, 2.2, 1.4, 0.6, 1.8]
      });
      camada([[M.posto(), solido]], 340, () => [22, 0, -1.571, 1], { desl: 90, luz: (x, S) => [x - 2, 4.6, S, 3, 2.3, 1.3, 11] });
      camada([[M.cataventoTorre(), solido]], 120, (r, g) => [lado(g) * (95 + r() * 60), -2, 0, 1]);
      camada([[M.cataventoPas(), solido]], 120, (r, g) => [lado(g) * (95 + r() * 60), -2, 0, 1], { gira: 1, seme: L.length - 1 });
      camada([[M.trilho(12), liso]], 12, () => [-24, 1, 0, 1], { liso: 1 });
      this.trem = this.#comboio(M.trem(), 9, -24, 1.3, 0.11);
      camada([[M.posteFio(40), solido]], 40, () => [12.5, 0, 0, 1], { liso: 1 });
      camada([[M.balao(), solido]], 120, (r, g) => [lado(g) * (40 + r() * 70), 16 + r() * 26, r() * 6, 1.1 + r() * 0.5]);
      camada([[M.moita(), fF]], 7 * dens, (r, g) => [lado(g) * (8 + r() ** 2 * 36), 0, r() * 6, 0.45 + r() * 0.5]);
      capim(7, 18, 2.2);
    }
    if (id === 'neve') montarNeve(oficina);
    if (id === 'serradomar')
      montarMata({
        ...oficina,
        folhagem: { copa: fF, fronde: fP, larga: this.#folha(tx.larga, 1.1) },
        agua: this.#agua(false),
        bruma: this.#agua(true),
        capim
      });
    if (id === 'futuro') {
      montarFuturo({ ...oficina, janelas: this.#solido({ porS: true, janelas: true }) });
      this.trem = this.#comboio(M.bala(), 7, -12.4, 9.8, 0.2);
    }
    if (id === 'centro') {
      const mPr = this.#solido({ porS: true, janelas: true }),
        pr = [[M.predio(0), mPr]],
        pr1 = [[M.predio(1), mPr]],
        pr2 = [[M.predio(2), mPr]],
        cx = (r, g, a, b, h0, h1) => {
          const w = 9 + r() * 8;
          return [lado(g) * (a + r() * b + w / 2), 0, 0, w, h0 + r() ** 2 * h1, 9 + r() * 6];
        };
      camada(pr, 15, (r, g) => cx(r, g, 13, 1.6, 12, 24));
      camada(pr1, 15, (r, g) => cx(r, g + (g & 2), 13, 1.6, 13, 26), { desl: 7.5 });
      camada(pr, 18, (r, g) => cx(r, g, 32, 40, 26, 50));
      camada(pr2, 18, (r, g) => cx(r, g, 32, 40, 34, 70), { desl: 9 });
      // calçada e vagas
      for (const [k, c] of ['seda', 'hatch', 'jagunco'].entries())
        camada(
          [[M.estacionado(c), solido], sombra(2.6, 4.6)],
          [13, 17, 41][k],
          (r, g) => (r() < 0.78 ? [lado(g + k) * 7.25, 0, lado(g + k) > 0 ? 0 : Math.PI, 1] : some),
          { alcance: 330, desl: k * 5 }
        );
      gente(7, (r, g) => [lado(g) * (9.4 + r() * 2.6), 0, r() < 0.5 ? 0 : Math.PI, 0.95 + r() * 0.12]);
      gente(31, (r, g) => [lado(g) * (9.6 + r() * 1.6), 0, r() * 6, 0.95 + r() * 0.12], 1);
      camada([[M.pontoOnibus(), solido]], 97, (r, g) => [lado(g) * 10, 0, g % 2 ? 0 : Math.PI, 1]);
      camada([[M.bancaJornal(), solido]], 83, (r, g) => [lado(g) * 11.4, 0, frente(lado(g)), 1], {
        desl: 30,
        luz: (x, S) => [x * 0.9, 1.6, S, 2.4, 1.8, 1.1, 1.6]
      });
      camada(
        [[M.mesas(), solido], sombra(3, 3)],
        11,
        (r, g) => (quadra(g, 5, 11) ? [lado(Math.floor(g / 11)) * (11 + r() * 0.8), 0, r() * 6, 1] : some),
        { alcance: 360, luz: (x, S) => [x, 1, S, 2, 1.1, 0.4, 0.7] }
      );
      // sem passarela onde o grande salto levaria a câmera por dentro dela
      camada([[M.passarela(), solido]], 260, (r, g) => (livre(g * 260 + 120) ? [0, 0, 0, 1] : some), { liso: 1, desl: 120 });
      gente(260, (r, g) => (livre(g * 260 + 120) ? [(r() - 0.5) * 9, 6.75, 0, 1] : some), 1);
      for (let i = L.length - 4; i < L.length; i++) {
        L[i].liso = 1;
        L[i].desl = 120;
        L[i].passo = 260;
      }
      camada([[M.poste(), solido], sombra(1.2, 8)], POSTES.centro[0], (r, g) => [lado(g) * 8.95, 0, g % 2 ? 0 : Math.PI, 1], {
        liso: 1,
        luz: (x, S) => [x * 0.78, 7.85, S, 2.6, 1.6, 0.75, 3.2]
      });
      camada([[M.semaforo(), solido]], 260, () => [9, 0, 0, 1], { liso: 1, desl: 20 });
      camada([[M.varal('luzes', 9.2, 7.6), solido]], batS * 8, (r, g) => (quadra(g, 3, 5) ? [0, 0, 0, 1] : some), {
        liso: 1,
        desl: batS * 2
      });
      camada([[M.telao(), solido]], 109, (r, g) => [lado(g) * 14.6, 0, lado(g) * -0.42, 1.15], {
        desl: 55,
        luz: (x, S) => [x * 0.8, 8, S + 1, this.U.uFebA.value.r * 3, this.U.uFebA.value.g * 3, this.U.uFebA.value.b * 3, 7]
      });
      for (const [i, [s, c, f]] of [
        ['CINE', '#ff4a7a', '#1a0f1c'],
        ['BAR', '#4ae0ff', '#0f1622'],
        ['JAZZ', '#ffce4a', '#1c140c'],
        ['SUCOS', '#7aff8a', '#0e1a12']
      ].entries()) {
        const l = M.letreiro(4.4, 1.35, c, f);
        l.pinta(s);
        const q = new T.PlaneGeometry(4.4, 1.35);
        q.rotateZ(Math.PI / 2);
        q.translate(0, 7.2, 0.14);
        camada(
          [
            [
              new M.Peca()
                .por(new T.BoxGeometry(1.55, 4.6, 0.22), '#17181c', { r: 0.5 }, 0, 7.2, 0)
                .por(new T.BoxGeometry(2, 0.1, 0.1), '#33363c', {}, 0, 8.6, -0.05)
                .fim(),
              solido
            ],
            [q, letra(l.textura, 1.9)]
          ],
          61 + i * 13,
          (r, g) => [lado(g + i) * 12.1, 0, 0, 1],
          {
            desl: i * 17,
            luz: (x, S) => {
              const k = (l.cor = l.cor || M.cor(c));
              return [x * 0.95, 7, S + 0.6, k.r * 2.6, k.g * 2.6, k.b * 2.6, 2.6];
            }
          }
        );
      }
      camada(
        [
          [M.jardineira(), solido],
          [M.hortensia().translate(0, 0.45, 0), fF]
        ],
        12.5,
        (r, g) => [lado(g) * 9.3, 0, Math.PI / 2, 1],
        { alcance: 330, desl: 3 }
      );
      camada([...arv(M.arvore(3), fF), sombra(4, 6)], 23, (r, g) => [lado(g) * 10.3, 0, r() * 6, 0.75 + r() * 0.2]);
      const an = [
        ['RÁDIO FUGA 98,5', '#ffe14a', '#16161c'],
        ['CAFÉ DA SERRA', '#fff3df', '#5b2a1c'],
        ['PNEUS JAGUNÇO', '#ffffff', '#b3261c']
      ];
      an.forEach(([s, a, b], i) => {
        const l = M.letreiro(7, 3.3, a, b);
        l.pinta(s);
        const q = new T.PlaneGeometry(7, 3.3);
        q.translate(0, 6.6, 0.13);
        camada(
          [
            [M.outdoor(), solido],
            [q, letra(l.textura, 1.15)]
          ],
          190 + i * 37,
          (r, g) => [lado(g + i) * 14.4, 0, lado(g + i) * -0.3, 1],
          { desl: 20 }
        );
      });
    }
  }

  /**
   * Desenha um quadro. @param {number} t segundos da música @param {number} dt @param {any} p Partida
   * @param {{menu?:boolean, garagem?:boolean, seco?:boolean}} [o] menu/garagem = câmeras de vitrine; seco = só atualiza, sem renderizar
   */
  quadroEm(t, dt, p, o = {}) {
    const U = this.U,
      P = this.pista,
      S = t * V,
      suave = (a, b, v) => a + (b - a) * (1 - Math.exp(-v * dt)),
      rnd = Math.random;
    const idx = Math.max(0, Math.min(P.amostras - 2, Math.floor((t - T0) / PASSO))),
      en = P.tabela[idx * 4 + 3],
      bat = P.tabela[idx * 4 + 1] + (P.tabela[idx * 4 + 5] - P.tabela[idx * 4 + 1]) * Math.min(1, (t - T0) / PASSO - idx);
    this.final.quadro(S, dt, p.acabou && p.fugiu && !o.menu && !o.garagem ? t - p.t : -1, this.calmo);
    const fecho = this.final.ativo ? this.final : null;
    const pulso = (1 - (bat - Math.floor(bat))) ** 3,
      nitro = p.emNitro && !(p.acabou && !p.fugiu) ? 1 : 0,
      preso = p.acabou && !p.fugiu && !o.menu && !o.garagem;
    if (preso && this.prisao.u < 0) {
      this.prisao.comecar(
        this.policia.viaturas.map((g, i) => (g.visible ? Math.min(20, g.position.z) : 15 + i * 3)),
        this.calmo
      );
      this.#marcar();
    } else if (!preso && this.prisao.u >= 0) this.prisao.reiniciar();
    this.uChao.linha.value = preso ? suave(this.uChao.linha.value, 0, 3) : 1;
    this.embalo = suave(this.embalo, preso ? 0 : nitro ? 1.35 : Math.min(1, p.combo / 48), nitro ? 4 : 1.6);
    this.k = proxima(this.k, this.pressa, en, this.embalo, dt);
    U.uS.value = S;
    U.uK.value = this.k;
    U.uPulso.value = pulso;
    U.uBat.value = (this.musica.bpm > 165 ? bat * 0.5 : bat) % 64;
    /* nunca pisca mais de 3 vezes por segundo */ this.febre = suave(
      this.febre,
      p.emFebre && !o.garagem && !preso ? 1 : 0,
      p.emFebre ? 5 : 3
    );
    U.uFebre.value = this.febre * (this.calmo ? 0.55 : 1);
    this.onda += dt * 1.15;
    this.soco = Math.max(0, this.soco - dt * 1.5);
    {
      const q = P.quedas.find(v => v > t),
        dur = 240 / this.musica.bpm;
      this.tensao = q !== undefined && !p.acabou && !o.menu && !o.garagem ? Math.max(0, 1 - (q - t) / dur) ** 1.4 : 0;
    }
    U.uTempo.value = this.uC.tempo.value = t + 100;
    this.uChao.nitro.value = nitro;
    this.nL = 0;
    const dob = U.uDobra.value,
      z0 = -D0 / DP,
      amostra = (a, d) => a[Math.max(0, Math.round(((S + d / this.k) / V - T0) / PASSO))] || 0; // depois da fronteira a estrada é reta
    for (const s of [1, -1]) {
      let hx = 0,
        hy = 0,
        x = 0,
        y = 0;
      for (let i = Math.floor(z0); i >= 0 && i < NB; i += s) {
        const d = D0 + i * DP;
        if (i === Math.floor(z0)) {
          dob[i].set(0, 0);
          if (Math.abs(d) < DP) continue;
        }
        hx += amostra(P.curva, d) * DP;
        hy += amostra(P.relevo, d) * DP;
        x += hx * DP;
        y += hy * DP;
        dob[i].set(x, y);
      }
    }
    // o túnel que vale para a luz é o que está em volta do carro ou o próximo
    const tun = this.tuneis.find(([, b]) => b > S - 40);
    U.uTun.value.set(tun ? tun[0] : 0, tun ? tun[1] : 0);
    // o céu gira com a curva e desce na subida; a câmera olha para onde a estrada vai
    const curva = o.garagem ? 0 : amostra(P.curva, 6);
    this.rumo += curva * V * dt * this.k * 0.8;
    this.rumo *= Math.exp(-dt * 0.05);
    this.uC.giro.value = this.rumo;
    this.uC.rampa.value = o.garagem ? 0 : suave(this.uC.rampa.value, amostra(P.ladeira, 0), 3);
    this.dobraCurva = suave(this.dobraCurva, curva, 5);
    {
      const i = z0 + 34 / DP,
        j = Math.floor(i),
        q = e => dob[j][e] * (1 - i + j) + dob[j + 1][e] * (i - j);
      this.adiante[0] = q('x') / 34; // inclinação média da estrada até 34 m à frente: para o lado e para cima
      this.adiante[1] = q('y') / 34;
    }
    // o sol desce e a chuva vem e vai com a música; na garagem é sempre a hora da largada
    const hora = o.garagem ? 0 : t,
      chuva = o.garagem ? 0 : chuvaEm(this.fase, this.chuva, t);
    this.uChao.molhado.value = o.garagem ? 0 : Math.max(this.fase.regiao === 'futuro' ? 0.42 : 0, molhadoEm(this.fase, this.chuva, t));
    if (!o.seco) {
      const [cedo, tarde] = this.fase.luz,
        m = luzEm(this.fase, hora, this.musica.duracao),
        virando = chuva > 0 && chuva < 1,
        q = chuva > 0.5 ? this.ambChuva : this.ambSeco;
      this.#iluminar(m, chuva);
      if (this.quadro % (virando ? 10 : 20) === 0) this.#assarCeu();
      this.cena.environment = q[Math.round(((m - cedo) / (tarde - cedo)) * (q.length - 1))].texture;
      const s = this.uC.solD.value,
        az = Math.atan2(s.x, -s.z) - this.rumo;
      U.uSolM.value.set(Math.sin(az), s.y, -Math.cos(az)).normalize();
      this.solL.position.copy(U.uSolM.value).multiplyScalar(50);
    }
    const noite = U.uNoite.value,
      ac = this.uChao.ac.value,
      ras = this.visual.rastro,
      fogo = ras === 'arco' ? this.corR.setHSL((t * 0.45) % 1, 1, 0.5) : ras ? this.corR.copy(cor(ras)) : ac; // cor das chamas do nitro e do voo

    // carro do jogador
    const J = this.jog,
      alvo = o.garagem ? 0 : xFaixa(p.faixa) * (preso ? 0.35 : 1), // preso, ele escorrega para o meio da pista
      xa = this.x;
    this.x = suave(this.x, alvo, preso ? 2.4 : 22);
    this.vx = suave(this.vx, dt ? (this.x - xa) / dt : 0, 20);
    // a traseira só sai quando a seta é segurada de verdade; um toque rápido é uma troca limpa
    const der = p.derrapando && t - p.derrapando.t > 0.2 ? (p.derrapando.acao === 'dir' ? 1 : -1) : 0,
      y = fecho ? fecho.altura : o.menu ? Math.min(1.4, p.altura) : p.altura,
      bx = p.rebaixo,
      ol = Math.min(1, (t - p.tOleo) / 0.9),
      furo = t - p.tFuro < 1.6 ? 1 : 0;
    this.giro = suave(this.giro, der * 0.26, 7);
    J.position.set(this.x, y, 0);
    J.rotation.set(
      y ? Math.cos(Math.min(1, (t - p.tPulo) / p.dPulo) * Math.PI) * (p.dPulo > 0.6 ? 0.24 : 0.16) : 0,
      -this.vx * 0.009 - this.giro + (ol < 1 ? (1 - (1 - ol) ** 2) * 6.283 : 0) + furo * Math.sin(t * 17) * 0.09,
      -this.vx * 0.006
    );
    if (fecho) J.rotation.x = fecho.nariz;
    if (preso) J.rotation.set(-0.028 * Math.max(0, 1 - this.prisao.u / 1.5) * Math.min(1, this.prisao.u * 4), 0, 0); // freada: o nariz mergulha
    // voo do X: sobe de bico, dá um giro completo e desce reto; asas abertas só no ar
    const noCeu = p.emVoo && !o.garagem && !o.menu,
      sub = noCeu ? p.subida : 0;
    if (noCeu) {
      const u = t - p.tVoo,
        r = p.pouso - t,
        g = Math.max(0, Math.min(1, (u - 0.12) / 0.8));
      J.rotation.set(
        0.34 * Math.max(0, 1 - u / 1.05) - 0.2 * Math.max(0, 1 - r / 0.75) + Math.sin(t * 2.1) * 0.025,
        -this.vx * 0.01,
        -this.vx * 0.03 + (this.calmo ? 0 : g * g * (3 - 2 * g) * 6.283)
      );
    }
    J.asas.forEach((m, i) => {
      m.visible = noCeu;
      if (noCeu) {
        m.scale.setScalar(Math.max(0.01, Math.min(1, sub * 1.3)));
        m.rotation.z = (i ? 1 : -1) * (Math.sin(t * 9) * 0.09 + 0.08);
      }
    });
    if (noCeu) {
      for (const s of [-1, 1])
        for (const z of this.E.z)
          this.luz(this.x + s * 0.7, y + 0.04, z, fogo.r * 3 + 1, fogo.g * 3 + 1, fogo.b * 3 + 1, 1.1 + rnd() * 0.4, 0.6);
      if (rnd() < dt * 60) this.faiscas(1, [this.x + (rnd() - 0.5) * 1.5, y - 0.1, 1.6], '#ffd84a', 4);
      this.luz(xFaixa(p.faixa), 0.12, 0, ac.r, ac.g, ac.b, 3.4, 0.5);
    }
    {
      const f = p.invisivel && !o.garagem && !o.menu,
        r = p.ate.fantasma - t,
        a = f ? (r < 1.6 && Math.floor(t * 8) % 2 ? 0.75 : 0.26) : 1;
      for (const m of this.mCarro) {
        m.transparent = f;
        m.opacity = a;
      }
      J.sombra.visible = !f;
      if (f) {
        for (const z of [-1.6, 0, 1.6]) this.luz(this.x, y + 0.7, z, 0.5, 0.28, 1.1, 3, 1.6);
        if (rnd() < dt * 26) this.faiscas(1, [this.x + (rnd() - 0.5) * 2, y + rnd() * 1.4, rnd() * 2], '#b48cff', 3);
      }
    }
    /** quanto a estrada anda agora, perto do normal: na prisão ela freia até parar */ const anda =
      preso && dt ? Math.max(0, Math.min(1, (S - this.sAntes) / dt / V)) : 1;
    this.sAntes = S;
    const mola = o.garagem ? 0 : Math.sin(t * 23) * 0.004 + pulso * -0.012;
    this.casco.position.y = mola - bx * 0.16 - Math.abs(this.vx) * 0.0008;
    this.casco.scale.y = 1 - bx * 0.24;
    this.casco.rotation.set(-nitro * 0.018 + bx * 0.02, 0, this.vx * 0.0055 + this.giro * 0.12 + this.dobraCurva * 9);
    // rodas: devagar, vê-se cada raio; depressa, a câmera só pega o borrão, que gira no máximo o que um quadro consegue mostrar sem parecer ir para trás
    const giroRoda = (anda * V * this.k) / this.raioRoda,
      borra = Math.max(0, Math.min(1, (giroRoda - 16) / 34));
    this.mBorrao.opacity = borra * (this.mCarro[0].transparent ? this.mCarro[0].opacity : 1);
    for (const w of this.rodas) {
      w.gira.rotation.x -= giroRoda * dt;
      w.miolo.visible = borra < 0.9;
      w.borrao.visible = borra > 0.02;
      w.borrao.rotation.x -= Math.min(giroRoda * dt, 0.4);
      w.rotation.y = w.dianteira ? (w.scale.x < 0 ? -1 : 1) * 0 - this.vx * 0.02 + this.giro * 1.1 : 0;
    }
    J.sombra.position.set(0, 0.035 - y, 0.6);
    J.sombra.scale.setScalar(1 + y * 0.12);
    J.visible = !fecho?.some && !(!preso && t - p.tBatida < 0.6 && Math.floor(t * 16) % 2 && !this.calmo && t > 0);
    const tz = this.E.traseira,
      pos = (x, z) => {
        const c = Math.cos(J.rotation.y),
          s = Math.sin(J.rotation.y);
        return [this.x + x * c + z * s, z * c - x * s];
      };
    for (const s of [-1, 1]) {
      const [lx, lz] = pos(s * this.E.xLuz, tz + 0.06);
      this.luz(lx, y + this.E.lanterna, lz, 1.6, 0.12, 0.05, 0.9 + noite * 0.9, 0.5 + noite * 0.5);
      if (!o.garagem && (nitro || (this.embalo > 0.85 && this.E.canos))) {
        const [ex, ez] = pos(s * this.E.largura * 0.56, tz + 0.3),
          f = nitro ? 1 : 0.35;
        for (let i = 0; i < 5; i++)
          this.luz(
            ex,
            y + this.E.escape,
            ez + i * 0.22 * f,
            fogo.r * 5 * f + 1.6 * f,
            fogo.g * 5 * f + 1.6 * f,
            fogo.b * 5 * f + 1.6 * f,
            (0.62 - i * 0.09) * (0.8 + rnd() * 0.4) * (nitro ? 1.35 : 1)
          );
      }
    }
    if (der && !y && !this.calmo && rnd() < dt * 60) {
      const [a, b] = pos((rnd() < 0.5 ? -1 : 1) * 0.8, 1.4);
      this.fumaca(1, [a, 0.25, b], 0.95, 1.5);
      if (rnd() < 0.5) this.faiscas(1, [a, 0.1, b], this.reg.acento, 5);
    }
    if (bx > 0.5 && rnd() < dt * 120) this.faiscas(3, [this.x + (rnd() - 0.5) * 1.6, 0.1, 1.2], '#ffb347', 7);
    if (furo && rnd() < dt * 70) this.faiscas(2, [this.x - 0.8, 0.08, 1.3], '#ffcf8a', 6);
    if (ol < 1 && rnd() < dt * 40) this.fumaca(1, [this.x, 0.2, 0.5], 0.7, 1.4);
    if (!o.menu && !o.garagem && !URBANAS.includes(this.fase.regiao) && this.uChao.molhado.value < 0.2 && rnd() < dt * 14 * this.k)
      this.fumaca(1, [this.x + (rnd() - 0.5) * 1.6, 0.15, 2.4], 0.55, 0.9);

    // festa: luz sob o carro, faíscas e feixes que varrem o céu na batida
    if (this.febre > 0.02 && !o.garagem) {
      const f = this.febre,
        A = U.uFebA.value,
        B = U.uFebB.value,
        m = Math.floor(bat) % 2 ? A : B,
        s = f * (1 + pulso * 1.4);
      for (const l of [-1, 1]) this.luz(this.x + l * 1.05, 0.16, 0.2, m.r * s * 2.4, m.g * s * 2.4, m.b * s * 2.4, 0.7, 0.5);
      if (!this.#noTunel(S, 60))
        for (let i = 0; i < 10; i++) {
          const l = i % 2 ? 1 : -1,
            k = i % 4 < 2 ? A : B,
            h = 90 + i * 9,
            g = l * (0.28 + 0.34 * Math.sin(bat * 0.785 + i * 1.3)),
            z = -70 - i * 17,
            bx2 = l * (17 + i * 3.4),
            e = f * (0.34 + pulso * 0.3);
          this.luz(bx2 - Math.sin(g) * h * 0.42, Math.cos(g) * h * 0.42, z, k.r * e, k.g * e, k.b * e, 4.2, h, 0, g);
        }
      if (rnd() < dt * 26 && !p.acabou)
        this.faiscas(2, [this.x + (rnd() < 0.5 ? -0.9 : 0.9), 0.2, 1.4], this.reg.febre[rnd() < 0.5 ? 0 : 1], 9);
      if (rnd() < dt * 3 && !this.calmo) this.confete(3);
    }
    if ((p.noRefrao || p.emFebre) && !this.calmo && !p.acabou && Math.floor(bat / 2) !== this.fogoB) {
      this.fogoB = Math.floor(bat / 2);
      if (rnd() < (p.noRefrao ? 0.9 : 0.45)) this.fogos();
    }

    // hora do próximo toque
    this.mira.position.set(this.x, 0, -FRENTE);
    const mb = 1 + pulso * 0.1;
    this.mira.scale.set(mb, 1, mb);
    let prox = null;
    if (!p.emVoo)
      for (let i = p.iE; i < P.eventos.length && P.eventos[i].t < t + 0.85; i++)
        if (!p.juizos[i] && P.eventos[i].t > t - 0.06) {
          prox = P.eventos[i];
          break;
        }
    const falta = prox ? Math.max(0, prox.t - t) : 9;
    if (prox) this.mHaste.color.copy(cor(CORES_ACAO[prox.acao] || this.reg.acento)).multiplyScalar(2.2);
    this.mHaste.opacity = prox ? Math.min(1, (0.85 - falta) * 3) : 0;
    for (const m of this.hastes) {
      m.visible = !!prox && !o.menu && !preso;
      m.position.set(this.x + m.lado * (1.36 + Math.min(0.85, falta) * 3), 0, -FRENTE);
    }

    if (preso) this.prisao.quadro(dt, this.x, this.E, this.policia.viaturas);
    this.policia.quadro({ t: preso ? t + this.prisao.u : t, dt, p, x: this.x, preso, some: !!(o.menu || o.garagem), calmo: this.calmo });
    if (fecho) fecho.frear(this.policia.viaturas);

    // obstáculos
    const D = tt => (tt * V - S) * this.k + FRENTE,
      usa = {};
    for (const k in this.piscina) {
      usa[k] = 0;
      for (const g of this.piscina[k]) g.visible = false;
    }
    let alvoH = null;
    if (!o.garagem)
      for (let i = 0; i < P.obstaculos.length; i++) {
        const ob = P.obstaculos[i],
          c = ob.tipo === 'contramao',
          d = c ? FRENTE + (ob.t - t) * V * this.k * 1.8 : D(ob.t);
        if (ob.t < t - 1.8) continue;
        if (preso && (c || (d > -14 && d < 34))) continue; // o trânsito some do lugar da cena
        if (d > 520) {
          if (!c) break;
          continue;
        }
        if (ob.t > t + 9) break;
        const g = this.piscina[ob.tipo][usa[ob.tipo]++];
        if (!g) continue;
        g.visible = true;
        const v = p.atropelados.has(i) && ob.tipo !== 'carreta' ? Math.max(0, t - ob.t) : 0,
          l = i % 2 ? 1 : -1,
          falt = ob.t - t;
        let x = ob.faixa < 0 ? 0 : xFaixa(ob.faixa),
          ry = c ? Math.PI : 0;
        if (ob.vem !== ob.faixa) {
          const q = Math.max(0, Math.min(1, (1.7 - falt) / 0.75)),
            sv = q * q * (3 - 2 * q),
            xv = xFaixa(ob.vem);
          ry = (xv - x) * -0.05 * Math.sin(q * Math.PI) * -1;
          const sg = Math.sign(x - xv);
          x = xv + (x - xv) * sv;
          if (falt < 2.6 && falt > 0.3 && Math.floor(t * 6) % 2) this.luz(x + sg * 0.85, 0.8, -d, 5, 2.2, 0.3, 1.8);
        }
        if (ob.tipo === 'moto') x += Math.sin(t * 2 + i) * 0.35;
        g.position.set(
          x + l * v * 16,
          v ? Math.max(0, 9 * v - 12 * v * v) : 0,
          -d - ({ barreira: 0.2, carreta: 0.6, obra: 1.5, oleo: 2, espinhos: 0.4, contramao: 2.4, moto: 1 }[ob.tipo] ?? 2.15) - v * 26
        );
        g.rotation.set(v * 5, ry + v * 4 * l, v * 7 * l);
        if (v && ob.tipo === 'barreira') g.rotation.set(v * 3, v * l, 0);
        if (g.sombra) g.sombra.visible = !v;
        if (v) continue;
        if (c) {
          const ps = Math.floor(t * 8) % 2;
          for (const s of [-1, 1]) this.luz(x + s * 0.62, 0.62, -d + 0.1, 6, 5.5, 4.4, 3.4 + Math.min(4, d * 0.03), 2);
          this.luz(x + (ps ? 0.3 : -0.3), 1.6, -d - 2, ps ? 6 : 0.5, 0.6, ps ? 0.5 : 6, 4, 2.4);
        } else if (['hatch', 'seda', 'van', 'caminhao', 'onibus'].includes(ob.tipo)) {
          const lw = { hatch: 0.53, seda: 0.53, van: 0.72, caminhao: 0.95, onibus: 1 }[ob.tipo],
            ly = { hatch: 0.8, seda: 0.77, van: 0.82, caminhao: 0.75, onibus: 1.1 }[ob.tipo];
          for (const s of [-1, 1]) this.luz(x + s * lw, ly, -d + 0.06, 1.5, 0.1, 0.04, 0.7 + noite * 0.8, 0.4 + noite * 0.4);
          if (noite > 0.5 && d > 8) for (const s of [-1, 1]) this.luz(x + s * lw, 0.25, -d - 9, 0.36, 0.3, 0.2, 4.5, 1.1);
        } else if (ob.tipo === 'moto') this.luz(x, 0.82, -d, 1.6, 0.1, 0.05, 0.7 + noite * 0.5);
        else if (ob.tipo === 'barreira') {
          if (Math.floor(t * 5 + i) % 2) for (let j = 0; j < 4; j++) this.luz(-4.9 + j * 2.6 + 1, 1.05, -d - 0.1, 3.4, 1.7, 0.25, 1.4);
        } else if (ob.tipo === 'obra') {
          if (Math.floor(t * 3) % 2) this.luz(x, 1.95, -d - 0.8, 2.6, 1.4, 0.25, 2.8, 1.8);
        } else if (ob.tipo === 'espinhos') {
          if (falt > 0 && (!alvoH || ob.t < alvoH.t)) alvoH = ob;
          if (falt < 3) {
            const f = 0.6 + 0.4 * Math.sin(t * 14);
            this.luz(x, 0.15, -d, 5 * f, 0.3, 0.2, 4.4, 1.2);
          }
        }
      }
    // helicóptero: ilumina a faixa onde os espinhos caem
    const voa = this.fase.perigos.includes('espinhos') && !o.menu && !o.garagem && !this.ch && !this.#noTunel(S, 75);
    this.heli.visible = this.facho.visible = voa;
    if (voa) {
      const a = alvoH && alvoH.t - t < 4 ? xFaixa(alvoH.faixa) : Math.sin(t * 0.5) * 6,
        h = this.heli;
      h.position.x = suave(h.position.x, a, 1.6);
      h.position.y = 13 + Math.sin(t * 0.9) * 0.6;
      h.position.z = -46 + Math.sin(t * 0.4) * 4;
      h.rotation.set(0.14, Math.sin(t * 0.5) * 0.2, (h.position.x - a) * -0.05);
      this.helice.rotation.y = t * 31;
      this.facho.position.set(h.position.x, h.position.y - 0.9, h.position.z - 0.9);
      this.luz(h.position.x, h.position.y - 0.8, h.position.z + 0.3, 4, 3.8, 3.2, 3.4);
      if (Math.floor(t * 2.4) % 2) this.luz(h.position.x, h.position.y + 0.2, h.position.z + 4.8, 5, 0.3, 0.3, 2);
    }

    if (!o.menu && !o.garagem) this.#chefe(dt, t, pulso, y);

    // setas, fichas e fitas
    let n = 0;
    const ev = P.eventos;
    if (!o.garagem && !preso)
      for (let i = Math.max(0, p.iE - 2); i < ev.length && n < 24; i++) {
        const e = ev[i],
          d = D(e.t);
        if (d < -1 || (p.emVoo && e.t < p.pouso) || (p.juizos[i] && (p.juizos[i] !== 'erro' || d < 1))) continue;
        if (d > 300) break;
        const m = this.setas[n++];
        m.visible = true;
        m.material = this.mSetas[e.rajada && e.para !== e.de ? 'rajada' : e.acao];
        /* o "1" é maior; a sequência rápida, menor e mais clara */ const esc =
          (e.queda ? 1 : e.forte ? 1.2 : e.rajada ? 0.84 : 0.92) * (1 + pulso * 0.1) * (1 + Math.max(0, d - 45) * 0.006);
        m.position.set(xFaixa(e.de), e.acao === 'pulo' ? 2.5 : 1.35, -d);
        m.scale.setScalar(esc);
        m.rotation.set(0, 0, e.acao === 'pulo' ? Math.PI / 2 : e.acao === 'baixo' ? -Math.PI / 2 : e.acao === 'esq' ? Math.PI : 0);
      }
    for (; n < 24; n++) this.setas[n].visible = false;
    const o3 = this.o;
    let f = 0;
    if (!o.garagem && !preso)
      for (let i = Math.max(0, p.iM - 1); i < P.moedas.length && f < 90; i++) {
        const m = P.moedas[i],
          d = D(m.t);
        if (d < 0 || p.pegas.has(i)) continue;
        if (d > 240) break;
        /* com o ímã, as fichas voam até o carro */ const im = t < p.ate.ima ? Math.max(0, 1 - d / 26) ** 1.5 : 0;
        o3.position.set(m.x + (this.x - m.x) * im, m.y + pulso * 0.08 + (y + 0.5 - m.y) * im, -d);
        o3.rotation.set(0, t * 3.4 + i * 0.4, 0);
        o3.scale.setScalar(1);
        o3.updateMatrix();
        this.fichas.setMatrixAt(f++, o3.matrix);
      }
    this.fichas.count = f;
    this.fichas.instanceMatrix.needsUpdate = true;
    for (const k in this.itensM) for (const m of this.itensM[k]) m.visible = false;
    if (!o.garagem && !preso) {
      const n = {};
      for (let i = Math.max(0, p.iI - 1); i < P.itens.length; i++) {
        const q = P.itens[i],
          d = D(q.t);
        if (d > 330) break;
        if (d < 0 || p.itens.has(i)) continue;
        const j = (n[q.tipo] = (n[q.tipo] || 0) + 1),
          m = this.itensM[q.tipo][j - 1];
        if (!m) continue;
        const x = xFaixa(q.faixa),
          yy = 1.62 + Math.sin(t * 3 + i) * 0.12,
          k = cor(ITENS[q.tipo].cor);
        m.visible = true;
        m.position.set(x, yy, -d);
        m.rotation.set(0, Math.sin(t * 2.4 + i) * 0.75, 0);
        m.scale.setScalar(1.5 + pulso * 0.1);
        this.luz(x, yy, -d, k.r * 1.5, k.g * 1.5, k.b * 1.5, 4.4 + pulso);
        this.luz(x, 6, -d, k.r * 0.8, k.g * 0.8, k.b * 0.8, 0.8, 12);
      }
    }
    {
      let n = 0;
      if (noCeu)
        for (const e of p.ceu) {
          const d = D(e.t);
          if (d < 0 || e.pega || d > 260 || n >= 48) continue;
          o3.position.set(xFaixa(e.faixa), 4.75 + pulso * 0.1, -d);
          o3.rotation.set(0, t * 3 + e.t * 2, 0);
          o3.scale.setScalar(1.15);
          o3.updateMatrix();
          this.estrelasM.setMatrixAt(n++, o3.matrix);
        }
      this.estrelasM.count = n;
      this.estrelasM.instanceMatrix.needsUpdate = true;
    }
    {
      const d = noCeu ? D(p.pouso) : -9;
      this.alvo.visible = d > -2 && d < 330;
      if (this.alvo.visible) {
        this.alvo.position.set(xFaixa(p.faixaPouso), 0, -d - 1);
        this.alvo.material.opacity = 0.55 + 0.45 * Math.sin(t * 12);
      }
    }
    this.fitasM.forEach((m, i) => {
      const q = P.fitas[i],
        d = q ? D(q.t) : -9;
      m.visible = !!q && d > 0 && d < 330 && !p.fitas.has(i) && !o.garagem && !preso;
      if (!m.visible) return;
      const x = xFaixa(q.faixa),
        yy = 1.15 + Math.sin(t * 3) * 0.12;
      m.position.set(x, yy, -d);
      m.rotation.set(0, t * 2.2, 0.12);
      m.scale.setScalar(1.25);
      this.luz(x, yy, -d, 2.6, 1.6, 0.5, 3.6 + pulso);
    });

    // cenário reciclado
    for (const L of this.camadas) {
      const g0 = Math.floor((S - 75) / L.passo);
      let muda = !!(L.voa || L.gira);
      for (let g = g0; g < g0 + L.n; g++) {
        const j = ((g % L.n) + L.n) % L.n;
        if (L.vistos[j] !== g || L.voa || L.gira) {
          L.vistos[j] = g;
          muda = true;
          const r = sorteio(g * 7919 + (L.seme !== undefined ? this.camadas[L.seme].sem : L.sem));
          r();
          const [x, yy, giro, s, sy = s, sz = s] = L.poe(r, g),
            z = g * L.passo + (L.desl || 0) + (L.liso ? 0 : (r() - 0.5) * L.passo * 0.7);
          const c = this.final.corte,
            fora = L.tunel
              ? !this.#noTunel(z, -L.tunel[0], L.tunel[1])
              : (!L.longe && this.#noTunel(z, 5 + (L.comprido || 0), 5)) || (!!c && z > c[0] - (L.comprido || 0) && z < c[1]);
          (L.fora = L.fora || [])[j] = fora;
          if (fora) {
            o3.position.set(x, yy, z);
            o3.scale.set(0, 0, 0);
          } else if (L.gira) {
            o3.position.set(x, yy + 42.4, z + 2.4);
            o3.rotation.set(0, 0, t * 0.9 + g);
            o3.scale.setScalar(1);
          } else if (L.voa) {
            const a = t * 0.5 + g;
            o3.position.set(x + Math.sin(a) * 9, yy + Math.sin(a * 2.3), z + Math.cos(a) * 9);
            o3.rotation.set(0, -a, Math.cos(a) * 0.3);
            o3.scale.set(s, s * (1 + 1.6 * Math.sin(t * 9 + g * 2)), s);
          } else {
            o3.position.set(x, yy, z);
            o3.rotation.set(0, giro, 0);
            o3.scale.set(s, sy, sz);
          }
          o3.updateMatrix();
          for (const m of L.ms) m.setMatrixAt(j, o3.matrix);
          (L.px = L.px || [])[j] = x;
        }
        if (L.luz && !o.garagem && !L.fora[j]) {
          const q = L.luz(L.px[j], g * L.passo + (L.desl || 0)),
            d = (q[2] - S) * this.k + FRENTE;
          if (d > -40 && d < 170) {
            const a = (L.tunel ? 1 : 0.2 + noite * 0.9 + this.escuro * 0.5) * (0.75 + pulso * 0.5);
            this.luz(q[0], q[1], -d, q[3] * a, q[4] * a, q[5] * a, q[6] * (1 + noite));
          }
        }
      }
      if (muda) for (const m of L.ms) m.instanceMatrix.needsUpdate = true;
    }
    if (noite > 0.5 && this.fase.regiao === 'serra')
      for (let i = 0; i < 26; i++) {
        const a = i * 7.3,
          z = 8 - ((((i * 13.7 - S * this.k) % 70) + 70) % 70),
          br = Math.max(0, Math.sin(t * 2 + a)) * (noite - 0.5) * 3;
        this.luz(
          (i % 2 ? 1 : -1) * (7.5 + ((i * 3.1) % 9)),
          0.8 + Math.sin(t + a) * 0.5 + (i % 5) * 0.3,
          z,
          br * 0.9,
          br * 1.4,
          br * 0.25,
          0.4
        );
      }
    for (const { m, S: Sm } of this.marcos) {
      const d = (Sm - S) * this.k + FRENTE;
      m.visible = !o.garagem && d > -110 && d < 600;
      m.position.z = -d;
    }
    if (this.trem) {
      const c = this.trem;
      for (let i = 0; i < c.n; i++) {
        o3.position.set(c.x, c.y, -30 - Math.sin(t * c.ritmo) * 110 + i * 20.2);
        o3.rotation.set(0, 0, 0);
        o3.scale.setScalar(this.#noTunel(S, 160, 120) ? 0 : 1);
        o3.updateMatrix();
        c.malha.setMatrixAt(i, o3.matrix);
      }
      c.malha.instanceMatrix.needsUpdate = true;
    }
    const dentro = this.#noTunel(S, 6, -4);
    this.pupila = this.calmo ? 1.2 : suave(this.pupila, dentro ? 1.75 : 1, dentro ? 1.6 : 2.4);
    this.gotas.visible = chuva > 0.01 && !dentro;
    this.flocos.visible = U.uFloco.value > 0 && !dentro && !o.garagem;
    this.flocos.material.uniforms.forca.value = this.fase.clima === 'nevasca' ? 1 : 0.34;
    this.flocos.material.uniforms.alt.value = this.rt.height;
    U.uCarroX.value = this.x;
    U.uFarol.value = o.garagem ? 0 : Math.max(dentro ? 0.55 : 0, Math.max(0, noite - 0.15) * 0.9 + this.escuro * 1.1, chuva * 0.4);
    U.uLamp.value = Math.max(0, Math.min(1, (noite - 0.45) / 0.25)) * (0.75 + this.escuro * 0.45);
    // pórticos com o nome da seção
    const secs = [...this.musica.secoes.slice(1), { t: this.musica.duracao, nome: 'Fronteira' }];
    let q = 0;
    for (const g of this.porticos) g.visible = false;
    if (!o.garagem)
      for (let i = 0; i < secs.length && q < 3; i++) {
        const d = D(secs[i].t);
        if (d < -30) continue;
        const g = this.porticos[i % 3];
        if (g.i !== i) {
          g.i = i;
          g.pinta(
            secs[i].nome,
            i === secs.length - 1 ? 'Fim da jurisdição' : `${((secs[i].t * V) / 1000).toFixed(1).replace('.', ',')} km`
          );
        }
        g.position.z = -d;
        g.visible = d < 620 && !this.#noTunel(secs[i].t * V, 3, 3);
        q++;
      }

    for (const a of this.ps) {
      if (a.v <= 0) continue;
      a.v -= dt;
      if (a.v <= 0) continue;
      a.x += a.a * dt;
      a.b -= a.gr * dt;
      a.y = Math.max(0.06, a.y + a.b * dt);
      a.z += (a.c + (a.solta ? 0 : V * this.k * (preso ? 0.1 : 0.5))) * dt;
      const e = a.v / a.d,
        s = a.op ? a.s * (1.9 - e) : a.s * (0.4 + e),
        b = a.op ? 1 : e;
      if (a.z < 9) this.luz(a.x, a.y, a.z, a.r * b, a.g * b, a.b2 * b, s, s, a.op * e);
    }

    // câmera
    const c = this.cam;
    this.tremor = Math.max(0, Math.min(1, this.tremor) - dt * 2.4);
    this.cine = this.calmo || o.menu || o.garagem || p.acabou ? 0 : pesoDoCinema(this.momentoAtual, t, p.proximaSeta(t));
    const vel = posicionar(c, this, t, p, pulso, o);
    if (fecho) fecho.camera(c, this.x, this.w / this.h);
    if (preso) this.prisao.camera(c, this.x, this.w / this.h);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.gL.instanceCount = this.nL;
    this.lP.needsUpdate = this.lC.needsUpdate = this.lT.needsUpdate = true;
    if (o.seco) return;
    const r = this.r,
      ver = this.verEspelho && !preso;
    this.mira.visible = !o.menu && !o.garagem && !noCeu && !fecho && !preso;
    this.#sombrear();
    U.uAmb.value.lerp(U.uFebA.value, this.febre * 0.3);
    U.uAmbChao.value.lerp(U.uFebB.value, this.febre * 0.18);
    U.uSolV.value.copy(U.uSolM.value).transformDirection(c.matrixWorldInverse);
    this.uChao.uRes.value.set(this.rt.width, this.rt.height);
    this.#refletir();
    if (ver && this.quadro % [4, 3, 2][this.nivel] === 0) {
      const e = this.camE;
      e.position.set(this.x * 0.8, 1.95 + (noCeu ? y : 0), 1.2);
      e.rotation.set(-0.035, Math.PI, 0, 'YXZ');
      e.updateMatrixWorld();
      const sv = U.uSolV.value.clone();
      U.uSolV.value.copy(U.uSolM.value).transformDirection(new T.Matrix4().copy(e.matrixWorld).invert());
      const jv = J.visible,
        mv = this.mira.visible,
        gv = this.gotas.visible;
      J.visible = this.mira.visible = this.gotas.visible = false;
      const rl = this.uChao.uReflOn.value;
      this.uChao.uReflOn.value = 0;
      r.setRenderTarget(this.rtE);
      r.clear();
      r.render(this.cena, e);
      this.uChao.uReflOn.value = rl;
      J.visible = jv;
      this.mira.visible = mv;
      this.gotas.visible = gv;
      U.uSolV.value.copy(sv);
    }
    this.quadro++;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.cena, c);
    this.#revelar(
      vel,
      p.acabou || o.menu || o.garagem ? 0 : Math.max(0, 1 - p.distancia / 26) * (this.calmo ? 0.7 : 0.7 + 0.3 * Math.sin(t * 9))
    );
    if (ver) {
      const b = this.espelho.getBoundingClientRect(),
        a = this.tela.getBoundingClientRect();
      this.qE.material.uniforms.tam.value.set(b.width, b.height);
      this.qE.material.uniforms.e.value = this.exposicao;
      this.qE.position.set(b.left - a.left + b.width / 2, a.height - (b.top - a.top) - b.height / 2, 0);
      this.qE.scale.set(b.width, b.height, 1);
      r.render(this.cenaE, this.camO);
    }
  }
  /** Posição na tela (px) de um ponto na faixa do carro. O padrão fica rente ao chão, atrás dele: não cobre as próximas setas. @param {number} [z] @param {number} [y] metros @returns {{x:number,y:number}} */
  ancora(z = 3, y = 0) {
    const v = new T.Vector3(this.x, y, z).project(this.cam);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
};
