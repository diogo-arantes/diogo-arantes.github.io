/*
 * FINAL — a cena curta que fecha a fuga, uma por região: balsa, túnel, trem, ponte, avalanche, portal e cachoeira.
 * Garante: só começa depois que as regras deram a fuga por vencida; termina em `DURA` segundos; dura o mesmo com ou sem polícia; com "reduzir tremor" não acontece.
 * Nunca: altera pontos, tempo da música ou a partida. Só diz ao Mundo onde ficam carro, câmera, viaturas e peças.
 *
 * Tudo é medido por `d`, os metros da estrada entre o carro e a peça: positivo, ela está à frente; negativo, já passou.
 */
import * as M from './modelos/index.js';
import { V } from '../jogo/pista.js';

const T = M.T;
/** Segundos de verdade até a tela de resultado. */ export const DURA = 5.2;
/** Ritmo visual da estrada durante a cena. */ const K = 1.4;
const rampa = (a, b, v) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const AGUA = ['#0f4a5e', { r: 0.05, m: 0.55 }];
/** Lâmina de água, dividida para acompanhar as curvas da estrada. */
const agua = (larg, comp) => {
  const g = new T.PlaneGeometry(larg, comp, 12, 24);
  g.rotateX(-Math.PI / 2);
  return new M.Peca().por(g, ...AGUA, 0, 0.09, -comp / 2).fim();
};

