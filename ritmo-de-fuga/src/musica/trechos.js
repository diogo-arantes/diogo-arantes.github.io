/*
 * TRECHOS — acha a batida de uma música ouvindo só pedaços dela: um principal, de 10 s ou mais, e outros curtos e distantes.
 * Garante: o principal dá andamento, "1" do compasso e desenho dos ataques; os outros esticam a régua, para a grade não escorregar no fim da música.
 * Nunca: ouve nada sozinho nem afirma firmeza que não mediu.
 *
 * @typedef {{inicio:number, batida:number, bpm:number, padrao?:number[]}} Marca  segundos da música; padrao = força média de cada semicolcheia do compasso, 0 a 1.
 * @typedef {Trecho & {subidas:Float32Array, media:number}} Medido
 * @typedef {{marca:Marca, nitidez:number[], escorrega:number}} Achado  nitidez = quanto os ataques se juntam em cima da grade, no principal e em cada extra (1 = nada); escorrega = segundos de erro que sobraram entre os trechos: alto quando o andamento varia.
 */
import { criarFFT, ouvir } from './ouvir.js';

const PASSO = 0.004;
/** Quanto o som cresce a cada 4 ms. @param {Trecho['audio']} audio */
const subidas = audio => {
  const N = 1024,
    fs = audio.sampleRate,
    x = audio.getChannelData(0),
    n = Math.floor((audio.length - N) / (PASSO * fs)),
    fft = criarFFT(N),
    mag = new Float32Array(N / 2),
    antes = new Float32Array(N / 2),
    v = new Float32Array(Math.max(0, n)),
    lim = Math.floor((9000 * N) / fs);
  for (let i = 0; i < n; i++) {
    fft(x, Math.round(i * PASSO * fs), mag);
    for (let k = 1; k < lim; k++) {
      const m = Math.log(1 + mag[k]);
      v[i] += Math.max(0, m - antes[k]) * (k < 8 ? 3 : 1);
      antes[k] = m;
    }
  }
  if (n) v[0] = 0;
  return v;
};
/** Desvio da grade a+b·i dentro de um trecho e o quanto ele é nítido (pico sobre média). @param {Medido} q @param {number} a @param {number} b */
const desvio = (q, a, b) => {
  const v = q.subidas,
    lado = Math.min(0.12, b / 4),
    n = Math.round(lado / 0.002),
    soma = new Float32Array(2 * n + 1);
  for (let i = Math.ceil((q.em + lado - a) / b); ; i++) {
    const t = a + b * i - q.em;
    if (t + lado >= v.length * PASSO) break;
    for (let j = -n; j <= n; j++) soma[j + n] += v[Math.max(0, Math.round((t + j * 0.002) / PASSO))];
  }
  const lisa = soma.map(
    (_, i) =>
      (soma[Math.max(0, i - 2)] + soma[Math.max(0, i - 1)] + soma[i] + soma[Math.min(2 * n, i + 1)] + soma[Math.min(2 * n, i + 2)]) / 5
  );
  let k = 0,
    m = 0;
  lisa.forEach((y, i) => {
    if (y > lisa[k]) k = i;
    m += y / lisa.length;
  });
  return { d: (k - n) * 0.002, nitidez: m > 0 ? lisa[k] / m : 0 };
};
/** Força dos ataques exatamente em cima da grade, com 6 ms de tolerância, sobre a média do trecho. @param {Medido} q @param {number} a @param {number} b */
const emCima = (q, a, b) => {
  const v = q.subidas;
  let s = 0,
    n = 0;
  for (let i = Math.ceil((q.em - a) / b); ; i++) {
    const k = Math.round((a + b * i - q.em) / PASSO);
    if (k + 2 >= v.length) break;
    if (k < 2) continue;
    s += 0.5 * v[k - 1] + v[k] + 0.5 * v[k + 1];
    n += 2;
  }
  return n ? s / n / (q.media || 1) : 0;
};
/** Força média de cada semicolcheia, do que se ouviu. @param {Compasso[]} compassos */
const padraoDe = compassos => {
  const v = Array(16).fill(0);
  for (const c of compassos) for (const g of c.golpes) v[g.passo] += g.forca / compassos.length;
  const topo = Math.max(...v) || 1;
  return v.map((y, i) => {
    const f = (0.95 * y) / topo;
    return i ? (f < 0.28 ? 0 : +f.toFixed(2)) : Math.max(0.8, +f.toFixed(2));
  });
};

/** Reta que passa pelas batidas: [início, segundos por batida]. @param {number[]} bt */
const reta = bt => {
  const mi = (bt.length - 1) / 2,
    mt = bt.reduce((s, t) => s + t, 0) / bt.length;
  let c = 0,
    d = 0;
  bt.forEach((t, i) => {
    c += (i - mi) * (t - mt);
    d += (i - mi) ** 2;
  });
  return [mt - (c / d) * mi, c / d];
};
/** Andamentos em que os ataques mais se repetem, do melhor ao pior, em segundos por batida. @param {Float32Array} v subidas */
const andamentos = v => {
  const m = v.reduce((s, y) => s + y, 0) / v.length,
    forca = f => {
      let re = 0,
        im = 0;
      const w = 2 * Math.PI * f * PASSO,
        c = Math.cos(w),
        s = Math.sin(w);
      let x = 1,
        y = 0;
      for (let i = 0; i < v.length; i++) {
        re += (v[i] - m) * x;
        im += (v[i] - m) * y;
        [x, y] = [x * c - y * s, x * s + y * c];
      }
      return Math.hypot(re, im);
    },
    /** @type {{b:number, f:number}[]} */ lista = [];
  for (let bpm = 64; bpm < 188; bpm *= 1.0008)
    lista.push({ b: 60 / bpm, f: forca(bpm / 60) + 0.7 * forca(bpm / 30) + 0.5 * forca(bpm / 15) });
  const picos = lista.filter((p, i) => p.f >= (lista[i - 1]?.f ?? 0) && p.f >= (lista[i + 1]?.f ?? 0)).sort((x, y) => y.f - x.f),
    saida = [];
  for (const p of picos) if (saida.length < 6 && saida.every(q => Math.abs(q / p.b - 1) > 0.012)) saida.push(p.b);
  return saida;
};
/** Abaixo disto, os ataques não se juntam em cima da grade: ou o andamento está errado, ou não há batida. Medido nas músicas de teste: certas, 1,5 ou mais; erradas, 1,3 ou menos. */
export const NITIDA = 1.4;

