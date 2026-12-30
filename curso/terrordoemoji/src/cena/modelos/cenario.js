/*
 * CENARIO — vegetação, construções e personagens da beira da estrada.
 * Garante: mesma semente => mesma forma; peças que dançam usam `mat.w` = .32.
 * Nunca: é obstáculo: nada daqui colide.
 */
import { PRETO } from './carros.js';
import { Peca, bloco, bola, cil, copa, lataria, torno, tronco } from './pecas.js';
import { sorteio } from '../../nucleo/sorteio.js';
const T = /** @type {any} */ (globalThis).THREE;

export const palmeira = () => {
  const t = new Peca(),
    f = new Peca();
  tronco(
    t,
    [
      [0, -0.5, 0],
      [0.15, 2.5, 0],
      [0.5, 5.2, 0.1],
      [1.05, 7.8, 0.1]
    ],
    0.27,
    0.15,
    (_, y) => (Math.sin(y * 14) > 0.3 ? '#6b5442' : '#7f6751'),
    10
  );
  const O = [1.05, 7.9, 0.1];
  for (let i = 0; i < 22; i++) {
    const a = i * 2.399,
      inc = 1.05 - (i / 22) * 1.45,
      L = 3.5 + (i % 3) * 0.35,
      S = 7,
      cs = Math.cos(a),
      sn = Math.sin(a);
    let r = 0.05,
      y = 0,
      ang = inc;
    const eixo = [[r, y, ang]];
    for (let k = 0; k < S; k++) {
      ang -= 0.13 + k * 0.035;
      r += (Math.cos(ang) * L) / S;
      y += (Math.sin(ang) * L) / S;
      eixo.push([r, y, ang]);
    }
    for (let k = 0; k < S; k++)
      for (const l of [-1, 1]) {
        const q = ([r, y, g], b) => [O[0] + cs * r - sn * l * b, O[1] + y - Math.abs(b) * 0.32, O[2] + sn * r + cs * l * b],
          n = ([, , g]) => [-Math.sin(g) * cs * 0.6 - sn * l * 0.25, 0.8, -Math.sin(g) * sn * 0.6 + cs * l * 0.25],
          A = eixo[k],
          B = eixo[k + 1],
          u0 = k / S,
          u1 = (k + 1) / S,
          w = 0.62,
          p = [q(A, 0), q(B, 0), q(B, w), q(A, w)],
          uv = [
            [u0, 0.5],
            [u1, 0.5],
            [u1, l > 0 ? 1 : 0],
            [u0, l > 0 ? 1 : 0]
          ];
        f.quad(p, [n(A), n(B), n(B), n(A)], uv, i > 18 ? '#a08a4a' : i % 3 ? '#6f9244' : '#86a450');
      }
  }
  for (let i = 0; i < 5; i++)
    t.por(bola(0.14, 8), '#5a4a2a', {}, O[0] + Math.cos(i * 1.3) * 0.2, O[1] - 0.22, O[2] + Math.sin(i * 1.3) * 0.2);
  return { tronco: t.fim(), folha: f.fim() };
};
export const arvore = (sem = 1) => {
  const R = sorteio(sem),
    t = new Peca(),
    f = new Peca(),
    gal = [],
    h = 2.6 + R();
  tronco(
    t,
    [
      [0, -0.4, 0],
      [0.1, h * 0.5, 0.05],
      [0, h, 0],
      [0.15, h + 1.6, 0]
    ],
    0.26,
    0.1,
    '#4b3a2e'
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + R(),
      l = 1.1 + R() * 0.7,
      y = h + 0.3 + R() * 1.1;
    tronco(
      t,
      [
        [0, y - 0.7, 0],
        [Math.cos(a) * l * 0.5, y, Math.sin(a) * l * 0.5],
        [Math.cos(a) * l, y + 0.5, Math.sin(a) * l]
      ],
      0.09,
      0.04,
      '#4b3a2e',
      6
    );
    gal.push([Math.cos(a) * l, y + 0.7, Math.sin(a) * l, 1.15 + R() * 0.3]);
  }
  gal.push([0, h + 2.3, 0, 1.4], [0.2, h + 1.2, 0.1, 1.3]);
  copa(f, gal, r => ['#6f8a3c', '#5d7a35', '#80953f'][(r() * 3) | 0], 5, R);
  return { tronco: t.fim(), folha: f.fim() };
};
/** Araucária: copa em taça, típica da serra. */
export const araucaria = () => {
  const R = sorteio(8),
    t = new Peca(),
    f = new Peca();
  tronco(
    t,
    [
      [0, -0.5, 0],
      [0, 4, 0],
      [0.05, 9.2, 0]
    ],
    0.3,
    0.12,
    '#54443a',
    8
  );
  for (let k = 0; k < 4; k++) {
    const n = 9 - k,
      y = 8.9 - k * 0.85,
      L = 3.1 - k * 0.35 + (k === 0 ? -0.5 : 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k * 0.5,
        l = L * (0.85 + R() * 0.3);
      tronco(
        t,
        [
          [0, y - 0.3, 0],
          [Math.cos(a) * l * 0.6, y - 0.1, Math.sin(a) * l * 0.6],
          [Math.cos(a) * l, y + 0.55, Math.sin(a) * l]
        ],
        0.05,
        0.025,
        '#54443a',
        4
      );
      copa(
        f,
        [
          [Math.cos(a) * l, y + 0.7, Math.sin(a) * l, 0.72],
          [Math.cos(a) * l * 0.62, y + 0.2, Math.sin(a) * l * 0.62, 0.5]
        ],
        r => (r() < 0.5 ? '#3f5f3a' : '#4d6b3d'),
        3,
        R
      );
    }
  }
  return { tronco: t.fim(), folha: f.fim() };
};
export const moita = () => {
  const f = new Peca(),
    R = sorteio(3);
  copa(
    f,
    [
      [0, 0.45, 0, 0.75],
      [0.7, 0.35, 0.2, 0.55],
      [-0.6, 0.35, -0.2, 0.6]
    ],
    r => (r() < 0.5 ? '#7a8b45' : '#64793a'),
    4,
    R
  );
  return f.fim();
};
export const capim = () => {
  const f = new Peca();
  for (let i = 0; i < 4; i++) {
    const a = i * 0.785,
      l = 0.55 + (i % 2) * 0.2,
      h = 0.55 + (i % 3) * 0.14,
      c = Math.cos(a) * l,
      s = Math.sin(a) * l;
    f.quad(
      [
        [-c, -0.05, -s],
        [c, -0.05, s],
        [c, h, s],
        [-c, h, -s]
      ],
      [[0, 1, 0]],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      ],
      i % 2 ? '#c2b06a' : '#93a052'
    );
  }
  return f.fim();
};
export const cacto = () => {
  const p = new Peca(),
    g = (x, y, z, r, h, rx = 0, rz = 0) => {
      const pts = [[0, h + r]];
      for (let i = 1; i <= 5; i++) pts.unshift([r * Math.sin((i / 5) * 1.571), h + r * Math.cos((i / 5) * 1.571)]);
      pts.unshift([r, 0]);
      const l = torno(pts, 28),
        P = l.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const a = Math.atan2(P.getZ(i), P.getX(i)),
          k = 1 + 0.09 * Math.cos(a * 14);
        P.setX(i, P.getX(i) * k);
        P.setZ(i, P.getZ(i) * k);
      }
      l.computeVertexNormals();
      p.por(l, '#4e6b3c', { r: 0.8 }, x, y, z, rx, 0, rz);
    };
  g(0, -0.2, 0, 0.34, 4.1);
  g(0.3, 1.7, 0, 0.2, 0.7, 0, -1.4);
  g(1, 1.85, 0, 0.22, 1.5);
  g(-0.3, 1.2, 0, 0.19, 0.6, 0, 1.4);
  g(-0.9, 1.32, 0, 0.2, 1.1);
  return p.fim();
};
export const pedra = (c, sem = 1) => {
  const g = new T.IcosahedronGeometry(1, 3),
    P = g.attributes.position,
    h = (x, y, z) =>
      Math.sin(x * 2.1 + sem) * Math.cos(z * 1.9 + sem * 2) * 0.3 + Math.sin(y * 4.3 + x * 3 + sem) * 0.12 + Math.sin(z * 7 + x * 5) * 0.05;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      k = 1 + h(x, y, z);
    P.setXYZ(i, x * k * 1.25, y * k * 0.8, z * k);
  }
  const N = new Map();
  g.computeVertexNormals();
  const n = g.attributes.normal,
    K = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < P.count; i++) {
    const k = K(i),
      a = N.get(k) || [0, 0, 0];
    a[0] += n.getX(i);
    a[1] += n.getY(i);
    a[2] += n.getZ(i);
    N.set(k, a);
  }
  for (let i = 0; i < P.count; i++) {
    const a = N.get(K(i)),
      l = Math.hypot(...a) || 1;
    n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l);
  }
  return new Peca().por(g, c, { r: 0.95 }).fim();
};
export const chapada = (sem = 1) => {
  const pts = [
      [19, -3],
      [17, 1],
      [14.5, 5],
      [13.6, 5.6],
      [13.2, 9],
      [12.4, 9.7],
      [12.1, 15],
      [11.3, 16.2],
      [10.8, 20.5],
      [9.8, 21.6],
      [6, 22],
      [0, 22.2]
    ],
    g = torno(pts, 56),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      y = P.getY(i),
      a = Math.atan2(z, x),
      k =
        1 +
        0.13 * Math.sin(a * 3 + sem) +
        0.07 * Math.sin(a * 7 + sem * 3) +
        0.035 * Math.sin(a * 17 + y * 0.5) +
        (y > 6 ? 0.02 * Math.sin(a * 31) : 0);
    P.setX(i, x * k);
    P.setZ(i, z * k * (0.8 + (sem % 3) * 0.15));
  }
  g.computeVertexNormals();
  return new Peca()
    .por(g, (_, y) => ['#a5583a', '#bd6b43', '#95492f', '#c97d52'][Math.abs(Math.floor(y * 0.9 + Math.sin(y * 3) * 0.8)) % 4], { r: 0.95 })
    .fim();
};
// ---------- construções e beira de estrada ----------
export const casa = () => {
  const p = new Peca(),
    W = '#e6d8c3';
  p.por(bloco(7, 3.2, 6, 0.05), W, { r: 0.9 }, 0, 1.5, 0);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      p.por(bloco(7.9, 0.12, 0.68, 0.05), i % 2 ? '#a4482c' : '#94402a', { r: 0.85 }, 0, 3.15 + i * 0.28, s * (3.3 - i * 0.52), s * 0.5);
  for (const s of [-1, 1])
    p.por(new T.CylinderGeometry(0.01, 3, 1.75, 3, 1), W, { r: 0.9 }, s * 3.42, 3.95, 0, 0, (s * Math.PI) / 2, 0, [1, 1, 0.04]);
  for (const [x, z, ry] of [
    [-3.52, 1.4, 0],
    [-3.52, -1.4, 0],
    [1.8, 3.02, 1.571],
    [-1.9, 3.02, 1.571]
  ])
    p.por(bloco(0.08, 1.15, 1.2, 0.02), '#3b5a62', { r: 0.6 }, x, 1.75, z, 0, ry).por(
      bloco(0.1, 0.95, 1, 0.02),
      '#ffcf7a',
      { r: 0.2, e: 1.1 },
      x * 1.003,
      1.75,
      z * 1.003,
      0,
      ry
    );
  p.por(bloco(1, 2.1, 0.1, 0.03), '#5b3a26', {}, 0, 1.05, 3.02).por(bloco(7.4, 0.1, 2.4, 0.03), '#8c7a63', {}, 0, 0.06, 4);
  for (const x of [-3.3, 0, 3.3]) p.por(cil(0.08, 0.08, 2.6, 8), '#7a5638', {}, x, 1.3, 5);
  p.por(bloco(7.6, 0.12, 2.6, 0.04), '#94402a', {}, 0, 2.75, 4.2, 0.16);
  return p.fim();
};
export const quiosque = () => {
  const p = new Peca()
    .por(cil(1.5, 1.5, 1.05, 22), '#9a6b41', { r: 0.9 }, 0, 0.5, 0)
    .por(cil(1.7, 1.7, 0.09, 22), '#c9a36b', { r: 0.5 }, 0, 1.06, 0)
    .por(bola(0.1, 10), '#ffd58a', { e: 7 }, 0, 2.25, 0);
  for (let i = 0; i < 6; i++) p.por(cil(0.06, 0.06, 2.6, 8), '#6b4a2e', {}, Math.cos(i * 1.047) * 1.7, 1.3, Math.sin(i * 1.047) * 1.7);
  for (let k = 0; k < 4; k++)
    p.por(new T.ConeGeometry(2.7 - k * 0.6, 0.95, 26, 1, true), k % 2 ? '#a5884f' : '#8f7341', { r: 1 }, 0, 2.75 + k * 0.36, 0);
  return p.fim();
};
export const guardaSol = c => {
  const p = new Peca().por(cil(0.035, 0.035, 2.2, 8), '#e8e2d4', {}, 0, 1.1, 0),
    g = new T.SphereGeometry(1.45, 24, 6, 0, 6.2832, 0, 1.05);
  p.por(g, (x, _, z) => (Math.floor((Math.atan2(z, x) + 3.1416) / 0.5236) % 2 ? '#f4eee0' : c), { r: 0.8, e: 0.06 }, 0, 1.25, 0);
  for (const s of [-1, 1])
    p.por(bloco(0.55, 0.06, 1.5, 0.02), c, { r: 0.8 }, s * 1.15, 0.32, 0.3).por(
      bloco(0.55, 0.06, 0.7, 0.02),
      c,
      { r: 0.8 },
      s * 1.15,
      0.55,
      -0.65,
      0.9
    );
  return p.fim();
};
export const barco = () => {
  const p = new Peca();
  lataria(
    p,
    [
      [-3, 0.05, 0.3, 0.1, 0.6, 0.1, 0.9, 0.9],
      [-1.8, 0.4, 0.05, 0.8, 0.5, 0.85, 0.9, 0.9],
      [0, 0.6, 0, 1.05, 0.5, 1.05, 0.85, 0.85],
      [2, 0.5, 0.05, 0.9, 0.5, 0.92, 0.88, 0.88],
      [2.5, 0.45, 0.15, 0.8, 0.55, 0.85, 0.9, 0.9]
    ],
    () => ['#efe9dc', { r: 0.4 }],
    18
  );
  p.por(cil(0.06, 0.04, 7, 8), '#6b4a2e', {}, 0, 4, -0.3);
  for (const [z0, z1, h] of [
    [-0.1, 2.4, 6.2],
    [-0.5, -2.6, 5]
  ])
    for (const s of [-1, 1]) {
      const q = [
        [0, 1.5, z0],
        [0, 1.5, z1],
        [s * 0.25, h * 0.55, (z0 + z1) / 2 + (z0 - z1) * 0.05],
        [0, h + 0.8, z0]
      ];
      p.quad(s > 0 ? q : q.reverse(), [[s, 0.1, 0.1]], null, '#f7e9d2', { r: 0.9, e: 0.08 });
    }
  return p.fim();
};
/** Prédio unitário (1×1×1): o material desenha janelas e vitrines; aqui ficam cornija, marquise e coisas do telhado. */
export const predio = v => {
  const p = new Peca(),
    B = new T.BoxGeometry(1, 1, 1),
    t = '#8a7f7a';
  p.por(B, t, { r: 0.85 }, 0, 0.5, 0);
  if (v === 1) p.por(B, t, { r: 0.85 }, 0.1, 1.09, 0.05, 0, 0, 0, [0.62, 0.18, 0.6]);
  if (v === 2)
    p.por(B, t, { r: 0.85 }, 0, 1.13, 0, 0, 0, 0, [0.8, 0.26, 0.8]).por(B, t, { r: 0.85 }, 0, 1.33, 0, 0, 0, 0, [0.5, 0.16, 0.5]);
  for (const [w, d] of [[1.03, 1.03]]) p.por(B, '#6b625e', { r: 0.9, t: 0.5 }, 0, 1.005, 0, 0, 0, 0, [w, 0.022, d]);
  p.por(cil(0.09, 0.09, 0.09, 14), '#5b7a94', { r: 0.5, t: 0.5 }, -0.26, 1.055, 0.2)
    .por(cil(0.006, 0.004, 0.24, 5), '#333', { t: 0.5 }, 0.32, 1.12, -0.3)
    .por(bola(0.012, 6), '#ff2a1a', { e: 9, t: 0.5 }, 0.32, 1.245, -0.3);
  return p.fim();
};
export const pessoa = (camisa, calca, braco = 0) => {
  const p = new Peca(),
    pele = ['#8a5a3c', '#c58e68', '#5e3c28'][(camisa.length + calca.charCodeAt(1)) % 3];
  p.por(bola(0.115, 12), pele, { r: 0.8 }, 0, 1.62, 0)
    .por(bola(0.122, 10), '#201812', { r: 0.9 }, 0, 1.655, 0.02, 0, 0, 0, [1, 0.85, 1])
    .por(bloco(0.4, 0.58, 0.22, 0.1), camisa, { r: 0.9 }, 0, 1.2, 0);
  for (const s of [-1, 1])
    p.por(cil(0.075, 0.06, 0.84, 8), calca, { r: 0.9 }, s * 0.1, 0.44, 0, s * 0.16)
      .por(
        cil(0.05, 0.04, 0.56, 7),
        pele,
        { r: 0.8 },
        s * 0.25,
        braco && s > 0 ? 1.68 : 1.18,
        0,
        braco && s > 0 ? 0.1 : s * -0.25,
        0,
        s * (braco && s > 0 ? -0.25 : 0.1)
      )
      .por(bloco(0.1, 0.07, 0.24, 0.03), '#1a1a1c', {}, s * 0.1, 0.03, -0.03);
  return p.fim();
};
// ---------- marcos da paisagem ----------
export const farol = () => {
  const p = new Peca()
    .por(
      torno(
        [
          [2.2, 0],
          [1.9, 5],
          [1.55, 12],
          [1.4, 15]
        ],
        28
      ),
      (_, y) => (Math.floor(y / 3) % 2 ? '#f2ece0' : '#b8322a'),
      { r: 0.6 }
    )
    .por(cil(2, 2, 0.3, 24), '#2a2b2e', { r: 0.5 }, 0, 15.1, 0)
    .por(cil(1, 1, 1.9, 18), '#ffe9b8', { r: 0.1, e: 6 }, 0, 16.2, 0)
    .por(new T.ConeGeometry(1.45, 1.4, 20), '#b8322a', { r: 0.5 }, 0, 17.9, 0)
    .por(
      torno(
        [
          [7, -3],
          [6, 0.3],
          [2.5, 0.8],
          [0, 0.9]
        ],
        20
      ),
      '#5a4d48',
      { r: 1 }
    );
  for (let i = 0; i < 8; i++) p.por(cil(0.04, 0.04, 1.9, 6), '#2a2b2e', {}, Math.cos(i * 0.785) * 1.05, 16.2, Math.sin(i * 0.785) * 1.05);
  return p.fim();
};
export const rodaGigante = () => {
  const p = new Peca(),
    A = { r: 0.4, m: 0.6 };
  for (const z of [-1, 1]) {
    p.por(new T.TorusGeometry(11, 0.13, 8, 56), '#e8e4da', A, 0, 14, z).por(new T.TorusGeometry(7, 0.08, 6, 40), '#e8e4da', A, 0, 14, z);
    for (let i = 0; i < 16; i++) p.por(cil(0.05, 0.05, 22, 5), '#cfcabf', A, 0, 14, z, 0, 0, i * 0.19635);
    for (const s of [-1, 1]) p.por(cil(0.3, 0.2, 15.6, 8), '#d8d2c6', A, s * 3.2, 7, z * 1.5, 0, 0, s * 0.43);
    for (let i = 0; i < 32; i++)
      p.por(
        bola(0.17, 6),
        ['#ffcf5a', '#ff5a7a', '#5ad8ff'][i % 3],
        { e: 6 },
        Math.cos(i * 0.19635) * 11,
        14 + Math.sin(i * 0.19635) * 11,
        z * 1.12
      );
  }
  for (let i = 0; i < 16; i++) {
    const x = Math.cos(i * 0.3927) * 11,
      y = 14 + Math.sin(i * 0.3927) * 11;
    p.por(bloco(1.5, 1.1, 1.5, 0.3), ['#d9472b', '#2f7f8e', '#f2b23a', '#7a4a8a'][i % 4], { r: 0.4, e: 0.12 }, x, y - 1.2, 0).por(
      new T.ConeGeometry(1.1, 0.6, 10),
      '#f3ead6',
      { r: 0.6, e: 0.1 },
      x,
      y - 0.3,
      0
    );
  }
  return p
    .por(cil(0.7, 0.7, 3.4, 18), '#d9472b', { r: 0.4, e: 0.3 }, 0, 14, 0, Math.PI / 2)
    .por(bloco(17, 1, 9, 0.1), '#6b4a30', { r: 0.9 }, 0, 0.1, 0)
    .fim();
};
export const igreja = () => {
  const p = new Peca(),
    W = '#efe6d6',
    A = '#2f5f8a';
  p.por(bloco(7, 6, 11, 0.05), W, { r: 0.95 }, 0, 3, 0);
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      p.por(
        bloco(0.62, 0.13, 11.4, 0.05),
        i % 2 ? '#a4482c' : '#94402a',
        { r: 0.85 },
        s * (3.45 - i * 0.47),
        6.05 + i * 0.27,
        0,
        0,
        0,
        s * -0.52
      );
  for (const s of [-1, 1]) {
    p.por(bloco(2.5, 10, 2.5, 0.05), W, { r: 0.95 }, s * 3.2, 5, 5.2)
      .por(new T.ConeGeometry(1.8, 2.8, 4), '#94402a', { r: 0.85 }, s * 3.2, 11.4, 5.2, 0, 0.785)
      .por(bloco(0.1, 1, 0.1, 0.02), '#d8b25a', { m: 0.8 }, s * 3.2, 13.2, 5.2)
      .por(bloco(0.5, 0.1, 0.1, 0.02), '#d8b25a', { m: 0.8 }, s * 3.2, 13.35, 5.2)
      .por(bloco(0.95, 1.5, 0.1, 0.3), '#ffcf7a', { e: 1.3 }, s * 3.2, 8.4, 6.48)
      .por(bloco(0.7, 1.2, 0.1, 0.1), '#ffcf7a', { e: 1.1 }, s * 1.1, 5, 5.52);
    for (let i = 0; i < 3; i++) p.por(bloco(0.1, 1.7, 0.9, 0.2), '#ffcf7a', { e: 1.1 }, s * 3.52, 3.2, 2.5 - i * 3);
  }
  return p
    .por(bloco(1.9, 3, 0.14, 0.2), A, { r: 0.6 }, 0, 1.5, 5.53)
    .por(new T.CylinderGeometry(0.01, 4.2, 2.4, 3), W, { r: 0.95 }, 0, 6.9, 5.35, 0, Math.PI, 0, [1, 1, 0.05])
    .por(new T.TorusGeometry(0.6, 0.1, 8, 20), A, {}, 0, 6.6, 5.52)
    .fim();
};
export const vaca = () => {
  const p = new Peca(),
    c = (x, y, z) => (Math.sin(x * 5 + z * 4) + Math.sin(y * 6 - z * 3) > 0.5 ? '#2a201c' : '#ede4d6');
  p.por(new T.SphereGeometry(0.5, 26, 18), c, { r: 1 }, 0, 1.1, 0, 0, 0, 0, [0.78, 0.78, 1.6])
    .por(bola(0.24, 14), '#ede4d6', { r: 1 }, 0, 1.35, -1.05, 0.5, 0, 0, [0.8, 0.85, 1.35])
    .por(bola(0.13, 10), '#c98f82', { r: 1 }, 0, 1.2, -1.33);
  for (const s of [-1, 1]) for (const z of [-0.5, 0.55]) p.por(cil(0.075, 0.09, 0.85, 8), '#d8cebe', { r: 1 }, s * 0.24, 0.4, z);
  for (const s of [-1, 1]) p.por(bola(0.09, 8), '#2a201c', {}, s * 0.24, 1.52, -0.9, 0, 0, 0, [1.4, 0.6, 0.5]);
  return p.fim();
};
export const cerca = L => {
  const p = new Peca();
  p.por(bloco(0.14, 1.25, 0.14, 0.03), '#6e5038', { r: 1 }, 0, 0.55, 0);
  for (const y of [0.45, 0.8, 1.1]) p.por(bloco(0.05, 0.1, L, 0.02), '#7e5e42', { r: 1 }, 0.08, y, L / 2);
  return p.fim();
};
export const cataventoTorre = () =>
  new Peca()
    .por(cil(1.2, 0.65, 42, 20), '#e6e6e4', { r: 0.45 }, 0, 21, 0)
    .por(bloco(2, 2, 5, 0.8), '#e6e6e4', { r: 0.4 }, 0, 42.4, -0.4)
    .por(bola(0.2, 8), '#ff2a1a', { e: 9 }, 0, 43.7, 1)
    .fim();
