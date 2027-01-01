/*
 * PISTA (modelos) — o que fica sobre o asfalto: obstáculos, setas, fitas, itens, turbo, túnel, pórticos e guarda-corpos.
 * Garante: itens têm silhueta e cor próprias, legíveis de longe.
 * Nunca: decide posição ou efeito.
 */
import { ITENS } from '../../jogo/catalogo.js';
import { Peca, TINTA, bloco, bola, cil, cor, placaDe, torno } from './pecas.js';
import { VIDRO } from './carros.js';
import { cone } from './veiculos.js';
import { sorteio } from '../../nucleo/sorteio.js';
const T = /** @type {any} */ (globalThis).THREE;

export const obra = () => {
  const p = new Peca();
  for (let i = 0; i < 6; i++) {
    cone(p, -1.35 + i * 0.28, 1.5 - i * 0.7);
    cone(p, 1.35, 1.4 - i * 1.3);
  }
  for (const s of [-1, 1]) p.por(cil(0.03, 0.03, 1.5, 8), '#3a3a3d', { m: 0.5 }, s * 0.8, 0.75, 0.9);
  for (const y of [0.55, 0.95])
    for (let i = 0; i < 8; i++)
      p.por(bloco(0.29, 0.2, 0.035, 0.008), i % 2 ? '#f6f3ea' : '#ff5a14', { r: 0.5, e: 0.15 }, -1.02 + i * 0.29, y, 0.92);
  p.por(bloco(1.9, 0.95, 0.1, 0.04), '#0c0c0d', { r: 0.6 }, 0, 1.95, 0.6).por(cil(0.05, 0.05, 1.5, 8), '#3a3a3d', {}, 0, 0.75, 0.6);
  for (let i = 0; i < 13; i++) {
    const k = i < 7 ? [-0.72 + i * 0.24, 0] : [0.24 + ((i - 7) % 3) * 0.16, (i < 10 ? 1 : -1) * (0.34 - ((i - 7) % 3) * 0.13)];
    p.por(bola(0.055, 8), '#ffab1a', { e: 5 }, k[0], 1.95 + k[1], 0.67);
  }
  p.por(new T.CircleGeometry(1.1, 20), '#0b0908', { r: 1 }, 0, 0.025, -2.2, -Math.PI / 2, 0, 0, [1, 1.5, 1]);
  for (let i = 0; i < 14; i++) {
    const a = i * 0.449;
    p.por(
      new T.DodecahedronGeometry(0.13 + ((i * 37) % 10) * 0.014, 0),
      '#4a4440',
      { r: 1 },
      Math.cos(a) * 1.1,
      0.06,
      -2.2 + Math.sin(a) * 1.65,
      i,
      i * 2
    );
  }
  return p.fim();
};
export const espinhos = () => {
  const p = new Peca().por(bloco(3.1, 0.05, 0.5, 0.02), '#1b1b1d', { r: 0.5, m: 0.4 }, 0, 0.03, 0);
  for (let i = 0; i < 26; i++)
    for (const z of [-0.12, 0.12])
      p.por(new T.ConeGeometry(0.035, 0.2, 6), '#d9dce0', { r: 0.2, m: 1 }, -1.45 + i * 0.116 + (z > 0 ? 0.05 : 0), 0.14, z, z * 1.5);
  for (const s of [-1, 1]) p.por(bloco(0.14, 0.14, 0.4, 0.04), '#ff2412', { e: 4 }, s * 1.6, 0.09, 0);
  return p.fim();
};
export const barreira = () => {
  const p = new Peca();
  for (let k = 0; k < 4; k++) {
    const x = -3.9 + k * 2.6;
    for (const s of [-1, 1])
      p.por(bloco(0.07, 0.95, 0.07, 0.02), '#2d2e32', { m: 0.5, r: 0.4 }, x + s * 1, 0.46, 0.18, 0.3)
        .por(bloco(0.07, 0.95, 0.07, 0.02), '#2d2e32', { m: 0.5, r: 0.4 }, x + s * 1, 0.46, -0.18, -0.3)
        .por(cil(0.075, 0.06, 0.12, 12), '#ffab1a', { e: 6 }, x + s * 1, 1.02, 0);
    for (let i = 0; i < 9; i++)
      for (const y of [0.45, 0.76])
        p.por(bloco(0.265, 0.22, 0.05, 0.008), (i + k) % 2 ? '#f4f1e8' : '#d3141f', { r: 0.35, e: 0.2 }, x - 1.06 + i * 0.265, y, 0.03);
  }
  const y0 = 0.03,
    y1 = 0.4,
    z0 = 9,
    z1 = 5.6,
    n = [0, 0.994, 0.108],
    N = 24;
  for (let i = 0; i < N; i++) {
    const a = -5.1 + (10.2 * i) / N,
      b = -5.1 + (10.2 * (i + 1)) / N;
    p.quad(
      [
        [a, y0, z0],
        [b, y0, z0],
        [b, y1, z1],
        [a, y1, z1]
      ],
      [n],
      null,
      '#54585f',
      { r: 0.42, m: 0.75 }
    );
  }
  for (let i = 0; i < 17; i++) {
    const x = -4.9 + i * 0.61;
    p.quad(
      [
        [x, 0.055, 8.95],
        [x + 0.3, 0.055, 8.95],
        [x + 0.3, 0.105, 8.5],
        [x, 0.105, 8.5]
      ],
      [n],
      null,
      '#f2c21a',
      { r: 0.5, e: 0.25 }
    );
  }
  for (const x of [-3.4, 0, 3.4])
    for (let j = 0; j < 2; j++) {
      const z = 8 - j * 1.1,
        h = q => y0 + ((z0 - q) / (z0 - z1)) * (y1 - y0) + 0.015;
      for (const s of [-1, 1]) {
        const q = [
          [x + s * 0.9, h(z), z],
          [x + s * 0.9, h(z - 0.35), z - 0.35],
          [x, h(z - 1), z - 1],
          [x, h(z - 0.65), z - 0.65]
        ];
        p.quad(s > 0 ? q : q.reverse(), [n], null, '#f2c21a', { e: 0.5 });
      }
    }
  return p.fim();
};
export const carreta = () => {
  const p = new Peca(); // baú atravessado: só passa quem abaixa
  p.por(bloco(13.4, 2.5, 2.4, 0.06), TINTA[0], { r: 0.45, m: 0.15, t: 1 }, 0, 2.55, -0.6).por(
    bloco(13.4, 0.16, 0.2, 0.03),
    '#2a2b2f',
    { m: 0.5 },
    0,
    1.24,
    0.55
  );
  for (let i = 0; i < 34; i++) p.por(bloco(0.38, 0.1, 0.02, 0.005), i % 2 ? '#f4f1e8' : '#d3141f', { e: 0.7 }, -6.4 + i * 0.39, 1.38, 0.61);
  for (let i = 0; i < 12; i++) p.por(bloco(0.05, 2.3, 0.05, 0.01), '#d8d4ca', { r: 0.4, m: 0.3 }, -6.1 + i * 1.1, 2.55, 0.62);
  for (const x of [-6.6, -7.9])
    for (const z of [0.3, -1.4]) p.por(cil(0.48, 0.48, 0.35, 20), '#121214', { r: 0.9 }, x, 0.48, z, Math.PI / 2);
  p.por(bloco(2.6, 0.3, 2.2, 0.05), '#2a2b2f', {}, -7.2, 0.95, -0.6)
    .por(bloco(2.2, 2.5, 2.3, 0.25), '#a3271c', { r: 0.3, m: 0.3 }, 8.2, 1.9, -0.6)
    .por(bloco(1.6, 0.9, 2.35, 0.15), VIDRO[0], VIDRO[1], 8.5, 2.5, -0.6);
  for (const x of [7.6, 9]) p.por(cil(0.48, 0.48, 0.35, 20), '#121214', { r: 0.9 }, x, 0.48, 0.45, Math.PI / 2);
  for (const x of [-4.6, -1.5, 1.5, 4.6]) p.por(bloco(0.16, 0.1, 0.06, 0.02), '#ffab1a', { e: 5 }, x, 1.2, 0.64);
  return p.fim();
};
export const fita = () => {
  const p = new Peca()
    .por(bloco(1.05, 0.68, 0.13, 0.05), '#f1ead8', { r: 0.35, e: 0.25 }, 0, 0, 0)
    .por(bloco(0.86, 0.3, 0.15, 0.02), '#e0452e', { e: 0.5, r: 0.4 }, 0, 0.1, 0)
    .por(bloco(0.5, 0.16, 0.16, 0.03), '#121214', {}, 0, 0.08, 0);
  for (const s of [-1, 1]) p.por(cil(0.07, 0.07, 0.17, 12), '#f7f4ea', { e: 0.6 }, s * 0.16, 0.08, 0, Math.PI / 2);
  return p.fim();
};
/** Seta dupla arredondada apontando para +x. */
export const seta = () => {
  const f = new T.Shape();
  [
    [-0.5, 0.72],
    [-0.12, 0.72],
    [0.5, 0],
    [-0.12, -0.72],
    [-0.5, -0.72],
    [0.08, 0]
  ].forEach((q, i) => (i ? f.lineTo(...q) : f.moveTo(...q)));
  const g = new T.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
  return new Peca().por(g, '#fff', { e: 1 }, -0.38, 0, -0.05).por(g, '#fff', { e: 1 }, 0.42, 0, -0.05).fim();
};
export const helicoptero = () => {
  const p = new Peca(),
    A = '#1a2233';
  p.por(bola(1, 22), A, { r: 0.25, m: 0.5 }, 0, 0, 0, 0, 0, 0, [0.9, 0.85, 1.7])
    .por(bola(0.86, 18), VIDRO[0], VIDRO[1], 0, 0.02, -0.6, 0, 0, 0, [0.95, 0.8, 1.35])
    .por(cil(0.3, 0.1, 3.6, 12), A, { r: 0.3, m: 0.5 }, 0, 0.2, 3.1, Math.PI / 2)
    .por(bloco(0.07, 1.1, 0.6, 0.03), A, {}, 0, 0.7, 4.8, 0.3)
    .por(cil(0.08, 0.08, 0.5, 8), '#333', { m: 0.8 }, 0, 1, 0)
    .por(bloco(0.4, 0.26, 0.4, 0.1), '#eee', { e: 2 }, 0, -0.8, -0.9);
  for (const s of [-1, 1])
    p.por(cil(0.04, 0.04, 2.6, 8), '#333', { m: 0.7 }, s * 0.8, -1.15, 0, Math.PI / 2)
      .por(cil(0.03, 0.03, 0.6, 6), '#333', {}, s * 0.7, -0.85, 0.5, 0, 0, s * 0.3)
      .por(cil(0.03, 0.03, 0.6, 6), '#333', {}, s * 0.7, -0.85, -0.5, 0, 0, s * 0.3);
  return p.fim();
};
export const radar = () =>
  new Peca()
    .por(cil(0.09, 0.08, 4.4, 10), '#5a5e64', { m: 0.7, r: 0.4 }, 0, 2.2, 0)
    .por(bloco(0.5, 0.75, 0.6, 0.06), '#d8a514', { r: 0.4 }, 0, 4.3, 0)
    .por(cil(0.13, 0.13, 0.1, 16), '#0a0d12', { r: 0.05, m: 0.8 }, -0.12, 4.42, 0.32, Math.PI / 2)
    .por(bola(0.07, 8), '#ff2a1a', { e: 7 }, 0.14, 4.12, 0.31)
    .fim();
