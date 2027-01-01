/*
 * NEVE (modelos) — pinheiros carregados, cabanas de tora, teleférico, montanhas e bonecos de neve.
 * Garante: base no chão (y = 0), metros, frente em +z; a neve é sempre a parte de cima de cada peça.
 * Nunca: posiciona nada na estrada (isso é de cena/regiao-neve.js).
 */
import { sorteio } from '../../nucleo/sorteio.js';
import { Peca, T, bloco, bola, cil, torno } from './pecas.js';

const NEVE = '#f4f8ff',
  LUZ = '#ffce7a',
  TORA = ['#6b4630', '#5d3c29', '#77503a'];

/** Pinheiro em saias, com neve pesando na borda de cada uma. @param {number} sem */
export const pinheiro = (sem = 1) => {
  const p = new Peca(),
    R = sorteio(sem),
    n = 5;
  p.por(cil(0.24, 0.14, 2.2, 9), '#4a3527', { r: 1 }, 0, 1, 0);
  for (let i = 0; i < n; i++) {
    const r = 2.1 * (1 - i / (n + 0.6)),
      y = 1.3 + i * 1.28,
      h = 2.1 - i * 0.12,
      g = torno(
        [
          [r * 0.7, -0.1],
          [r, -0.28],
          [r * 0.72, h * 0.3],
          [r * 0.34, h * 0.68],
          [0, h]
        ],
        18
      ),
      P = g.attributes.position,
      gira = R() * 6;
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k),
        z = P.getZ(k),
        a = Math.atan2(z, x) + gira,
        q = Math.hypot(x, z) / r,
        d = 1 + 0.16 * Math.sin(a * 5) * q + 0.08 * Math.sin(a * 11 + i) * q;
      P.setXYZ(k, x * d, P.getY(k) - 0.22 * Math.sin(a * 5 + 1) * q * q, z * d);
    }
    g.computeVertexNormals();
    p.por(
      g,
      (x, yy, z) => {
        const b = Math.sin(Math.atan2(z, x) * 5 + i * 2) * 0.16 + Math.sin(x * 7 + z * 5) * 0.08;
        return yy - y > h * (0.16 + b) ? NEVE : yy - y > -0.12 + b * 0.5 ? '#8fb0a4' : '#23463a';
      },
      { r: 0.9 },
      0,
      y,
      0
    );
  }
  return p.fim();
};
/** Cabana de tora com telhado branco, janelas acesas e chaminé. */
export const cabana = () => {
  const p = new Peca();
  for (let i = 0; i < 9; i++) {
    const y = 0.35 + i * 0.36;
    for (const z of [-3, 3]) p.por(cil(0.2, 0.2, 8.6, 9), TORA[i % 3], { r: 0.95 }, 0, y, z, 0, 0, Math.PI / 2);
    for (const x of [-4, 4]) p.por(cil(0.2, 0.2, 6.6, 9), TORA[(i + 1) % 3], { r: 0.95 }, x, y + 0.02, 0, Math.PI / 2);
  }
  const frontao = new T.Shape();
  frontao.moveTo(-3.3, 0);
  frontao.lineTo(3.3, 0);
  frontao.lineTo(0, 3.1);
  const g = new T.ExtrudeGeometry(frontao, { depth: 7.8, bevelEnabled: false });
  p.por(g, '#5a3a28', { r: 0.95 }, -3.9, 3.5, 0, 0, Math.PI / 2, 0);
  for (const s of [-1, 1])
    p.por(bloco(9.8, 0.16, 5.4, 0.05), '#4a3024', { r: 0.9 }, 0, 4.95, s * 1.85, s * 0.755).por(
      bloco(9.9, 0.42, 5.5, 0.2),
      NEVE,
      { r: 0.8 },
      0,
      5.2,
      s * 1.9,
      s * 0.755
    );
  p.por(bloco(1.1, 2.1, 0.14, 0.04), '#3a2418', { r: 0.7 }, 0, 1.25, 3.24);
  for (const x of [-2.5, 2.5])
    p.por(bloco(1.5, 1.25, 0.12, 0.04), '#3a2418', {}, x, 1.9, 3.24)
      .por(bloco(1.26, 1.02, 0.14, 0.02), LUZ, { r: 0.2, e: 1.6 }, x, 1.9, 3.25)
      .por(bloco(0.07, 1.02, 0.17, 0.01), '#3a2418', {}, x, 1.9, 3.25)
      .por(bloco(1.6, 0.16, 0.32, 0.07), NEVE, { r: 0.8 }, x, 2.6, 3.3);
  return p
    .por(bloco(0.9, 3, 0.9, 0.08), '#7a6a60', { r: 1 }, 2.6, 6.2, -1.4)
    .por(bloco(1.08, 0.3, 1.08, 0.12), NEVE, { r: 0.8 }, 2.6, 7.8, -1.4)
    .por(bloco(3.4, 0.22, 1.7, 0.08), '#5d3c29', { r: 0.9 }, 0, 0.14, 4)
    .por(bola(0.15, 10), '#ffd58a', { e: 5 }, 0.95, 2.5, 3.45)
    .fim();
};
/** Boneco de neve de cartola e cachecol. */
export const bonecoDeNeve = () => {
  const p = new Peca()
    .por(bola(0.72, 20), NEVE, { r: 0.85 }, 0, 0.6, 0)
    .por(bola(0.52, 18), NEVE, { r: 0.85 }, 0, 1.52, 0)
    .por(bola(0.36, 18), NEVE, { r: 0.85 }, 0, 2.2, 0)
    .por(cil(0.36, 0.36, 0.05, 18), '#1c1c22', { r: 0.6 }, 0, 2.46, 0)
    .por(cil(0.23, 0.23, 0.4, 18), '#1c1c22', { r: 0.6 }, 0, 2.66, 0)
    .por(cil(0.235, 0.235, 0.08, 18), '#c8322e', { r: 0.7 }, 0, 2.54, 0)
    .por(new T.TorusGeometry(0.36, 0.09, 8, 20), '#c8322e', { r: 0.95 }, 0, 1.94, 0, Math.PI / 2)
    .por(bloco(0.16, 0.6, 0.08, 0.03), '#c8322e', { r: 0.95 }, 0.2, 1.66, 0.42, 0.2)
    .por(new T.ConeGeometry(0.06, 0.42, 9), '#f08020', { r: 0.7 }, 0, 2.18, 0.5, Math.PI / 2);
  for (const s of [-1, 1])
    p.por(bola(0.045, 8), '#16161a', {}, s * 0.13, 2.28, 0.33).por(
      cil(0.03, 0.02, 0.95, 6),
      '#4a3527',
      {},
      s * 0.8,
      1.72,
      0,
      0,
      0,
      s * -1.05
    );
  for (let i = 0; i < 3; i++) p.por(bola(0.05, 8), '#16161a', {}, 0, 1.3 + i * 0.2, 0.5);
  return p.fim();
};
/** Monte de neve fofa, para a beira da estrada. @param {number} sem */
export const monte = (sem = 1) => {
  const p = new Peca(),
    R = sorteio(sem);
  for (let i = 0; i < 5; i++) {
    const r = 0.7 + R() * 0.8;
    p.por(bola(r, 14), NEVE, { r: 0.9 }, (R() - 0.5) * 2.6, r * 0.05, (R() - 0.5) * 2.2, 0, R() * 6, 0, [1.2, 0.55, 1]);
  }
  return p.fim();
};
/** Montanha nevada: rocha exposta onde a encosta é mais em pé. @param {number} sem */
export const montanha = (sem = 1) => {
  const nx = 40,
    nz = 24,
    p = new Peca(),
    h = (x, z) => {
      const d = Math.hypot(x, z * 1.2) / 46,
        a = Math.atan2(z, x);
      if (d >= 1) return -2;
      const crista = 0.72 + 0.28 * Math.abs(Math.sin(a * 2.5 + sem * 1.7));
      return 52 * (1 - d) ** 1.25 * crista + 3.4 * Math.sin(x * 0.21 + sem) * Math.sin(z * 0.26 + sem * 2) * (1 - d) - 1;
    },
    V = (i, j) => {
      const x = (i / nx - 0.5) * 96,
        z = (j / nz - 0.5) * 80;
      return [x, h(x, z), z];
    },
    N = (i, j) => {
      const [x, , z] = V(i, j),
        n = [h(x - 1.6, z) - h(x + 1.6, z), 3.2, h(x, z - 1.6) - h(x, z + 1.6)],
        l = Math.hypot(...n);
      return n.map(v => v / l);
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const q = [V(i, j), V(i, j + 1), V(i + 1, j + 1), V(i + 1, j)];
      if (q.every(v => v[1] < -1)) continue;
      const n = N(i, j),
        pedra = n[1] < 0.56 + 0.1 * Math.sin(i * 1.7 + j * 2.3) && q[0][1] < 44;
      p.quad(q, [n, N(i, j + 1), N(i + 1, j + 1), N(i + 1, j)], null, pedra ? '#5c6780' : (i + j) % 3 ? '#e9f1fc' : '#dde8f7', { r: 0.95 });
    }
  return p.fim();
};
/** Torre do teleférico, com os dois cabos até a próxima. @param {number} passo metros entre torres */
export const teleferico = passo => {
  const p = new Peca()
    .por(cil(0.55, 0.34, 15, 12), '#8b98a8', { r: 0.45, m: 0.6 }, 0, 7.5, 0)
    .por(bloco(6.4, 0.42, 0.5, 0.1), '#c8402e', { r: 0.45, m: 0.3 }, 0, 15, 0)
    .por(bloco(6.5, 0.2, 0.6, 0.09), NEVE, { r: 0.85 }, 0, 15.3, 0);
  for (const s of [-1, 1]) {
    p.por(cil(0.4, 0.4, 0.16, 14), '#26282e', { r: 0.5, m: 0.5 }, s * 2.8, 14.7, 0, 0, 0, Math.PI / 2);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const y = u => 14.4 - 3.4 * 4 * u * (1 - u),
        a = i / n,
        b = (i + 1) / n,
        dz = passo / n,
        dy = y(b) - y(a);
      p.por(
        cil(0.045, 0.045, Math.hypot(dz, dy), 5),
        '#22252c',
        { r: 0.5, m: 0.6 },
        s * 2.8,
        (y(a) + y(b)) / 2,
        (a + 0.5 / n) * passo,
        Math.atan2(dz, dy)
      );
    }
  }
  return p.fim();
};
/** Cabine do teleférico, pendurada no cabo. */
export const cabine = () =>
  new Peca()
    .por(cil(0.05, 0.05, 1.7, 6), '#26282e', { m: 0.6, r: 0.4 }, 0, 2.6, 0)
    .por(bloco(1.9, 1.7, 1.7, 0.34), '#e0533a', { r: 0.3, m: 0.2 }, 0, 0.9, 0)
    .por(bloco(1.96, 0.78, 1.5, 0.1), '#ffe2ac', { r: 0.1, e: 1 }, 0, 1.12, 0)
    .por(bloco(1.5, 0.78, 1.76, 0.1), '#ffe2ac', { r: 0.1, e: 1 }, 0, 1.12, 0)
    .por(bloco(2, 0.22, 1.8, 0.1), NEVE, { r: 0.85 }, 0, 1.82, 0)
    .fim();
