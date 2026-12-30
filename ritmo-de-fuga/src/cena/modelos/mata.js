/*
 * MATA (modelos) — Mata Atlântica: bananeiras, manacás-da-serra, embaúbas, palmitos, samambaias, árvores de copa alta, paredões, cachoeiras e mirante.
 * Garante: base no chão (y = 0), metros, frente em +z; folha sai separada do tronco porque usa outro material; mesma semente => mesma forma.
 * Nunca: é obstáculo nem anima: água e vento são do material.
 */
import { Peca, T, bloco, bola, cil, copa, cor, tronco } from './pecas.js';
import { sorteio } from '../../nucleo/sorteio.js';

/**
 * Folhas compridas que saem de um ponto e arqueiam: bananeira, palmito, samambaia.
 * @param {Peca} f @param {number[]} O de onde saem @param {{n:number, comp:number, larga:number, ergue:number, cai:number, abre?:number, cores:string[], giro?:number, seg?:number}} o
 *   ergue = inclinação da folha mais nova, em radianos; cai = quanto a mais velha pende; abre = V entre as metades
 */
const leque = (f, O, { n, comp, larga, ergue, cai, abre = 0.3, cores, giro = 0, seg = 6 }) => {
  for (let i = 0; i < n; i++) {
    const a = giro + i * 2.399,
      idade = i / Math.max(1, n - 1),
      L = comp * (0.82 + 0.18 * Math.sin(i * 1.7 + 1)) * (1 - 0.25 * (1 - idade) * (n > 6 ? 1 : 0)),
      cs = Math.cos(a),
      sn = Math.sin(a);
    let r = 0.04,
      y = 0,
      ang = ergue - idade * cai * 0.55;
    const eixo = [[r, y, ang]];
    for (let k = 0; k < seg; k++) {
      ang -= (0.1 + 0.32 * (k / seg)) * (0.5 + idade * 0.9) * cai;
      r += (Math.cos(ang) * L) / seg;
      y += (Math.sin(ang) * L) / seg;
      eixo.push([r, y, ang]);
    }
    for (let k = 0; k < seg; k++)
      for (const l of [-1, 1]) {
        const q = ([r, y], b) => [
            O[0] + cs * r - sn * l * b,
            O[1] + y + Math.abs(b) * abre * (k < 1 ? 1 : 0.5),
            O[2] + sn * r + cs * l * b
          ],
          m = ([, , g]) => [-Math.sin(g) * cs * 0.6 - sn * l * 0.3, 0.85, -Math.sin(g) * sn * 0.6 + cs * l * 0.3],
          A = eixo[k],
          B = eixo[k + 1],
          u0 = k / seg,
          u1 = (k + 1) / seg;
        f.quad(
          [q(A, 0), q(B, 0), q(B, larga), q(A, larga)],
          [m(A), m(B), m(B), m(A)],
          [
            [u0, 0.5],
            [u1, 0.5],
            [u1, l > 0 ? 1 : 0],
            [u0, l > 0 ? 1 : 0]
          ],
          cores[i % cores.length]
        );
      }
  }
};

