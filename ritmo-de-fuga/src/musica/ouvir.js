/*
 * OUVIR — acha andamento, "1" do compasso, viradas, repiques e refrões de um áudio importado.
 * Garante: devolve o mesmo contrato `Musica` das faixas compostas; nada sai do aparelho.
 * Nunca: inventa ataques: curva só nasce de som que existe.
 */

/** FFT real de N potência de 2; devolve função que escreve magnitudes (N/2) em `saida`. */
export const criarFFT = N => {
  const cos = new Float32Array(N / 2),
    sen = new Float32Array(N / 2),
    jan = new Float32Array(N),
    rev = new Uint32Array(N),
    re = new Float32Array(N),
    im = new Float32Array(N),
    bits = Math.log2(N);
  for (let i = 0; i < N; i++) {
    let x = 0;
    for (let b = 0; b < bits; b++) x |= ((i >> b) & 1) << (bits - 1 - b);
    rev[i] = x;
    jan[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    if (i < N / 2) {
      cos[i] = Math.cos((2 * Math.PI * i) / N);
      sen[i] = -Math.sin((2 * Math.PI * i) / N);
    }
  }
  return (x, ini, saida) => {
    for (let i = 0; i < N; i++) {
      const j = rev[i];
      re[i] = (x[ini + j] || 0) * jan[j];
      im[i] = 0;
    }
    for (let t = 2; t <= N; t *= 2)
      for (let h = t / 2, p = N / t, i = 0; i < N; i += t)
        for (let j = 0; j < h; j++) {
          const a = i + j,
            b = a + h,
            c = cos[j * p],
            s = sen[j * p],
            xr = re[b] * c - im[b] * s,
            xi = re[b] * s + im[b] * c;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
    for (let i = 0; i < N / 2; i++) saida[i] = Math.hypot(re[i], im[i]);
  };
};
/** Tom do áudio por comparação do perfil de alturas com os perfis de Krumhansl. @param {Float32Array} x @param {number} sr */
const acharTom = (x, sr) => {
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
/**
 * Extrai pulso, compasso, ataques e seções de um áudio importado.
 * Método: fluxo espectral por bandas -> andamento por autocorrelação -> batidas por programação dinâmica
 * -> bumbo escolhe batida ou contratempo -> reta única se o andamento for constante -> manobras coladas no ataque real.
 * @param {{sampleRate:number, length:number, numberOfChannels:number, getChannelData:(c:number)=>Float32Array}} audio
 * @param {number} [minimo] segundos de áudio exigidos; com menos de 20, só andamento e batida são confiáveis
 * @returns {Escuta}  Lança Error se o áudio for curto demais ou silencioso.
 *
 * @typedef {{duracao:number, fps:number, onda:Float32Array, batidas:number[], firmeza:number, montar:(batidas:number[], titulo:string)=>Musica, seguir:(batida:number)=>number[], bater:(toques:number[])=>number[]}} Escuta
 *   onda = volume de 0 a 1 por quadro; firmeza = fração das batidas que caem num ataque real;
 *   montar = gera a Musica com a grade dada; seguir = refaz a grade com este andamento, em segundos por batida; bater = refaz a grade seguindo o ritmo que a pessoa marcou (segundos da música).
 */
export const ouvir = (audio, minimo = 20) => {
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
    mag = new Float32Array(N / 2);
  const NB = 20,
    lim = Array.from({ length: NB + 1 }, (_, i) => Math.round(1 + (N / 2 - 1) * ((40 ** (i / NB) - 1) / 39))).map((v, i) =>
      Math.max(v, i + 1)
    );
  const bandas = new Float32Array(n * NB),
    corpo = new Float32Array(n),
    caixa = new Float32Array(n),
    forte = new Float32Array(n),
    ataque = new Float32Array(n),
    grave = new Float32Array(n),
    brilho = new Float32Array(n);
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
    if (i > 1)
      for (let b = 0; b < NB; b++) {
        const a = (i - 2) * NB + b,
          viz = Math.max(bandas[a], b ? bandas[a - 1] : 0, b < NB - 1 ? bandas[a + 1] : 0),
          d = Math.max(0, bandas[i * NB + b] - viz);
        ataque[i] += d * (b < 3 ? 1.8 : 1);
        if (b < 3) grave[i] += d;
        if (b < 14) corpo[i] += d * (b < 3 ? 1.8 : 1);
        if (b > 8 && b < 17) caixa[i] += d;
      }
  }
  const desloca = N / 2 / sr - 0.0135; // centro da janela menos o adiantamento do fluxo, medido em cliques de teste
  const seg = i => i / fps + desloca,
    quadro = t => (t - desloca) * fps;
  const soma = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) soma[i + 1] = soma[i] + ataque[i];
  const env = ataque.map((v, i) => {
    const a = Math.max(0, i - 90),
      b = Math.min(n, i + 90);
    return Math.min(5, v / ((soma[b] - soma[a]) / (b - a) + 0.05));
  });
  const somaC = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) somaC[i + 1] = somaC[i] + corpo[i];
  /* tambores e notas, sem os pratos */ const envC = corpo.map((v, i) => {
    const a = Math.max(0, i - 250),
      b = Math.min(n, i + 250);
    return Math.min(6, v / ((somaC[b] - somaC[a]) / (b - a) + 0.05));
  });
  const somaX = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) somaX[i + 1] = somaX[i] + caixa[i];
  /* caixa e tons: médios-agudos */ const envX = caixa.map((v, i) => {
    const a = Math.max(0, i - 250),
      b = Math.min(n, i + 250);
    return Math.min(6, v / ((somaX[b] - somaX[a]) / (b - a) + 0.05));
  });
  // andamento: um pulso verdadeiro também se repete a cada 2, 4 e 8 batidas
  let me = 0;
  for (const v of env) me += v / n;
  const ac = Float32Array.from({ length: Math.ceil(fps * 8.2) + 3 }, (_, l) => {
    let s = 0;
    if (l) for (let i = l; i < n; i++) s += (env[i] - me) * (env[i - l] - me);
    return s / Math.max(1, n - l);
  });
  const em = l => {
    const i = Math.floor(l),
      f = l - i;
    return ac[i] * (1 - f) + (ac[i + 1] ?? 0) * f;
  };
  let melhor = 0,
    periodo = fps / 2;
  for (let lag = (fps * 60) / 190; lag <= fps; lag += 0.05) {
    const v =
      (em(lag) + em(lag * 2) + 1.5 * em(lag * 4) + 1.5 * em(lag * 8)) * Math.exp(-0.5 * (Math.log2(lag / ((fps * 60) / 122)) / 0.7) ** 2);
    if (v > melhor) {
      melhor = v;
      periodo = lag;
    }
  }
  if (!(melhor > 0)) throw new Error('Não encontrei uma batida nesse arquivo.');
  // pico interpolado do ataque perto de t: [instante, força]
  const pico = (t, raio, arr = env) => {
    const c = Math.round(quadro(t)),
      w = Math.round(raio * fps);
    let j = c;
    for (let i = Math.max(1, c - w); i <= Math.min(n - 2, c + w); i++) if (!(arr[j] >= arr[i])) j = i;
    const a = arr[j - 1] || 0,
      b = arr[j] || 0,
      d = arr[j + 1] || 0,
      den = a - 2 * b + d;
    return [seg(j + (den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - d)) / den)) : 0)), b];
  };
  // reta por mínimos quadrados ponderados pela força do ataque: [início, segundos por batida]
  const reta = v => {
    let w = 0,
      a = 0,
      b = 0,
      aa = 0,
      ab = 0;
    for (const m of v) {
      w += m.f;
      a += m.f * m.i;
      b += m.f * m.t;
      aa += m.f * m.i * m.i;
      ab += m.f * m.i * m.t;
    }
    const d = w * aa - a * a;
    if (!(d > 0)) return null;
    const s = (w * ab - a * b) / d;
    return [(b - s * a) / w, s];
  };
  const dur = total / sr;
  /** Segue as batidas com período `per` (quadros). `toques`: a fase vem da pessoa; sem eles, bumbo e harmonia decidem. `rascunho`: pula a parte cara, para comparar andamentos. */
  const rastrear = (per, toques = null, rascunho = false) => {
    const nota = new Float32Array(n),
      volta = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) {
      let mx = 0,
        de = -1;
      for (let j = Math.max(0, Math.round(i - per * 1.4)); j <= i - per * 0.7; j++) {
        const v = nota[j] - 110 * Math.log((i - j) / per) ** 2;
        if (v > mx) {
          mx = v;
          de = j;
        }
      }
      nota[i] = env[i] + mx;
      volta[i] = de;
    }
    let k = n - 1;
    for (let i = Math.max(0, Math.round(n - per * 1.5)); i < n; i++) if (nota[i] > nota[k]) k = i;
    let bt = [];
    for (; k >= 0; k = volta[k]) bt.unshift(seg(k));
    const q0 = per / fps;
    if (toques) {
      // distância média entre toque e batida, arredondada a um quarto de batida: tolera a imprecisão da mão
      let cs = 0,
        sn = 0;
      for (const t of toques) {
        const b = bt.reduce((m, x) => (Math.abs(x - t) < Math.abs(m - t) ? x : m), bt[0]),
          g = ((t - b) / q0) * 6.28318;
        cs += Math.cos(g);
        sn += Math.sin(g);
      }
      const d = Math.round((Math.atan2(sn, cs) / 6.28318) * 4) / 4;
      if (d) bt = bt.map(t => t + d * q0);
    } else {
      // bumbo e troca de acorde decidem entre a batida e o contratempo
      const bate = d => bt.reduce((s, t) => s + pico(t + d, 0.03, grave)[1] + 0.35 * pico(t + d, 0.03)[1], 0),
        muda = d => {
          const v = [0, 0, 0, 0];
          for (let i = 1; i < bt.length - 1; i++) v[i % 4] += troca(bt[i] + d) * (0.3 + Math.min(1, pico(bt[i] + d, 0.03)[1] / 3));
          return Math.max(...v);
        };
      if (Math.log(bate(q0 / 2) / bate(0)) + (rascunho ? 0 : 2.2 * Math.log(muda(q0 / 2) / muda(0))) > 0.05) bt = bt.map(t => t + q0 / 2);
    }
    // se quase tudo couber numa reta, o andamento é constante e a grade fica exata; senão, acompanha a variação
    const med = bt.map((t, i) => {
      const [p, f] = pico(t, 0.04);
      return { i, t: f > 0.8 ? p : t, f: f + 0.05 };
    });
    let L = reta(med);
    if (L) {
      const l0 = L;
      L = reta(med.filter(m => Math.abs(m.t - l0[0] - l0[1] * m.i) < 0.06)) || L;
    }
    const l1 = L,
      fixo = !!l1 && med.filter(m => Math.abs(m.t - l1[0] - l1[1] * m.i) < 0.035).length / med.length > 0.72;
    bt = med.map((m, i) => {
      if (fixo && l1) return l1[0] + l1[1] * i;
      const v = reta(med.slice(Math.max(0, i - 4), i + 5));
      return v ? v[0] + v[1] * i : m.t;
    });
    const q = fixo && l1 ? l1[1] : (bt[bt.length - 1] - bt[0]) / (bt.length - 1);
    while (bt[0] - q > 0) bt.unshift(bt[0] - q);
    bt = bt.filter(t => t > -0.02 && t < dur);
    while (bt[bt.length - 1] + q < dur) bt.push(bt[bt.length - 1] + q);
    if (rascunho) return bt;
    bt = bt.slice(acharUm(bt));
    if (toques || q > 0.4) return bt;
    // andamento muito rápido pode ser uma música lenta contada em dobro: se só um "1" sim, outro não, traz mudança, o compasso real é o dobro
    const R = retrato(bt),
      v = [0, 0];
    for (let i = 4; i < bt.length - 4; i += 4) v[(i / 4) % 2] += troca(bt[i]) + 0.5 * (R.length ? mudanca(R, i, 4) : 0);
    const c = v[0] >= v[1] ? 0 : 1;
    return v[c] > v[1 - c] * 1.7 ? bt.slice(c * 4).filter((_, i) => i % 2 === 0) : bt;
  };
  // retrato de cada batida: alturas (acorde e baixo) e timbre, para achar onde a música muda
  const fftG = criarFFT(4096),
    magG = new Float32Array(2048);
  /** Alturas que soam a partir da amostra `ini`: 12 do acorde e 12 do baixo, cada grupo com norma 1. */
  const alturas = ini => {
    const h = new Float64Array(24);
    fftG(x, Math.max(0, Math.round(ini)), magG);
    for (let i = Math.ceil((45 * 4096) / sr); i < (1300 * 4096) / sr; i++)
      if (magG[i] > magG[i - 1] && magG[i] >= magG[i + 1]) {
        const u = magG[i - 1],
          w = magG[i + 1],
          hz = ((i + (0.5 * (u - w)) / (u - 2 * magG[i] + w || 1)) * sr) / 4096,
          m = Math.round(69 + 12 * Math.log2(hz / 440));
        h[(((m % 12) + 12) % 12) + (hz < 190 ? 12 : 0)] += Math.sqrt(magG[i]);
      }
    for (let g = 0; g < 24; g += 12) {
      let s = 0;
      for (let j = 0; j < 12; j++) s += h[g + j] ** 2;
      s = Math.sqrt(s) || 1;
      for (let j = 0; j < 12; j++) h[g + j] /= s;
    }
    return h;
  };
  /** Quanto o acorde e o baixo mudam exatamente em t. */
  const troca = t => {
    const a = alturas(t * sr - 4096 - 0.005 * sr),
      b = alturas((t + 0.01) * sr);
    let s = 2;
    for (let j = 0; j < 24; j++) s -= a[j] * b[j];
    return s;
  };
  const retrato = bt =>
    bt.map((t, k) => {
      const h = alturas((t + 0.02) * sr),
        f = new Float64Array(NB);
      const a = Math.max(0, Math.round(quadro(t))),
        b = Math.min(n, Math.round(quadro(bt[k + 1] ?? t + 0.5)));
      for (let i = a; i < b; i++) for (let j = 0; j < NB; j++) f[j] += bandas[i * NB + j] / Math.max(1, b - a);
      return { h, f };
    });
  /** Mudança de timbre e volume entre os `v` tempos antes e depois da batida i. */
  const mudanca = (R, i, v) => {
    if (i < v || i + v > R.length) return 0;
    let s = 0;
    for (let j = 0; j < NB; j++) {
      let a = 0,
        b = 0;
      for (let k = 0; k < v; k++) {
        a += R[i - 1 - k].f[j];
        b += R[i + k].f[j];
      }
      s += ((b - a) / v) ** 2;
    }
    return s;
  };
  /** Primeiro tempo do compasso (0..3): troca de acorde, entrada de partes, caixa no 2 e no 4, bumbo no 1. */
  const acharUm = bt => {
    const R = retrato(bt),
      H = [0, 0, 0, 0],
      L = [0, 0, 0, 0],
      S = [0, 0, 0, 0],
      G = [0, 0, 0, 0];
    for (let i = 1; i < bt.length - 1; i++) {
      let c = 0,
        b = 0;
      for (let j = 0; j < 12; j++) {
        c += R[i].h[j] * R[i - 1].h[j];
        b += R[i].h[12 + j] * R[i - 1].h[12 + j];
      }
      H[i % 4] += 1 - c + (1 - b);
      L[i % 4] += mudanca(R, i, 4);
      const cx = pico(bt[i], 0.03, caixa)[1],
        g = pico(bt[i], 0.03, grave)[1];
      G[i % 4] += g;
      S[(i + 3) % 4] += cx;
      S[(i + 1) % 4] += cx;
      S[i % 4] -= cx * 0.5;
      S[(i + 2) % 4] -= cx * 0.5;
    }
    const rel = v => {
        const m = (v[0] + v[1] + v[2] + v[3]) / 4,
          d = v.reduce((s, y) => s + Math.abs(y), 0) / 4 + 1e-6;
        return v.map(y => (y - m) / d);
      },
      [h, l, s, g] = [H, L, S, G].map(rel),
      nota = [0, 1, 2, 3].map(k => h[k] * 1.6 + l[k] * 1.2 + s[k] * 0.35 + g[k] * 0.4);
    return nota.indexOf(Math.max(...nota));
  };
  const media = (a, b, v) => {
    let s = 0,
      c = 0;
    for (let i = Math.max(0, Math.round(quadro(a))); i < Math.min(n, quadro(b)); i++, c++) s += v[i];
    return c ? s / c : 0;
  };
  const escala = acharTom(x, sr);
  const montar = (bt, titulo) => {
    const secoes = [],
      q = (bt[bt.length - 1] - bt[0]) / (bt.length - 1),
      R = retrato(bt);
    // a frase de quatro compassos começa onde a música mais muda; janelas de 4 compassos anulam o vaivém dos acordes
    const fr = [0, 0, 0, 0];
    for (let i = 4; i < bt.length - 4; i += 4) {
      const m = mudanca(R, i, Math.min(16, i, bt.length - i));
      fr[(i / 4) % 4] += (i >= 16 ? m * m : m * m * 0.3) + 0.15 * mudanca(R, i, 8);
    }
    const f0 = fr.indexOf(Math.max(...fr));
    /** @type {Compasso[]} */ const compassos = [];
    for (let i = 0; i + 4 < bt.length; i += 4) {
      const golpes = [];
      for (let s = 0; s < 16; s++) {
        const b = i + (s >> 2),
          g = bt[b] + ((bt[b + 1] - bt[b]) * (s % 4)) / 4,
          [p, f] = pico(g, 0.03),
          c = pico(g, 0.03, envC)[1];
        if (f > 1.1 || c > 1.6)
          golpes.push({
            passo: s,
            t: p,
            forca: Math.min(1, f * 0.08 + c * 0.15),
            altura: 60 + media(p, p + 0.12, brilho) * 40,
            dur: q / 2
          });
      }
      compassos.push({ t: bt[i], dur: bt[i + 4] - bt[i], frase: (((i / 4 - f0) % 4) + 4) % 4, golpes, virada: 16 });
    }
    // virada de bateria: a segunda metade do compasso soa bem mais cheia que a dos vizinhos
    const cheia = (c, de) => c.golpes.reduce((s, g) => s + (g.passo >= de && g.passo < de + 4 ? g.forca : 0), 0);
    compassos.forEach((c, i) => {
      const viz = compassos.slice(Math.max(0, i - 4), i + 5).filter(v => v !== c),
        acima = de => {
          const v = viz.map(y => cheia(y, de)).sort((a, b) => a - b),
            m = v[v.length >> 1] || 0;
          return cheia(c, de) - m > 0.42 - (c.frase === 3 ? 0.14 : 0) && cheia(c, de) > m * 1.22;
        };
      if (acima(12)) c.virada = acima(8) ? 8 : 12;
    });
    // repiques: quatro ou mais semicolcheias seguidas com ataque de tambor, onde os compassos vizinhos não têm
    /** @type {Repique[]} */ const repiques = [];
    {
      const tq = compassos.map((c, k) =>
        Array.from({ length: 16 }, (_, s) => {
          const b = k * 4 + (s >> 2),
            g = bt[b] + ((bt[b + 1] - bt[b]) * (s % 4)) / 4,
            p = pico(g, 0.025, envX);
          return { t: p[0], f: p[1] };
        })
      );
      tq.forEach((v, k) => {
        const med = v.map((_, s) => {
          const y = [];
          for (let j = Math.max(0, k - 4); j <= Math.min(tq.length - 1, k + 4); j++) if (j !== k) y.push(tq[j][s].f);
          y.sort((a, b) => a - b);
          return y[y.length >> 1] || 0;
        });
        const topo = Math.max(...v.map(x => x.f)) || 1;
        for (let s = 0; s < 13; s++) {
          let e = s;
          while (e < 16 && v[e].f > 1.3 && v[e].f > topo * 0.32) e++;
          const n = e - s,
            novo = v.slice(s, e).filter((x, i) => x.f > med[s + i] * 1.35 + 0.5).length;
          if (n >= 4 && novo >= n * 0.5) {
            const fim = e > 14 ? (compassos[k + 1]?.t ?? v[15].t) : v[Math.min(15, Math.ceil(e / 4) * 4)].t;
            repiques.push({ toques: v.slice(s, e).map(x => x.t), fim });
          }
          s = Math.max(s, e);
        }
      });
    }
    const blocos = [];
    for (let i = f0 ? f0 * 4 - 16 : 0; i < bt.length - 1; i += 16) {
      const a = Math.max(0, i);
      blocos.push({ t: bt[a], v: media(bt[a], bt[Math.min(i + 16, bt.length - 1)], forte) });
    }
    const ord = blocos.map(b => b.v).sort((a, b) => a - b),
      lo = ord[0],
      hi = ord[ord.length - 1] || 1;
    for (const b of blocos) {
      const en = hi - lo < hi * 0.12 ? 0.7 : 0.25 + (0.75 * (b.v - lo)) / (hi - lo),
        nome = en > 0.82 ? 'Pico' : en > 0.5 ? 'Embalo' : 'Calmaria';
      if (!secoes.length || secoes[secoes.length - 1].nome !== nome) secoes.push({ t: secoes.length ? b.t : 0, nome, energia: en });
    }
    // quedas: compassos em que o volume salta e se sustenta alto; no máximo cinco, bem separadas
    const baixo = grave.map((_, i) => (bandas[i * NB] + bandas[i * NB + 1] + bandas[i * NB + 2]) / 3),
      cand = [],
      alto = [...forte].sort((a, b) => a - b)[Math.floor(n * 0.72)];
    for (let i = 8; i + 8 < bt.length; i += 4) {
      const antes = media(bt[i - 4], bt[i] - 0.04, forte),
        depois = media(bt[i], bt[i + 4], forte),
        sustenta = media(bt[i], bt[i + 8], forte),
        bAntes = media(bt[i - 4], bt[i] - 0.04, baixo),
        bDepois = media(bt[i], bt[i + 4], baixo);
      if (sustenta > alto * 0.9 && depois > antes * 1.12)
        cand.push({ t: pico(bt[i], 0.03)[0], f: depois / (antes + alto * 0.05) + (2 * bDepois) / (bAntes + 0.15) });
    }
    const quedas = [];
    for (const c of cand.sort((a, b) => b.f - a.f)) if (quedas.length < 5 && quedas.every(t => Math.abs(t - c.t) > 18)) quedas.push(c.t);
    quedas.sort((a, b) => a - b);
    // pulso jogável: compara batida, dobro e metade. Vale o mais próximo de 0,4 s cujos pontos intermediários realmente soam
    const forcaEm = frac => {
      const v = [];
      for (let i = 4; i + 1 < bt.length; i++) v.push(Math.min(3, pico(bt[i] + (bt[i + 1] - bt[i]) * frac, 0.03)[1]));
      v.sort((a, b) => a - b);
      return v.length ? v.slice(v.length >> 2).reduce((s, y) => s + y, 0) / (v.length - (v.length >> 2)) : 0;
    };
    const f1 = forcaEm(0) || 1,
      f2 = Math.min(1, forcaEm(0.5) / f1),
      f4 = Math.min(1, (forcaEm(0.25) + forcaEm(0.75)) / 2 / f1);
    const agrado = p => -(Math.log2(p / 0.4) ** 2),
      opcoes = [
        [q * 2, -0.1],
        [q, 0],
        [q / 2, -(1 - f2) * 0.9],
        [q / 4, -0.25 - (1 - Math.min(f2, f4)) * 1.1]
      ];
    const pulso = opcoes.reduce((m, o) => (agrado(o[0]) + o[1] > agrado(m[0]) + m[1] ? o : m))[0];
    return {
      id: 'sua',
      titulo,
      pulso,
      densidade: 1,
      bpm: Math.round(60 / q),
      duracao: dur,
      batidas: bt,
      compassos,
      secoes,
      notas: [],
      repiques,
      audio: /** @type {any} */ (audio),
      quedas,
      escala
    };
  };
  // confusão clássica de 3 por 2: vale a grade cujas batidas caem nos golpes mais fortes
  const peso = b => b.reduce((s, t) => s + pico(t, 0.03, ataque)[1] + pico(t, 0.03, grave)[1], 0) / b.length;
  let certo = 1,
    forca = peso(rastrear(periodo, null, true)) * 1.15;
  for (const m of [2 / 3, 3 / 4, 4 / 3, 1.5]) {
    const bpm = (fps * 60) / (periodo * m);
    if (bpm < 62 || bpm > 190) continue;
    const p = peso(rastrear(periodo * m, null, true));
    if (p > forca) {
      forca = p;
      certo = m;
    }
  }
  const batidas = rastrear(periodo * certo);
  const certas = batidas.filter(t => pico(t, 0.035)[1] > 1.1).length,
    topo = [...forte].sort((a, b) => a - b)[Math.floor(n * 0.98)] || 1;
  return {
    duracao: dur,
    fps,
    onda: forte.map(v => Math.min(1, v / topo)),
    batidas,
    firmeza: certas / batidas.length,
    montar,
    seguir: batida => rastrear(batida * fps),
    bater: toques => {
      const v = toques
          .slice(1)
          .map((t, i) => t - toques[i])
          .sort((a, b) => a - b),
        alvo = v[v.length >> 1] * fps;
      let lag = alvo,
        mx = -1; // a pessoa dá o andamento aproximado; a música, o exato
      for (let l = alvo * 0.94; l <= alvo * 1.06; l += 0.05) {
        const s = em(l) + em(l * 2) + em(l * 4);
        if (s > mx) {
          mx = s;
          lag = l;
        }
      }
      return rastrear(lag, toques);
    }
  };
};