// ---------- túnel e turbo ----------
/** Trecho de túnel com perfil constante em z: pode se sobrepor ao vizinho sem emenda visível. */
export const tunel = L => {
  const p = new Peca(),
    pf = [
      [7.1, 0],
      [7.1, 0.9],
      [7.35, 0.95],
      [7.5, 3.4]
    ];
  for (let i = 1; i <= 14; i++) {
    const a = (i / 28) * Math.PI;
    pf.push([7.5 * Math.cos(a), 3.4 + 4.3 * Math.sin(a)]);
  }
  const cores = y => (y < 0.92 ? '#8b8780' : y < 3 ? '#c9c2b2' : '#6f6a66');
  for (const s of [-1, 1])
    for (let i = 0; i + 1 < pf.length; i++) {
      const [a, b] = [pf[i], pf[i + 1]],
        n = k => {
          const q = pf[Math.max(0, k - 1)],
            w = pf[Math.min(pf.length - 1, k + 1)],
            dx = w[0] - q[0],
            dy = w[1] - q[1],
            l = Math.hypot(dx, dy) || 1;
          return [(-s * dy) / l, dx / l, 0];
        },
        q = [
          [s * a[0], a[1], 0],
          [s * a[0], a[1], -L],
          [s * b[0], b[1], -L],
          [s * b[0], b[1], 0]
        ],
        N = i < 3 ? [n(i), n(i), n(i), n(i)] : [n(i), n(i), n(i + 1), n(i + 1)];
      p.quad(s > 0 ? q.reverse() : q, s > 0 ? N.reverse() : N, null, cores((a[1] + b[1]) / 2), { r: a[1] < 3 && a[1] > 0.9 ? 0.25 : 0.85 });
    }
  for (const s of [-1, 1]) {
    p.por(bloco(0.09, 0.1, L, 0.02), '#ff8a2a', { e: 0.8 }, s * 7.32, 1.12, -L / 2);
    for (const y of [4.6, 4.8]) p.por(cil(0.04, 0.04, L, 5), '#2a2a2c', {}, s * 7.05, y, -L / 2, Math.PI / 2);
  }
  return p.fim();
};
export const lampadaTunel = () => {
  const p = new Peca();
  for (const s of [-1, 1])
    p.por(bloco(0.5, 0.12, 2.2, 0.04), '#2a2a2c', {}, s * 3.4, 7.1, 0, 0, 0, s * -0.35).por(
      bloco(0.36, 0.06, 2, 0.02),
      '#ffcf8a',
      { e: 9 },
      s * 3.36,
      7.02,
      0,
      0,
      0,
      s * -0.35
    );
  return p.fim();
};
/**
 * Boca do túnel com o que a estrada atravessa por cima: um morro comprido ou uma pedra só, alta e lisa.
 * @param {string} rocha @param {string} mato @param {'morro'|'pedra'} [forma] @param {number} [qual] muda o recorte
 */
