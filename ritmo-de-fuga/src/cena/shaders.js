/*
 * SHADERS — trechos GLSL comuns (curva da estrada, neblina, sombra, luzes) e o passe de tela cheia.
 * Garante: todo material da cena curva a estrada pela mesma função `dobra`.
 * Nunca: guarda estado.
 */
const T = /** @type {any} */ (globalThis).THREE;

/** metros entre o centro do carro e a mira, onde a nota acontece */
export const FRENTE = 2.2;
/** amostras da dobra da estrada: quantidade, metros antes do carro e metros entre elas */
export const NB = 64,
  D0 = -100,
  DP = 9;
/** troca de lado da encosta da Serra do Mar */ const ONDA = 0.0046,
  FASE = 0.6;
// ---------- GLSL comum ----------
export const G_VERT = `uniform vec2 uDobra[${NB}];uniform float uS,uK,uTerra,uMar,uEncosta;
  vec2 dobra(float d){float f=clamp((d-(${D0}.))/${DP}.,0.,${NB - 1}.999);int i=int(f);return mix(uDobra[i],uDobra[min(i+1,${NB - 1})],f-float(i));}
  float terra(float x,float s){float a=abs(x);float h=smoothstep(9.,75.,a)*((sin(s*.021+x*.043)+sin(s*.0131-x*.027+1.7)+.5*sin(s*.047+x*.09))*.5+.7)*uTerra;if(uMar>.5&&x<0.)h=-smoothstep(9.,25.,a)*1.3;
    if(uEncosta>.5){float l=clamp(sin(s*${ONDA}+${FASE})*2.6,-1.,1.),q=x<0.?l:-l;h*=smoothstep(14.,40.,a);h+=q>0.?q*(smoothstep(8.4,15.,a)*4.6+smoothstep(13.,95.,a)*40.):q*(smoothstep(8.4,16.,a)*4.+smoothstep(13.,85.,a)*34.);}
    return h;}`;
/** Serra do Mar: que lado da estrada é o barranco neste ponto S. 1 = o esquerdo, -1 = o direito, entre os dois a estrada passa de um para o outro. A mesma conta está em `terra`. @param {number} S */
export const encosta = S => Math.max(-1, Math.min(1, Math.sin(S * ONDA + FASE) * 2.6));
export const G_FRAG = `uniform vec3 uSolV,uSolM,uSolCor,uNevoa,uNevoaSol,uAmb,uAmbChao;uniform float uDens,uPulso,uNoite,uTempo;uniform float uBanda[8];uniform sampler2D uRuido,uCeu;
  uniform float uFebre,uBat;uniform vec3 uFebA,uFebB;
  vec3 nevoar(vec3 c,vec3 mv){float d=length(mv),f=1.-exp(-pow(d*uDens,1.45));vec3 n=mix(uNevoa,uNevoaSol,pow(max(dot(mv/d,uSolV),0.),6.));
    if(uFebre>.001){float w=d*.0085-uBat*.5,o=fract(w);vec3 fc=mix(uFebA,uFebB,step(.5,fract(w*.5)));float on=exp(-pow((o-.5)*7.5,2.))*smoothstep(7.,34.,d);c=mix(c,c*vec3(.78,.76,.9),uFebre*.6);c+=(c*3.2+.02)*fc*on*uFebre;n=mix(n,n*.3+mix(uFebA,uFebB,.5+.5*sin(mv.x/d*3.+uBat*.8))*.3,uFebre*.85);}
    return mix(c,n,f);}
uniform sampler2D uSomb;uniform mat4 uSombM;uniform float uSombOn,uBS;uniform vec2 uSombPx,uTun;
  float sombra(vec3 p){if(uSombOn<.01)return 1.;vec3 c=(uSombM*vec4(p,1.)).xyz*.5+.5;float b=min(min(c.x,1.-c.x),min(c.y,1.-c.y));if(b<.003||c.z>1.)return 1.;float a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,r=0.;for(int i=0;i<9;i++){float g=a+float(i)*2.4;vec2 o=vec2(cos(g),sin(g))*sqrt((float(i)+.5)/9.)*2.1*uSombPx;r+=step(c.z-.0016,dot(textureLod(uSomb,c.xy+o,0.),vec4(1.,1./255.,1./65025.,1./16581375.)));}return mix(1.,r/9.,uSombOn*smoothstep(0.,.07,b));}
  float tunel(float s){return uTun.y<=uTun.x?0.:smoothstep(uTun.x-1.,uTun.x+6.,s)*(1.-smoothstep(uTun.y-6.,uTun.y+1.,s));}
  vec3 luzTunel(float s){float f=.5+.5*cos(6.28318*s/uBS);return vec3(1.,.66,.34)*(.2+1.15*f*f*f)*(1.+uPulso*.45);}
  uniform float uFarol,uCarroX,uLamp;uniform vec2 uPoste;uniform vec3 uPosteC;
  /* luz de postes (x = metros entre eles, y = distância ao eixo) e dos faróis do carro; x e s na estrada, d metros à frente, h altura */
  vec3 luzNoite(float x,float s,float d,float h){vec3 c=vec3(0.);
    if(uLamp>.01&&uPoste.x>.5){float g=floor(s/uPoste.x);for(int k=0;k<2;k++){float i=g+float(k),l=mod(i,2.)>.5?1.:-1.,ds=s-i*uPoste.x,dx=x-l*uPoste.y;c+=uPosteC*exp(-(ds*ds*.016+dx*dx*.026));}c*=uLamp*exp(-max(h-7.,0.)*.5)*(1.-tunel(s));}
    float fd=d-2.;if(uFarol>.01&&fd>0.){float fl=abs(x-uCarroX)/(1.5+fd*.17);c+=vec3(1.,.88,.68)*uFarol*smoothstep(0.,5.,fd)*exp(-fd*.034)*exp(-fl*fl*1.5)*exp(-max(h-1.-fd*.03,0.)*.8);}
    return c;}
  /* t = quanto o ponto está dentro do túnel */ vec3 nevoarT(vec3 c,vec3 mv,float t){return mix(nevoar(c,mv),mix(c,vec3(.075,.05,.034),1.-exp(-length(mv)*.006)),t);}
  vec3 ceuEm(vec3 d,float lod){return textureLod(uCeu,vec2(atan(d.x,-d.z)/6.28318+.5,clamp((asin(clamp(d.y,-1.,1.))+.1)/1.67,.002,.998)),lod).rgb*(1.-.45*uFebre)+mix(uFebA,uFebB,clamp(d.x*.7+.5,0.,1.))*uFebre*.42*smoothstep(0.,.25,d.y);}`;
