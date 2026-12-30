/*
 * COMPASSO — acha a batida e o "1" de uma música, mesmo quando o andamento respira ou o ritmo foge do tempo.
 * Garante: a primeira batida devolvida é um "1"; andamento constante vira grade exata, andamento vivo é acompanhado.
 * Nunca: escolhe só pelo bumbo. Em samba, piseiro, reggae ou bossa ele cai fora do tempo; quem denuncia o "1" é a troca de acorde, de baixo e de timbre.
 *
 * Caminho: andamentos prováveis por janela -> para cada um, as batidas -> vale o que deixa o compasso mais nítido.
 * @typedef {import('./espectro.js').Espectro} Espectro
 */
const LENTO = 60,
  RAPIDO = 192,
  DEGRAU = 0.004, // cada andamento testado é 0,4% mais lento que o anterior
  FAIXAS = Math.ceil(Math.log(RAPIDO / LENTO) / DEGRAU);
const lagDe = (k, fps) => ((60 * fps) / RAPIDO) * Math.exp(k * DEGRAU);

/** Quanto cada andamento se repete em cada janela de 12 s, a cada 2,5 s: [janela][andamento]. @param {Espectro} E */
const tempograma = E => {
  const { env, n, fps } = E,
    lado = Math.round(6 * fps),
    passo = Math.round(2.5 * fps),
    maxLag = Math.ceil(lagDe(FAIXAS, fps) * 4) + 2,
    med = env.reduce((s, v) => s + v, 0) / n,
    y = env.map(v => v - med),
    /** @type {Float32Array[]} */ T = [];
  for (let c = Math.min(lado, n >> 1); ; c += passo) {
    const a = Math.max(0, c - lado),
      b = Math.min(n, c + lado),
      ac = new Float32Array(maxLag);
    for (let l = 0; l < maxLag; l += 1) {
      let s = 0;
      for (let i = Math.max(a, l); i < b; i++) s += y[i] * y[i - l];
      ac[l] = s / Math.max(1, b - Math.max(a, l));
    }
    const em = l => {
        const i = Math.floor(l),
          f = l - i;
        return i + 1 < maxLag ? ac[i] * (1 - f) + ac[i + 1] * f : 0;
      },
      v = new Float32Array(FAIXAS);
    for (let k = 0; k < FAIXAS; k++) {
      const l = lagDe(k, fps);
      v[k] = (em(l) + em(l * 2) + 1.2 * em(l * 3) * 0.5 + 1.8 * em(l * 4)) / (ac[0] + 0.05);
    }
    T.push(v);
    if (c + passo > n - lado / 2) break;
  }
  return { T, passo, ini: Math.min(lado, n >> 1) };
};

/** Caminho de andamento mais forte a até `folga` faixas de `alvo`, mudando devagar: a faixa em cada janela. @param {Float32Array[]} T @param {number} alvo @param {number} folga */
const caminho = (T, alvo, folga) => {
  const a = Math.max(0, alvo - folga),
    L = Math.min(FAIXAS - 1, alvo + folga) - a + 1,
    /** @type {Int16Array[]} */ volta = [];
  let nota = Float32Array.from({ length: L }, (_, k) => T[0][a + k]);
  for (let w = 1; w < T.length; w++) {
    const nova = new Float32Array(L),
      de = new Int16Array(L);
    for (let k = 0; k < L; k++) {
      let mx = -1e9;
      for (let j = Math.max(0, k - 6); j <= Math.min(L - 1, k + 6); j++) {
        const v = nota[j] - 0.012 * (j - k) ** 2;
        if (v > mx) {
          mx = v;
          de[k] = j;
        }
      }
      nova[k] = mx + T[w][a + k];
    }
    nota = nova;
    volta.push(de);
  }
  let k = nota.indexOf(Math.max(...nota));
  const forca = nota[k] / T.length,
    ks = [k];
  for (let w = volta.length - 1; w >= 0; w--) ks.unshift((k = volta[w][k]));
  return { faixas: ks.map(j => a + j), forca };
};

/** Reta por mínimos quadrados com peso: [valor em i = 0, passo]. @param {{i:number, t:number, f:number}[]} v @returns {[number, number]|null} */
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