export const portal = (rocha, mato, forma = 'morro', qual = 0) => {
  const p = new Peca(),
    pedra = forma === 'pedra',
    R = sorteio(31 + qual * 7),
    f = new T.Shape();
  f.moveTo(-15, 0);
  f.lineTo(-13, 11);
  f.lineTo(13, 11);
  f.lineTo(15, 0);
  f.lineTo(7.15, 0);
  f.lineTo(7.4, 3.4);
  for (let i = 1; i <= 28; i++) f.lineTo(7.4 * Math.cos((i / 28) * Math.PI), 3.4 + 4.3 * Math.sin((i / 28) * Math.PI));
  f.lineTo(-7.15, 0);
  p.por(
    new T.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 4 }),
    (_, y) => (y > 10.2 ? '#a39a8c' : '#8f887d'),
    { r: 0.95 },
    0,
    0,
    -1.2
  ).por(bloco(27.4, 0.6, 1.9, 0.1), '#aca393', { r: 0.9 }, 0, 11.1, -0.5);
  for (const s of [-1, 1]) p.por(bloco(0.7, 0.3, 0.3, 0.05), '#ffd79a', { e: 8 }, s * 5.4, 8.4, 0.25);
  const nx = 72,
    nz = 20,
    LARG = pedra ? 190 : 300,
    fundo = pedra ? 78 : 62,
    torto = (qual ? -1 : 1) * 12,
    /** altura do topo em cada x: a pedra é um domo de paredes quase em pé; o morro, uma encosta comprida */ topo = x => {
      if (!pedra) return 34 * Math.exp(-(x * x) / 5200) + 6 * Math.sin(x * 0.06 + 1 + qual) + 3 * Math.sin(x * 0.17);
      const u = (x - torto) / 56,
        w = (x - torto * 4.4) / 40;
      return (
        Math.max(74 * Math.max(0, 1 - Math.abs(u) ** 3.2) ** 0.55, 46 * Math.max(0, 1 - Math.abs(w) ** 3) ** 0.6) +
        5 * Math.exp(-(x * x) / 7000) +
        2.4 * Math.sin(x * 0.11 + qual) -
        Math.max(0, Math.abs(x) - 52) * 1.3 // dos lados a pedra desce até o vale
      );
    },
    h = (x, v) => {
      const a = Math.abs(x),
        b = a < 13.5 ? 10.8 : Math.max(pedra ? -44 : -2, 10.8 - (a - 13.5) * 0.9),
        sobe = pedra ? 1 - (1 - v) ** 3.4 : 1 - (1 - v) ** 2.2;
      return (
        b +
        (Math.max(b + 2, topo(x)) - b) * sobe +
        (Math.sin(x * 0.9 + v * 9) * 0.5 + Math.sin(x * 0.37 - v * 14) * 0.9) * v * (pedra ? 0.45 : 1)
      );
    },
    P = (i, j) => {
      const x = (i / nx - 0.5) * LARG,
        v = j / nz;
      return [x, h(x, v), -1 - v * fundo];
    };
  const N = (i, j) => {
    const a = P(Math.max(0, i - 1), j),
      b = P(Math.min(nx, i + 1), j),
      c = P(i, Math.max(0, j - 1)),
      d = P(i, Math.min(nz, j + 1)),
      u = b.map((v, k) => v - a[k]),
      w = d.map((v, k) => v - c[k]),
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = Math.hypot(...n) || 1;
    return n.map(v => (v / l) * (n[1] < 0 ? -1 : 1));
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const n = N(i, j);
      p.quad(
        [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
        [n, N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)],
        null,
        // na pedra, o mato só pega onde há apoio, e a água da chuva deixa riscos escuros de cima a baixo
        cor(n[1] > (pedra ? 0.74 : 0.62) + R() * 0.16 ? mato : rocha).multiplyScalar(
          (pedra ? 0.93 + R() * 0.1 : 0.82 + R() * 0.3) *
            (pedra && n[1] < 0.7 && Math.sin(i * 2.9) + Math.sin(i * 1.3 + 2) > 0.9 ? 0.66 : 1)
        ),
        { r: pedra ? 0.8 : 1 }
      );
    }
  return p.fim();
};
export const item = tipo => {
  const c = ITENS[tipo].cor,
    p = new Peca().por(new T.TorusGeometry(0.86, 0.045, 10, 44), c, { e: 3.2, r: 0.3 }),
    B = '#fff6e6',
    ab = { r: 0.3, e: 0.55 };
  if (tipo === 'voo') {
    p.por(
      torno(
        [
          [0, 0.56],
          [0.09, 0.44],
          [0.17, 0.24],
          [0.19, 0],
          [0.17, -0.24],
          [0.11, -0.34],
          [0, -0.34]
        ],
        22
      ),
      B,
      ab
    )
      .por(
        torno(
          [
            [0, 0.58],
            [0.1, 0.44],
            [0.155, 0.3],
            [0, 0.3]
          ],
          22
        ),
        c,
        { r: 0.3, e: 1.1 }
      )
      .por(bola(0.085, 14), '#1c3a5e', { r: 0.1, m: 0.6 }, 0, 0.08, 0.13);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.78;
      p.por(bloco(0.05, 0.3, 0.2, 0.02), c, { r: 0.3, e: 1 }, Math.sin(a) * 0.22, -0.24, Math.cos(a) * 0.22, 0, a, 0);
    }
    p.por(
      torno(
        [
          [0, -0.76],
          [0.07, -0.52],
          [0.1, -0.36],
          [0, -0.34]
        ],
        14
      ),
      '#ffd23a',
      { e: 4 }
    );
  }
  if (tipo === 'fantasma') {
    p.por(
      torno(
        [
          [0, 0.52],
          [0.2, 0.47],
          [0.33, 0.32],
          [0.38, 0.1],
          [0.38, -0.3],
          [0.34, -0.38],
          [0, -0.34]
        ],
        26
      ),
      '#f3ecff',
      { r: 0.4, e: 0.7 }
    );
    for (let i = 0; i < 6; i++)
      p.por(bola(0.125, 10), '#f3ecff', { r: 0.4, e: 0.7 }, Math.sin(i * 1.047) * 0.26, -0.36, Math.cos(i * 1.047) * 0.26);
    for (const f of [1, -1])
      for (const s of [-1, 1]) p.por(bola(0.07, 12), '#2a1550', { r: 0.2 }, s * 0.13, 0.16, f * 0.32, 0, 0, 0, [1, 1.5, 0.5]);
  }
  if (tipo === 'ima') {
    p.por(new T.TorusGeometry(0.3, 0.115, 14, 28, Math.PI), c, { r: 0.25, e: 0.9 }, 0, 0.1, 0);
    for (const s of [-1, 1])
      p.por(cil(0.115, 0.115, 0.28, 18), c, { r: 0.25, e: 0.9 }, s * 0.3, -0.03, 0).por(
        cil(0.118, 0.118, 0.18, 18),
        '#f4f6fa',
        { r: 0.2, m: 0.5, e: 0.5 },
        s * 0.3,
        -0.26,
        0
      );
  }
  if (tipo === 'escudo') {
    const f = k =>
      [
        [0, 0.54],
        [0.2, 0.44],
        [0.42, 0.4],
        [0.41, 0.05],
        [0.3, -0.26],
        [0, -0.54],
        [-0.3, -0.26],
        [-0.41, 0.05],
        [-0.42, 0.4],
        [-0.2, 0.44]
      ]
        .reverse()
        .map(q => [q[0] * k, q[1] * k]);
    p.por(placaDe(f(1), 0.12), B, ab)
      .por(placaDe(f(0.8), 0.16), c, { r: 0.2, m: 0.2, e: 1 })
      .por(bloco(0.1, 0.26, 0.26, 0.02), B, ab, -0.13, -0.03, 0, 0, 0, 0.7)
      .por(bloco(0.1, 0.46, 0.26, 0.02), B, ab, 0.07, 0.05, 0, 0, 0, -0.6);
  }
  if (tipo === 'dobro') {
    p.por(cil(0.62, 0.62, 0.12, 36), c, { r: 0.22, m: 0.8, e: 0.6 }, 0, 0, 0, Math.PI / 2);
    const P = '#5a2c04',
      k = { r: 0.5 };
    for (const f of [1, -1]) {
      for (const s of [-1, 1]) p.por(bloco(0.085, 0.36, 0.05, 0.015), P, k, f * -0.27, -0.03, f * 0.075, 0, 0, s * 0.75);
      for (const [x, y, w, h] of [
        [0.17, 0.24, 0.36, 0.085],
        [0.31, 0.12, 0.085, 0.3],
        [0.17, 0, 0.36, 0.085],
        [0.03, -0.12, 0.085, 0.3],
        [0.17, -0.24, 0.36, 0.085]
      ])
        p.por(bloco(w, h, 0.05, 0.015), P, k, f * x, y, f * 0.075);
    }
  }
  return p.fim();
};
export const estrela = () =>
  new Peca()
    .por(
      placaDe(
        Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5,
            r = i % 2 ? 0.19 : 0.42;
          return [-Math.sin(a) * r, Math.cos(a) * r];
        }),
        0.1
      ),
      '#ffd84a',
      { r: 0.2, m: 0.5, e: 1.5 }
    )
    .fim();