export const cataventoPas = () => {
  const p = new Peca().por(bola(1, 14), '#e6e6e4', { r: 0.4 }, 0, 0, 0, 0, 0, 0, [1, 1, 1.3]);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.0944;
    p.por(new T.ConeGeometry(0.85, 19, 8), '#eeeeec', { r: 0.4 }, -Math.sin(a) * 9.8, Math.cos(a) * 9.8, 0, 0, 0, a, [1, 1, 0.2]);
  }
  return p.fim();
};
export const posto = () => {
  const p = new Peca(),
    V = '#c8321f';
  p.por(bloco(15, 0.9, 9, 0.1), '#f1ede2', { r: 0.4 }, 0, 5.6, 0)
    .por(bloco(15.1, 0.4, 9.1, 0.05), V, { r: 0.35, e: 0.5 }, 0, 5.6, 0)
    .por(bloco(14, 0.06, 8.2, 0.02), '#fff6e0', { e: 2.4 }, 0, 5.12, 0)
    .por(bloco(15, 0.2, 9, 0.05), '#8e8a82', { r: 0.9 }, 0, 0.1, 0);
  for (const x of [-5, 5]) for (const z of [-2.4, 2.4]) p.por(bloco(0.5, 5.1, 0.5, 0.06), '#e6e1d5', { r: 0.4 }, x, 2.6, z);
  for (const x of [-5, 0, 5])
    for (const z of [-0.6, 0.6])
      p.por(bloco(0.85, 1.8, 0.6, 0.12), V, { r: 0.3, e: 0.1 }, x, 1.15, z * 1.4).por(
        bloco(0.6, 0.42, 0.03, 0.02),
        '#bfe6ff',
        { e: 1.5 },
        x,
        1.65,
        z * 1.4 + 0.32
      );
  p.por(bloco(12, 3.6, 5, 0.06), '#e6e1d5', { r: 0.8 }, 0, 1.8, -9)
    .por(bloco(10.4, 2.1, 0.1, 0.02), '#ffe2a6', { r: 0.1, e: 1.8 }, 0, 1.55, -6.48)
    .por(bloco(12.1, 0.7, 5.1, 0.05), V, { e: 0.4 }, 0, 3.5, -9);
  for (let i = 0; i < 6; i++) p.por(bloco(0.08, 2.1, 0.14, 0.01), '#3a3a3c', {}, -5 + i * 2, 1.55, -6.46);
  return p.fim();
};
export const passarela = () => {
  const p = new Peca(),
    A = { r: 0.5, m: 0.5 };
  p.por(bloco(26, 0.3, 2.6, 0.05), '#8f8b84', { r: 0.8 }, 0, 6.6, 0);
  for (const z of [-1.25, 1.25]) {
    p.por(bloco(26, 0.1, 0.08, 0.02), '#5a5e64', A, 0, 7.85, z);
    for (let i = 0; i < 44; i++) p.por(bloco(0.045, 1.15, 0.045, 0.01), '#5a5e64', A, -12.9 + i * 0.6, 7.3, z);
  }
  for (const x of [-9.4, 9.4]) p.por(cil(0.45, 0.4, 6.5, 16), '#9a958c', { r: 0.9 }, x, 3.25, 0);
  for (let i = 0; i < 9; i++) p.por(bola(0.09, 6), '#ffd79a', { e: 7 }, -11 + i * 2.75, 6.38, 0);
  return p.fim();
};
export const trem = () => {
  const p = new Peca();
  lataria(
    p,
    [
      [-9.6, 1.1, 0.8, 1.25, 1.8, 1.05, 3.4, 3.6],
      [-9.4, 1.35, 0.7, 1.45, 1.8, 1.25, 3.6, 3.85],
      [9.4, 1.35, 0.7, 1.45, 1.8, 1.25, 3.6, 3.85],
      [9.6, 1.1, 0.8, 1.25, 1.8, 1.05, 3.4, 3.6]
    ],
    (u, z) =>
      u < 0.3
        ? PRETO
        : u > 1.12 && u < 1.72 && Math.abs(((z + 20) % 1.9) - 0.95) < 0.72
          ? ['#ffe0a0', { r: 0.1, e: 2.2 }]
          : u > 0.72 && u < 0.95
            ? ['#e2a12e', { r: 0.35, e: 0.15 }]
            : ['#8d949c', { r: 0.3, m: 0.8 }],
    80
  );
  for (const z of [-7, -5.4, 5.4, 7])
    for (const s of [-1, 1]) p.por(cil(0.45, 0.45, 0.2, 14), '#141416', {}, s * 0.85, 0.45, z, 0, 0, Math.PI / 2);
  return p.fim();
};
export const trilho = L =>
  new Peca()
    .por(bloco(4.4, 0.3, L, 0.1), '#5a5048', { r: 1 }, 0, 0, L / 2)
    .por(bloco(0.09, 0.16, L, 0.02), '#9a8c80', { m: 0.9, r: 0.3 }, -0.85, 0.2, L / 2)
    .por(bloco(0.09, 0.16, L, 0.02), '#9a8c80', { m: 0.9, r: 0.3 }, 0.85, 0.2, L / 2)
    .fim();