/** Touceira de bananeiras com cacho e coração. @param {number} sem */
export const bananeira = (sem = 1) => {
  const R = sorteio(sem * 7 + 1),
    t = new Peca(),
    f = new Peca();
  for (let i = 0; i < 3; i++) {
    const a = i * 2.2 + R(),
      d = i ? 0.9 + R() * 0.5 : 0,
      h = (i ? 1.5 : 2.5) + R() * 0.7,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      tx = (R() - 0.5) * 0.3;
    tronco(
      t,
      [
        [x, -0.4, z],
        [x + tx * 0.4, h * 0.5, z],
        [x + tx, h, z]
      ],
      0.2,
      0.11,
      (_, y) => (Math.sin(y * 7 + i) > 0.2 ? '#8b8a4c' : '#6d7a3c'),
      9
    );
    leque(f, [x + tx, h - 0.05, z], {
      n: i ? 6 : 9,
      comp: i ? 1.9 : 2.7,
      larga: i ? 0.42 : 0.52,
      ergue: 1.36,
      cai: 1.05,
      cores: ['#8ec24a', '#7bb23f', '#9acb58', '#6fa03a'],
      giro: R() * 6
    });
    if (!i) {
      // cacho pendurado
      tronco(
        t,
        [
          [x + tx, h - 0.1, z],
          [x + tx + 0.45, h - 0.15, z + 0.1],
          [x + tx + 0.62, h - 0.95, z + 0.12]
        ],
        0.045,
        0.03,
        '#6d7a3c',
        6
      );
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 6; j++) {
          const b = j * 1.047 + k * 0.5;
          t.por(
            cil(0.035, 0.025, 0.2, 5),
            k < 1 ? '#a8bf3c' : '#d9c23e',
            { r: 0.6 },
            x + tx + 0.58 + Math.cos(b) * 0.12,
            h - 0.42 - k * 0.13,
            z + 0.12 + Math.sin(b) * 0.12,
            Math.sin(b) * 0.5,
            0,
            -Math.cos(b) * 0.5
          );
        }
      t.por(bola(0.09, 8), '#7a2440', { r: 0.5 }, x + tx + 0.62, h - 1.08, z + 0.12, 0, 0, 0, [1, 1.7, 1]);
    }
  }
  return { tronco: t.fim(), folha: f.fim() };
};

const FLORES = [
  ['#e85fb0', '#f4a9d8', '#fdeef8'], // cada flor de manacá abre branca, fica rosa e termina roxa
  ['#c04fc4', '#ee9ad6', '#fff5fc'],
  ['#ff7fc0', '#ffd0ea', '#b553c9']
];
/** Manacá-da-serra florido. @param {number} sem */
export const manaca = (sem = 1) => {
  const R = sorteio(sem * 13 + 5),
    t = new Peca(),
    f = new Peca(),
    h = 2.3 + R() * 0.7,
    /** @type {number[][]} */ verde = [],
    /** @type {number[][]} */ flor = [],
    cores = FLORES[sem % 3];
  tronco(
    t,
    [
      [0, -0.4, 0],
      [0.08, h * 0.55, 0],
      [0, h, 0.05]
    ],
    0.17,
    0.1,
    '#5d4a3c',
    8
  );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + R() * 0.5,
      l = 1 + R() * 0.7,
      y = h + 0.4 + R() * 1.1;
    tronco(
      t,
      [
        [0, h - 0.5, 0],
        [Math.cos(a) * l * 0.5, (h + y) / 2, Math.sin(a) * l * 0.5],
        [Math.cos(a) * l, y, Math.sin(a) * l]
      ],
      0.07,
      0.03,
      '#5d4a3c',
      5
    );
    verde.push([Math.cos(a) * l, y, Math.sin(a) * l, 0.95]);
    flor.push([Math.cos(a) * l * 1.18, y + 0.42, Math.sin(a) * l * 1.18, 0.72 + R() * 0.2]);
  }
  verde.push([0, h + 1.5, 0, 1.15]);
  flor.push([0.1, h + 2.25, 0, 0.85], [-0.6, h + 1.7, 0.6, 0.7], [0.6, h + 1.6, -0.6, 0.7]);
  copa(f, verde, r => (r() < 0.5 ? '#4c7a34' : '#3f6a2e'), 3, R);
  copa(f, flor, r => cores[(r() * 3) | 0], 4, R);
  return { tronco: t.fim(), folha: f.fim() };
};