/**
 * Régua: o instante, em segundos, de cada fração da batida ao longo da música inteira.
 * Cada janela diz onde caem as frações perto dela; entre duas janelas, conta-se quantas cabem. Por contar frações, e não batidas, a régua nunca escorrega para o contratempo.
 * @param {Espectro} E @param {{centro:number, per:number}[]} janelas período em segundos por batida @param {number} partes 4 = semicolcheias, 3 = terços @param {number} meia segundos para cada lado do centro
 */
const regua = (E, janelas, partes, meia) => {
  const { env, n, fps } = E,
    lado = Math.round(meia * fps),
    med = env.reduce((s, v) => s + v, 0) / n;
  const pontos = janelas.map(({ centro, per }) => {
    const f = partes / per,
      c = Math.round(E.quadro(centro)),
      w = (2 * Math.PI * f) / fps;
    let re = 0,
      im = 0,
      tot = 0;
    for (let i = Math.max(0, c - lado); i < Math.min(n, c + lado); i++) {
      const h = 0.5 + 0.5 * Math.cos((Math.PI * (i - c)) / lado),
        y = (env[i] - med) * h;
      re += y * Math.cos(w * (i - c));
      im -= y * Math.sin(w * (i - c));
      tot += Math.abs(y);
    }
    return { t: E.seg(c) - Math.atan2(im, re) / (2 * Math.PI * f), p: per / partes, f: Math.hypot(re, im) / (tot + 1e-6), i: 0 };
  });
  const forcas = pontos.map(p => p.f).sort((a, b) => a - b),
    corte = forcas[forcas.length >> 1] * 0.35,
    bons = pontos.filter(p => p.f >= corte);
  for (let k = 1; k < bons.length; k++)
    bons[k].i = bons[k - 1].i + Math.max(1, Math.round((bons[k].t - bons[k - 1].t) / ((bons[k].p + bons[k - 1].p) / 2)));
  const nitidez = pontos.reduce((s, p) => s + p.f, 0) / pontos.length;
  // andamento constante: todos os pontos numa reta só
  const passo0 = bons.reduce((s, p) => s + p.p, 0) / bons.length;
  let L = bons.length > 1 ? reta(bons) : null;
  const l0 = L || [bons[0].t, passo0],
    fora = p => Math.abs(p.t - l0[0] - l0[1] * p.i),
    fixo = bons.filter(p => fora(p) < Math.min(0.02, l0[1] * 0.14)).length / bons.length > 0.8;
  if (fixo) L = reta(bons.filter(p => fora(p) < 0.025)) || l0;
  /** instante da fração `i` */ const em = i => {
    if (fixo && L) return L[0] + L[1] * i;
    let k = 0;
    while (k + 2 < bons.length && bons[k + 1].i <= i) k++;
    const a = bons[k],
      b = bons[k + 1];
    if (!b) return a.t + (i - a.i) * a.p;
    if (i < a.i) return a.t - (a.i - i) * a.p;
    if (i > b.i) return b.t + (i - b.i) * b.p;
    return a.t + ((b.t - a.t) * (i - a.i)) / (b.i - a.i);
  };
  let ini = 0,
    fim = bons[bons.length - 1].i;
  while (em(ini - 1) > -0.02) ini--;
  while (em(fim + 1) < E.dur) fim++;
  return { st: Array.from({ length: fim - ini + 1 }, (_, i) => em(ini + i)), fixo, nitidez };
};

/**
 * O quanto cada fração do compasso parece o "1": média da pista naquela posição sobre a média geral, menos 1. Zero = nada de especial ali.
 * @param {Espectro} E @param {number[]} st @param {number} volta frações por volta: um compasso, ou dois @param {number} partes frações por batida
 */
