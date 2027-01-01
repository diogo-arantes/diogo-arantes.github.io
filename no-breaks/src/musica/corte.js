/*
 * CORTE — versão curta de uma música (60 a 90 s) para a Fuga Perfeita: junta trechos inteiros, sempre na linha do compasso.
 * Garante: a grade de uma pronta sai igual em qualquer navegador, porque quem se ajusta ao arquivo é o áudio, não a grade; mesma música => mesmo corte.
 * Nunca: muda a Musica recebida, inventa batidas ou toca som.
 *
 * @typedef {{de:number, ate:number, em:number}} Fatia  segundos do original [de, ate) que passam a começar em `em`.
 */
import { atrasoDoArquivo, pronta } from './prontas.js';

/** Compassos [de, ate) de cada pronta que passa de 90 s; as outras já nascem curtas. Fica com abertura, estrofe, primeiro refrão, subida e refrão final. @type {Record<string, [number, number][]>} */
const COMPASSOS = {
  no_brakes: [
    [0, 8],
    [19, 40],
    [82, 92],
    [105, 112]
  ],
  retrovisor: [
    [0, 24],
    [32, 54]
  ],
  giro: [
    [0, 26],
    [38, 65]
  ],
  ultima: [
    [0, 4],
    [8, 28],
    [36, 59]
  ],
  fumaca: [
    [0, 24],
    [34, 60]
  ],
  baile: [
    [0, 24],
    [34, 57]
  ]
};
/** O laço das telas de menu: trecho da música em compassos [de, ate), quanto dura e quanto o arquivo tem a mais de cada lado. */
export const LACO = { faixa: 'no_brakes', compassos: [26, 38], segundos: 22.8312, sobra: 0.15 };
export const CURTA = 60;
export const LONGA = 90;
const ALVO = 75;

/** Aplica as fatias a tudo o que tem tempo. @param {Musica} m @param {Fatia[]} fatias @param {number} duracao @returns {Musica} */
const fatiar = (m, fatias, duracao) => {
  const dentro = (t, f) => t >= f.de - 0.001 && t < f.ate - 0.001,
    mover = v => fatias.flatMap(f => v.filter(t => dentro(t, f)).map(t => t - f.de + f.em)),
    secoes = [];
  for (const f of fatias) {
    // a seção em curso no começo da fatia abre a fatia; seções iguais que se encostam viram uma só
    const dona = [...m.secoes].reverse().find(s => s.t <= f.de + 0.01) || m.secoes[0];
    for (const s of [{ ...dona, t: f.de }, ...m.secoes.filter(s => s.t > f.de + 0.01 && dentro(s.t, f))]) {
      const ult = secoes[secoes.length - 1];
      if (!ult || ult.nome !== s.nome || ult.energia !== s.energia) secoes.push({ ...s, t: s.t - f.de + f.em });
    }
  }
  secoes[0].t = 0;
  const ultima = fatias[fatias.length - 1];
  return {
    ...m,
    duracao,
    batidas: [
      ...mover(m.batidas),
      ...m.batidas
        .filter(t => Math.abs(t - ultima.ate) < 0.002)
        .slice(0, 1)
        .map(t => t - ultima.de + ultima.em)
    ],
    compassos: fatias.flatMap(f =>
      m.compassos
        .filter(c => dentro(c.t, f))
        .map(c => ({ ...c, t: c.t - f.de + f.em, golpes: c.golpes.map(g => ({ ...g, t: g.t - f.de + f.em })) }))
    ),
    secoes,
    quedas: mover(m.quedas),
    repiques: fatias.flatMap(f =>
      m.repiques
        .filter(r => r.toques[0] >= f.de - 0.01 && r.fim <= f.ate + 0.01)
        .map(r => ({ toques: r.toques.map(t => t - f.de + f.em), fim: r.fim - f.de + f.em }))
    ),
    notas: fatias.flatMap(f => m.notas.filter(n => dentro(n.t, f)).map(n => ({ ...n, t: n.t - f.de + f.em })))
  };
};