export const pontoOnibus = () => {
  const p = new Peca(),
    A = { m: 0.6, r: 0.4 };
  for (const z of [-1.6, 1.6])
    p.por(bloco(0.1, 2.5, 0.1, 0.02), '#3e4247', A, 0.5, 1.25, z).por(bloco(0.1, 2.5, 0.1, 0.02), '#3e4247', A, -0.7, 1.25, z);
  return p
    .por(bloco(1.9, 0.1, 3.8, 0.04), '#2f6f7e', { r: 0.4 }, -0.1, 2.55, 0)
    .por(bloco(0.04, 1.7, 3, 0.01), '#a9d3dc', { r: 0.05, m: 0.6, e: 0.1 }, 0.5, 1.35, 0)
    .por(bloco(0.5, 0.08, 2.6, 0.02), '#8a5a3c', {}, 0.15, 0.55, 0)
    .por(bloco(0.12, 1.7, 1.1, 0.02), '#fff1d0', { e: 0.9 }, -0.7, 1.3, 1.62)
    .fim();
};
export const placaPoste = () =>
  new Peca()
    .por(cil(0.04, 0.04, 2.7, 8), '#8d9196', { m: 0.7, r: 0.4 }, 0, 1.3, 0)
    .por(bloco(0.95, 0.95, 0.03, 0.01), '#6a6e74', { m: 0.5 }, 0, 2.7, -0.03, 0, 0, 0, [0.7, 0.7, 1])
    .fim();
