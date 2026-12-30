/*
 * PECAS — as ferramentas de modelagem: acumulador de geometria, formas arredondadas e lataria.
 * Garante: toda geometria sai com position, normal suave, uv, color e `mat` (aspereza, metal, emissão, tinta), pronta para o material único do mundo.
 * Nunca: cria cena, anima ou conhece regras.
 */

export const T = /** @type {any} */ (globalThis).THREE;
/** cor sRGB -> linear */
export const cor = c => new T.Color(c).convertSRGBToLinear();
// ---------- acumulador ----------
/** @typedef {{r?:number, m?:number, e?:number, t?:number}} Acab  aspereza, metal, emissão (multiplica a cor), tinta: 1 = recebe a cor do material; .62 = cor sorteada por cópia; .4 = célula de telão; .32 = emissão que pulsa com a música */
export class Peca {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.a = [];
  }
  /** @param {any} g geometria do three @param {string|((x:number,y:number,z:number)=>string)} c @param {Acab} [ac] */
  por(g, c, { r = 0.7, m = 0, e = 0, t = 0 } = {}, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const mt = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)
      ),
      nm = new T.Matrix3().getNormalMatrix(mt);
    const P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv,
      I = g.index,
      v = new T.Vector3(),
      k = typeof c === 'string' ? cor(c) : null,
      n = I ? I.count : P.count;
    for (let i = 0; i < n; i++) {
      const j = I ? I.getX(i) : i;
      v.fromBufferAttribute(P, j).applyMatrix4(mt);
      const q = k || cor(/** @type {any} */ (c)(v.x, v.y, v.z));
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize();
      this.n.push(v.x, v.y, v.z);
      this.u.push(U ? U.getX(j) : 0, U ? U.getY(j) : 0);
      this.c.push(q.r, q.g, q.b);
      this.a.push(r, m, e, t);
    }
    return this;
  }
  /** quadrilátero com normais e uv explícitas; pts em ordem anti-horária */
  quad(pts, nor, uvs, c, { r = 0.7, m = 0, e = 0, t = 0 } = {}) {
    const q = c.isColor ? c : cor(c);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...pts[i]);
      this.n.push(...(nor[i] || nor[0]));
      this.u.push(...(uvs ? uvs[i] : [0, 0]));
      this.c.push(q.r, q.g, q.b);
      this.a.push(r, m, e, t);
    }
    return this;
  }
  fim() {
    const g = new T.BufferGeometry();
    for (const [k, v, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.u, 2],
      ['color', this.c, 3],
      ['mat', this.a, 4]
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(v, n));
    return g;
  }
}
/** Caixa com cantos arredondados e normais suaves. */
export const bloco = (w, h, d, r = 0.06) => {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3),
    P = g.attributes.position,
    N = g.attributes.normal,
    H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < P.count; i++) {
    const v = [P.getX(i), P.getY(i), P.getZ(i)].map((x, k) => (Math.abs(x) < H[k] * 0.5 ? Math.sign(x) * (H[k] - r) : x)),
      n = v.map((x, k) => x - Math.max(-(H[k] - r), Math.min(H[k] - r, x))),
      l = Math.hypot(...n) || 1;
    P.setXYZ(i, ...v.map((x, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, x)) + (n[k] / l) * r));
    N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l);
  }
  return g;
};
export const cil = (r0, r1, h, n = 14) => new T.CylinderGeometry(r1, r0, h, n, 1);
export const bola = (r, n = 14) => new T.SphereGeometry(r, n, Math.ceil(n * 0.7));
export const torno = (pts, n = 24) =>
  new T.LatheGeometry(
    pts.map(p => new T.Vector2(...p)),
    n
  );
export const catmull = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/**
 * Lataria: superfície suave por estações ao longo de z.
 * @param {number[][]} est [z, largSoleira, ySoleira, largCintura, yCintura, largTopo, yTopo, yCentro]
 * @param {(u:number, z:number)=>[string, Acab]|null} pinta u: 0 soleira, 1 cintura, 2 topo, 3 centro; null omite
 */