/** Asas de luz do voo: penas translúcidas de um lado só (s = -1 esquerda, 1 direita), com a raiz na origem. */
export const asa = s => {
  const p = new Peca();
  for (let i = 0; i < 6; i++) {
    const L = 1.75 - i * 0.2;
    p.por(
      bloco(L, 0.035, 0.17, 0.016),
      '#ffffff',
      { e: 2.6 - i * 0.2, t: 1, r: 0.3 },
      s * (L / 2 + 0.06),
      0.16 - i * 0.045,
      -0.42 + i * 0.19,
      0,
      s * -(0.16 + i * 0.11),
      s * (0.3 - i * 0.05)
    );
  }
  return p.fim();
};
export const turbo = () => {
  const p = new Peca().por(bloco(2.9, 0.05, 5.4, 0.02), '#14161a', { r: 0.35, m: 0.6 }, 0, 0.03, 0);
  for (const s of [-1, 1]) p.por(bloco(0.09, 0.08, 5.4, 0.02), '#ffffff', { e: 3, t: 1 }, s * 1.42, 0.05, 0);
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const z = 1.9 - i * 1.25,
        q = [
          [s * 1.15, 0.065, z + 0.55],
          [s * 1.15, 0.065, z],
          [0, 0.065, z - 0.75],
          [0, 0.065, z - 0.2]
        ];
      p.quad(s > 0 ? q : q.reverse(), [[0, 1, 0]], null, '#ffffff', { e: 3.4, t: 1 });
    }
  return p.fim();
};
export const guardrail = L => {
  const p = new Peca(),
    pf = [
      [0, 0.42],
      [0.06, 0.47],
      [0.06, 0.53],
      [0, 0.58],
      [0, 0.62],
      [0.06, 0.67],
      [0.06, 0.73],
      [0, 0.78]
    ];
  for (let i = 0; i + 1 < pf.length; i++) {
    const [a, b] = [pf[i], pf[i + 1]],
      n = [b[1] - a[1], -(b[0] - a[0]), 0],
      q = [
        [a[0], a[1], L],
        [a[0], a[1], 0],
        [b[0], b[1], 0],
        [b[0], b[1], L]
      ];
    p.quad(q, [n], null, '#a9adb3', { r: 0.38, m: 0.9 }).quad(q.slice().reverse(), [n.map(v => -v)], null, '#a9adb3', { r: 0.38, m: 0.9 });
  }
  return p
    .por(bloco(0.1, 0.8, 0.14, 0.02), '#7d8187', { r: 0.5, m: 0.8 }, -0.09, 0.38, 0)
    .por(bloco(0.02, 0.09, 0.09, 0.01), '#ff9a2e', { e: 2.2 }, 0.07, 0.6, 0)
    .fim();
};
export const baliza = () =>
  new Peca()
    .por(bloco(0.13, 0.95, 0.1, 0.03), '#efece2', { r: 0.6 }, 0, 0.42, 0)
    .por(bloco(0.135, 0.16, 0.105, 0.02), '#16161a', {}, 0, 0.7, 0)
    .por(bloco(0.09, 0.11, 0.12, 0.02), '#ffb54a', { e: 3 }, 0, 0.7, 0)
    .fim();
export const portico = () => {
  const p = new Peca(),
    A = { r: 0.4, m: 0.85 };
  for (const x of [-7.8, 7.8]) {
    p.por(cil(0.17, 0.15, 8.4, 14), '#9ba0a6', A, x, 4.2, 0).por(bloco(0.8, 0.7, 0.8, 0.06), '#8a857c', { r: 1 }, x, 0.25, 0);
  }
  for (const y of [6.3, 7.9]) for (const z of [-0.3, 0.3]) p.por(cil(0.06, 0.06, 15.6, 8), '#9ba0a6', A, 0, y, z, 0, 0, Math.PI / 2);
  for (let i = 0; i < 16; i++) p.por(cil(0.035, 0.035, 1.95, 6), '#9ba0a6', A, -7.3 + i * 0.975, 7.1, 0.3, 0, 0, i % 2 ? 0.52 : -0.52);
  for (const x of [-3.5, 3.5]) p.por(bloco(0.5, 0.1, 0.2, 0.03), '#fff1cf', { e: 4 }, x, 5.75, 0.85);
  return p.fim();
};
