/*
 * FORMA — lê o desenho da música em cima da grade: em que partes ela se divide, onde entra cada refrão, onde a bateria repica e vira.
 * Garante: toda parte e todo refrão começam num "1"; repique só é anotado onde quatro ou mais ataques seguidos soam de verdade e fogem do costume dos compassos vizinhos.
 * Nunca: mexe na batida. Não toma o rufo que anuncia o refrão pelo refrão.
 *
 * @typedef {import('./espectro.js').Espectro} Espectro
 * @typedef {{a:number, b:number, centro:number[], energia:number}} Parte  compassos [a, b); centro = compasso típico; energia de 0 a 1 em relação à própria música
 */
import { NB } from './espectro.js';

const meio = v => {
  const o = [...v].sort((a, b) => a - b);
  return o.length ? (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2 : 0;
};
const longe = (a, b, ate = a.length) => {
  let s = 0;
  for (let k = 0; k < ate; k++) s += (a[k] - b[k]) ** 2;
  return Math.sqrt(s);
};
/** Onde cada valor fica entre o trecho mais vazio e o mais cheio da música. @param {number[]} v */
const escalar = v => {
  const o = [...v].sort((a, b) => a - b),
    a = o[Math.floor(o.length * 0.08)],
    b = o[Math.floor(o.length * 0.95)];
  return v.map(y => Math.max(-0.2, Math.min(1.15, (y - a) / (b - a + 1e-6))));
};

/** Retrato de cada compasso: timbre comparado com o resto da música, e no fim o quanto ele é cheio. @param {Espectro} E @param {number[]} uns início de cada compasso */
const retratar = (E, uns) => {
  const fim = i => uns[i + 1] ?? E.dur,
    F = uns.map((t, i) => E.timbre(t, fim(i))),
    faixa = (de, ate) => escalar(F.map(f => f.slice(de, ate).reduce((s, y) => s + y, 0))),
    volume = escalar(uns.map((t, i) => E.media(t, fim(i), E.forte))),
    [cheio, grave, agudo] = [faixa(0, NB), faixa(0, 3), faixa(10, NB)],
    energia = uns.map((_, i) => 0.35 * cheio[i] + 0.35 * volume[i] + 0.15 * grave[i] + 0.15 * agudo[i]),
    media = Array.from({ length: NB }, (_, k) => F.reduce((s, f) => s + f[k], 0) / F.length),
    desvio = media.map((m, k) => Math.sqrt(F.reduce((s, f) => s + (f[k] - m) ** 2, 0) / F.length)),
    geral = desvio.reduce((s, d) => s + d, 0) / NB + 1e-6;
  return {
    energia,
    Z: F.map((f, i) => [...Array.from(f, (y, k) => (y - media[k]) / (0.5 * (desvio[k] + geral)) / Math.sqrt(NB)), (energia[i] - 0.6) * 1.2])
  };
};

/** Corta a música em partes de compassos parecidos, pelo menor custo total; prefere partes de 8, 4 ou 2 compassos. @param {number[][]} Z @param {number[]} energia @param {number} custo de abrir uma parte @returns {Parte[]} */
const cortar = (Z, energia, custo) => {
  const B = Z.length,
    centro = (i, j) => Z[0].map((_, k) => meio(Z.slice(i, j).map(z => z[k]))),
    menor = Array(B + 1).fill(Infinity),
    de = Array(B + 1).fill(0);
  menor[0] = 0;
  for (let j = 1; j <= B; j++)
    for (let i = Math.max(0, j - 32); i < j; i++) {
      const c = centro(i, j),
        n = j - i;
      let v = menor[i] + custo * (n % 8 === 0 ? 0.75 : n % 4 === 0 ? 0.85 : n % 2 === 0 ? 1 : 1.25) + (n < 2 ? 1.2 : 0);
      for (let k = i; k < j && v < menor[j]; k++) v += Math.min(1.6, longe(Z[k], c));
      if (v < menor[j]) {
        menor[j] = v;
        de[j] = i;
      }
    }
  const /** @type {Parte[]} */ P = [];
  for (let j = B; j > 0; j = de[j]) P.unshift({ a: de[j], b: j, centro: centro(de[j], j), energia: meio(energia.slice(de[j], j)) });
  return P;
};

/** Quais partes são refrão: o grupo de partes parecidas mais cheio que dura e, de preferência, volta. @param {Parte[]} P @param {number} folga quanto duas partes parecidas podem diferir @returns {boolean[]} */
const marcarRefrao = (P, folga) => {
  const parecida = (p, q) => longe(p.centro, q.centro) < folga,
    dura = p => p.b - p.a >= 3;
  let topo = P[0],
    melhor = -Infinity;
  for (const p of P.filter(dura)) {
    const g = P.filter(q => q.b - q.a >= 2 && parecida(q, p)),
      total = g.reduce((s, q) => s + q.b - q.a, 0),
      vezes = g.filter((q, i) => !i || q.a > g[i - 1].b + 1).length,
      v = p.energia + 0.08 * Math.min(3, vezes) + 0.1 * Math.min(1, total / 16);
    if (v > melhor) {
      melhor = v;
      topo = p;
    }
  }
  return P.map(p => dura(p) && parecida(p, topo) && p.energia > topo.energia - 0.2);
};

/** O refrão de verdade começa depois do rufo que o anuncia: cheio e agudo, mas sem o grave do refrão. Devolve o compasso em que ele entra. @param {number[][]} Z @param {Parte} p */
const entrada = (Z, p) => {
  const G = 11, // só as faixas graves e médias
    ini = Math.min(p.b - 1, p.a + 4),
    corpo = Z.slice(ini, Math.min(Z.length, Math.max(p.b, ini + 2), ini + 8)),
    alvo = corpo[0].map((_, k) => meio(corpo.map(z => z[k]))),
    vago = meio(corpo.map(z => longe(z, alvo, G))),
    d = k => longe(Z[k], alvo, G);
  let em = p.a,
    maior = 0.12,
    antes = d(p.a);
  for (let k = p.a + 1; k <= Math.min(Z.length - 1, p.a + 4); k++) {
    const cai = Math.max(antes - d(k) - vago * 0.5, d(k - 1) - d(k) - 0.6) - ((k - p.a) % 2 ? 0.08 : 0);
    if (cai > maior) {
      maior = cai;
      em = k;
    }
    antes = Math.min(antes, d(k));
  }
  return em;
};

/**
 * Partes da música, com o nome e a energia de cada uma, e o instante em que entra cada refrão (no máximo cinco, separados por 18 s ou mais).
 * `frase` = compasso, de 0 a 3, em que começam as frases de quatro.
 * @param {Espectro} E @param {number[]} bt batidas, começando num "1" @returns {{secoes:Secao[], quedas:number[], frase:number}}
 */
export const dividir = (E, bt) => {
  const uns = bt.filter((_, i) => i % 4 === 0 && i + 4 < bt.length);
  if (uns.length < 8) return { secoes: [{ t: 0, nome: 'Embalo', energia: 0.7 }], quedas: [], frase: 0 };
  const { Z, energia } = retratar(E, uns),
    // música de energia quase igual do começo ao fim esconde o refrão: aí vale olhar mais de perto
    olhar = ([custo, folga]) => {
      const P = cortar(Z, energia, custo);
      return { P, refrao: marcarRefrao(P, folga) };
    },
    parte = o => o.P.reduce((s, p, i) => s + (o.refrao[i] ? p.b - p.a : 0), 0) / uns.length,
    longeDela = olhar([1.15, 0.45]),
    { P, refrao } = parte(longeDela) > 0.55 ? olhar([0.55, 0.3]) : longeDela,
    /** @type {{t:number, e:number}[]} */ entradas = [];
  P.forEach((p, i) => {
    if (!refrao[i] || refrao[i - 1] || !p.a) return;
    const k = entrada(Z, p);
    if (k > p.a) {
      // o rufo passa a ser o fim da parte anterior
      if (P[i - 1]) P[i - 1].b = k;
      p.a = k;
    }
    entradas.push({ t: uns[k], e: p.energia + 0.02 * (p.b - p.a) });
  });
  const quedas = [];
  for (const c of [...entradas].sort((a, b) => b.e - a.e))
    if (quedas.length < 5 && quedas.every(t => Math.abs(t - c.t) > 18)) quedas.push(c.t);
  quedas.sort((a, b) => a - b);
  // frases: as partes e os refrões começam quase sempre no primeiro compasso de uma
  const votos = [0, 0, 0, 0];
  P.forEach((p, i) => {
    if (i) votos[p.a % 4] += refrao[i] && !refrao[i - 1] ? 2 : 1;
  });
  /** @type {Secao[]} */ const secoes = [];
  const plana = Math.max(...P.map(p => p.energia)) - Math.min(...P.map(p => p.energia)) < 0.15;
  P.forEach((p, i) => {
    const en = plana ? 0.7 : Math.max(0.25, Math.min(1, 0.25 + 0.75 * p.energia)),
      nome = refrao[i] ? 'Refrão' : en > 0.82 ? 'Pico' : en > 0.5 ? 'Embalo' : 'Calmaria',
      ult = secoes[secoes.length - 1];
    if (ult?.nome === nome) return;
    secoes.push({ t: ult ? uns[p.a] : 0, nome, energia: en });
  });
  return { secoes, quedas, frase: votos.indexOf(Math.max(...votos)) };
};

/** Repiques: quatro ou mais semicolcheias seguidas que soam, onde os compassos vizinhos não têm; é mais fácil aceitar os que desembocam no "1". @param {Espectro} E @param {number[]} bt @returns {Repique[]} */
export const acharRepiques = (E, bt) => {
  const T = [];
  for (let i = 0; i + 4 < bt.length; i += 4)
    T.push(
      Array.from({ length: 16 }, (_, s) => {
        const b = i + (s >> 2),
          t = bt[b] + ((bt[b + 1] - bt[b]) * (s % 4)) / 4,
          [em, x] = E.pico(t, 0.025, E.envX);
        return { t: em, f: (x + E.pico(t, 0.025, E.envC)[1] + E.pico(t, 0.025, E.env)[1]) / 3 };
      })
    );
  const /** @type {Repique[]} */ R = [];
  T.forEach((v, k) => {
    const viz = T.slice(Math.max(0, k - 4), k + 5).filter(y => y !== v),
      costume = v.map((_, s) => viz.map(y => y[s].f).sort((a, b) => a - b)[viz.length >> 1] || 0);
    for (let s = 0; s < 13; s++) {
      let e = s;
      while (e < 16 && v[e].f > 1.8) e++;
      const nova = i => v[i].f > costume[i] * 1.1 + (e > 14 ? 0.3 : 1.3);
      let ini = s;
      while (e - ini > 4 && !nova(ini)) ini++;
      const toques = v.slice(ini, e);
      if (toques.length >= 4 && toques.filter((_, i) => nova(ini + i)).length >= Math.max(2, toques.length * 0.3))
        R.push({ toques: toques.map(x => x.t), fim: e > 14 ? (T[k + 1]?.[0].t ?? v[15].t) : v[Math.min(15, Math.ceil(e / 4) * 4)].t });
      s = Math.max(s, e);
    }
  });
  return R;
};
