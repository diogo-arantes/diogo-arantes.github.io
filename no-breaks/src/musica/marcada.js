/*
 * MARCADA — música feita só de uma grade, para vídeos: o andamento vem da prévia (som/previa.js) ou dos toques; onde cai o "1", sempre dos toques.
 * Garante: nos toques, o primeiro é o "1" e o bpm é inteiro quando eles permitem; com `padrao`, as setas seguem o desenho rítmico que foi ouvido.
 * Garante também: de quinze toques sempre sai uma grade, a melhor que eles permitem.
 * Nunca: promete repiques ou refrões: a música inteira não foi ouvida, então eles não são conhecidos.
 */

/** Reta que melhor passa pelos toques, contando que entre dois deles pode ter faltado algum.
 *  dp = quanto os toques fogem dela, em segundos; incerto = erro provável de `b`. @param {number[]} toques @param {number} passo palpite de segundos entre toques */
const reta = (toques, passo) => {
  let a = toques[0],
    b = passo,
    ix = [0],
    sxx = 1;
  for (let volta = 0; volta < 4; volta++) {
    ix = [0];
    for (let i = 1; i < toques.length; i++) ix.push(ix[i - 1] + Math.max(1, Math.round((toques[i] - toques[i - 1]) / b)));
    const n = ix.length,
      mi = ix.reduce((s, y) => s + y, 0) / n,
      mt = toques.reduce((s, y) => s + y, 0) / n;
    let c = 0;
    sxx = 0;
    for (let i = 0; i < n; i++) {
      c += (ix[i] - mi) * (toques[i] - mt);
      sxx += (ix[i] - mi) ** 2;
    }
    b = c / sxx;
    a = mt - b * mi;
  }
  const res = toques.map((t, i) => t - a - b * ix[i]),
    dp = Math.sqrt(res.reduce((s, y) => s + y * y, 0) / res.length);
  return { a, b, ix, res, dp, incerto: dp / Math.sqrt(sxx) };
};
/** Segundos entre toques, pelo do meio. @param {number[]} toques */
const passoDe = toques => {
  const v = toques
    .slice(1)
    .map((t, i) => t - toques[i])
    .sort((a, b) => a - b);
  return v[v.length >> 1];
};
/** Maior sequência de toques sem uma pausa no meio. @param {number[]} toques */
const seguidos = toques => {
  let melhor = [],
    atual = [];
  for (const t of toques) {
    if (atual.length && t - atual[atual.length - 1] > 2.5) atual = [];
    atual.push(t);
    if (atual.length > melhor.length) melhor = atual;
  }
  return melhor;
};
/**
 * Acha andamento e fase de toques feitos junto com a música; o primeiro toque é o "1". Devolve null se forem poucos ou irregulares.
 * Com `sempre`, deixa de fora os toques que mais fogem e devolve a melhor estimativa. @param {number[]} toques @param {boolean} [sempre] @returns {Marca|null}
 */
export const doToque = (toques, sempre = false) => {
  let q = seguidos(toques);
  if (q.length < (sempre ? 2 : 8)) return sempre ? { inicio: toques[0] || 0, batida: 0.5, bpm: 120 } : null;
  const um = q[0],
    m = passoDe(q);
  if (!(m > 0.18) && !sempre) return null;
  let r = reta(q, m);
  while (r.dp > r.b * 0.16) {
    if (!sempre) return null;
    if (q.length < 7) break;
    const pior = r.res.reduce((p, y, i) => (Math.abs(y) > Math.abs(r.res[p]) ? i : p), 0);
    q = q.filter((_, i) => i !== pior);
    r = reta(q, passoDe(q));
  }
  let { a, b } = r,
    bpm = 60 / b;
  // quase toda música gravada com metrônomo tem bpm inteiro: arredonda quando o erro dos toques permite
  if (Math.abs(bpm - Math.round(bpm)) < Math.max(0.2, (2.2 * r.incerto * bpm) / b)) {
    bpm = Math.round(bpm);
    b = 60 / bpm;
    a = q.reduce((s, t, i) => s + t - b * r.ix[i], 0) / q.length;
  }
  return { inicio: a + b * Math.round((um - a) / b), batida: b, bpm };
};
/**
 * Põe um andamento já conhecido no lugar certo do vídeo; o primeiro toque é o "1". Aceita quem marca na metade ou no dobro.
 * Devolve null se os toques forem irregulares ou de outro andamento; com `sempre`, aceita os irregulares. @param {number[]} toques @param {Marca} marca @param {boolean} [sempre] @returns {Marca|null}
 */