/** Embaúba: tronco claro e fino, galhos em candelabro e folhas prateadas nas pontas. */
export const embauba = () => {
  const R = sorteio(21),
    t = new Peca(),
    f = new Peca(),
    casca = (_, y) => (Math.sin(y * 9) > 0.75 ? '#8f8d80' : '#b9b5a4');
  tronco(
    t,
    [
      [0, -0.5, 0],
      [0.15, 4, 0],
      [0, 8.2, 0.1]
    ],
    0.17,
    0.09,
    casca,
    8
  );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3,
      l = 1.5 + R() * 0.8,
      y = 6.4 + (i % 3) * 0.75,
      P = [Math.cos(a) * l, y + 1.2, Math.sin(a) * l];
    tronco(t, [[0, y - 0.4, 0], [Math.cos(a) * l * 0.75, y + 0.1, Math.sin(a) * l * 0.75], P], 0.06, 0.04, casca, 5);
    leque(f, P, { n: 7, comp: 0.95, larga: 0.34, ergue: 0.75, cai: 1.1, cores: ['#7fa268', '#a9bb98', '#6c9354'], giro: a, seg: 3 });
  }
  leque(f, [0, 8.2, 0.1], { n: 9, comp: 1.1, larga: 0.36, ergue: 0.9, cai: 1.1, cores: ['#7fa268', '#a9bb98', '#6c9354'], seg: 3 });
  return { tronco: t.fim(), folha: f.fim() };
};

/** Palmito-juçara: estipe muito fino e reto, palmito verde e copa pequena. */
export const palmito = () => {
  const t = new Peca(),
    f = new Peca();
  tronco(
    t,
    [
      [0, -0.4, 0],
      [0.12, 4.5, 0],
      [0.05, 9, 0.05]
    ],
    0.11,
    0.075,
    (_, y) => (Math.sin(y * 11) > 0.6 ? '#85816f' : '#a19c88'),
    8
  );
  t.por(cil(0.1, 0.07, 1.1, 8), '#7ea03e', { r: 0.5 }, 0.05, 9.4, 0.05);
  leque(f, [0.05, 9.85, 0.05], {
    n: 12,
    comp: 2.5,
    larga: 0.5,
    ergue: 1.2,
    cai: 1.25,
    abre: -0.3,
    cores: ['#5f8f3a', '#4f7d33', '#6f9c44'],
    seg: 6
  });
  return { tronco: t.fim(), folha: f.fim() };
};

/** Xaxim: samambaia de tronco. @param {number} alto metros de tronco; 0 = samambaia do chão */
export const samambaia = (alto = 0) => {
  const t = new Peca(),
    f = new Peca();
  if (alto)
    tronco(
      t,
      [
        [0, -0.3, 0],
        [0.1, alto * 0.6, 0],
        [0.05, alto, 0]
      ],
      0.19,
      0.13,
      (_, y) => (Math.sin(y * 17) > 0 ? '#3f2f24' : '#574232'),
      8
    );
  leque(f, [0.05, alto, 0], {
    n: alto ? 14 : 9,
    comp: alto ? 1.9 : 1.15,
    larga: alto ? 0.36 : 0.25,
    ergue: 1.05,
    cai: 1.2,
    abre: -0.2,
    cores: ['#6da23e', '#5b9036', '#86b64c'],
    seg: 5
  });
  return { tronco: t.fim(), folha: f.fim() };
};