// sol com sombra e túnel; a luz 0 é o sol (ordem de criação em Mundo)
export const LUZES =
  '#ifdef RF_FORA\nfloat rfT=0.;\n#else\nfloat rfT=tunel(vSx)*step(abs(vXp),9.);\n#endif\nfloat rfSol=sombra(vMundo)*(1.-rfT),rfFora=1.-.88*rfT;\n' +
  T.ShaderChunk.lights_fragment_begin.replace(
    'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );',
    'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );directLight.color*=(UNROLLED_LOOP_INDEX==0)?rfSol:rfFora;'
  );
export const LUZES_AMB = `#include <lights_fragment_maps>
    irradiance*=1.-.92*rfT;iblIrradiance*=1.-.92*rfT;radiance*=(1.-.9*rfT)*mix(.62,1.,max(rfSol,rfT));irradiance+=luzTunel(vSx)*rfT*2.6;
    #ifdef RF_BRILHO
      vec3 rR=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);float fx1=texture2D(uRuido,vec2(rR.x*.32+.1,uS*.0042-rR.z*.35-vL.z*.05)).r;
      radiance*=mix(.62,1.5,smoothstep(.36,.62,fx1));float la=.5+.5*cos(6.28318*(uS/uBS-rR.z*.55+vL.z*.06));radiance+=vec3(1.,.72,.42)*rfT*smoothstep(.72,.98,la)*smoothstep(.25,.75,rR.y)*smoothstep(.75,.3,abs(abs(rR.x)-.42))*5.;
      radiance+=vec3(1.,.75,.45)*uNoite*(1.-rfT)*smoothstep(.9,1.,la)*smoothstep(.2,.6,rR.y)*step(.12,abs(rR.x))*1.6;
      radiance+=mix(uFebA,uFebB,.5+.5*sin(rR.x*5.+uBat*3.1416))*uFebre*smoothstep(-.1,.6,rR.y)*(.35+.9*smoothstep(.4,.6,fx1));
    #endif`;
export const passe = (frag, uniforms) =>
  new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: frag
  });
