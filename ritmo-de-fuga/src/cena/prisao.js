/*
 * PRISAO — a cena de quando a polícia pega o carro: duas viaturas ultrapassam, fecham a frente em V, os policiais descem e tiram o motorista, que levanta as mãos.
 * Garante: tudo sai de `u`, os segundos desde a captura, então a cena é sempre a mesma e pode começar em qualquer ponto; com "reduzir tremor" mostra só o quadro final, sem mexer a câmera.
 * Nunca: altera a partida, pontos ou o tempo da música.
 *
 * Medidas em metros em volta do carro do jogador: x para a direita, z para trás (o carro olha para -z). Ângulos em radianos; giro 0 = olhando para -z.
 */
import * as M from './modelos/index.js';

const T = M.T;
/** Segundos até a tela de resultado. */ export const DURA_PRISAO = 7.2;
/** Instantes da cena. */ const FECHA = 1.75, // viaturas paradas
  ABRE = 1.95, // portas das viaturas
  CHEGA = 3.35, // o primeiro policial alcança a porta do carro
  PUXA = 3.75, // a porta abriu: o motorista começa a sair
  EM_PE = 4.7,
  RENDE = 5.15; // mãos no alto
const rampa = (a, b, v) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const entre = (a, b, f) => a + (b - a) * f;
/** Ponto de um caminho [[instante, x, z], …] em `u`. @param {number[][]} c @param {number} u */
const noCaminho = (c, u) => {
  let i = 0;
  while (i + 2 < c.length && c[i + 1][0] <= u) i++;
  const [a, b] = [c[i], c[i + 1]],
    f = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0])));
  return {
    x: entre(a[1], b[1], f),
    z: entre(a[2], b[2], f),
    anda: u > a[0] && u < b[0] ? Math.hypot(b[1] - a[1], b[2] - a[2]) / (b[0] - a[0]) : 0,
    rumo: Math.atan2(-(b[1] - a[1]), -(b[2] - a[2]))
  };
};

/** Onde fica cada viatura: por fora, emparelha, entra na frente e trava de nariz para dentro. @param {number} i 0 esquerda, 1 direita @param {number} u @param {number} x posição do carro @param {number} de metros atrás do carro no instante da captura */
export const cerco = (i, u, x, de) => {
  const l = i ? 1 : -1,
    v = Math.max(0, u - i * 0.12), // a segunda chega um nada depois
    passa = 1 - (1 - Math.min(1, v / (FECHA - 0.12))) ** 2.2,
    corta = rampa(0.72, 1.55, v),
    balanco = v > 1.5 ? Math.exp(-(v - 1.5) * 5) * Math.sin((v - 1.5) * 17) : 0;
  return {
    x: x + l * entre(3.5, 2.35, corta),
    z: entre(de, -5.25, passa),
    giro: l * 1.02 * corta + l * 0.05 * balanco,
    // o corpo mergulha na freada e joga para fora na virada
    nariz: -0.05 * rampa(0.9, 1.4, v) * (1 - rampa(1.6, 1.8, v)) - 0.012 * balanco,
    tomba: l * -0.05 * rampa(0.7, 1.1, v) * (1 - rampa(1.5, 1.75, v)) + l * 0.02 * balanco,
    freia: v > 0.85 && v < 1.6
  };
};

const ROUPAS = {
  /** @type {import('./modelos/boneco.js').Roupa[]} */ policia: [
    { camisa: '#27365f', calca: '#141a2c', pele: '#8a5a3c', cabelo: '#17110d', farda: true },
    { camisa: '#27365f', calca: '#141a2c', pele: '#d3a07c', cabelo: '#3a2618', farda: true }
  ],
  motorista: { camisa: '#d2402c', calca: '#33476b', pele: '#b97f5a', cabelo: '#1c130d', sapato: '#ece7da' }
};