/** Árvore alta da mata, com raízes tabulares, cipós e bromélias. @param {number} sem */
export const jequitiba = (sem = 1) => {
  const R = sorteio(sem * 31),
    t = new Peca(),
    f = new Peca(),
    h = 9 + R() * 2.5,
    /** @type {number[][]} */ C = [];
  tronco(
    t,
    [
      [0, -0.6, 0],
      [0.1, h * 0.45, 0.1],
      [-0.1, h, 0]
    ],
    0.52,
    0.27,
    (x, y) => (Math.sin(y * 3 + x * 9) > 0.55 ? '#75806a' : '#6b5b4b'),
    11
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    tronco(
      t,
      [
        [Math.cos(a) * 1.5, -0.3, Math.sin(a) * 1.5],
        [Math.cos(a) * 0.8, 0.35, Math.sin(a) * 0.8],
        [Math.cos(a) * 0.3, 1.9, Math.sin(a) * 0.3]
      ],
      0.13,
      0.2,
      '#66574a',
      6
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + R() * 0.6,
      l = 2.5 + R() * 1.7,
      y = h + 0.6 + R() * 1.8;
    tronco(
      t,
      [
        [0, h - 1.6, 0],
        [Math.cos(a) * l * 0.55, h, Math.sin(a) * l * 0.55],
        [Math.cos(a) * l, y, Math.sin(a) * l]
      ],
      0.16,
      0.06,
      '#66574a',
      6
    );
    C.push([Math.cos(a) * l, y + 0.5, Math.sin(a) * l, 1.75 + R() * 0.5]);
    if (i % 2) {
      // cipó pendurado e bromélia no galho
      const x = Math.cos(a) * l * 0.7,
        z = Math.sin(a) * l * 0.7;
      tronco(
        t,
        [
          [x, h + 0.3, z],
          [x + 0.25, h * 0.6, z + 0.1],
          [x + 0.05, h * 0.22, z]
        ],
        0.025,
        0.02,
        '#4f5a34',
        4
      );
      leque(f, [x * 0.8, h - 0.2, z * 0.8], {
        n: 7,
        comp: 0.55,
        larga: 0.12,
        ergue: 1.2,
        cai: 0.8,
        cores: ['#d8433a', '#6d9a3c', '#8bb44c'],
        seg: 2
      });
    }
  }
  C.push([0, h + 2.7, 0, 2.2], [1.1, h + 1.9, 1, 1.8], [-1.2, h + 1.9, -0.8, 1.8]);
  copa(f, C, r => ['#2f5f2a', '#3d7032', '#4a7d38', '#2a5228'][(r() * 4) | 0], 5, R);
  return { tronco: t.fim(), folha: f.fim() };
};

/** Massa de mata fechada para cobrir a encosta. @param {number} sem */
export const mataFechada = (sem = 1) => {
  const R = sorteio(sem * 17 + 3),
    f = new Peca(),
    /** @type {number[][]} */ C = [];
  for (let i = 0; i < 11; i++) C.push([(R() - 0.5) * 9, 1.4 + R() * 3.4, (R() - 0.5) * 7, 1.7 + R() * 1.1]);
  copa(f, C, r => ['#2d5c28', '#3a6c30', '#4a7f38', '#234c24', '#5c8c3e'][(r() * 5) | 0], 4, R);
  return f.fim();
};

/** Beijinhos: a flor de barranco que margeia as estradas da serra. */
export const beijinho = () => {
  const f = new Peca(),
    R = sorteio(4);
  copa(
    f,
    [
      [0, 0.22, 0, 0.42],
      [0.5, 0.18, 0.1, 0.36],
      [-0.45, 0.2, -0.1, 0.38]
    ],
    () => '#4c8036',
    2,
    R
  );
  copa(
    f,
    [
      [0, 0.42, 0, 0.26],
      [0.5, 0.36, 0.1, 0.24],
      [-0.45, 0.38, -0.1, 0.24],
      [0.15, 0.34, 0.4, 0.22]
    ],
    r => ['#ff5f9e', '#ffe9f2', '#ff8f6a', '#e8407c'][(r() * 4) | 0],
    2,
    R
  );
  return f.fim();
};

/** Helicônia: folhas em pé e cachos vermelhos e amarelos. */
export const heliconia = () => {
  const t = new Peca(),
    f = new Peca();
  leque(f, [0, 0, 0], { n: 8, comp: 1.7, larga: 0.24, ergue: 1.5, cai: 0.42, cores: ['#5c9a3c', '#4b8834', '#74ad48'], seg: 4 });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + 0.4,
      x = Math.cos(a) * 0.32,
      z = Math.sin(a) * 0.32;
    t.por(cil(0.025, 0.02, 1.2, 5), '#5c8a38', { r: 0.7 }, x, 0.6, z);
    for (let k = 0; k < 4; k++)
      t.por(
        new T.ConeGeometry(0.075, 0.34, 5),
        k === 3 ? '#ffd23e' : '#e8362e',
        { r: 0.45 },
        x + (k % 2 ? 0.12 : -0.12),
        1.05 + k * 0.12,
        z,
        0,
        0,
        k % 2 ? -1.1 : 1.1
      );
  }
  return { tronco: t.fim(), folha: f.fim() };
};

