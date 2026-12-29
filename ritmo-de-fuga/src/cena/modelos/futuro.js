/*
 * FUTURO (modelos) — torres de néon, arcos de luz, monotrilho, naves e hologramas da Cidade 2099.
 * Garante: base no chão (y = 0), metros, frente em +z; `t: 0.32` marca o que pulsa com a música.
 * Nunca: posiciona nada na estrada (isso é de cena/regiao-futuro.js).
 */
import { Peca, T, bloco, bola, cil, torno } from './pecas.js';

const FERRO = ['#23263a', { r: 0.35, m: 0.7 }],
  PULSA = 0.32;

/** Molduras de néon de um prédio de 1 × 1 × 1: a camada estica até o tamanho dele. @param {string} c @param {number} v 0 a 2 */
export const nervuras = (c, v = 0) => {
  const p = new Peca(),
    e = { e: 3.2, t: PULSA };
  for (const x of [-0.505, 0.505]) for (const z of [-0.505, 0.505]) p.por(new T.BoxGeometry(0.018, 1, 0.018), c, e, x, 0.5, z);
  if (v === 0) for (const y of [0.35, 0.68, 1]) p.por(new T.BoxGeometry(1.03, 0.006, 1.03), c, e, 0, y, 0);
  if (v === 1)
    for (const x of [-0.25, 0, 0.25]) for (const s of [-1, 1]) p.por(new T.BoxGeometry(0.014, 0.8, 0.012), c, e, x, 0.55, s * 0.505);
  if (v === 2) for (let i = 0; i < 9; i++) p.por(new T.BoxGeometry(1.02, 0.004, 1.02), c, e, 0, 0.2 + i * 0.095, 0);
  return p.por(cil(0.02, 0.004, 0.3, 6), c, e, 0, 1.15, 0).fim();
};
/** Torre retorcida, marco da cidade. */
export const espiral = () => {
  const p = new Peca(),
    n = 26;
  for (let i = 0; i < n; i++) {
    const s = 7.5 - i * 0.16;
    p.por(bloco(s, 3.4, s, 0.4), '#1b2036', { r: 0.12, m: 0.8 }, 0, 1.7 + i * 3.4, 0, 0, i * 0.13).por(
      bloco(s + 0.16, 0.22, s + 0.16, 0.08),
      i % 2 ? '#38e8ff' : '#ff4ad8',
      { e: 2.6, t: PULSA },
      0,
      3.4 + i * 3.4,
      0,
      0,
      i * 0.13
    );
  }
  return p.por(cil(0.5, 0.05, 18, 8), '#38e8ff', { e: 3 }, 0, 97, 0).fim();
};
/** Arco de luz sobre a pista. @param {string} c */
export const arcoNeon = c => {
  const p = new Peca()
    .por(new T.TorusGeometry(9.4, 0.13, 8, 48, Math.PI), c, { e: 4.2, t: PULSA })
    .por(new T.TorusGeometry(9.8, 0.26, 8, 48, Math.PI), ...FERRO);
  for (const s of [-1, 1])
    p.por(bloco(0.9, 1.2, 1.2, 0.12), ...FERRO, s * 9.7, 0.6, 0).por(bloco(0.2, 0.7, 1.24, 0.04), c, { e: 3 }, s * 9.3, 0.7, 0);
  return p.fim();
};
/** Fita de luz no pé da calçada. @param {number} L */
export const fitaDeLuz = L =>
  new Peca()
    .por(bloco(0.26, 0.2, L, 0.05), ...FERRO, 0, 0.1, L / 2)
    .por(new T.BoxGeometry(0.08, 0.06, L), '#5dffe0', { e: 2.6, t: PULSA }, 0, 0.23, L / 2)
    .fim();
/** Viga do monotrilho, com um pilar. @param {number} L */
export const viga = L =>
  new Peca()
    .por(bloco(1.5, 0.9, L, 0.12), '#5d6480', { r: 0.5, m: 0.4 }, 0, 9.4, L / 2)
    .por(new T.BoxGeometry(1.54, 0.08, L), '#ff4ad8', { e: 2.2 }, 0, 9.1, L / 2)
    .por(cil(0.62, 0.42, 9, 14), '#4a506a', { r: 0.6, m: 0.3 }, 0, 4.5, L / 2)
    .fim();