export const pistasDoUm = (E, st, volta, partes) => {
  const q = ((st[st.length - 1] - st[0]) / (st.length - 1)) * partes,
    v = Array.from({ length: 7 }, () => new Float64Array(volta)),
    c = new Float64Array(volta),
    g = new Float64Array(7);
  st.forEach((t, i) => {
    if (t < q * 2 || t > E.dur - q * 2) return;
    const a = E.mudanca(t, q),
      b = E.mudanca(t, q * 2),
      d = E.mudanca(t, q * 4);
    [a[0], b[0], b[1], d[1], E.pico(t, 0.025, E.bumbo)[1], E.pico(t, 0.025, E.caixa)[1], E.pico(t, 0.025, E.env)[1]].forEach((y, k) => {
      v[k][i % volta] += y;
      g[k] += y;
    });
    c[i % volta]++;
  });
  const m = c.reduce((s, y) => s + y, 0);
  const [acorde, acordeLongo, timbre, timbreLongo, bumbo, caixa, tudo] = v.map((w, k) =>
    Array.from(w, (y, j) => Math.min(1.3, y / Math.max(1, c[j]) / (g[k] / m + 1e-6) - 1))
  );
  return { acorde, acordeLongo, timbre, timbreLongo, bumbo, caixa, tudo };
};

/**
 * Nota de cada posição como "1", somando as pistas, da mais forte para a mais fraca: troca de acorde e de baixo; bumbo no 1 e no 3; entrada e saída de
 * instrumentos; caixa no 2 e no 4, ou só no 3; ataques em cima das quatro batidas. @param {ReturnType<typeof pistasDoUm>} P @param {number} partes
 */
const notas = (P, partes) => {
  const n = P.acorde.length,
    q = n / 4,
    // o acorde muitas vezes entra adiantado, uma colcheia antes do "1": então ele também fala em favor da posição seguinte
    antes = partes === 4 ? 2 : 1,
    em = (v, k) => v[((k % n) + n) % n],
    puxa = (v, k) => Math.max(v[k], 0.85 * em(v, k - antes));
  return P.acorde.map((_, k) => {
    const x = P.caixa,
      costas = Math.max(em(x, k + q) + em(x, k + 3 * q), 1.4 * em(x, k + 2 * q)) / 2 - em(x, k) * 0.5,
      firme = em(P.tudo, k) + em(P.tudo, k + q) + em(P.tudo, k + 2 * q) + em(P.tudo, k + 3 * q);
    return (
      1.6 * puxa(P.acorde, k) +
      0.3 * puxa(P.acordeLongo, k) +
      0.4 * P.timbre[k] +
      0.5 * P.timbreLongo[k] +
      0.5 * (P.bumbo[k] + 0.7 * em(P.bumbo, k + 2 * q)) +
      0.3 * P.tudo[k] +
      0.2 * firme +
      0.3 * Math.max(-1, Math.min(1, costas))
    );
  });
};

/** Batidas de uma música de andamento vivo: cada uma cai num ataque e a distância até a anterior segue o andamento da janela. @param {Espectro} E @param {(t:number)=>number} per segundos por batida em cada instante */
const seguir = (E, per) => {
  const { env, n, seg, fps } = E,
    nota = new Float32Array(n),
    volta = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const p = per(seg(i)) * fps;
    let mx = 0,
      de = -1;
    for (let j = Math.max(0, Math.round(i - p * 1.4)); j <= i - p * 0.7; j++) {
      const v = nota[j] - 110 * Math.log((i - j) / p) ** 2;
      if (v > mx) {
        mx = v;
        de = j;
      }
    }
    nota[i] = env[i] + mx;
    volta[i] = de;
  }
  let k = n - 1;
  for (let i = Math.max(0, Math.round(n - per(E.dur) * fps * 1.5)); i < n; i++) if (nota[i] > nota[k]) k = i;
  const bt = [];
  for (; k >= 0; k = volta[k]) bt.unshift(seg(k));
  while (bt[0] - per(bt[0]) > -0.02) bt.unshift(bt[0] - per(bt[0]));
  while (bt[bt.length - 1] + per(E.dur) < E.dur) bt.push(bt[bt.length - 1] + per(E.dur));
  return bt;
};

/** @typedef {{st:number[], partes:number, um:number, bpm:number, fixo:boolean, notas:number[], valor:number}} Hipotese
 *  st = instante de cada fração; partes = frações por batida; um = posição do "1"; notas = o quanto cada posição parece o "1"; valor = nitidez do conjunto */