export const aviao = () => {
  const p = new Peca(),
    W = '#e9e6de';
  p.por(bola(1, 20), W, { r: 0.3, m: 0.3 }, 0, 0, 0, 0, 0, 0, [1.5, 1.5, 11])
    .por(bloco(22, 0.22, 3, 0.1), W, { r: 0.3, m: 0.4 }, 0, -0.4, 0.5)
    .por(bloco(0.22, 4, 2.4, 0.1), '#b8322a', { r: 0.4 }, 0, 2.3, 9.2, -0.35)
    .por(bloco(8, 0.18, 1.7, 0.08), W, { r: 0.3 }, 0, 0.6, 9.6);
  for (const s of [-1, 1]) p.por(cil(0.75, 0.6, 2.4, 14), '#b9bcc2', { m: 0.6, r: 0.3 }, s * 4.4, -1.1, -0.6, Math.PI / 2);
  return p.fim();
};
export const poste = () => {
  const p = new Peca()
      .por(cil(0.11, 0.06, 7.4, 10), '#4a4d52', { m: 0.6, r: 0.45 }, 0, 3.7, 0)
      .por(cil(0.18, 0.14, 0.5, 10), '#4a4d52', { m: 0.6 }, 0, 0.25, 0),
    c = new T.CatmullRomCurve3(
      [
        [0, 7.3, 0],
        [-0.5, 7.9, 0],
        [-1.7, 8, 0]
      ].map(q => new T.Vector3(...q))
    );
  return p
    .por(new T.TubeGeometry(c, 10, 0.045, 6), '#4a4d52', { m: 0.6, r: 0.45 })
    .por(bloco(0.75, 0.12, 0.28, 0.05), '#33363a', {}, -1.9, 7.98, 0)
    .por(bloco(0.6, 0.04, 0.22, 0.01), '#ffd79a', { e: 6 }, -1.9, 7.9, 0)
    .fim();
};
export const posteFio = passo => {
  const p = new Peca();
  tronco(
    p,
    [
      [0, -0.5, 0],
      [0, 4, 0],
      [0, 8.4, 0]
    ],
    0.17,
    0.12,
    '#54443a',
    8
  );
  p.por(bloco(2.6, 0.14, 0.14, 0.03), '#54443a', { r: 0.9 }, 0, 7.7, 0);
  for (const x of [-1.15, -0.4, 0.4, 1.15]) {
    p.por(cil(0.05, 0.04, 0.16, 8), '#cfd6cf', { r: 0.2 }, x, 7.85, 0);
    const c = new T.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(t => new T.Vector3(x, 7.95 - 4 * 1.1 * t * (1 - t), t * passo)));
    p.por(new T.TubeGeometry(c, 14, 0.016, 3), '#1a1a1c', {});
  }
  return p.fim();
};
export const balao = () => {
  const p = new Peca(),
    C = ['#d9472b', '#f2b23a', '#f3ead6', '#2f6f7e'];
  return p
    .por(
      torno(
        [
          [0.7, 0],
          [2.4, 2.6],
          [3.7, 5.2],
          [4, 7.4],
          [3.5, 9.4],
          [2.1, 10.9],
          [0, 11.5]
        ],
        32
      ),
      (x, _, z) => C[Math.floor((Math.atan2(z, x) + 3.1416) / 0.7854) % 4],
      { r: 0.7, e: 0.3 },
      0,
      2.4,
      0
    )
    .por(bloco(1.1, 0.9, 1.1, 0.12), '#6b4a2e', {}, 0, 0.4, 0)
    .por(bola(0.16, 8), '#ffb04a', { e: 9 }, 0, 1.7, 0)
    .fim();
};
export const capivara = () => {
  const p = new Peca(),
    c = '#6e4c30';
  p.por(bola(0.5, 16), c, { r: 1 }, 0, 0.62, 0, 0, 0, 0, [0.72, 0.74, 1.25])
    .por(bloco(0.34, 0.36, 0.56, 0.14), c, { r: 1 }, 0, 0.92, -0.72)
    .por(bola(0.04, 6), '#111', {}, 0.16, 1, -0.86)
    .por(bola(0.04, 6), '#111', {}, -0.16, 1, -0.86);
  for (const s of [-1, 1])
    p.por(bola(0.06, 6), c, {}, s * 0.13, 1.12, -0.55)
      .por(cil(0.07, 0.08, 0.36, 7), '#5a3d26', {}, s * 0.2, 0.16, -0.35)
      .por(cil(0.07, 0.08, 0.36, 7), '#5a3d26', {}, s * 0.2, 0.16, 0.38);
  return p.fim();
};
export const gaivota = () =>
  new Peca()
    .quad(
      [
        [0, 0, -0.1],
        [-0.7, 0.22, 0],
        [-1.3, 0.1, 0.16],
        [0, 0, 0.16]
      ],
      [[0, 1, 0]],
      null,
      '#e9e4da'
    )
    .quad(
      [
        [0, 0, 0.16],
        [1.3, 0.1, 0.16],
        [0.7, 0.22, 0],
        [0, 0, -0.1]
      ],
      [[0, 1, 0]],
      null,
      '#e9e4da'
    )
    .fim();
