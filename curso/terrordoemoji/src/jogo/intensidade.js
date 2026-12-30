/*
 * INTENSIDADE — quanto a corrida aperta a cada instante, de 0 a 1, e quantas viaturas isso traz.
 * Garante: sai das seções e dos ataques da música quando eles são confiáveis; quando não são, sobe com o tempo, sem fingir que ouviu um refrão; mesma música => mesma curva.
 * Nunca: muda dificuldade no meio da corrida por conta do jogador (isso é o alívio, em partida.js).
 *
 * @typedef {{t:number, n:1|2|3}} Cerco  viaturas atrás do carro a partir de `t`; só muda na troca de seção.
 * @typedef {{passo:number, valores:Float32Array, confianca:number, cercos:Cerco[]}} Intensidade
 */

const PASSO = 0.25;
/** Arco de tempo da Fuga Perfeita: [fração da corrida, aperto]. Também é a curva usada quando a música não diz nada. */
export const ARCO = [
  [0, 0.2],
  [0.18, 0.4],
  [0.46, 0.72],
  [0.6, 0.92],
  [0.93, 1],
  [1, 0.6]
];
/** @param {number[][]} arco @param {number} x 0 a 1 */
export const noArco = (arco, x) => {
  let i = 0;
  while (i < arco.length - 2 && x > arco[i + 1][0]) i++;
  const [a, va] = arco[i],
    [b, vb] = arco[i + 1];
  return va + (vb - va) * Math.max(0, Math.min(1, (x - a) / (b - a)));
};

/** Quanto dá para confiar nas seções: vídeos marcados à mão não têm análise, e músicas sem contraste não dizem onde é o refrão. @param {Musica} m */
export const confiancaDasSecoes = m => {
  if (m.video) return 0;
  const e = m.secoes.map(s => s.energia);
  return e.length < 3 ? 0 : Math.max(0, Math.min(1, (Math.max(...e) - Math.min(...e)) / 0.35));
};

/** @param {Musica} musica @returns {Intensidade} */
export const curvaDeIntensidade = musica => {
  const n = Math.ceil(musica.duracao / PASSO) + 1,
    confianca = confiancaDasSecoes(musica),
    v = new Float32Array(n),
    C = musica.compassos,
    forca = C.map(c => c.golpes.reduce((s, g) => s + g.forca, 0)),
    cheio = Math.max(0.001, ...forca);
  let s = 0,
    k = 0;
  for (let i = 0; i < n; i++) {
    const t = i * PASSO;
    while (s + 1 < musica.secoes.length && musica.secoes[s + 1].t <= t) s++;
    while (k + 1 < C.length && C[k + 1].t <= t) k++;
    const x = t / musica.duracao,
      daMusica = 0.72 * musica.secoes[s].energia + 0.13 * (forca[k] / cheio) + 0.15 * x;
    v[i] = confianca * daMusica + (1 - confianca) * noArco(ARCO, x);
  }
  // suaviza em 1,5 s, para trás: a imagem nunca adianta a música
  let y = v[0];
  for (let i = 0; i < n; i++) v[i] = y += (v[i] - y) * 0.3;

  /** @type {Cerco[]} */ const cercos = [];
  const cortes = confianca > 0.5 ? musica.secoes.map(q => q.t) : [0, 0.2, 0.47, 0.8].map(q => q * musica.duracao);
  cortes.forEach((t, i) => {
    const a = Math.round(t / PASSO),
      b = Math.min(n, Math.max(a + 1, Math.round((cortes[i + 1] ?? musica.duracao) / PASSO)));
    let m = 0;
    for (let j = a; j < b; j++) m += v[j];
    m /= b - a;
    const q = /** @type {1|2|3} */ (t < 8 || m < 0.5 ? 1 : m < 0.72 ? 2 : 3);
    if (!cercos.length || cercos[cercos.length - 1].n !== q) cercos.push({ t, n: q });
  });
  return { passo: PASSO, valores: v, confianca, cercos };
};
/** @param {Intensidade} i @param {number} t */
export const intensidadeEm = (i, t) => i.valores[Math.max(0, Math.min(i.valores.length - 1, Math.floor(t / i.passo)))];