export const lataria = (pc, est, pinta, nz = 34) => {
  const zs = Array.from({ length: nz + 1 }, (_, i) => (i / nz) * (est.length - 1)),
    linha = f => {
      const i = Math.min(est.length - 2, Math.floor(f)),
        t = f - i,
        e = k => est[Math.max(0, Math.min(est.length - 1, k))];
      return est[0].map((_, k) => (k ? catmull(e(i - 1)[k], e(i)[k], e(i + 1)[k], e(i + 2)[k], t) : e(i)[0] + (e(i + 1)[0] - e(i)[0]) * t));
    };
  const ns = 4,
    meia = L => {
      const c = [
          [0, L[2]],
          [L[1], L[2]],
          [L[3], L[4]],
          [L[5], L[6]],
          [0, L[7]]
        ],
        o = [
          [0, L[2], -1],
          [L[1], L[2], 0]
        ];
      for (let s = 1; s < 4; s++)
        for (let j = 1; j <= ns; j++) {
          const a = c[s - 1],
            b = c[s],
            d = c[s + 1],
            e = c[s + 2] || [-c[3][0], c[3][1]],
            t = j / ns,
            sua = s === 1 ? [b[0] * 2 - d[0], b[1] * 2 - d[1]] : a;
          o.push([catmull(sua[0], b[0], d[0], e[0], t), catmull(sua[1], b[1], d[1], e[1], t), s - 1 + t]);
        }
      return o;
    };
  const g = zs.map(f => {
    const L = linha(f),
      m = meia(L);
    return [
      ...m.map(p => [p[0], p[1], L[0], p[2]]),
      ...m
        .slice(0, -1)
        .reverse()
        .map(p => [-p[0], p[1], L[0], p[2]])
    ];
  });
  const nor = g.map((l, i) =>
    l.map((p, j) => {
      const n = l.length - 1,
        a = g[Math.max(0, i - 1)][j],
        b = g[Math.min(g.length - 1, i + 1)][j],
        c = l[j ? j - 1 : n - 1],
        d = l[j < n ? j + 1 : 1],
        u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
        x = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]],
        k = Math.hypot(...x) || 1,
        cx = p[0] * x[0] + (p[1] - (l[0][1] + l[(l.length - 1) / 2][1]) / 2) * x[1] < 0 ? -1 : 1;
      return x.map(q => (q / k) * cx);
    })
  );
  for (let i = 0; i < nz; i++)
    for (let j = 0; j < g[0].length - 1; j++) {
      const a = g[i][j],
        b = g[i][j + 1],
        c = g[i + 1][j + 1],
        d = g[i + 1][j],
        q = pinta((a[3] + b[3]) / 2, (a[2] + d[2]) / 2);
      if (q)
        pc.quad(
          [a, b, c, d].map(p => p.slice(0, 3)),
          [nor[i][j], nor[i][j + 1], nor[i + 1][j + 1], nor[i + 1][j]],
          null,
          q[0],
          q[1]
        );
    }
  for (const [l, s] of [
    [g[0], -1],
    [g[nz], 1]
  ]) {
    const y = l.reduce((a, p) => a + p[1], 0) / l.length,
      q = pinta(1.2, l[0][2]);
    if (q)
      for (let j = 0; j < l.length - 1; j++) {
        const A = s > 0 ? l[j] : l[j + 1],
          B = s > 0 ? l[j + 1] : l[j];
        pc.quad(
          [[0, y, l[0][2] + s * 0.02], A.slice(0, 3), B.slice(0, 3), [0, y, l[0][2] + s * 0.02]],
          [
            [0, 0, s],
            [A[0] * 0.4, 0, s],
            [B[0] * 0.4, 0, s],
            [0, 0, s]
          ],
          null,
          q[0],
          q[1]
        );
      }
  }
};
/** Ponto da lataria na posição z e no perfil u (mesmos sentidos de `lataria`), lado s. */
export const ponto = (est, z, u, s) => {
  let i = 1;
  while (i < est.length - 1 && est[i][0] < z) i++;
  i--;
  const e = k => est[Math.max(0, Math.min(est.length - 1, k))],
    t = Math.max(0, Math.min(1, (z - est[i][0]) / (est[i + 1][0] - est[i][0]))),
    L = est[0].map((_, k) => catmull(e(i - 1)[k], e(i)[k], e(i + 1)[k], e(i + 2)[k], t));
  const c = [
      [0, L[2]],
      [L[1], L[2]],
      [L[3], L[4]],
      [L[5], L[6]],
      [0, L[7]]
    ],
    q = Math.max(1, Math.min(3, Math.floor(u) + 1)),
    v = u - q + 1,
    A = q === 1 ? [c[1][0] * 2 - c[2][0], c[1][1] * 2 - c[2][1]] : c[q - 1],
    E = c[q + 2] || [-c[3][0], c[3][1]];
  return [s * catmull(A[0], c[q][0], c[q + 1][0], E[0], v), catmull(A[1], c[q][1], c[q + 1][1], E[1], v), z];
};
/** Decalque: remendo fino que acompanha a lataria (faixas, vincos, frestas de porta e capô), nos dois lados. */
export const decalque = (pc, est, z0, z1, u0, u1, cor, ac, sobe = 0.005) => {
  const nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 0.13)),
    nu = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 0.16));
  for (const s of [-1, 1]) {
    const g = Array.from({ length: nz + 1 }, (_, i) =>
      Array.from({ length: nu + 1 }, (_, j) => {
        const z = z0 + ((z1 - z0) * i) / nz,
          u = u0 + ((u1 - u0) * j) / nu,
          e = 0.02,
          a = ponto(est, z + e, u, s),
          b = ponto(est, z - e, u, s),
          c = ponto(est, z, Math.min(2.999, u + e), s),
          d = ponto(est, z, u - e, s),
          p = ponto(est, z, u, s),
          v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
          w = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        let n = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
        const l = Math.hypot(...n) || 1,
          k = (n[0] * s + n[1] < 0 ? -1 : 1) / l;
        n = n.map(x => x * k);
        return [p.map((x, k) => x + n[k] * sobe), n];
      })
    );
    for (let i = 0; i < nz; i++)
      for (let j = 0; j < nu; j++) {
        const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
        if (s > 0) q.reverse();
        pc.quad(
          q.map(x => x[0]),
          q.map(x => x[1]),
          null,
          cor,
          ac
        );
      }
  }
};
// ---------- carros ----------
export const TINTA = ['#ffffff', { r: 0.2, m: 0.4, t: 1 }];
// ---------- vegetação (folha = superfície recortada por textura) ----------
export const tronco = (p, pts, r0, r1, c, n = 9) => {
  const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))),
    g = new T.TubeGeometry(cv, pts.length * 4, 1, n, false),
    P = g.attributes.position,
    k = pts.length * 4;
  for (let i = 0; i <= k; i++) {
    const o = cv.getPointAt(i / k),
      r = r0 + ((r1 - r0) * i) / k;
    for (let j = 0; j <= n; j++) {
      const q = i * (n + 1) + j;
      P.setXYZ(q, o.x + (P.getX(q) - o.x) * r, o.y + (P.getY(q) - o.y) * r, o.z + (P.getZ(q) - o.z) * r);
    }
  }
  p.por(g, c, { r: 0.95 });
};
/** Copa de cartões com normais esféricas. @param {number[][]} tufos [x, y, z, raio] */
export const copa = (f, tufos, c, porTufo, R) => {
  const centro = tufos.reduce((a, t) => [a[0] + t[0] / tufos.length, a[1] + t[1] / tufos.length, a[2] + t[2] / tufos.length], [0, 0, 0]);
  for (const [x, y, z, s] of tufos)
    for (let i = 0; i < porTufo; i++) {
      const a = R() * 3.14,
        b = (R() - 0.5) * 1.1,
        ox = (R() - 0.5) * s * 0.6,
        oy = (R() - 0.5) * s * 0.5,
        oz = (R() - 0.5) * s * 0.6,
        U = [Math.cos(a), 0, Math.sin(a)],
        V = [-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)],
        q = (u, v) => [x + ox + (U[0] * u + V[0] * v) * s, y + oy + (U[1] * u + V[1] * v) * s, z + oz + (U[2] * u + V[2] * v) * s],
        n = p => {
          const d = [p[0] - centro[0], (p[1] - centro[1]) * 1.2 + 0.5, p[2] - centro[2]],
            l = Math.hypot(...d) || 1;
          return d.map(v => v / l);
        },
        P = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)];
      f.quad(
        P,
        P.map(n),
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        ],
        c(R)
      );
    }
};
/** Itens da pista: um símbolo de cada, grande e legível de longe, dentro de um aro. As chaves são as de RF.ITENS. */
export const placaDe = (pts, h) => {
  const s = new T.Shape(pts.map(p => new T.Vector2(...p))),
    g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -h / 2);
  return g;
};