/** Mede uma régua: onde está o "1", quão nítido ele é, e se o compasso não está contado pela metade ou com subdivisão que nada toca. @param {Espectro} E @param {{st:number[], fixo:boolean}} r @param {number} partes @returns {Hipotese} */
const avaliar = (E, r, partes) => {
  const V = partes * 4,
    bpm = (60 * (r.st.length - 1)) / (r.st[r.st.length - 1] - r.st[0]) / partes;
  // mede em dois compassos de uma vez: se só um de cada dois "1" traz mudança, o compasso de verdade é o dobro
  const D = pistasDoUm(E, r.st, V * 2, partes),
    P = /** @type {typeof D} */ (
      Object.fromEntries(Object.entries(D).map(([k, v]) => [k, Array.from({ length: V }, (_, i) => (v[i] + v[i + V]) / 2)]))
    ),
    nota = notas(P, partes),
    um = nota.indexOf(Math.max(...nota)),
    a = D.acorde[um] + 0.4 * D.timbre[um],
    b = D.acorde[um + V] + 0.4 * D.timbre[um + V],
    meio = Math.min(a, b) < 0.3 * Math.max(a, b) && bpm > 118,
    // numa régua certa os ataques caem nas frações, e não entre elas
    [cai, entre] = r.st.reduce(
      ([x, y], t, i) =>
        i + 1 < r.st.length ? [x + E.pico(t, 0.012, E.env)[1], y + E.pico((t + r.st[i + 1]) / 2, 0.012, E.env)[1]] : [x, y],
      [0, 0]
    ),
    encaixe = Math.max(0.2, Math.min(1, (cai / (entre + 1e-6) - 1) / 0.6)),
    vazias = partes === 4 && P.tudo.filter((_, i) => (i - um) % 2).reduce((s, y) => s + y + 1, 0) / 8 < 0.42 && bpm > 118,
    gosto = Math.exp(-0.5 * (Math.log2(bpm / 118) / 0.85) ** 2);
  return {
    st: r.st,
    fixo: r.fixo,
    partes,
    bpm,
    um,
    notas: nota,
    valor: nota[um] * gosto * encaixe * (partes === 3 ? 0.8 : 1) * (meio ? 0.7 : 1) * (vazias ? 0.8 : 1)
  };
};

/** Cada andamento possível, com a régua e o "1" que o deixam mais nítido, do melhor para o pior. @param {Espectro} E @param {number} [alvo] batidas por minuto, se já se sabe: só olha em volta dele @returns {Hipotese[]} */
export const hipoteses = (E, alvo) => {
  const { T, passo, ini } = tempograma(E),
    { fps } = E,
    geral = T[0].map((_, k) => T.reduce((s, v) => s + v[k], 0) / T.length);
  let topos = [];
  if (alvo) topos = [Math.round(Math.log((60 * fps) / alvo / lagDe(0, fps)) / DEGRAU)];
  else
    for (let k = 0; k < FAIXAS; k++) {
      let topo = true;
      for (let j = Math.max(0, k - 12); topo && j <= Math.min(FAIXAS - 1, k + 12); j++) topo = geral[j] <= geral[k];
      if (topo) topos.push(k);
    }
  const /** @type {number[]} */ vistos = [];
  return topos
    .map(k => caminho(T, Math.max(0, Math.min(FAIXAS - 1, k)), alvo ? 8 : 14))
    .sort((a, b) => b.forca - a.forca)
    .filter(c => {
      const m = c.faixas.reduce((s, k) => s + k, 0) / c.faixas.length;
      return vistos.every(v => Math.abs(v - m) > 5) && vistos.push(m);
    })
    .slice(0, 6)
    .map((c, _, todos) => {
      const vontade = Math.max(0.3, c.forca / todos[0].forca) ** 0.7, // o quanto a música se repete neste andamento, perto do que mais se repete
        per = t => {
          const w = Math.max(0, Math.min(c.faixas.length - 1, (E.quadro(t) - ini) / passo)),
            j = Math.floor(w),
            f = w - j;
          return lagDe(c.faixas[j] * (1 - f) + (c.faixas[j + 1] ?? c.faixas[j]) * f, fps) / fps;
        },
        janelas = (hop, de) => {
          const v = [];
          for (let t = de; t < E.dur - de * 0.5; t += hop) v.push({ centro: t, per: per(t) });
          return v;
        },
        largas = janelas(2.5, Math.min(6, E.dur / 2)),
        r4 = regua(E, largas, 4, 6),
        r3 = regua(E, largas, 3, 6),
        partes = r3.nitidez > r4.nitidez * 1.25 ? 3 : 4,
        /** @type {Hipotese[]} */ v = [avaliar(E, partes === 3 ? r3 : r4, partes)];
      if (!v[0].fixo) {
        // andamento vivo: tenta também janelas curtas e o seguidor de batidas; o compasso mais nítido diz quem não escorregou
        v.push(avaliar(E, regua(E, janelas(1.25, 2.5), partes, 3), partes));
        const bt = seguir(E, per);
        v.push(
          avaliar(
            E,
            {
              st: bt.slice(0, -1).flatMap((t, i) => Array.from({ length: partes }, (_, k) => t + ((bt[i + 1] - t) * k) / partes)),
              fixo: false
            },
            partes
          )
        );
      }
      const h = v.reduce((x, y) => (y.valor > x.valor ? y : x));
      return { ...h, valor: h.valor * vontade * (h.fixo ? 1.2 : 1) };
    })
    .sort((a, b) => b.valor - a.valor);
};