/** Relevo da rocha: blocos grandes, fendas e grão. */
const rugoso = (x, y, s) =>
  Math.sin(x * 0.9 + s) * 0.5 +
  Math.sin(y * 1.3 - x * 0.4 + s * 2) * 0.45 +
  Math.sin(x * 2.7 + y * 2.1 + s) * 0.2 +
  Math.sin(y * 4.7 + x * 1.1) * 0.1 -
  0.55 * Math.max(0, Math.sin(x * 1.45 + Math.sin(y * 0.8 + s) * 1.3 + s) - 0.82) * 5;
/** Mancha de cor que varia devagar, de 0 a 1. */ const mancha = (x, y, s) =>
  0.5 + 0.25 * Math.sin(x * 0.8 + s) + 0.25 * Math.sin(y * 1.1 + x * 0.5 + s * 3);
/** Normais suaves de uma malha [coluna][linha] de pontos. @param {number[][][]} G */
const normais = G =>
  G.map((l, i) =>
    l.map((_, j) => {
      const a = G[Math.max(0, i - 1)][j],
        b = G[Math.min(G.length - 1, i + 1)][j],
        c = l[Math.max(0, j - 1)],
        d = l[Math.min(l.length - 1, j + 1)],
        u = b.map((v, k) => v - a[k]),
        w = d.map((v, k) => v - c[k]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        t = Math.hypot(...n) || 1;
      return n.map(v => v / t);
    })
  );
/**
 * Superfície de rocha a partir de um perfil de profundidade por altura; some nas pontas para emendar com o barranco.
 * @param {Peca} p @param {number} larg @param {number[][]} perfil [quanto recua, altura] @param {number} sem @param {number} malha tamanho de cada faceta, em metros
 * @param {(x:number, y:number, n:number)=>any} pinta cor pela posição e por quanto a face olha para cima
 */
const rochedo = (p, larg, perfil, sem, malha, pinta) => {
  const nx = Math.round(larg / malha),
    /** @type {number[][]} */ linhas = [];
  for (let k = 0; k + 1 < perfil.length; k++) {
    const [d0, y0] = perfil[k],
      [d1, y1] = perfil[k + 1],
      m = Math.max(1, Math.round(Math.hypot(d1 - d0, y1 - y0) / malha));
    for (let q = 0; q < m; q++) linhas.push([d0 + ((d1 - d0) * q) / m, y0 + ((y1 - y0) * q) / m]);
  }
  linhas.push(perfil[perfil.length - 1]);
  const nz = linhas.length - 1,
    grade = Array.from({ length: nx + 1 }, (_, i) =>
      linhas.map(([d, y], j) => {
        const u = (i / nx - 0.5) * 2,
          x = u * (larg / 2),
          w = Math.max(0, 1 - Math.abs(u) ** 3.4);
        return [
          x + rugoso(y, x, sem) * 0.16,
          y * (0.12 + 0.88 * w) - (1 - w) * 0.6,
          -d - (1 - w) * 3 + rugoso(x, y, sem) * (j && j < nz ? 0.7 : 0.25)
        ];
      })
    ),
    nor = normais(grade),
    R = sorteio(sem + 2);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, y] = grade[i][j];
      p.quad(
        [grade[i][j], grade[i + 1][j], grade[i + 1][j + 1], grade[i][j + 1]],
        [nor[i][j], nor[i + 1][j], nor[i + 1][j + 1], nor[i][j + 1]],
        null,
        pinta(x, y, nor[i][j][1]).multiplyScalar(0.96 + R() * 0.07),
        { r: 0.92 }
      );
    }
};
const parte = x => Math.max(0, Math.min(1, x));
/** Pedra cinza com líquen e musgo, a cor da Serra do Mar; muda devagar, sem degrau entre uma faceta e outra. */ const granito = (
  x,
  y,
  n,
  s
) => {
  const m = mancha(x, y, s);
  return cor('#6d6f67')
    .lerp(cor('#94958b'), parte(m * 1.3))
    .lerp(cor('#4f7a37'), parte((n - 0.35) * 3.2 + (m - 0.62) * 1.1));
};
/** Barranco de pedra cortado para a estrada passar, com musgo e terra vermelha no alto. @param {number} sem */
export const paredao = (sem = 1) => {
  const p = new Peca();
  rochedo(
    p,
    15,
    [
      [0, -0.5],
      [0.15, 1.1],
      [0.5, 2.4],
      [0.7, 3.8],
      [1.5, 5],
      [3.4, 5.9],
      [7, 6.6]
    ],
    sem,
    0.75,
    (x, y, n) =>
      granito(x, y, n, sem)
        .lerp(cor('#8a5a3e'), parte((y - 3.4 - mancha(x, 0, sem)) * 1.4))
        .lerp(cor('#4c7434'), parte((y - 4.5) * 1.6))
  );
  return p.fim();
};
/** Cachoeira em três quedas sobre rocha molhada. `pedra` e `agua` usam materiais diferentes; na água, uv = [de lado a lado, metros já caídos]. */
export const cachoeira = () => {
  const p = new Peca(),
    a = new Peca(),
    perfil = [
      [-0.6, -0.4],
      [0.2, 0.3],
      [0.5, 3],
      [0.8, 6.4],
      [2.6, 7],
      [3, 10],
      [3.3, 13.6],
      [5.2, 14.4],
      [5.6, 19],
      [6.2, 23.6],
      [9, 25],
      [17, 26]
    ];
  rochedo(p, 34, perfil, 3, 0.95, (x, y, n) =>
    granito(x, y, n, 3)
      .lerp(cor('#454b49'), parte((4.6 + mancha(x, y, 5) - Math.abs(x)) * 0.7))
      .lerp(cor('#3f6c2e'), parte((Math.abs(x) - 10 - mancha(x, y, 1) * 3) * 0.6))
  );
  // lençol d'água: acompanha o perfil, um palmo à frente da rocha, e alarga a cada degrau
  const queda = (x0, l0, l1, de, ate, frente) => {
    let m = 0;
    for (let j = ate; j > de; j--) {
      const [d0, y0] = perfil[j],
        [d1, y1] = perfil[j - 1],
        f = i => l0 + (l1 - l0) * ((ate - i) / (ate - de)),
        c = Math.hypot(d0 - d1, y0 - y1),
        n = [0, Math.abs(d0 - d1) / c, Math.abs(y0 - y1) / c],
        W = [f(j) / 2, f(j - 1) / 2];
      a.quad(
        [
          [x0 - W[1], y1 + 0.1, -d1 + frente],
          [x0 + W[1], y1 + 0.1, -d1 + frente],
          [x0 + W[0], y0 + 0.1, -d0 + frente],
          [x0 - W[0], y0 + 0.1, -d0 + frente]
        ],
        [n],
        [
          [0, m + c],
          [1, m + c],
          [1, m],
          [0, m]
        ],
        '#ffffff'
      );
      m += c;
    }
  };
  queda(0, 3.2, 6.4, 1, 10, 1.15);
  queda(-4.6, 0.7, 1.4, 4, 9, 1);
  queda(4.4, 0.5, 1.7, 1, 7, 1.05);
  // poço
  a.quad(
    [
      [-5, 0.12, 2.4],
      [5, 0.12, 2.4],
      [4.2, 0.12, -0.4],
      [-4.2, 0.12, -0.4]
    ],
    [[0, 1, 0]],
    [
      [0, 0.4],
      [1, 0.4],
      [1, 0],
      [0, 0]
    ],
    '#ffffff'
  );
  const R = sorteio(11);
  for (let i = 0; i < 9; i++)
    p.por(
      new T.IcosahedronGeometry(0.5 + R() * 0.7, 1),
      i % 3 ? '#4d524c' : '#56683f',
      { r: 0.7 },
      (i - 4) * 1.35 + R(),
      0.15,
      2.3 + R() * 0.7,
      R() * 3,
      R() * 3
    );
  return { pedra: p.fim(), agua: a.fim() };
};
/** Bica: fio d'água que desce o barranco. */
export const bica = () => {
  const p = new Peca(),
    a = new Peca(),
    perfil = [
      [-0.2, -0.4],
      [0.2, 0.4],
      [0.5, 3.4],
      [1.4, 5.8],
      [2.4, 7.4],
      [5, 8.2]
    ];
  rochedo(p, 9, perfil, 8, 0.7, (x, y, n) =>
    granito(x, y, n, 8)
      .lerp(cor('#454b49'), parte((1.2 - Math.abs(x)) * 1.6))
      .lerp(cor('#476f34'), parte((Math.abs(x) - 2.6) * 1.4))
  );
  let m = 0;
  for (let j = 4; j > 0; j--) {
    const [d0, y0] = perfil[j],
      [d1, y1] = perfil[j - 1],
      c = Math.hypot(d0 - d1, y0 - y1),
      w0 = 0.35 + (4 - j) * 0.12,
      w1 = w0 + 0.12;
    a.quad(
      [
        [-w1, y1, -d1 + 0.85],
        [w1, y1, -d1 + 0.85],
        [w0, y0, -d0 + 0.85],
        [-w0, y0, -d0 + 0.85]
      ],
      [[0, 0.2, 1]],
      [
        [0, m + c],
        [1, m + c],
        [1, m],
        [0, m]
      ],
      '#ffffff'
    );
    m += c;
  }
  return { pedra: p.fim(), agua: a.fim() };
};