/** Vagão do monotrilho: bala prateada de janela corrida. */
export const bala = () => {
  const p = new Peca().por(
    torno(
      [
        [0, -9.6],
        [0.7, -9.2],
        [1.35, -7.6],
        [1.5, -5.5],
        [1.5, 5.5],
        [1.35, 7.6],
        [0.7, 9.2],
        [0, 9.6]
      ],
      26
    ),
    '#d6deec',
    { r: 0.16, m: 0.85 },
    0,
    1.5,
    0,
    Math.PI / 2
  );
  for (const s of [-1, 1])
    p.por(bloco(0.1, 0.62, 13.4, 0.04), '#c8f6ff', { r: 0.1, e: 2 }, s * 1.46, 1.75, 0).por(
      new T.BoxGeometry(0.06, 0.1, 14.4),
      '#ff4ad8',
      { e: 3.4 },
      s * 1.49,
      1.1,
      0
    );
  return p.fim();
};
/** Nave de passeio, que passa voando baixo entre as torres. @param {string} c */
export const nave = c => {
  const p = new Peca()
    .por(bola(1, 20), c, { r: 0.2, m: 0.6 }, 0, 0, 0, 0, 0, 0, [1.15, 0.42, 2.3])
    .por(bola(0.72, 18), '#0a1220', { r: 0.04, m: 0.8 }, 0, 0.26, -0.3, 0, 0, 0, [1, 0.6, 1.3]);
  for (const s of [-1, 1])
    p.por(bloco(1.1, 0.12, 1.1, 0.05), c, { r: 0.25, m: 0.5 }, s * 1.35, -0.05, 0.7, 0, s * -0.3)
      .por(cil(0.3, 0.3, 0.16, 16), '#7df3ff', { e: 4 }, s * 1.5, -0.12, 0.7)
      .por(bola(0.12, 8), '#fff4d8', { e: 7 }, s * 0.5, -0.02, -2)
      .por(bloco(0.5, 0.1, 0.08, 0.03), '#ff2a4a', { e: 5 }, s * 0.5, 0.04, 2.1);
  return p.fim();
};
/** Holograma num pedestal: 0 = planeta com anel, 1 = coração de cristal, 2 = nota musical. @param {number} v @param {string} c */
export const holograma = (v, c) => {
  const e = { e: 2.4, t: PULSA },
    p = new Peca().por(cil(1.5, 1.2, 0.7, 20), ...FERRO, 0, 0.35, 0).por(cil(1.15, 1.15, 0.1, 20), c, { e: 3 }, 0, 0.72, 0);
  const arame = (g, x, y, z, rx = 0, ry = 0, rz = 0) => {
    // só as arestas, em varetas finas
    const a = new T.EdgesGeometry(g, 1).attributes.position,
      A = new T.Vector3(),
      B = new T.Vector3(),
      eixo = new T.Vector3(0, 1, 0),
      M = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
    for (let i = 0; i < a.count; i += 2) {
      A.fromBufferAttribute(a, i).applyMatrix4(M);
      B.fromBufferAttribute(a, i + 1).applyMatrix4(M);
      const d = B.clone().sub(A),
        L = d.length(),
        E = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(eixo, d.normalize()));
      p.por(
        new T.CylinderGeometry(0.035, 0.035, L, 4, 1),
        c,
        e,
        x + (A.x + B.x) / 2,
        y + (A.y + B.y) / 2,
        z + (A.z + B.z) / 2,
        E.x,
        E.y,
        E.z
      );
    }
  };
  if (v === 0) {
    arame(new T.IcosahedronGeometry(1.9, 1), 0, 4.4, 0);
    p.por(new T.TorusGeometry(3, 0.07, 6, 44), c, e, 0, 4.4, 0, 1.25, 0.3);
  } else if (v === 1) arame(new T.OctahedronGeometry(2.3, 0), 0, 4.4, 0, 0, 0.4);
  else {
    arame(new T.IcosahedronGeometry(0.8, 1), -0.9, 2.7, 0);
    arame(new T.IcosahedronGeometry(0.8, 1), 1.7, 3.1, 0);
    arame(new T.BoxGeometry(0.2, 3.4, 0.2), -0.2, 4.4, 0);
    arame(new T.BoxGeometry(0.2, 3.4, 0.2), 2.4, 4.8, 0);
    arame(new T.BoxGeometry(2.8, 0.6, 0.2), 1.1, 6.3, 0, 0, 0, 0.15);
  }
  return p.fim();
};
/** Poste fino com anel de luz. */
export const posteAnel = () =>
  new Peca()
    .por(cil(0.12, 0.07, 7.6, 10), ...FERRO, 0, 3.8, 0)
    .por(new T.TorusGeometry(0.75, 0.08, 8, 26), '#bff3ff', { e: 5 }, -0.9, 7.5, 0, Math.PI / 2)
    .por(bloco(1, 0.08, 0.08, 0.02), ...FERRO, -0.4, 7.5, 0)
    .fim();
/** Portal do fim da campanha: três anéis e a cortina de luz. */
export const portalDeLuz = () => {
  const p = new Peca();
  for (const [r, w, c] of /** @type {[number,number,string][]} */ ([
    [7.4, 0.34, '#5dffe0'],
    [8.3, 0.2, '#ff4ad8'],
    [9.1, 0.12, '#7d8cff']
  ]))
    p.por(new T.TorusGeometry(r, w, 10, 60), c, { e: 4.5, t: PULSA }, 0, 4.2, 0);
  for (const s of [-1, 1])
    p.por(bloco(1.6, 5, 2.4, 0.3), ...FERRO, s * 8.8, 2.4, 0).por(bloco(0.2, 3.4, 2.46, 0.05), '#5dffe0', { e: 3 }, s * 8, 2.6, 0);
  return p.fim();
};
