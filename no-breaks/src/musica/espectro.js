/*
 * ESPECTRO — transforma o áudio em medidas por quadro: ataques por região (bumbo, caixa, pratos), volume, brilho e notas.
 * Garante: só mede; todo tempo que entra ou sai é em segundos da música, já descontado o atraso da janela.
 * Nunca: decide batida, compasso ou refrão (isso é de compasso.js e forma.js).
 *
 * @typedef {{sampleRate:number, length:number, numberOfChannels:number, getChannelData:(c:number)=>Float32Array}} Audio
 * @typedef {ReturnType<typeof medir>} Espectro
 */
import { criarFFT } from './fft.js';

/** Faixas de frequência em que o som é medido, do grave ao agudo. */
export const NB = 20;
const PASSO_NOTA = 0.06;
/** Tom do áudio por comparação do perfil de alturas com os perfis de Krumhansl. @param {Float32Array} x @param {number} sr */
export const acharTom = (x, sr) => {
  const N = 4096,
    fft = criarFFT(N),
    mag = new Float32Array(N / 2),
    c = new Float64Array(12),
    passo = Math.max(N / 2, Math.floor((x.length - N) / 900));
  for (let i = 0; i + N < x.length; i += passo) {
    fft(x, i, mag);
    const q = new Float64Array(12);
    let s = 1e-9;
    for (let k = Math.ceil((110 * N) / sr); k < (1800 * N) / sr; k++)
      if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1]) {
        const v = Math.sqrt(mag[k]),
          a = mag[k - 1],
          b = mag[k + 1],
          d = (0.5 * (a - b)) / (a - 2 * mag[k] + b || 1),
          h = Math.round(69 + 12 * Math.log2(((k + d) * sr) / N / 440));
        q[((h % 12) + 12) % 12] += v;
        s += v;
      }
    for (let j = 0; j < 12; j++) c[j] += q[j] / s;
  }
  const M = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
    m = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
    med = v => {
      const a = v.reduce((s, y) => s + y, 0) / 12;
      return Array.from(v, y => y - a);
    },
    C = med(c);
  let mx = -9,
    r = { raiz: 0, menor: false };
  for (const menor of [false, true]) {
    const p = med(menor ? m : M),
      np = Math.hypot(...p),
      nc = Math.hypot(...C) || 1;
    for (let k = 0; k < 12; k++) {
      let s = 0;
      for (let j = 0; j < 12; j++) s += C[(j + k) % 12] * p[j];
      s /= np * nc;
      if (s > mx) {
        mx = s;
        r = { raiz: k, menor };
      }
    }
  }
  return r;
};
/** Divide cada quadro pela média dos `lado` quadros em volta: ataque fraco num trecho calmo vale tanto quanto forte num trecho cheio. @param {Float32Array} v @param {number} lado @param {number} teto */
const nivelar = (v, lado, teto) => {
  const n = v.length,
    soma = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) soma[i + 1] = soma[i] + v[i];
  return v.map((y, i) => {
    const a = Math.max(0, i - lado),
      b = Math.min(n, i + lado);
    return Math.min(teto, y / ((soma[b] - soma[a]) / (b - a) + 0.05));
  });
};

/** Notas que soam nos 0,19 s a partir de t: 12 do acorde e 12 do baixo (abaixo de 190 Hz), cada grupo com norma 1. */
const alturas = (fft, mag, x, sr, t) => {
  const h = new Float64Array(24);
  fft(x, Math.max(0, Math.round(t * sr)), mag);
  for (let i = Math.ceil((45 * 4096) / sr); i < (1300 * 4096) / sr; i++)
    if (mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) {
      const u = mag[i - 1],
        w = mag[i + 1],
        hz = ((i + (0.5 * (u - w)) / (u - 2 * mag[i] + w || 1)) * sr) / 4096,
        m = Math.round(69 + 12 * Math.log2(hz / 440));
      h[(((m % 12) + 12) % 12) + (hz < 190 ? 12 : 0)] += Math.sqrt(mag[i]);
    }
  for (let g = 0; g < 24; g += 12) {
    let s = 0;
    for (let j = 0; j < 12; j++) s += h[g + j] ** 2;
    s = Math.sqrt(s) || 1;
    for (let j = 0; j < 12; j++) h[g + j] /= s;
  }
  return h;
};