export const outdoor = () => {
  const p = new Peca();
  for (const x of [-2.6, 2.6]) p.por(cil(0.14, 0.14, 6, 8), '#4a4d52', { m: 0.5 }, x, 2.8, -0.1);
  return p.por(bloco(7.2, 3.5, 0.22, 0.05), '#2a2b2e', {}, 0, 6.6, 0).fim();
};
// ---------- beira da estrada: tudo tem a fachada em +z ----------
const BRANCO = '#f1ebdc';
const LUZ = '#ffcf7a';
const FERRO = ['#22242a', { r: 0.5, m: 0.5 }];
const POR_COPIA = { r: 0.88, t: 0.62 };
const PULSA = { e: 4, t: 0.32 };
/** Casarão colonial de rua, geminável a cada 6,3 m; a cor da parede muda por cópia. */
export const sobrado = (v = 0) => {
  const p = new Peca(),
    jan = v ? '#2f5f6a' : '#7a3420';
  p.por(bloco(6.3, 6.4, 7, 0.04), '#ffffff', POR_COPIA, 0, 3.2, 0)
    .por(bloco(6.34, 0.5, 7.1, 0.03), '#a89c88', { r: 0.95 }, 0, 0.25, 0)
    .por(bloco(6.5, 0.24, 0.36, 0.08), BRANCO, { r: 0.8 }, 0, 6.42, 3.5)
    .por(bloco(6.32, 0.1, 0.16, 0.03), BRANCO, {}, 0, 3.4, 3.52);
  for (const s of [-1, 1])
    p.por(bloco(6.5, 0.16, 4.2, 0.05), s > 0 ? '#a4482c' : '#94402a', { r: 0.85 }, 0, 7.15, s * 1.86, s * 0.4).por(
      bloco(0.16, 6.3, 0.12, 0.03),
      BRANCO,
      { r: 0.85 },
      s * 3.06,
      3.2,
      3.5
    );
  for (const [i, x] of [-1.98, 0, 1.98].entries()) {
    p.por(bloco(1.16, 1.9, 0.14, 0.06), BRANCO, { r: 0.8 }, x, 4.75, 3.5)
      .por(
        new T.CylinderGeometry(0.58, 0.58, 0.14, 18, 1, false, -1.571, 3.1416),
        BRANCO,
        { r: 0.8 },
        x,
        5.66,
        3.5,
        Math.PI / 2,
        0,
        0,
        [1, 1, 0.62]
      )
      .por(
        bloco(0.84, 1.7, 0.16, 0.03),
        i === v + 1 ? '#26303a' : LUZ,
        i === v + 1 ? { r: 0.1, m: 0.6 } : { r: 0.2, e: 1.05 },
        x,
        4.72,
        3.51
      );
    for (const s of [-1, 1]) p.por(bloco(0.36, 1.66, 0.05, 0.015), jan, { r: 0.7 }, x + s * 0.66, 4.72, 3.6, 0, s * -0.3);
    for (const y of [4.3, 4.9]) p.por(bloco(0.84, 0.04, 0.18, 0.01), BRANCO, {}, x, y, 3.52);
  }
  p.por(bloco(5.6, 0.1, 0.62, 0.03), BRANCO, { r: 0.8 }, 0, 3.72, 3.8).por(
    bloco(5.6, 0.05, 0.05, 0.015),
    FERRO[0],
    FERRO[1],
    0,
    4.45,
    4.08
  );
  for (let i = 0; i <= 22; i++) p.por(new T.BoxGeometry(0.025, 0.72, 0.025), FERRO[0], FERRO[1], -2.78 + i * 0.2527, 4.1, 4.08);
  for (let i = 0; i < 4; i++) p.por(bola(0.17, 6), ['#d8457a', '#e8762e', '#5f7a3a'][i % 3], { r: 0.9 }, -2.2 + i * 1.45, 4.55, 4.08);
  if (v) {
    for (const x of [-1.7, 1.7])
      p.por(bloco(2.2, 2.5, 0.14, 0.05), '#2a1c14', { r: 0.6 }, x, 1.45, 3.5).por(
        bloco(2, 1.9, 0.16, 0.03),
        LUZ,
        { r: 0.2, e: 0.9 },
        x,
        1.55,
        3.51
      );
    for (let i = 0; i < 12; i++)
      p.por(bloco(0.48, 0.05, 1.3, 0.015), i % 2 ? '#f4eee0' : '#c8402e', { r: 0.8, e: 0.08 }, -2.75 + i * 0.5, 2.95, 4.05, 0.38);
  } else {
    for (const x of [-1.98, 1.98])
      p.por(bloco(1.1, 2.4, 0.14, 0.06), jan, { r: 0.65 }, x, 1.3, 3.5).por(bloco(0.8, 0.5, 0.16, 0.03), LUZ, { e: 0.9 }, x, 2.2, 3.51);
    p.por(bloco(1.3, 1.4, 0.14, 0.05), BRANCO, {}, 0, 1.75, 3.5).por(bloco(1.04, 1.16, 0.16, 0.03), LUZ, { r: 0.2, e: 1 }, 0, 1.75, 3.51);
  }
  return p
    .por(cil(0.05, 0.05, 0.5, 6), FERRO[0], FERRO[1], 3, 3, 3.75, Math.PI / 2)
    .por(bola(0.13, 10), '#ffd58a', { e: 5 }, 3, 2.85, 4)
    .fim();
};
export const hotel = () => {
  const p = new Peca(),
    R = sorteio(12);
  p.por(bloco(16, 27, 8, 0.1), '#efe4d2', { r: 0.85 }, 0, 13.5, -0.6)
    .por(bloco(18, 4, 10, 0.15), '#d9cbb4', { r: 0.8 }, 0, 2, 0)
    .por(bloco(16.6, 2.5, 0.2, 0.05), LUZ, { r: 0.15, e: 0.9 }, 0, 2, 5)
    .por(bloco(9, 0.35, 3.4, 0.1), '#c8402e', { r: 0.5 }, 0, 4.1, 6);
  for (let a = 0; a < 8; a++) {
    const y = 5.5 + a * 2.7;
    p.por(bloco(16.4, 0.2, 1.7, 0.05), BRANCO, { r: 0.7 }, 0, y, 4.1).por(
      bloco(16.2, 0.8, 0.05, 0.015),
      '#7fc4cc',
      { r: 0.08, m: 0.5 },
      0,
      y + 0.55,
      4.9
    );
    for (let i = 0; i < 6; i++) {
      const on = R() < 0.55;
      p.por(
        new T.BoxGeometry(2.1, 2, 0.1),
        on ? LUZ : '#1f2a33',
        on ? { e: 0.9 + R() * 0.5, r: 0.2 } : { r: 0.08, m: 0.6 },
        -6.6 + i * 2.64,
        y + 1.15,
        3.42
      ).por(new T.BoxGeometry(0.18, 2.5, 1.5), BRANCO, { r: 0.8 }, -7.9 + i * 2.64, y + 1.3, 4);
    }
  }
  return p.por(bloco(17, 0.5, 9.4, 0.1), '#c8402e', { r: 0.5 }, 0, 27.2, -0.4).fim();
};
export const lampiao = () => {
  const p = new Peca().por(
    torno(
      [
        [0.22, 0],
        [0.2, 0.3],
        [0.1, 0.5],
        [0.07, 1],
        [0.06, 4.1],
        [0.12, 4.2],
        [0, 4.3]
      ],
      12
    ),
    '#27453f',
    { r: 0.5, m: 0.4 }
  );
  for (const s of [-1, 1])
    p.por(new T.TorusGeometry(0.42, 0.035, 6, 12, 1.571), '#27453f', { r: 0.5, m: 0.4 }, s * 0.42, 3.75, 0, 0, s > 0 ? Math.PI : 0, 0).por(
      bola(0.2, 14),
      '#ffe2ae',
      { e: 5, r: 0.2 },
      s * 0.84,
      3.6,
      0
    );
  return p.fim();
};
export const pranchas = () => {
  const p = new Peca();
  [
    ['#f1ebdc', '#e8762e'],
    ['#2f9fa8', '#f1ebdc'],
    ['#f0ae1c', '#c8402e'],
    ['#d8457a', '#f1ebdc']
  ].forEach(([a, b], i) =>
    p.por(
      bola(1, 18),
      (x, y) => (Math.abs(y - 1.5) < 0.16 || Math.abs(y - 1.1) < 0.07 ? b : a),
      { r: 0.18, m: 0.1 },
      i * 0.72 - 1.1,
      1.2,
      0,
      -0.13,
      0,
      0,
      [0.29, 1.28, 0.06]
    )
  );
  return p
    .por(bloco(3.4, 0.08, 0.08, 0.02), '#8a6a44', { r: 0.9 }, 0, 1.45, -0.2)
    .por(bloco(0.08, 1.5, 0.08, 0.02), '#8a6a44', { r: 0.9 }, -1.65, 0.7, -0.2)
    .por(bloco(0.08, 1.5, 0.08, 0.02), '#8a6a44', { r: 0.9 }, 1.65, 0.7, -0.2)
    .fim();
};
export const salvaVidas = () => {
  const p = new Peca(),
    A = '#8a6a44';
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.por(bloco(0.14, 2.4, 0.14, 0.03), A, { r: 0.9 }, x, 1.1, z, z * 0.08, 0, -x * 0.08);
  p.por(bloco(2.7, 0.12, 2.9, 0.03), A, { r: 0.9 }, 0, 2.3, 0.1)
    .por(bloco(2, 1.7, 1.9, 0.05), '#e2b23a', { r: 0.7 }, 0, 3.2, -0.2)
    .por(bloco(2.6, 0.12, 2.9, 0.04), '#c8402e', { r: 0.6 }, 0, 4.2, 0, 0.1)
    .por(bloco(1.5, 0.8, 0.1, 0.03), '#22303a', { r: 0.1, m: 0.6 }, 0, 3.4, 0.77)
    .por(bloco(1.1, 0.08, 3.4, 0.02), A, { r: 0.9 }, 0, 1.2, 2.9, 0.68)
    .por(cil(0.03, 0.03, 2.2, 6), '#e8e2d4', {}, 0.9, 5.2, -0.8)
    .por(bloco(0.9, 0.55, 0.02, 0.008), '#e8302a', { e: 0.3 }, 1.36, 6, -0.8, 0, 0.2)
    .por(new T.TorusGeometry(0.3, 0.08, 8, 18), '#f1ebdc', {}, 0, 2.6, 0.8);
  for (const s of [-1, 1]) p.por(bloco(0.05, 0.05, 2.7, 0.015), A, {}, s * 1.3, 3, 0.1);
  return p.fim();
};
export const volei = () => {
  const p = new Peca();
  for (const s of [-1, 1]) p.por(cil(0.06, 0.06, 2.7, 8), '#f0ae1c', {}, s * 4.2, 1.3, 0);
  for (let i = 0; i <= 5; i++)
    p.por(new T.BoxGeometry(8.4, i === 5 || !i ? 0.06 : 0.015, 0.015), '#f1ebdc', { e: 0.1 }, 0, 1.6 + i * 0.19, 0);
  for (let i = 0; i < 40; i++) p.por(new T.BoxGeometry(0.015, 0.95, 0.015), '#f1ebdc', { e: 0.1 }, -4.2 + i * 0.215, 2.07, 0);
  return p.por(bola(0.14, 14), (x, y, z) => (x * z > 0 ? '#f0ae1c' : '#2f6fa8'), { r: 0.5, e: 0.1 }, 1, 3.6, 0.6).fim();
};
export const jangada = () => {
  const p = new Peca();
  for (let i = -2; i <= 2; i++)
    p.por(cil(0.2, 0.2, 5.4 - Math.abs(i) * 0.4, 10), '#b98f56', { r: 0.9 }, i * 0.38, 0.3, 0, Math.PI / 2 - 0.04);
  p.por(cil(0.06, 0.04, 6, 8), '#7a5a34', {}, 0, 3.2, -0.6, -0.08).por(bloco(1.8, 0.1, 0.3, 0.03), '#7a5a34', {}, 0, 0.7, 1.2);
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const a = k / 4,
        b = (k + 1) / 4,
        P = (h, f) => [s * 0.02 + Math.sin(f * 3.14) * 0.25, 0.9 + h * 5.2, -0.75 + f * (1 - h) * 3.4],
        q = [P(a, 0), P(a, 1), P(b, 1), P(b, 0)];
      p.quad(s < 0 ? q.reverse() : q, [[s, 0.1, 0]], null, k % 2 ? '#f1ebdc' : '#e8762e', { r: 0.85, e: 0.1 });
    }
  return p.fim();
};
export const pipa = () => {
  const p = new Peca();
  for (const s of [0, 1]) {
    const q = [
      [0, -0.9, 0],
      [0.62, 0.15, 0],
      [0, 0.7, 0],
      [-0.62, 0.15, 0]
    ];
    p.quad(s ? q.reverse() : q, [[0, 0, s ? -1 : 1]], null, '#e8302a', { r: 0.8, e: 0.5 });
  }
  for (let i = 0; i < 6; i++)
    p.por(
      bloco(0.26, 0.12, 0.02, 0.008),
      i % 2 ? '#f0ae1c' : '#2f9fa8',
      { e: 0.5 },
      Math.sin(i * 0.9) * 0.2,
      -1.15 - i * 0.32,
      0,
      0,
      0,
      Math.cos(i) * 0.4
    );
  return p.fim();
};
export const navio = () => {
  const p = new Peca();
  lataria(
    p,
    [
      [-42, 0.4, 0, 1, 5, 2, 9, 9.2],
      [-32, 4, -1, 6, 4, 6.6, 8, 8.2],
      [-15, 6.4, -1, 7, 4, 7.2, 7.6, 7.8],
      [25, 6.4, -1, 7, 4, 7.2, 7.6, 7.8],
      [40, 5.6, 0, 6.6, 4, 6.8, 7.6, 7.8]
    ],
    u => (u < 0.8 ? ['#17324a', { r: 0.4 }] : ['#efeae0', { r: 0.4 }]),
    24
  );
  for (let i = 0; i < 6; i++) {
    const l = 60 - i * 5;
    p.por(new T.BoxGeometry(12.6 - i * 0.6, 2.4, l), '#efeae0', { r: 0.5 }, 0, 9 + i * 2.5, 6 - i * 0.6).por(
      new T.BoxGeometry(12.8 - i * 0.6, 0.8, l - 2),
      LUZ,
      { e: 1.5 },
      0,
      9.2 + i * 2.5,
      6 - i * 0.6
    );
  }
  return p.por(cil(2.4, 1.9, 6, 16), '#c8402e', { r: 0.5 }, 0, 26, 16, 0.15).fim();
};
export const chale = () => {
  const p = new Peca(),
    W = '#f3ead8',
    M1 = '#4a2f20',
    b = (x, y, w, h, rz = 0, z = 3.04) => p.por(bloco(w, h, 0.1, 0.02), M1, { r: 0.9 }, x, y, z, 0, 0, rz);
  p.por(bloco(7.4, 3.1, 6, 0.04), W, { r: 0.92 }, 0, 1.75, 0)
    .por(bloco(7.6, 0.5, 6.2, 0.06), '#7a6e62', { r: 1 }, 0, 0.2, 0)
    .por(new T.CylinderGeometry(0.01, 4.28, 5.2, 4, 1), W, { r: 0.92 }, 0, 5.6, 0, 0, 0.7854, 0, [1.22, 1, 0.02]);
  for (const z of [-3, 3])
    p.por(new T.CylinderGeometry(0.01, 5.23, 5.1, 4, 1), W, { r: 0.92 }, 0, 5.85, z * 0.985, 0, 0.7854, 0, [1, 1, 0.004]);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      p.por(
        bloco(1.02, 0.13, 7.4, 0.04),
        i % 2 ? '#7c3a26' : '#8d4630',
        { r: 0.85 },
        s * (4.1 - i * 0.63),
        3.3 + i * 0.85,
        0,
        0,
        0,
        s * -0.935
      );
  b(0, 3.25, 7.4, 0.2);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) b(x, 1.8, 0.18, 3);
  for (const s of [-1, 1]) {
    b(s * 2.4, 1.8, 0.14, 2.9, s * 0.75);
    b(s * 0.95, 6, 0.14, 3.6, s * 0.55);
  }
  b(0, 5.3, 4, 0.16);
  b(0, 6, 0.16, 5);
  for (const [x, y] of [
    [-2.4, 1.9],
    [2.4, 1.9],
    [0, 4.35]
  ]) {
    p.por(bloco(1.15, 1.25, 0.14, 0.03), BRANCO, {}, x, y, 3.06)
      .por(bloco(0.95, 1.05, 0.16, 0.02), LUZ, { e: 1.2, r: 0.2 }, x, y, 3.07)
      .por(bloco(0.05, 1.05, 0.18, 0.01), BRANCO, {}, x, y, 3.07)
      .por(bloco(1.3, 0.24, 0.3, 0.05), M1, {}, x, y - 0.76, 3.2);
    for (let i = 0; i < 5; i++)
      p.por(bola(0.14, 6), ['#d8457a', '#e8302a', '#f1ebdc'][i % 3], { r: 0.9 }, x - 0.5 + i * 0.25, y - 0.56, 3.24);
  }
  return p
    .por(bloco(1.1, 2.1, 0.14, 0.03), '#3f6a4a', { r: 0.7 }, 0, 1.35, 3.06)
    .por(bloco(0.7, 2.6, 0.7, 0.04), '#7a6e62', { r: 1 }, 2, 7.4, -1.6)
    .fim();
};
export const hortensia = () => {
  const f = new Peca(),
    R = sorteio(9);
  copa(
    f,
    [
      [0, 0.4, 0, 0.62],
      [0.6, 0.32, 0.2, 0.5],
      [-0.55, 0.34, -0.2, 0.52]
    ],
    () => '#4d6b33',
    2,
    R
  );
  copa(
    f,
    [
      [0, 0.75, 0, 0.4],
      [0.62, 0.62, 0.2, 0.36],
      [-0.58, 0.64, -0.2, 0.36],
      [0.2, 0.55, 0.5, 0.34]
    ],
    r => ['#7d8ff2', '#9a7be8', '#c48ae0', '#6fa6f5'][Math.floor(r() * 4)],
    2,
    R
  );
  return f.fim();
};
export const girassol = () => {
  const p = new Peca(),
    R = sorteio(4);
  for (let i = 0; i < 6; i++) {
    const x = (R() - 0.5) * 2.2,
      z = (R() - 0.5) * 2.2,
      h = 1.25 + R() * 0.6;
    p.por(cil(0.03, 0.025, h, 5), '#557a35', { r: 0.9 }, x, h / 2, z)
      .por(new T.ConeGeometry(0.3, 0.09, 12), '#f5b91c', { r: 0.8, e: 0.12 }, x, h, z + 0.05, Math.PI / 2 - 0.25)
      .por(new T.SphereGeometry(0.13, 8, 5), '#3f2414', { r: 1 }, x, h, z + 0.1, 0, 0, 0, [1, 1, 0.5])
      .por(bloco(0.36, 0.02, 0.2, 0.008), '#5f8a3a', { r: 0.9 }, x + 0.14, h * 0.55, z, 0, R() * 6, 0.4);
  }
  return p.fim();
};
/** Agave: roseta de folhas grossas, com haste florida. */
export const agave = () => {
  const p = new Peca();
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + k * 0.35,
        l = 0.95 - k * 0.16,
        up = 0.25 + k * 0.34,
        c = Math.cos(a),
        s = Math.sin(a),
        w = 0.11,
        P = (f, d) => [c * l * f * Math.cos(up * f) - s * d, 0.08 + l * f * Math.sin(up + 0.5 * f), s * l * f * Math.cos(up * f) + c * d],
        q = [P(0.05, -w), P(0.05, w), P(0.6, w * 0.8), P(0.6, -w * 0.8)],
        t = [P(0.6, -w * 0.8), P(0.6, w * 0.8), P(1.1, 0.005), P(1.1, -0.005)];
      for (const g of [q, t])
        p.quad(g, [[c * -0.4, 0.9, s * -0.4]], null, k === 1 ? '#7fa08a' : '#6a8f7c', { r: 0.7 }).quad(
          g.slice().reverse(),
          [[c * 0.5, 0.3, s * 0.5]],
          null,
          '#587a68',
          { r: 0.8 }
        );
    }
  p.por(cil(0.035, 0.02, 2.6, 6), '#8a8a4a', { r: 0.9 }, 0, 1.4, 0);
  for (let i = 0; i < 7; i++)
    p.por(
      new T.SphereGeometry(0.13, 6, 4),
      '#f0ae1c',
      { r: 0.9, e: 0.1 },
      Math.sin(i * 2.4) * 0.22,
      2.7 - i * 0.14,
      Math.cos(i * 2.4) * 0.22,
      0,
      0,
      0,
      [1.3, 0.6, 1.3]
    );
  return p.fim();
};
export const jardineira = () =>
  new Peca()
    .por(bloco(2.2, 0.6, 0.7, 0.06), '#8a8078', { r: 0.95 }, 0, 0.3, 0)
    .por(bloco(2, 0.1, 0.5, 0.02), '#3a2a1c', { r: 1 }, 0, 0.58, 0)
    .fim();