/** Uma batida a cada `partes` frações, a partir de `de`, coladas nos ataques sem tremer: reta única se o andamento é constante, reta das vizinhas se é vivo. @param {Espectro} E @param {Hipotese} h @param {number} de @returns {number[]} */
const bater = (E, h, de) => {
  const bt = h.st.filter((_, i) => i >= de && (i - de) % h.partes === 0),
    med = bt.map((t, i) => {
      const [p, f] = E.pico(t, 0.04, E.env);
      return { i, t: f > 0.8 ? p : t, f: f + 0.05 };
    });
  let r = bt;
  if (h.fixo) {
    const l0 = reta(med),
      L = l0 && (reta(med.filter(m => Math.abs(m.t - l0[0] - l0[1] * m.i) < 0.03)) || l0);
    if (L) r = bt.map((_, i) => L[0] + L[1] * i);
  } else
    r = med.map((m, i) => {
      const v = reta(med.slice(Math.max(0, i - 4), i + 5));
      return v ? v[0] + v[1] * i : m.t;
    });
  return r.filter(t => t > -0.02 && t < E.dur);
};

/**
 * Batidas da música, começando num "1". `nitidez` = o quanto o compasso se destaca (ruído fica abaixo de 0,3; música, acima de 1); `constante` = andamento de metrônomo.
 * @param {Espectro} E @param {number} [segundos] andamento já conhecido, em segundos por batida @returns {{batidas:number[], nitidez:number, constante:boolean}} Lança Error se não houver pulso.
 */
export const acharBatidas = (E, segundos) => {
  const h = hipoteses(E, segundos && 60 / segundos)[0];
  if (!h || h.st.length < 32 || !(h.valor > 0)) throw new Error('Não encontrei uma batida nesse arquivo.');
  return { batidas: bater(E, h, h.um), nitidez: h.valor, constante: h.fixo };
};

/** Batidas no ritmo que a pessoa marcou: dela vêm o andamento e onde cai a batida; o "1" continua vindo da música. @param {Espectro} E @param {number[]} toques segundos @returns {number[]} */
export const acharPorToques = (E, toques) => {
  const v = toques
      .slice(1)
      .map((t, i) => t - toques[i])
      .sort((a, b) => a - b),
    h = hipoteses(E, 60 / v[v.length >> 1])[0];
  if (!h || h.st.length < 32) throw new Error('Não encontrei uma batida nesse arquivo.');
  // distância média entre os toques e as batidas, arredondada a uma fração: tolera a imprecisão da mão
  let cs = 0,
    sn = 0;
  for (const t of toques) {
    let k = 0;
    while (k + 1 < h.st.length && h.st[k + 1] <= t) k++;
    const f = k + (t - h.st[k]) / ((h.st[k + 1] ?? h.st[k] + 0.1) - h.st[k]),
      g = (f / h.partes) * 2 * Math.PI;
    cs += Math.cos(g);
    sn += Math.sin(g);
  }
  const fase = (Math.round((Math.atan2(sn, cs) / (2 * Math.PI)) * h.partes) + h.partes) % h.partes;
  let um = fase;
  for (let k = fase; k < h.partes * 4; k += h.partes) if (h.notas[k] > h.notas[um]) um = k;
  return bater(E, h, um);
};