/** @param {Trecho} principal @param {Trecho[]} extras @returns {Achado} Lança Error se o principal for silencioso ou sem batida. */
export const acharMarca = (principal, extras) => {
  const e = ouvir(principal.audio, 6),
    medir = q => {
      const v = subidas(q.audio);
      return { ...q, subidas: v, media: v.reduce((s, y) => s + y, 0) / v.length };
    },
    p0 = medir(principal),
    /** Grade reta destas batidas, com o andamento afinado em até 1,5% para os ataques caírem em cima dela. @param {number[]} batidas */
    tentar = batidas => {
      const [a0, b0] = reta(batidas.map(t => t + principal.em)),
        meio = (batidas.length - 1) / 2;
      let melhor = { batidas, a: a0, b: b0, ...desvio(p0, a0, b0) };
      for (let k = -30; k <= 30; k++) {
        const b = b0 * (1 + k * 0.0005),
          a = a0 + (b0 - b) * meio,
          r = desvio(p0, a, b);
        if (r.nitidez > melhor.nitidez * 1.01) melhor = { batidas, a, b, ...r };
      }
      return melhor;
    };
  let g = tentar(e.batidas);
  if (g.nitidez < 1.5)
    for (const b of andamentos(p0.subidas)) {
      const h = tentar(e.seguir(b));
      if (h.nitidez > g.nitidez * 1.05) g = h;
    }
  /** Subdivisão em quartos contra subdivisão em terços, de -1 a 1. */
  const reto = h => {
    const em = f => emCima(p0, h.a + h.d + h.b * f, h.b),
      q = (em(0.25) + em(0.75)) / 2,
      z = (em(1 / 3) + em(2 / 3)) / 2;
    return (q - z) / (q + z || 1);
  };
  // batida cortada em terços costuma ser o andamento errado por 3/2, em cima de música que se corta em quartos
  if (reto(g) < -0.2) {
    const certas = [2 / 3, 4 / 3, 1.5].map(f => tentar(e.seguir(g.b * f))).filter(h => reto(h) > 0.15 && h.nitidez >= NITIDA);
    if (certas.length) g = certas.reduce((x, y) => (y.nitidez > x.nitidez ? y : x));
  }
  const n = g.batidas.length,
    meio = (n - 1) / 2,
    longe = extras.map(medir),
    base = g.d; // o mesmo medidor em todos os trechos: o vício dele se cancela
  // longe do principal, um erro mínimo de andamento vira meia batida: procura o que serve a todos os trechos ao mesmo tempo
  let { a, b } = g,
    nota = -1;
  if (longe.length)
    for (let k = -60; k <= 60; k++) {
      const y = g.b * (1 + k * 0.00005),
        x = g.a + (g.b - y) * meio,
        v =
          [p0, ...longe].reduce((s, q) => s + emCima(q, x + base, y), 0) *
          (1 - Math.abs(k) * 0.0005) *
          (Math.abs(60 / y - Math.round(60 / y)) < 0.005 ? 1.06 : 1); // bpm inteiro é o comum
      if (v > nota) [nota, a, b] = [v, x, y];
    }
  const nitidez = [g.nitidez],
    pontos = [{ i: meio, d: 0, w: 2 }];
  for (const q of longe) {
    const r = desvio(q, a, b);
    nitidez.push(r.nitidez);
    if (r.nitidez > 1.35)
      pontos.push({ i: (q.em + q.audio.length / q.audio.sampleRate / 2 - a) / b, d: r.d - base, w: Math.min(2, r.nitidez - 1) });
  }
  let escorrega = 0;
  if (pontos.length > 1) {
    const W = pontos.reduce((s, p) => s + p.w, 0),
      pi = pontos.reduce((s, p) => s + p.w * p.i, 0) / W,
      pd = pontos.reduce((s, p) => s + p.w * p.d, 0) / W,
      den = pontos.reduce((s, p) => s + p.w * (p.i - pi) ** 2, 0),
      db = den ? pontos.reduce((s, p) => s + p.w * (p.i - pi) * (p.d - pd), 0) / den : 0,
      da = pd - db * pi;
    escorrega = Math.max(...pontos.map(p => Math.abs(p.d - da - db * p.i)));
    a += da;
    b += db;
  }
  // bpm inteiro, comum em música gravada com metrônomo, só se quase não mexer nas pontas do que foi ouvido
  const redondo = 60 / Math.round(60 / b),
    is = pontos.map(p => p.i),
    [i0, i1] = [Math.min(0, ...is), Math.max(n - 1, ...is)],
    centro = (i0 + i1) / 2;
  if (Math.abs(redondo - b) * (i1 - centro) < 0.015) {
    a += (b - redondo) * centro;
    b = redondo;
  }
  const inicio = a + b * 4 * Math.ceil(-a / b / 4);
  return {
    marca: { inicio, batida: b, bpm: +(60 / b).toFixed(2), padrao: padraoDe(e.montar(g.batidas, '').compassos) },
    nitidez,
    escorrega
  };
};