/** O que cada região mostra. `em` = segundos de música entre o fim e a peça; `corte` = metros de cenário escondidos em volta dela. */
const CENAS = {
  centro: {
    em: 1.5,
    corte: [-52, 84],
    /** Ponte levadiça: as duas folhas sobem e o carro salta o vão. */
    monta(f) {
      f.por(agua(300, 80));
      const folha = () => {
        const p = new M.Peca()
          .por(M.bloco(13, 0.5, 39.5, 0.1), '#2c2f36', { r: 0.8 }, 0, 0.02, -19.8)
          .por(M.bloco(0.24, 0.04, 39, 0.01), '#e8e2d2', { r: 0.7 }, 0, 0.3, -19.8);
        for (const s of [-1, 1])
          p.por(M.bloco(0.4, 1.1, 39.5, 0.08), '#c8402e', { r: 0.4, m: 0.3 }, s * 6.6, 0.6, -19.8).por(
            new T.BoxGeometry(0.1, 0.1, 39.5),
            '#ffd27a',
            { e: 4 },
            s * 6.6,
            1.24,
            -19.8
          );
        for (let i = 0; i < 7; i++) p.por(M.bloco(12.6, 0.5, 0.4, 0.06), '#5a616e', { r: 0.5, m: 0.5 }, 0, -0.35, -3 - i * 5.6);
        return p.fim();
      };
      f.ida = f.por(folha());
      f.volta = f.por(folha());
      f.volta.rotation.y = Math.PI;
      f.volta.position.z = -80;
      const torres = new M.Peca();
      for (const z of [1.5, -81.5])
        for (const s of [-1, 1])
          torres
            .por(M.bloco(3.4, 13, 3.4, 0.2), '#8d8172', { r: 0.9 }, s * (s < 0 ? 9.4 : 16), 6.5, z)
            .por(M.bloco(3.9, 0.7, 3.9, 0.15), '#b5a793', { r: 0.85 }, s * (s < 0 ? 9.4 : 16), 13.2, z)
            .por(new T.ConeGeometry(2.7, 3.6, 4), '#3d5a5e', { r: 0.6, m: 0.3 }, s * (s < 0 ? 9.4 : 16), 15.3, z, 0, Math.PI / 4)
            .por(M.bola(0.24, 10), '#ff3a2a', { e: 7 }, s * (s < 0 ? 9.4 : 16), 17.3, z)
            .por(M.bloco(1.1, 1.7, 0.1, 0.03), '#ffd27a', { e: 2.4 }, s * (s < 0 ? 9.4 : 16), 8, z + 1.75);
      f.por(torres.fim());
    },
    anda(f, d, u) {
      const a = 0.4 * rampa(0.1, 1.9, u),
        x = -d;
      f.ida.rotation.x = a;
      f.volta.rotation.x = -a;
      const borda = 39 * Math.cos(a),
        topo = 39 * Math.sin(a);
      if (x > 0 && x < borda) {
        f.altura = x * Math.tan(a);
        f.nariz = a;
      } else if (x >= borda && x < 80 - borda * 0.72) {
        const v = (x - borda) / (80 - borda * 1.72);
        f.altura = topo * (1 - v * 0.28) + 9 * v * (1 - v);
        f.nariz = a * (1 - 2.1 * v);
      } else if (x >= 80 - borda * 0.72 && x < 80) {
        f.altura = (80 - x) * Math.tan(a);
        f.nariz = -a;
      }
      f.ritmo = 1 - 0.62 * rampa(1.35, 1.6, u) * (1 - rampa(2.75, 3.1, u));
      f.olho = [11.5, f.altura + 4.6, 7.5];
      f.mira = [0, f.altura + 0.4, -5];
      f.parada = 5;
    }
  },
  litoral: {
    em: 1.4,
    corte: [-52, 400],
    /** Balsa: a estrada acaba no píer, o carro salta e a balsa vai embora. */
    monta(f) {
      f.por(agua(420, 420));
      const pier = new M.Peca().por(M.bloco(14, 0.5, 12, 0.1), '#8a6a4a', { r: 0.95 }, 0, 0, 3);
      for (let i = 0; i < 9; i++)
        pier.por(M.bloco(13, 0.16, 0.9, 0.03), i % 2 ? '#9c7a56' : '#7d5e40', { r: 0.95 }, 0, 0.34 + i * 0.11, 3.6 - i, -0.11);
      for (const s of [-1, 1])
        for (const z of [-3, 3, 8])
          pier.por(M.cil(0.34, 0.3, 3, 10), '#5a4330', { r: 1 }, s * 7, 0.8, z).por(M.bola(0.24, 10), '#ffd58a', { e: 5 }, s * 7, 2.5, z);
      f.por(pier.fim());
      const b = new M.Peca()
        .por(M.bloco(14, 2.2, 38, 0.7), '#e9e4d8', { r: 0.5 }, 0, -0.5, 0)
        .por(M.bloco(14.3, 0.5, 38.3, 0.24), '#1f7d86', { r: 0.4 }, 0, 0.2, 0)
        .por(M.bloco(12.6, 0.1, 36, 0.04), '#4a5058', { r: 0.85 }, 0, 0.64, 0)
        .por(M.bloco(14, 0.5, 5, 0.12), '#f2eee4', { r: 0.6 }, 0, 6.2, -13)
        .por(M.bloco(7.4, 2.5, 4.2, 0.25), '#f2eee4', { r: 0.5 }, 0, 7.6, -13)
        .por(M.bloco(6.6, 1, 4.3, 0.08), '#ffe0a0', { r: 0.1, e: 1.5 }, 0, 7.9, -13)
        .por(M.cil(0.7, 0.6, 3.6, 14), '#c8402e', { r: 0.4 }, 0, 10.4, -14.4)
        .por(M.cil(0.72, 0.7, 0.7, 14), '#f2eee4', { r: 0.4 }, 0, 11.2, -14.4);
      for (const s of [-1, 1]) {
        for (const z of [-15, -11]) b.por(M.bloco(0.5, 5.6, 0.5, 0.08), '#f2eee4', { r: 0.6 }, s * 6.4, 3.4, z);
        b.por(M.bloco(0.12, 0.12, 36, 0.03), '#ffffff', { r: 0.5 }, s * 6.7, 1.75, 0);
        for (let i = 0; i < 13; i++) b.por(M.bloco(0.1, 1.1, 0.1, 0.02), '#ffffff', { r: 0.5 }, s * 6.7, 1.2, -17.4 + i * 2.9);
        for (let i = 0; i < 4; i++)
          b.por(new T.TorusGeometry(0.42, 0.13, 8, 18), '#f0632e', { r: 0.6 }, s * 6.85, 1.3, -10 + i * 7, 0, Math.PI / 2);
      }
      for (let i = 0; i < 9; i++)
        b.por(
          M.bola(0.12, 8),
          ['#ffd27a', '#ff7a5a', '#7ae0ff'][i % 3],
          { e: 5, t: 0.32 },
          -6 + i * 1.5,
          5.7 - Math.sin((i / 8) * Math.PI) * 0.5,
          -10.4
        );
      f.balsa = f.por(b.fim());
    },
    anda(f, d, u) {
      const x = -d,
        pousa = 40;
      if (x > -6 && x < 4) f.altura = Math.max(0, (x + 6) * 0.12);
      else if (x >= 4) {
        const v = Math.min(1, (x - 4) / (pousa - 4));
        f.altura = 1.2 * (1 - v) + 0.7 * v + 15 * v * (1 - v) * (v < 1 ? 1 : 0);
        f.nariz = v < 1 ? 0.22 * (1 - 2 * v) : 0;
      }
      // pousou: a balsa passa a andar junto com o carro
      const longe = f.grupo.position.z,
        junto = x >= pousa;
      f.colou = junto ? Math.min(1, (f.colou || 0) + f.dt * 1.1) : 0;
      f.balsa.position.z = junto ? -3 - longe - 2 * f.colou : -43 + 0.4 * Math.max(0, x * 0.1);
      f.balsa.position.y = Math.sin(u * 2.2) * 0.12;
      if (junto) f.altura = 0.7 + f.balsa.position.y;
      f.ritmo = junto ? 1 - 0.86 * rampa(0, 0.55, f.colou) : 1 - 0.5 * rampa(1.35, 1.55, u);
      f.olho = junto ? [13 - 2 * f.colou, 6.5 + 2 * f.colou, 15 + 5 * f.colou] : [9, 2.6 + f.altura * 0.4, 5];
      f.mira = [0, 1.4 + f.altura * 0.6, junto ? -6 : -1];
      f.parada = 7;
      if (junto) for (const s of [-1, 1]) f.mundo.luz(s * 7.6, 0.25, 12 + Math.random() * 7, 0.9, 1, 1.05, 3.4, 0.7, 0.35);
    }
  },
  serra: {
    em: 1.25,
    corte: [-44, 700],
    /** Túnel: o carro entra e as pedras fecham a boca atrás dele. */
    monta(f) {
      f.por(M.portal('#5c564c', '#45592f'));
      f.por(new M.Peca().por(new T.PlaneGeometry(15.4, 9), '#020203', { r: 1 }, 0, 4.2, -26).fim());
      const forro = new T.CylinderGeometry(7.3, 7.3, 26, 24, 1, true, -Math.PI / 2, Math.PI);
      forro.rotateX(-Math.PI / 2);
      f.por(new M.Peca().por(forro, '#26221e', { r: 1 }, 0, 0.6, -13.4).fim(), M.T.DoubleSide);
      f.pedras = Array.from({ length: 13 }, (_, i) => {
        const m = f.por(M.pedra(i % 2 ? '#6a6258' : '#575047', i + 2));
        m.scale.setScalar(1.5 + ((i * 0.37) % 1.3));
        m.visible = false;
        return m;
      });
    },
    anda(f, d, u) {
      f.some = d < -24;
      f.ritmo = f.some ? 0 : 1 - 0.35 * rampa(0.9, 1.2, u);
      f.sumido += f.some ? f.dt : 0;
      const c = f.sumido - 0.15;
      f.pedras.forEach((m, i) => {
        const v = c - i * 0.055;
        m.visible = v > 0;
        const q = i % 5,
          chao = 0.6 + Math.floor(i / 5) * 2.1,
          y = Math.max(chao, 13 - 26 * v * v);
        m.position.set((q - 2) * 2.7 + Math.sin(i * 7) * 0.7, y, 1.4 + Math.sin(i * 3) * 1.3);
        m.rotation.set(i + Math.min(v, 0.7) * 5, i * 2, Math.min(v, 0.7) * 4);
      });
      if (c > 0.35 && c < 1.5) {
        f.mundo.tremor = Math.max(f.mundo.tremor, 0.5 * (1.5 - c));
        if (Math.random() < f.dt * 50) f.mundo.fumaca(3, [(Math.random() - 0.5) * 14, 0.6, f.grupo.position.z + 3], 1.5, 3.4);
      }
      f.fixa = [8.5, 3.4, 27];
      f.fixaMira = [0, 3.6, 0];
      f.parada = 13;
    }
  },
  deserto: {
    em: 1.5,
    corte: [-14, 16],
    /** Passagem de nível: o carro cruza um palmo à frente do trem, que tranca a estrada. */
    monta(f) {
      const p = new M.Peca();
      for (const s of [-1, 1])
        p.por(new T.BoxGeometry(260, 0.16, 0.12, 40), '#b8aca0', { m: 0.9, r: 0.3 }, 0, 0.14, s * 0.85 - 2)
          .por(M.cil(0.12, 0.1, 4, 8), '#e8e2d2', { r: 0.6 }, s * 7.6, 2, 2.6)
          .por(M.bloco(2, 0.34, 0.1, 0.05), '#f0ece0', { r: 0.6 }, s * 7.6, 3.7, 2.7, 0, 0, 0.7)
          .por(M.bloco(2, 0.34, 0.1, 0.05), '#f0ece0', { r: 0.6 }, s * 7.6, 3.7, 2.74, 0, 0, -0.7);
      for (let i = 0; i < 90; i++) p.por(M.bloco(0.32, 0.14, 2.9, 0.04), '#4d3b2c', { r: 1 }, -118 + i * 2.65, 0.05, -2);
      f.por(p.fim());
      f.trem = new T.Group();
      f.grupo.add(f.trem);
      for (let i = 0; i < 9; i++) {
        const m = f.por(M.trem(), 0, f.trem);
        m.rotation.y = Math.PI / 2;
        m.position.x = -10 - i * 20.2;
      }
    },
    anda(f, d, u) {
      const c = u - 1.5;
      f.trem.position.set(-7 + c * 74, 0.1, -2);
      f.trem.visible = c < 3.1;
      f.ritmo = 1 - 0.6 * rampa(1, 1.35, u) * (1 - rampa(2.4, 3.2, u));
      f.olho = [5.6, 1.5, -10.5];
      f.mira = [-0.6, 1.5, 6];
      f.parada = 6;
      const pisca = Math.floor(u * 5) % 2;
      for (const s of [-1, 1]) f.mundo.luz(s * 7.6, 2.8, f.grupo.position.z + 2.9, pisca ? 6 : 1, 0.3, 0.2, 2.2);
      if (f.trem.visible) f.mundo.luz(-7 + c * 74 + 1, 2, f.grupo.position.z - 2, 6, 5.4, 4, 5);
      if (c > 0 && Math.random() < f.dt * 40) f.mundo.fumaca(2, [(Math.random() - 0.5) * 20, 0.3, f.grupo.position.z + 1], 0.8, 2.2);
    }
  },
  neve: {
    em: 0.5,
    corte: null,
    /** Avalanche: a encosta desaba atrás do carro e engole a estrada. */
    monta(f) {
      const g = new M.Peca().por(M.bola(1, 14), '#f4f8ff', { r: 0.95 }).fim();
      f.bolas = Array.from({ length: 64 }, (_, i) => {
        const m = f.por(g, 0, f.mundo.grupo);
        m.visible = false;
        m.scale.setScalar(1.3 + ((i * 0.618) % 1) * 2.6);
        return m;
      });
    },
    anda(f, d, u) {
      const vem = rampa(0.15, 1.1, u),
        vai = rampa(2.6, 4.4, u);
      f.bolas.forEach((m, i) => {
        const a = (i * 0.618) % 1,
          b = (i * 0.755) % 1,
          x = (a - 0.5) * 34,
          desce = 1 - rampa(0.1 + b * 0.5, 0.9 + b * 0.5, u);
        m.visible = u > 0.05;
        m.position.set(
          x + Math.sin(u * 4 + i) * 0.7,
          Math.abs(Math.sin(u * 5 + i * 1.7)) * (2.6 + b * 2) * (1 - vai * 0.6) + desce * 24 - 0.4,
          17 - vem * 7 + b * 24 + desce * 12 + vai * 42
        );
        m.rotation.set(-u * 6 + i, i, 0);
      });
      const z = 9 + vai * 40;
      if (u > 0.4 && u < 4) {
        f.mundo.tremor = Math.max(f.mundo.tremor, 0.32 * (1 - vai));
        for (let i = 0; i < 7; i++)
          f.mundo.luz(
            (Math.random() - 0.5) * 32,
            1 + Math.random() * 7,
            z + Math.random() * 8,
            0.75,
            0.82,
            0.95,
            5 + Math.random() * 5,
            undefined,
            0.3
          );
      }
      f.ritmo = 1 - 0.3 * rampa(0.4, 1, u);
      f.olho = [4.6, 1.5, -8.6];
      f.mira = [0, 2.2, 8];
      f.parada = null; // a neve engole as viaturas
    }
  },
  futuro: {
    em: 1.6,
    corte: [-34, 12],
    /** Portal: o carro vira luz e o anel se fecha na cara da polícia. */
    monta(f) {
      f.anel = f.por(M.portalDeLuz());
      const p = new T.CircleGeometry(7.2, 48);
      f.veu = f.por(new M.Peca().por(p, '#9ffcff', { e: 2.6 }, 0, 4.2, -0.2).fim(), T.DoubleSide);
    },
    anda(f, d, u) {
      const x = -d,
        fecha = rampa(0.55, 1.35, f.sumido);
      f.some = x > 1;
      f.sumido += f.some ? f.dt : 0;
      if (f.some && !f.passou) {
        f.passou = true;
        f.mundo.onda = 0;
        f.mundo.soco = 1;
        f.mundo.faiscas(120, [0, 2.4, f.grupo.position.z], '#8ffcff', 26);
        f.mundo.confete(80);
      }
      const s = Math.max(0.001, 1 - fecha),
        z = f.grupo.position.z;
      f.anel.scale.set(s, s, 1);
      f.veu.scale.set(s, s, 1);
      f.anel.position.y = f.veu.position.y = 4.2 * (1 - s);
      f.mundo.luz(0, 4.2, z, 1.4 * s, 4 * s, 4.4 * s, 13 * s + 0.1);
      if (d > 0 && d < 60) for (const l of [-1, 1]) f.mundo.luz(l * 1, 0.5, 2 + Math.random() * 3, 1.5, 4, 4.4, 0.7, 0.3);
      f.ritmo = x > 26 ? 0 : 1 - 0.35 * rampa(1, 1.5, u);
      f.fixa = [7, 2.2, 23];
      f.fixaMira = [0, 3.6, 0];
      f.parada = 9;
    }
  },
  serradomar: {
    em: 1.5,
    corte: [-60, 70],
    /** Véu de noiva: a estrada entra por trás de uma cachoeira. O carro fura a água e some na gruta; a polícia para no paredão. */
    monta(f) {
      f.por(M.gruta(), T.DoubleSide);
      f.veu = f.cascata(M.veuDagua());
      f.poca = f.cascata(M.pocaDagua());
    },
    anda(f, d, u) {
      const x = -d,
        z = f.grupo.position.z;
      f.some = x > 26;
      f.sumido += x > 0 ? f.dt : 0;
      if (x > -1 && !f.passou) {
        f.passou = true;
        f.mundo.soco = 1;
        f.mundo.tremor = 0.6;
        for (let i = 0; i < 6; i++) f.mundo.fumaca(8, [(i - 2.5) * 1.1, 0.5 + (i % 3), z + 0.5], 1.4, 3.2);
        f.mundo.faiscas(110, [0, 2, z + 0.6], '#e9fbff', 17);
      }
      // a água abre onde o carro passa e fecha de novo
      const abre = rampa(0, 0.12, f.sumido) * (1 - rampa(0.35, 1, f.sumido));
      f.veu.scale.set(1 + abre * 0.05, 1, 1 + abre * 0.6);
      f.ritmo = x > 26 ? 0 : 1 - 0.45 * rampa(1, 1.4, u);
      for (let i = 0; i < 5; i++)
        f.mundo.luz((Math.random() - 0.5) * 15, 0.4 + Math.random() * 2, z + 1 + Math.random() * 2, 0.5, 0.58, 0.6, 3.4, undefined, 0.16);
      f.fixa = [8.5, 2.6, 25];
      f.fixaMira = [0, 5, 0];
      f.parada = 10;
    }
  }
};