/** Paredão com a boca de uma gruta, para a estrada passar por trás da cachoeira. A boca fica em z = 0; o escuro, atrás. */
export const gruta = () => {
  const p = new Peca(),
    R = sorteio(5),
    boca = 8.4,
    alto = 9.4,
    /** topo do paredão em cada x */ T1 = x => 27 - (x / 21) ** 2 * 6 + rugoso(x * 0.5, 3, 2) * 2.4,
    arco = x => (Math.abs(x) >= boca ? -1 : 2 + (alto - 2) * Math.sqrt(1 - (x / boca) ** 2)),
    P = (x, v) => {
      const a = arco(x),
        y = a + (T1(x) - a) * v;
      return [x, y, -v * v * 5 - Math.abs(x) * 0.12 + rugoso(x, y, 4) * Math.min(1, v * 6) * (Math.abs(x) < 10 ? 0.3 : 1.1)];
    };
  const nx = 64,
    nz = 20,
    G = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => P((i / nx - 0.5) * 78, j / nz))),
    N = normais(G);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, y] = G[i][j],
        m = Math.abs(x);
      p.quad(
        [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]],
        [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]],
        null,
        granito(x, y, N[i][j][1], 4)
          .lerp(cor('#3d4341'), parte((10.5 - m) * 0.5))
          .lerp(cor('#3f6c2e'), parte((m - 15 - mancha(x, y, 2) * 6) * 0.35 + (j > nz - 4 ? 1 : 0))),
        { r: 0.85 }
      );
    }
  // garganta escura por onde o carro some
  const g = new T.CylinderGeometry(boca + 0.4, boca - 1, 46, 20, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  p.por(g, '#15191a', { r: 1 }, 0, 0.4, -23).por(new T.CircleGeometry(boca, 20), '#020303', { r: 1 }, 0, 0.4, -45);
  for (let i = 0; i < 16; i++)
    p.por(
      new T.IcosahedronGeometry(0.7 + R() * 1.3, 1),
      i % 3 ? '#4b504b' : '#51683c',
      { r: 0.8 },
      (i % 2 ? 1 : -1) * (8.6 + R() * 12),
      0.2,
      1.5 + R() * 4,
      R() * 3,
      R() * 3
    );
  return p.fim();
};
/** O lençol que fecha a boca da gruta: do alto do paredão até o chão. */
export const veuDagua = () => {
  const a = new Peca();
  for (let c = 0; c < 6; c++) {
    const x0 = -9 + c * 3,
      f = [0.5, 0.2, 0, 0.1, 0.3, 0.6][c];
    a.quad(
      [
        [x0 - 0.3, 0, 2.8 - f],
        [x0 + 3.3, 0, 2.8 - f],
        [x0 + 3.1, 25, -1.4 - f],
        [x0 - 0.1, 25, -1.4 - f]
      ],
      [[0, 0, 1]],
      [
        [0, 25],
        [1, 25],
        [1, 0],
        [0, 0]
      ],
      '#ffffff'
    );
  }
  return a.fim();
};
/** Água rasa e espuma no pé da cachoeira, por cima do asfalto. */
export const pocaDagua = () =>
  new Peca()
    .quad(
      [
        [-13, 0.1, 7],
        [13, 0.1, 7],
        [11, 0.1, -1],
        [-11, 0.1, -1]
      ],
      [[0, 1, 0]],
      [
        [0, 3],
        [1, 3],
        [1, 0],
        [0, 0]
      ],
      '#ffffff'
    )
    .fim();