/** Monta o áudio das fatias. A entrada de cada uma fica intacta; o fim da anterior some por baixo dela. @param {AudioBuffer} audio @param {Fatia[]} fatias @param {number} duracao @param {number} atraso @param {number} [sai] segundos de saída gradual no fim @returns {AudioBuffer} */
const emendar = (audio, fatias, duracao, atraso, sai = 0) => {
  const fs = audio.sampleRate,
    n = Math.ceil(duracao * fs),
    saida = new AudioBuffer({ length: n, numberOfChannels: audio.numberOfChannels, sampleRate: fs }),
    sobe = Math.round(0.006 * fs),
    cauda = Math.round(0.06 * fs);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const a = audio.getChannelData(c),
      s = saida.getChannelData(c);
    fatias.forEach((f, i) => {
      const primeira = i === 0,
        ultima = i === fatias.length - 1,
        o = Math.round((f.de + atraso) * fs),
        d = Math.round(f.em * fs),
        fim = ultima ? n - d : Math.round((f.ate - f.de) * fs) + cauda;
      for (let k = primeira ? 0 : -sobe; k < fim; k++) {
        const y = d + k;
        if (y < 0 || y >= n) continue;
        const entra = primeira || k >= 0 ? 1 : 1 + k / sobe,
          some = !ultima && k > fim - cauda ? (fim - k) / cauda : 1;
        s[y] += (a[o + k] || 0) * entra * some;
      }
    });
    const m = Math.round(sai * fs);
    for (let k = 0; k < m; k++) s[n - 1 - k] *= k / m;
  }
  return saida;
};

/** Grade do laço do menu repetida `vezes`: faz a cena de fundo andar no ritmo do que está tocando. @param {Grade} grade @param {number} vezes @returns {Musica} */
export const doLaco = (grade, vezes) => {
  const m = pronta(LACO.faixa, grade, null),
    [de, ate] = LACO.compassos.map(k => m.compassos[k].t);
  return fatiar(
    m,
    Array.from({ length: vezes }, (_, i) => ({ de, ate, em: i * (ate - de) })),
    vezes * (ate - de)
  );
};

/** Corte de uma música pronta. @param {string} id @param {Grade} grade @param {AudioBuffer|null} audio @returns {Musica} */
export const cortarPronta = (id, grade, audio) => {
  const base = pronta(id, grade, null),
    linha = k => base.compassos[k].t,
    /** @type {Fatia[]} */ fatias = [];
  let em = 0;
  for (const [a, b] of COMPASSOS[id] || [[0, grade.compassos.length]]) {
    const de = a ? linha(a) : 0,
      ate = b >= grade.compassos.length ? grade.duracao : linha(b);
    fatias.push({ de, ate, em });
    em += ate - de;
  }
  const m = fatiar(base, fatias, em);
  if (audio) m.audio = emendar(audio, fatias, em, atrasoDoArquivo(audio, grade.primeiro));
  return m;
};

/**
 * Corte da música da pessoa: uma janela seguida, de compassos inteiros, começando em frase nova, com o trecho mais forte na segunda metade.
 * Vídeo do YouTube começa sempre no zero, porque o player não aceita emenda. @param {Musica} m @returns {Musica}
 */
export const cortarDaPessoa = m => {
  if (m.duracao <= LONGA) return m;
  const energia = t => m.secoes.reduce((e, s) => (s.t <= t + 0.01 ? s.energia : e), m.secoes[0].energia),
    media = (a, b) => {
      let s = 0;
      for (let k = 0; k < 10; k++) s += energia(a + ((b - a) * k) / 10);
      return s / 10;
    };
  let de = 0,
    nota = -9;
  if (!m.video)
    for (const c of m.compassos) {
      if (c.frase || c.t + ALVO + 1 > m.duracao) continue;
      const v = media(c.t + ALVO * 0.45, c.t + ALVO * 0.93) - 0.8 * media(c.t, c.t + ALVO * 0.2);
      if (v > nota + 0.01) {
        nota = v;
        de = c.t;
      }
    }
  const c = m.compassos.filter(x => x.t + x.dur <= de + ALVO).pop(),
    ate = c ? c.t + c.dur : de + ALVO,
    entrada = de > 0 ? Math.max(0, de - 0.06) : 0,
    duracao = ate - entrada + 1.2,
    fatias = [{ de: entrada, ate: Math.min(m.duracao, ate + 1.2), em: 0 }],
    corte = fatiar(m, fatias, Math.min(duracao, m.duracao - entrada));
  if (m.audio) corte.audio = emendar(m.audio, fatias, corte.duracao, 0, 1.2);
  return corte;
};