/** Gente montada: um grupo com as juntas, e `pose` para pôr os ângulos. */
class Gente {
  /** @param {any} pai @param {any} mat @param {import('./modelos/boneco.js').Roupa} roupa */
  constructor(pai, mat, roupa) {
    const g = M.boneco(roupa),
      J = M.JUNTAS,
      malha = (geo, dono) => {
        const m = new T.Mesh(geo, mat);
        m.frustumCulled = false;
        dono.add(m);
        return m;
      },
      junta = (dono, x, y) => {
        const o = new T.Group();
        o.position.set(x, y, 0);
        dono.add(o);
        return o;
      };
    this.grupo = new T.Group();
    pai.add(this.grupo);
    this.bacia = junta(this.grupo, 0, J.quadril);
    malha(g.corpo, this.bacia);
    [this.ombros, this.cotovelos, this.quadris, this.joelhos] = [[], [], [], []];
    for (const s of [-1, 1]) {
      const o = junta(this.bacia, s * J.largoOmbro, J.ombro),
        c = junta(o, 0, -J.braco),
        q = junta(this.bacia, s * J.largoQuadril, 0),
        j = junta(q, 0, -J.coxa);
      malha(g.manga, o);
      const mao = malha(g.antebraco, c);
      mao.scale.x = -s; // polegar para dentro
      malha(g.coxa, q);
      malha(g.canela, j);
      this.ombros.push(o);
      this.cotovelos.push(c);
      this.quadris.push(q);
      this.joelhos.push(j);
    }
  }
  /**
   * @param {{x:number, z:number, giro:number, y?:number, passo?:number, ritmo?:number, inclina?:number, agacha?:number, bracos?:number[][]}} p
   *   passo = 0 parado, 1 correndo; ritmo = fase da passada; agacha = 0 a 1; bracos = por lado, [ombro para a frente, ombro para o lado, cotovelo para a frente, cotovelo para o lado]
   */
  pose({ x, z, giro, y = 0, passo = 0, ritmo = 0, inclina = 0, agacha = 0, bracos = [] }) {
    this.grupo.position.set(x, y, z);
    this.grupo.rotation.y = giro;
    this.bacia.position.y = M.JUNTAS.quadril - 0.42 * agacha + Math.abs(Math.sin(ritmo)) * 0.05 * passo;
    this.bacia.rotation.x = -inclina - 0.16 * passo;
    [-1, 1].forEach((s, i) => {
      const f = Math.sin(ritmo + (i ? Math.PI : 0)),
        b = bracos[i] || [0.12 - f * 0.9 * passo, 0.1, 0.25 + 1.1 * passo];
      // girar em x com ângulo positivo leva o membro para a frente (-z)
      this.ombros[i].rotation.set(b[0], 0, s * b[1]);
      this.cotovelos[i].rotation.set(b[2], 0, s * (b[3] || 0));
      this.quadris[i].rotation.x = f * 0.85 * passo + 1.35 * agacha + inclina;
      this.joelhos[i].rotation.x = -(Math.max(0, -Math.cos(ritmo + (i ? Math.PI : 0))) * 1.25 * passo + 1.5 * agacha);
    });
  }
}