export class Final {
  /** @param {any} mundo Mundo já com `grupo`, `marcos` e a pista carregada @param {string} regiao @param {number} fim segundos em que a música acaba */
  constructor(mundo, regiao, fim) {
    this.mundo = mundo;
    this.cena = CENAS[regiao];
    /** metros de S onde fica a peça */ this.S = (fim + this.cena.em) * V;
    this.grupo = new T.Group();
    mundo.grupo.add(this.grupo);
    this.cena.monta(this);
    /** trecho sem cenário, em S */ this.corte = this.cena.corte && this.cena.corte.map(m => this.S + m / K);
    this.limpar();
  }
  /** Uma peça no lugar da cena. @param {any} geo @param {any} [lado] face do material, se não for a comum @param {any} [pai] */
  por(geo, lado = 0, pai = this.grupo) {
    const m = new T.Mesh(geo, lado ? this.mundo.duasFaces() : this.mundo.mSolido);
    m.frustumCulled = false;
    pai.add(m);
    return m;
  }
  /** Uma peça de água corrente. @param {any} geo */
  cascata(geo) {
    const m = new T.Mesh(geo, this.mundo.aguaSolta());
    m.frustumCulled = false;
    this.grupo.add(m);
    return m;
  }
  limpar() {
    this.ativo = this.some = this.passou = false;
    this.altura = this.nariz = this.colou = this.dt = 0;
    /** segundos de verdade desde que o carro sumiu */ this.sumido = 0;
    this.ritmo = 1;
    /** câmera presa ao carro [x, y, z] e para onde olha */ this.olho = this.mira = null;
    /** câmera parada junto da peça; ganha da outra */ this.fixa = this.fixaMira = null;
    /** metros antes da peça em que as viaturas freiam; null = somem */ this.parada = null;
    for (const m of this.bolas || []) m.visible = false;
    for (const m of this.pedras || []) m.visible = false;
  }
  /** @param {number} S posição do carro @param {number} dt @param {number} u segundos desde o fim, ou negativo @param {boolean} calmo */
  quadro(S, dt, u, calmo) {
    const d = (this.S - S) * this.mundo.k + 2.2;
    this.grupo.position.z = -d;
    this.grupo.visible = d < 620 && d > -500;
    if (u < 0 || calmo) {
      if (this.ativo) this.limpar();
      return;
    }
    this.ativo = true;
    this.u = u;
    this.dt = dt;
    this.altura = this.nariz = 0;
    this.cena.anda(this, d, u);
  }
  /** Leva a câmera do lugar normal até o da cena. @param {any} c câmera @param {number} x do carro @param {number} pe proporção da tela */
  camera(c, x, pe) {
    const w = rampa(0.15, 1.05, this.u),
      longe = pe < 1 ? 1.5 : 1,
      z = this.grupo.position.z,
      p = this.fixa
        ? [this.fixa[0], this.fixa[1], z + this.fixa[2] * longe]
        : [x + this.olho[0] * Math.min(1, pe + 0.2), this.olho[1] * longe, this.olho[2] * longe],
      m = this.fixa ? [this.fixaMira[0], this.fixaMira[1], z] : [x + this.mira[0], this.mira[1], this.mira[2]],
      tr = this.mundo.tremor ** 2 * 0.5;
    const a = new T.Vector3(0, 1.2, -11).sub(c.position).normalize().multiplyScalar(12).add(c.position),
      b = new T.Vector3(...p),
      alvo = new T.Vector3(...m);
    c.position.lerp(b, w);
    c.position.y += Math.sin(this.u * 71) * tr;
    alvo.lerp(a, 1 - w);
    c.fov += (50 + (pe < 1 ? 12 : 0) - c.fov) * w;
    c.lookAt(alvo);
  }
  /** Freia as viaturas antes da peça. @param {any[]} viaturas */
  frear(viaturas) {
    const d = -this.grupo.position.z;
    viaturas.forEach((g, i) => {
      if (!g.visible) return;
      if (this.parada === null) {
        g.visible = this.u < 0.9;
        return;
      }
      const z = -d + this.parada + i * 2.6,
        chega = z > 9;
      if (!chega) return; // ainda vêm atrás do carro
      g.position.set([-2.4, 2.4, 0][i], 0, z);
      g.rotation.y = [0.5, -0.6, 0.15][i];
    });
  }
}