export const encaixar = (toques, marca, sempre = false) => {
  const q = sempre ? seguidos(toques) : toques;
  if (q.length < 3) return null;
  const m = passoDe(q),
    b =
      marca.batida *
      [0.5, 1, 2].reduce((x, y) => (Math.abs(Math.log2((marca.batida * y) / m)) < Math.abs(Math.log2((marca.batida * x) / m)) ? y : x));
  if (!(m > 0.15) || Math.abs(Math.log2(b / m)) > (sempre ? 0.2 : 0.09)) return null;
  const d = q.map(t => t - q[0] - b * Math.round((t - q[0]) / b)),
    meio = [...d].sort((x, y) => x - y)[d.length >> 1],
    fora = Math.sqrt(d.reduce((s, x) => s + (x - meio) ** 2, 0) / d.length);
  if (!sempre) {
    if (fora > b * 0.2) return null;
    // toques firmes que andam um pouco mais depressa ou devagar: o vídeo é outra versão da música
    const r = reta(q, m);
    if (Math.abs(r.b - b) > Math.max(0.018 * b, 3.5 * r.incerto)) return null;
  }
  return { ...marca, inicio: q[0] + meio };
};
/** A marca de uma música a partir dos toques, com ou sem andamento conhecido. Nunca recusa: os toques são pedidos uma vez só. @param {number[]} toques @param {Marca|null} conhecida @returns {Marca} */
export const marcaDosToques = (toques, conhecida) =>
  (conhecida && encaixar(toques, conhecida)) ||
  doToque(toques) ||
  (conhecida && encaixar(toques, conhecida, true)) ||
  /** @type {Marca} */ (doToque(toques, true));
/** Musica sem áudio analisável: só a grade. O desenho das curvas segue o compasso, com frases de quatro. @param {string} titulo @param {Marca} g @param {number} duracao @param {string} video @returns {Musica} */
export const marcada = (titulo, g, duracao, video) => {
  let b = g.batida,
    t0 = g.inicio;
  while (60 / b > 180) b *= 2;
  while (60 / b < 62) b /= 2;
  const dur = Math.min(420, duracao);
  while (t0 - b * 4 > 0) t0 -= b * 4;
  const batidas = [],
    compassos = [],
    secoes = [];
  for (let t = t0; t < dur; t += b) batidas.push(t);
  const mesma = Math.abs(b - g.batida) < 1e-6; // dobrar ou dividir o andamento desfaz o desenho ouvido
  const FORCA = (mesma && g.padrao) || [0.9, 0, 0.3, 0, 0.7, 0, 0.35, 0, 0.8, 0, 0.35, 0, 0.7, 0, 0.4, 0],
    ENERGIA = [0.45, 0.6, 0.85, 0.95, 0.5, 0.75, 0.95];
  for (let i = 0; i + 4 < batidas.length; i += 4) {
    const k = i / 4,
      frase = k % 4,
      virada = frase === 3 ? (k % 8 === 7 ? 8 : 12) : 16;
    if (k % 8 === 0) secoes.push({ t: k ? batidas[i] : 0, nome: 'Trecho', energia: ENERGIA[(k / 8) % ENERGIA.length] });
    compassos.push({
      t: batidas[i],
      dur: b * 4,
      frase,
      virada,
      golpes: FORCA.map((f, s) => ({
        passo: s,
        t: batidas[i] + (s * b) / 4,
        forca: s >= virada && s % 2 === 0 ? 0.8 : f,
        altura: 60 + ((k * 7 + s * 5) % 11) - 5,
        dur: b / 2
      })).filter(x => x.forca)
    });
  }
  const pulso = [b * 2, b, b / 2].reduce((m, p) => (Math.abs(Math.log2(p / 0.42)) < Math.abs(Math.log2(m / 0.42)) ? p : m));
  return {
    id: 'sua',
    titulo,
    pulso,
    densidade: 1,
    bpm: Math.round(60 / b),
    duracao: dur,
    batidas,
    compassos,
    secoes,
    notas: [],
    repiques: [],
    audio: null,
    video,
    quedas: [],
    escala: { raiz: 9, menor: true }
  };
};