export const Prisao = class {
  /** @param {any} mundo Mundo, para luz, fumaça e material */
  constructor(mundo) {
    this.mundo = mundo;
    this.grupo = new T.Group();
    this.grupo.visible = false;
    mundo.grupo.add(this.grupo);
    /** montados só na primeira captura: até lá não custam nada @type {Gente[]} */ this.gente = [];
    this.reiniciar();
  }
  reiniciar() {
    this.u = -1;
    this.grupo.visible = false;
  }
  /** Começa a cena. @param {number[]} de metros atrás do carro em que está cada viatura @param {boolean} calmo */
  comecar(de, calmo) {
    if (!this.gente.length) this.#montar();
    this.de = de;
    this.calmo = calmo;
    this.u = calmo ? DURA_PRISAO : 0;
    this.porta.material = this.mundo.mCarro[0];
    this.motorista.grupo.visible = true;
  }
  #montar() {
    const mat = this.mundo.mSolido;
    this.policiais = ROUPAS.policia.map(r => new Gente(this.grupo, mat, r));
    this.motorista = new Gente(this.grupo, mat, ROUPAS.motorista);
    this.gente = [...this.policiais, this.motorista];
    const malha = (geo, m) => {
      const o = new T.Mesh(geo, m);
      o.frustumCulled = false;
      this.grupo.add(o);
      return o;
    };
    this.porta = malha(M.porta('#ffffff', true), mat);
    this.vao = malha(new M.Peca().por(M.bloco(0.04, 0.5, 0.98, 0.02), '#0a0a0c', { r: 1 }).fim(), mat);
    this.portasV = [0, 1].map(() => malha(M.porta('#f1f0ea', false, '#d9a514'), mat));
    this.vaosV = [0, 1].map(() => malha(this.vao.geometry, mat));
  }
  /**
   * @param {number} dt @param {number} x posição do carro @param {{largura:number}} E medidas do carro @param {any[]} viaturas @returns {void}
   */
  quadro(dt, x, E, viaturas) {
    this.u += dt;
    const u = this.u,
      lado = Math.min(1.02, E.largura * 1.08 + 0.1);
    this.grupo.visible = u > 0.2;
    // 1. as viaturas
    viaturas.forEach((g, i) => {
      if (i > 1) return;
      const c = cerco(i, u, x, this.de[i]);
      g.position.set(c.x, 0, c.z);
      g.rotation.set(c.nariz, c.giro, c.tomba);
      if (c.freia && Math.random() < dt * 55) this.mundo.fumaca(2, [c.x + (Math.random() - 0.5) * 1.6, 0.25, c.z + 1.6], 0.95, 1.9);
      // 2. a porta do lado do carro, e o policial que sai por ela
      const s = i ? -1 : 1, // lado da viatura que fica virado para o carro do jogador
        cs = Math.cos(c.giro),
        sn = Math.sin(c.giro),
        noMundo = (px, pz) => [c.x + px * cs + pz * sn, c.z - px * sn + pz * cs],
        ab = rampa(ABRE + i * 0.1, ABRE + 0.35 + i * 0.1, u),
        [dx, dz] = noMundo(s * 0.93, -0.62),
        p = this.portasV[i];
      p.position.set(dx, 0, dz);
      p.scale.x = -s;
      p.rotation.y = c.giro + s * 1.1 * ab;
      p.visible = u > ABRE - 0.1;
      const v = this.vaosV[i],
        [vx, vz] = noMundo(s * 0.925, -0.12);
      v.visible = p.visible;
      v.position.set(vx, 0.56, vz);
      v.rotation.y = c.giro;
      const [sx, sz] = noMundo(s * 0.45, 0.05),
        [fx, fz] = noMundo(s * 1.75, 0.35),
        caminho = i
          ? [
              [ABRE + 0.3, sx, sz],
              [ABRE + 0.85, fx, fz],
              [CHEGA + 0.35, x + 1.72, -1.5]
            ]
          : [
              [ABRE + 0.25, sx, sz],
              [ABRE + 0.7, fx, fz],
              [ABRE + 1.05, x - 2.5, -2.35],
              [CHEGA, x - lado - 0.62, -0.42]
            ];
      this.#policial(i, u, caminho, x, lado);
    });
    this.#motorista(u, x, lado);
  }
  /** @param {number} i @param {number} u @param {number[][]} caminho @param {number} x @param {number} lado */
  #policial(i, u, caminho, x, lado) {
    const g = this.policiais[i],
      c = noCaminho(caminho, u),
      ultimo = caminho[caminho.length - 1][0],
      anda = Math.min(1, c.anda / 3.4) * (1 - rampa(ultimo - 0.15, ultimo, u));
    g.grupo.visible = u > caminho[0][0];
    if (u < ultimo) {
      const sai = 1 - rampa(caminho[0][0], caminho[1][0], u);
      g.pose({ x: c.x, z: c.z, giro: c.rumo, passo: anda, ritmo: u * 11 + i * 2, agacha: sai * 0.6 });
      return;
    }
    if (i) {
      // o segundo cobre do outro lado do capô, de braços estendidos
      const olha = Math.atan2(-(x - lado - 1.5 - c.x), -(1.2 - c.z)),
        f = rampa(ultimo, ultimo + 0.3, u);
      g.pose({
        x: c.x,
        z: c.z,
        giro: entre(c.rumo, olha, f),
        inclina: 0.06,
        agacha: 0.08 * f,
        bracos: [
          [1.5 * f, -0.32 * f, 0.1],
          [1.5 * f, -0.32 * f, 0.1]
        ]
      });
      return;
    }
    // o primeiro abre a porta, puxa o motorista e recua um passo, com uma mão no ombro dele
    const abre = rampa(CHEGA, PUXA, u),
      puxa = rampa(PUXA, EM_PE, u),
      solta = rampa(EM_PE, RENDE, u),
      px = entre(x - lado - 0.62, x - lado - 1.95, puxa),
      pz = entre(-0.42, 0.72, puxa) + 0.25 * solta,
      alvo = this.#lugar(u, x, lado),
      giro = Math.atan2(-(alvo.x - px), -(alvo.z - pz));
    g.pose({
      x: px,
      z: pz,
      giro,
      passo: 0.4 * Math.sin(Math.PI * puxa),
      ritmo: u * 8,
      inclina: 0.22 * abre * (1 - solta),
      bracos: [
        [entre(0.9 * abre, 1.15, puxa) * (1 - 0.65 * solta), 0.05, 0.5],
        [1.25 * abre * (1 - 0.1 * solta), -0.1, 0.35]
      ]
    });
  }
  /** Onde está o motorista: sentado, saindo, em pé ao lado da porta. */
  #lugar(u, x, lado) {
    const f = rampa(PUXA, EM_PE, u);
    return { x: entre(x - lado + 0.5, x - lado - 1.05, f), z: entre(0.22, 1.0, f), f };
  }
  #motorista(u, x, lado) {
    const { x: mx, z: mz, f } = this.#lugar(u, x, lado),
      rende = rampa(EM_PE - 0.35, RENDE, u),
      treme = rende > 0.9 ? Math.sin(u * 7) * 0.02 : 0,
      ab = rampa(CHEGA + 0.05, PUXA, u) * 1.12;
    this.motorista.grupo.visible = u > CHEGA;
    this.motorista.pose({
      x: mx,
      z: mz,
      y: 0.02 * Math.sin(f * Math.PI),
      // sai de lado e termina de frente para a câmera e de costas para o carro
      giro: entre(0, 2.35, rampa(PUXA, RENDE, u)),
      agacha: entre(1, 0, rampa(PUXA + 0.15, EM_PE, u)),
      inclina: 0.5 * Math.sin(Math.PI * f),
      passo: 0.35 * Math.sin(Math.PI * f),
      ritmo: u * 7,
      // mãos para o alto: braço na altura do ombro, antebraço para cima
      bracos: [
        [entre(1.1, 0.1, rende), entre(0.1, 1.72 + treme, rende), entre(0.5, 0.05, rende), 1.22 * rende],
        [entre(1.1, 0.1, rende), entre(0.1, 1.72 - treme, rende), entre(0.5, 0.05, rende), 1.22 * rende]
      ]
    });
    this.porta.visible = this.vao.visible = u > CHEGA;
    this.porta.position.set(x - lado + 0.04, 0, -0.52);
    this.porta.scale.x = 1;
    this.porta.rotation.y = -ab;
    this.vao.position.set(x - lado + 0.05, 0.56, 0);
  }
  /** Leva a câmera de trás do carro para o lado do motorista, e devagar para perto dele. @param {any} c @param {number} x @param {number} pe proporção da tela */
  camera(c, x, pe) {
    if (this.calmo) return;
    const u = this.u,
      em = pe < 1,
      vai = rampa(0.35, 2.1, u),
      perto = rampa(PUXA - 0.4, RENDE + 0.5, u),
      g = 0.05 * (u - 2),
      longe = em ? 1.5 : 1,
      a = new T.Vector3(
        x - entre(5.4, 4.5, perto) * (em ? 0.95 : 1) + g,
        entre(3, 1.6, perto) * (em ? 1.15 : 1),
        entre(6.6, 4.9, perto) * longe
      ),
      alvo = new T.Vector3(entre(x - 0.4, x - 1.75, perto), entre(0.7, 1.12, perto) + (em ? 0.2 : 0), entre(-2.6, 0.35, perto)),
      frente = new T.Vector3(0, 1.2, -11);
    c.position.lerp(a, vai);
    c.fov += (entre(52, 39, perto) + (em ? 15 : 0) - c.fov) * vai;
    c.lookAt(frente.lerp(alvo, vai));
  }
};