export const vinhaEstaca = L =>
  new Peca()
    .por(bloco(0.1, 1.7, 0.1, 0.02), '#7a5a3c', { r: 1 }, 0, 0.8, 0)
    .por(cil(0.012, 0.012, L, 4), '#9a9a94', {}, 0, 1.45, L / 2, Math.PI / 2)
    .fim();
export const vinhaFolha = L => {
  const f = new Peca(),
    R = sorteio(21);
  copa(
    f,
    [0, 1, 2, 3, 4].map(i => [0, 1.15, ((i + 0.5) * L) / 5, 0.62]),
    r => (r() < 0.16 ? '#7a3a5a' : r() < 0.5 ? '#7f9a3c' : '#5f7f33'),
    2,
    R
  );
  return f.fim();
};
export const feno = () =>
  new Peca()
    .por(cil(0.85, 0.85, 1.4, 24), '#c39a48', { r: 1 }, 0, 0.8, 0, 0, 0, Math.PI / 2)
    .por(new T.TorusGeometry(0.5, 0.05, 5, 20), '#8f6c2e', { r: 1 }, 0.71, 0.8, 0, 0, Math.PI / 2)
    .por(new T.TorusGeometry(0.25, 0.04, 5, 16), '#8f6c2e', { r: 1 }, 0.71, 0.8, 0, 0, Math.PI / 2)
    .fim();