/** @param {Audio} audio @param {number} minimo segundos exigidos. Lança Error se for curto demais. */
export const medir = (audio, minimo) => {
  const red = Math.max(1, Math.round(audio.sampleRate / 22050)),
    sr = audio.sampleRate / red,
    total = Math.floor(Math.min(audio.length, audio.sampleRate * 420) / red);
  if (total / sr < minimo) throw new Error(`A música precisa ter pelo menos ${minimo} segundos.`);
  const x = new Float32Array(total);
  for (let c = 0; c < Math.min(2, audio.numberOfChannels); c++) {
    const d = audio.getChannelData(c);
    for (let i = 0; i < total; i++) {
      let s = 0;
      for (let j = 0; j < red; j++) s += d[i * red + j];
      x[i] += s / red;
    }
  }
  const N = 512,
    salto = Math.round(sr / 125),
    fps = sr / salto,
    n = Math.floor((total - N) / salto),
    fft = criarFFT(N),
    mag = new Float32Array(N / 2),
    lim = Array.from({ length: NB + 1 }, (_, i) => Math.round(1 + (N / 2 - 1) * ((40 ** (i / NB) - 1) / 39))).map((v, i) =>
      Math.max(v, i + 1)
    );
  const bandas = new Float32Array(n * NB),
    [ataque, corpo, medio, grave, forte, brilho] = Array.from({ length: 6 }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) {
    fft(x, i * salto, mag);
    let e = 0,
      al = 0;
    for (let b = 0; b < NB; b++) {
      let s = 0;
      for (let k = lim[b]; k < lim[b + 1]; k++) s += mag[k];
      bandas[i * NB + b] = Math.log(1 + (6 * s) / (lim[b + 1] - lim[b]));
      e += s;
      if (b > 11) al += s;
    }
    forte[i] = e;
    brilho[i] = al / (e + 1e-6);
    // ataque = quanto cada faixa cresce em relação às vizinhas de dois quadros antes: vibrato e notas que deslizam não contam
    if (i > 1)
      for (let b = 0; b < NB; b++) {
        const a = (i - 2) * NB + b,
          viz = Math.max(bandas[a], b ? bandas[a - 1] : 0, b < NB - 1 ? bandas[a + 1] : 0),
          d = Math.max(0, bandas[i * NB + b] - viz);
        ataque[i] += d * (b < 3 ? 1.8 : 1);
        if (b < 3) grave[i] += d;
        if (b < 14) corpo[i] += d * (b < 3 ? 1.8 : 1);
        if (b > 8 && b < 17) medio[i] += d;
      }
  }
  // batida seca de tambor sobe e some depressa; nota de baixo ou acorde sobe e fica. Vale o menor dos dois movimentos
  const estalo = (b0, b1, some) =>
    Float32Array.from({ length: n }, (_, i) => {
      if (i < 2 || i + some >= n) return 0;
      let s = 0;
      for (let b = b0; b < b1; b++) {
        const p = Math.max(bandas[i * NB + b], bandas[(i + 1) * NB + b]);
        s += Math.max(0, Math.min(p - bandas[(i - 2) * NB + b], p - bandas[(i + some) * NB + b]));
      }
      return s;
    });
  const desloca = N / 2 / sr - 0.0135; // centro da janela menos o adiantamento do fluxo, medido em cliques de teste
  const seg = i => i / fps + desloca,
    quadro = t => (t - desloca) * fps;
  // notas a cada 60 ms, em janelas de 0,19 s; as somas acumuladas dão a média de qualquer trecho sem refazer conta
  const fftG = criarFFT(4096),
    magG = new Float32Array(2048),
    nn = Math.max(1, Math.floor((total / sr - 0.186) / PASSO_NOTA)),
    somaN = new Float32Array((nn + 1) * 24),
    somaF = new Float32Array((n + 1) * NB);
  for (let q = 0; q < nn; q++) {
    const h = alturas(fftG, magG, x, sr, q * PASSO_NOTA);
    for (let k = 0; k < 24; k++) somaN[(q + 1) * 24 + k] = somaN[q * 24 + k] + h[k];
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < NB; k++) somaF[(i + 1) * NB + k] = somaF[i * NB + k] + bandas[i * NB + k];
  return {
    x,
    sr,
    dur: total / sr,
    n,
    fps,
    seg,
    quadro,
    /** log do volume de cada faixa: quadro * NB + faixa */ bandas,
    /** volume do quadro */ forte,
    /** parte do volume que é aguda */ brilho,
    /** ataques sem nivelar */ ataque,
    grave,
    /** ataques nivelados: tudo, tambores e notas sem os pratos, só graves, só médios */
    env: nivelar(ataque, 90, 5),
    envC: nivelar(corpo, 250, 6),
    envG: nivelar(grave, 250, 6),
    envX: nivelar(medio, 250, 6),
    /** batidas secas: do bumbo e da caixa */ bumbo: estalo(0, 3, 10),
    caixa: estalo(8, 17, 8),
    /** Pico interpolado do ataque perto de t: [instante, força]. @param {number} t @param {number} raio @param {Float32Array} arr @returns {[number, number]} */
    pico(t, raio, arr) {
      const c = Math.round(quadro(t)),
        w = Math.round(raio * fps);
      let j = c;
      for (let i = Math.max(1, c - w); i <= Math.min(n - 2, c + w); i++) if (!(arr[j] >= arr[i])) j = i;
      const a = arr[j - 1] || 0,
        b = arr[j] || 0,
        d = arr[j + 1] || 0,
        den = a - 2 * b + d;
      return [seg(j + (den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - d)) / den)) : 0)), b];
    },
    /** Média de uma medida entre dois instantes. @param {number} a @param {number} b @param {Float32Array} v */
    media(a, b, v) {
      let s = 0,
        c = 0;
      for (let i = Math.max(0, Math.round(quadro(a))); i < Math.min(n, quadro(b)); i++, c++) s += v[i];
      return c ? s / c : 0;
    },
    /**
     * O quanto a música muda exatamente em t, comparando `w` segundos antes e depois: [notas, timbre].
     * Janela curta acha a troca de acorde; janela longa, a entrada e a saída de instrumentos. @param {number} t @param {number} w @returns {[number, number]}
     */
    mudanca(t, w) {
      const parte = (soma, larg, a, b) => {
          const v = new Float64Array(larg),
            i = Math.max(0, Math.min(soma.length / larg - 1, a)),
            j = Math.max(i, Math.min(soma.length / larg - 1, b));
          for (let k = 0; k < larg; k++) v[k] = (soma[j * larg + k] - soma[i * larg + k]) / Math.max(1, j - i);
          return v;
        },
        cos = (u, v, i, f) => {
          let s = 0,
            a = 1e-6,
            b = 1e-6;
          for (let k = i; k < f; k++) {
            s += u[k] * v[k];
            a += u[k] ** 2;
            b += v[k] ** 2;
          }
          return s / Math.sqrt(a * b);
        },
        na = x => Math.round((x - 0.093) / PASSO_NOTA),
        qa = x => Math.round(quadro(x)),
        n1 = parte(somaN, 24, na(t - w), na(t)),
        n2 = parte(somaN, 24, na(t), na(t + w)),
        f1 = parte(somaF, NB, qa(t - w), qa(t)),
        f2 = parte(somaF, NB, qa(t), qa(t + w));
      let d = 0;
      for (let k = 0; k < NB; k++) d += (f2[k] - f1[k]) ** 2;
      return [2 - cos(n1, n2, 0, 12) - cos(n1, n2, 12, 24), d];
    },
    /** Timbre médio entre dois instantes: volume (log) em cada faixa. @param {number} a @param {number} b */
    timbre(a, b) {
      const i = Math.max(0, Math.min(n, Math.round(quadro(a)))),
        j = Math.max(i, Math.min(n, Math.round(quadro(b))));
      return Float64Array.from({ length: NB }, (_, k) => (somaF[j * NB + k] - somaF[i * NB + k]) / Math.max(1, j - i));
    },
    /** Notas médias entre dois instantes: 12 do acorde e 12 do baixo. @param {number} a @param {number} b */
    notas(a, b) {
      const m = somaN.length / 24 - 1,
        i = Math.max(0, Math.min(m, Math.round((a - 0.06) / PASSO_NOTA))),
        j = Math.max(i, Math.min(m, Math.round((b - 0.12) / PASSO_NOTA)));
      return Float64Array.from({ length: 24 }, (_, k) => (somaN[j * 24 + k] - somaN[i * 24 + k]) / Math.max(1, j - i));
    }
  };
};