/** Lago gelado, com riscos de patins. */
export const lagoGelado = () => {
  const p = new Peca().por(cil(9.6, 9.6, 0.1, 40), '#a9d4ec', { r: 0.06, m: 0.35 }, 0, 0.12, 0),
    R = sorteio(4);
  for (let i = 0; i < 16; i++)
    p.por(bloco(0.05, 0.02, 3 + R() * 5, 0.005), '#e6f6ff', { r: 0.5 }, (R() - 0.5) * 11, 0.18, (R() - 0.5) * 9, 0, R() * 3.1);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283;
    p.por(bola(0.8 + R() * 0.6, 12), NEVE, { r: 0.9 }, Math.cos(a) * 9.9, 0, Math.sin(a) * 9.9, 0, 0, 0, [1.3, 0.5, 1.3]);
  }
  return p.fim();
};
/** Esquiador parado, de touca, com os esquis nos pés. @param {string} casaco */
export const esquiador = casaco => {
  const p = new Peca()
    .por(bloco(0.52, 0.66, 0.32, 0.14), casaco, { r: 0.8 }, 0, 1.16, 0)
    .por(bola(0.17, 12), '#d9a07a', { r: 0.7 }, 0, 1.66, 0)
    .por(bola(0.19, 12), '#ffcf3a', { r: 0.9 }, 0, 1.76, -0.02, 0, 0, 0, [1, 0.8, 1])
    .por(bloco(0.3, 0.1, 0.12, 0.04), '#1d2a44', { r: 0.1, m: 0.6 }, 0, 1.68, 0.14);
  for (const s of [-1, 1])
    p.por(bloco(0.2, 0.84, 0.24, 0.08), '#1f2a44', { r: 0.85 }, s * 0.14, 0.46, 0)
      .por(bloco(0.12, 0.04, 1.9, 0.02), '#ff4f7a', { r: 0.3 }, s * 0.16, 0.06, 0.1)
      .por(bloco(0.15, 0.56, 0.17, 0.07), casaco, { r: 0.8 }, s * 0.36, 1.12, 0.1, -0.5)
      .por(cil(0.018, 0.012, 1.25, 5), '#c4ccd6', { r: 0.3, m: 0.8 }, s * 0.46, 0.66, 0.34, 0.12);
  return p.fim();
};
/** Poste de madeira com lampião e neve em cima. */
export const lampiaoNeve = () =>
  new Peca()
    .por(cil(0.13, 0.1, 4.4, 9), '#4f3526', { r: 0.95 }, 0, 2.2, 0)
    .por(bloco(1.2, 0.12, 0.12, 0.03), '#4f3526', { r: 0.95 }, 0.5, 4.2, 0)
    .por(bloco(0.4, 0.5, 0.4, 0.06), '#ffcf7e', { e: 3.6 }, 0.95, 3.75, 0)
    .por(bloco(0.52, 0.12, 0.52, 0.05), '#26262c', { r: 0.5 }, 0.95, 4.06, 0)
    .por(bloco(0.56, 0.13, 0.56, 0.06), NEVE, { r: 0.85 }, 0.95, 4.17, 0)
    .por(bola(0.2, 10), NEVE, { r: 0.85 }, 0, 4.46, 0, 0, 0, 0, [1, 0.6, 1])
    .fim();