/** Faixa de bruma deitada sobre o vale: um cartão de frente para a câmera. */
export const bruma = () =>
  new Peca()
    .quad(
      [
        [-30, -5, 0],
        [30, -5, 0],
        [30, 7, 0],
        [-30, 7, 0]
      ],
      [[0, 0, 1]],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      ],
      '#ffffff'
    )
    .fim();

/** Mirante de madeira debruçado sobre o vale, com telhado e luneta. */
export const mirante = () => {
  const p = new Peca().por(bloco(9, 0.24, 5.4, 0.05), '#8a6240', { r: 0.9 }, 0, 0.12, 0);
  for (let i = 0; i < 12; i++) p.por(bloco(0.7, 0.05, 5.4, 0.02), i % 2 ? '#99704a' : '#7f5a3a', { r: 0.9 }, -4.1 + i * 0.745, 0.27, 0);
  for (const x of [-4.2, 4.2])
    for (const z of [-2.4, 2.4])
      p.por(cil(0.13, 0.12, 3.4, 8), '#6b4a30', { r: 0.9 }, x, 1.9, z).por(cil(0.16, 0.16, 7, 8), '#5a3f2a', { r: 1 }, x, -3.4, z);
  for (const y of [0.75, 1.15]) p.por(bloco(8.6, 0.09, 0.09, 0.03), '#6b4a30', { r: 0.9 }, 0, y, -2.5);
  for (const s of [-1, 1]) p.por(bloco(10, 0.14, 3.5, 0.04), '#a24a30', { r: 0.85 }, 0, 4.1, s * 1.5, s * 0.42);
  p.por(cil(0.06, 0.05, 1.2, 8), '#3c4a52', { m: 0.6, r: 0.4 }, 2, 0.85, -1.9).por(
    cil(0.13, 0.1, 0.55, 10),
    '#2f6f7a',
    { m: 0.5, r: 0.3 },
    2,
    1.52,
    -1.95,
    1.4
  );
  p.por(bloco(2.6, 0.1, 0.6, 0.03), '#7f5a3a', { r: 0.9 }, -2, 0.72, -1).por(bola(0.12, 8), '#ffd79a', { e: 5 }, 0, 3.5, 0);
  return p.fim();
};
/** Arara em voo: corpo e asas abertas. */
export const arara = () => {
  const p = new Peca()
    .por(bola(0.2, 10), '#d8322c', { r: 0.6 }, 0, 0, 0, 0, 0, 0, [0.7, 0.7, 1.7])
    .por(new T.ConeGeometry(0.07, 0.95, 5), '#2563c9', { r: 0.6 }, 0, 0, 0.75, 1.57);
  p.por(new T.ConeGeometry(0.06, 0.16, 6), '#f2ead6', { r: 0.4 }, 0, 0, -0.4, -1.9);
  for (const s of [-1, 1])
    p.por(bloco(0.5, 0.03, 0.4, 0.015), '#d8322c', { r: 0.6 }, s * 0.32, 0.05, 0, 0, 0, s * 0.25)
      .por(bloco(0.35, 0.03, 0.36, 0.015), '#f2c12e', { r: 0.6 }, s * 0.68, 0.17, 0.02, 0, 0, s * 0.35)
      .por(bloco(0.45, 0.02, 0.3, 0.01), '#2563c9', { r: 0.6 }, s * 1.02, 0.32, 0.05, 0, 0, s * 0.42);
  return p.fim();
};