/** Varal que cruza a pista entre dois postes: 'luzes' acende com a música; 'bandeiras' é festa junina. */
export const varal = (tipo, meia = 8.6, h = 6.4) => {
  const p = new Peca(),
    n = 26,
    C = ['#e8302a', '#f0ae1c', '#2f9fa8', '#d8457a', '#6fae3a', '#f1ebdc'],
    pt = t => [(-1 + 2 * t) * meia, h - 4 * 0.95 * t * (1 - t), 0];
  for (const s of [-1, 1]) p.por(cil(0.09, 0.06, h, 8), tipo === 'luzes' ? '#33363c' : '#7a5a3c', { r: 0.8 }, s * meia, h / 2, 0);
  p.por(
    new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => new T.Vector3(...pt(t)))), 24, 0.014, 3),
    '#1a1a1c',
    {}
  );
  for (let i = 1; i < n; i++) {
    const [x, y] = pt(i / n);
    if (tipo === 'luzes') p.por(bola(0.085, 7), C[i % 6], PULSA, x, y - 0.1, 0);
    else
      for (const s of [0, 1]) {
        const q = [
            [x - 0.22, y - 0.02, 0],
            [x - 0.22, y - 0.56, 0],
            [x, y - 0.4, 0],
            [x, y - 0.02, 0]
          ],
          w = [
            [x, y - 0.02, 0],
            [x, y - 0.4, 0],
            [x + 0.22, y - 0.56, 0],
            [x + 0.22, y - 0.02, 0]
          ];
        for (const g of [q, w]) p.quad(s ? g.slice().reverse() : g, [[0, 0.2, s ? -1 : 1]], null, C[i % 6], { r: 0.9, e: 0.22 });
      }
  }
  return p.fim();
};
export const arcoRocha = () => {
  const g = new T.TorusGeometry(15.5, 3.2, 14, 46, Math.PI),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      a = Math.atan2(y, x),
      k = 1 + 0.1 * Math.sin(a * 7) + 0.05 * Math.sin(a * 17 + z),
      c = Math.hypot(x, y);
    P.setXYZ(
      i,
      x + (x / c) * (c - 15.5) * (k - 1) * 2,
      (y + Math.max(0, c - 15.5) * 0.3) * 0.9 - 1,
      z * (1.15 + 0.35 * Math.abs(Math.cos(a)))
    );
  }
  g.computeVertexNormals();
  return new Peca()
    .por(g, (_, y) => ['#a5583a', '#bd6b43', '#95492f', '#c97d52'][Math.abs(Math.floor(y * 0.8 + Math.sin(y * 2.3) * 0.7)) % 4], {
      r: 0.95
    })
    .fim();
};
export const placaMotel = () => {
  const p = new Peca()
    .por(bloco(0.4, 9.5, 0.4, 0.06), '#3a3c42', { m: 0.5 }, -1.7, 4.7, -0.2)
    .por(bloco(0.4, 9.5, 0.4, 0.06), '#3a3c42', { m: 0.5 }, 1.7, 4.7, -0.2)
    .por(bloco(5.4, 2.3, 0.4, 0.12), '#1d1420', { r: 0.4 }, 0, 7.6, 0)
    .por(bloco(3.6, 0.9, 0.3, 0.06), '#f1ebdc', { e: 0.7 }, 0, 5.7, 0);
  for (let i = 0; i < 30; i++) {
    const t = (i / 30) * 15.4,
      [x, y] =
        t < 5.4 ? [t - 2.7, 1.15] : t < 7.7 ? [2.7, 1.15 - (t - 5.4)] : t < 13.1 ? [2.7 - (t - 7.7), -1.15] : [-2.7, -1.15 + (t - 13.1)];
    p.por(bola(0.085, 7), i % 2 ? '#ffce5a' : '#ff5a3a', PULSA, x, 7.6 + y, 0.22);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * 2.2;
    p.por(bola(0.11, 7), '#ffce5a', PULSA, 3.1 + Math.sin(a) * 1.5, 9.2 - a * 1.9, 0.1);
  }
  for (let i = 0; i < 5; i++) p.por(bloco(0.16, 1.5, 0.1, 0.03), '#ff4a6a', PULSA, 0, 10.2, 0, 0, 0, i * 0.628);
  return p.fim();
};
export const dino = () => {
  const p = new Peca(),
    C = '#4f8a5a';
  tronco(
    p,
    [
      [0, 3.6, 3.4],
      [0, 3.9, 1],
      [0, 4.4, -1.6],
      [0, 7.2, -3.4],
      [0, 10, -4]
    ],
    1.5,
    0.42,
    C,
    14
  );
  tronco(
    p,
    [
      [0, 3.6, 3.2],
      [0, 2.4, 5.4],
      [0, 1, 7.6],
      [0, 0.7, 9.6]
    ],
    1.45,
    0.1,
    C,
    12
  );
  p.por(bola(1.9, 18), C, { r: 0.7 }, 0, 3.7, 1.6, 0, 0, 0, [0.92, 0.95, 1.6]).por(
    bola(0.62, 14),
    C,
    { r: 0.7 },
    0,
    10.2,
    -4.5,
    0,
    0,
    0,
    [0.8, 0.75, 1.4]
  );
  for (const s of [-1, 1]) {
    for (const z of [-0.6, 3.6]) p.por(cil(0.62, 0.5, 3.2, 14), C, { r: 0.8 }, s * 1.05, 1.5, z);
    p.por(bola(0.12, 8), '#f1ebdc', { e: 0.5 }, s * 0.42, 10.4, -4.7).por(bola(0.06, 6), '#111', {}, s * 0.5, 10.42, -4.76);
  }
  return p.por(bloco(4.5, 0.4, 11, 0.1), '#8a8078', { r: 1 }, 0, 0.05, 2).fim();
};
export const bombaPetroleo = () => {
  const p = new Peca(),
    A = '#c8902a',
    K = '#3a3c42';
  p.por(bloco(2, 0.35, 9, 0.06), K, {}, 0, 0.15, 0);
  for (const s of [-1, 1])
    p.por(bloco(0.22, 5.4, 0.22, 0.04), A, {}, s * 0.62, 2.7, -0.7, 0.26, 0, s * 0.1)
      .por(bloco(0.22, 5.4, 0.22, 0.04), A, {}, s * 0.62, 2.7, 0.7, -0.26, 0, s * 0.1)
      .por(cil(1.15, 1.15, 0.3, 20), K, { m: 0.5 }, s * 0.95, 1.7, 3, 0, 0, Math.PI / 2)
      .por(bloco(0.14, 3.6, 0.2, 0.03), K, {}, s * 0.95, 3.3, 3.1);
  return p
    .por(bloco(0.45, 0.6, 8.4, 0.06), A, {}, 0, 5.4, 0, -0.16)
    .por(new T.CylinderGeometry(1.5, 1.5, 0.5, 18, 1, false, -0.9, 1.8), A, {}, 0, 6, -3.1, 0, Math.PI / 2, Math.PI / 2)
    .por(cil(0.05, 0.05, 4.6, 6), '#c9ccd2', { m: 0.8 }, 0, 2.6, -4.6)
    .por(cil(0.35, 0.45, 1, 12), K, {}, 0, 0.6, -4.6)
    .fim();
};
export const bancaFrutas = () => {
  const p = new Peca();
  for (const x of [-1.7, 1.7]) for (const z of [-0.8, 0.9]) p.por(bloco(0.1, 2.6, 0.1, 0.02), '#7a5a3c', { r: 1 }, x, 1.3, z);
  for (let i = 0; i < 10; i++)
    p.por(bloco(0.4, 0.05, 2.7, 0.015), i % 2 ? '#f4eee0' : '#5f9a3a', { r: 0.85, e: 0.08 }, -1.8 + i * 0.4, 2.65, 0.1, 0.16);
  for (let k = 0; k < 2; k++) {
    p.por(bloco(3.6, 0.08, 0.9, 0.02), '#9a7446', { r: 1 }, 0, 0.8 + k * 0.45, 0.9 - k * 0.7, 0.22).por(
      bloco(3.6, 0.8, 0.06, 0.02),
      '#9a7446',
      { r: 1 },
      0,
      0.42,
      1.2
    );
    for (let i = 0; i < 20; i++)
      p.por(
        new T.SphereGeometry(0.13, 7, 5),
        ['#e8762e', '#f0ae1c', '#c8302a', '#6fae3a', '#8a2a5a'][Math.floor(i / 4)],
        { r: 0.5, e: 0.06 },
        -1.6 + (i % 20) * 0.168,
        0.98 + k * 0.45 + (i % 2) * 0.06,
        0.95 - k * 0.7 + (i % 2 ? 0.18 : -0.12)
      );
  }
  return p.por(bola(0.1, 8), '#ffd58a', { e: 6 }, 0, 2.35, 0.5).fim();
};
export const semaforo = () => {
  const p = new Peca()
    .por(cil(0.13, 0.1, 6.6, 10), '#33363c', { m: 0.5 }, 0, 3.3, 0)
    .por(cil(0.08, 0.06, 5.4, 8), '#33363c', { m: 0.5 }, -2.6, 6.4, 0, 0, 0, Math.PI / 2 - 0.04);
  for (const x of [-5, -2.4]) {
    p.por(bloco(0.42, 1.2, 0.3, 0.06), '#17181b', { r: 0.6 }, x, 6, 0.05);
    for (const [i, c] of ['#4a1210', '#4a3a10', '#2aff7a'].entries())
      p.por(cil(0.13, 0.13, 0.05, 14), c, i === 2 ? { e: 5, t: 0.32 } : { r: 0.4 }, x, 6.36 - i * 0.36, 0.21, Math.PI / 2);
  }
  return p.fim();
};
/** Telão de LED: cada célula acende conforme a faixa do espectro da sua coluna. */
export const telao = () => {
  const p = new Peca().por(bloco(7.2, 5.2, 0.4, 0.08), '#101116', { r: 0.5 }, 0, 9, -0.24);
  for (const x of [-2.4, 2.4]) p.por(bloco(0.3, 6.6, 0.3, 0.04), '#33363c', { m: 0.5 }, x, 3.2, -0.3);
  return p
    .quad(
      [
        [-3.4, 6.6, 0],
        [3.4, 6.6, 0],
        [3.4, 11.4, 0],
        [-3.4, 11.4, 0]
      ],
      [[0, 0, 1]],
      null,
      '#ffffff',
      { r: 0.6, t: 0.4 }
    )
    .fim();
};
export const mesas = () => {
  const p = new Peca()
    .por(cil(0.03, 0.03, 2.5, 6), '#e8e2d4', {}, 0, 1.25, 0)
    .por(
      new T.ConeGeometry(1.5, 0.55, 8, 1),
      (x, _, z) => (Math.floor((Math.atan2(z, x) + 3.1416) / 0.7854) % 2 ? '#f4eee0' : '#b3261c'),
      { r: 0.8, e: 0.08 },
      0,
      2.5,
      0
    )
    .por(cil(0.5, 0.5, 0.05, 16), '#e8e2d4', { r: 0.4 }, 0, 0.75, 0)
    .por(bola(0.06, 8), '#ffb85a', { e: 7 }, 0, 0.86, 0);
  for (const s of [-1, 1])
    p.por(bloco(0.42, 0.05, 0.42, 0.015), '#7a5a3c', {}, s * 0.85, 0.45, 0)
      .por(bloco(0.05, 0.55, 0.42, 0.015), '#7a5a3c', {}, s * 1.06, 0.72, 0)
      .por(cil(0.02, 0.02, 0.45, 5), '#33363c', {}, s * 0.85, 0.22, 0);
  return p.fim();
};
export const bancaJornal = () => {
  const p = new Peca()
    .por(bloco(3.4, 2.4, 1.9, 0.08), '#2f5f4a', { r: 0.5 }, 0, 1.2, 0)
    .por(bloco(3.9, 0.16, 2.9, 0.05), '#24483a', { r: 0.5 }, 0, 2.5, 0.3)
    .por(bloco(3, 1.5, 0.1, 0.03), '#fff1d0', { e: 0.9 }, 0, 1.35, 0.93);
  for (let i = 0; i < 18; i++)
    p.por(
      new T.BoxGeometry(0.4, 0.52, 0.04),
      ['#c8402e', '#2f9fa8', '#f0ae1c', '#d8457a', '#f1ebdc', '#5a2ca0'][(i * 5) % 6],
      { r: 0.5, e: 0.25 },
      -1.3 + (i % 6) * 0.52,
      0.9 + Math.floor(i / 6) * 0.58 - 0.1,
      1
    );
  return p.fim();
};
// ---------- texturas ----------
export const tela = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return /** @type {[HTMLCanvasElement, CanvasRenderingContext2D]} */ ([c, c.getContext('2d')]);
};
