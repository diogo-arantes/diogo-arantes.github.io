/*
 * OUVIR-FAIXA — põe no jogo uma música gravada fora daqui: gera musicas/no_brakes.mp3 e .json e o laço da abertura, musicas/abertura.mp3.
 * Garante: a grade segue a batida real da gravação, que varia; o laço tem compassos inteiros e sobra dos dois lados, então repete sem emenda.
 * Nunca: roda na montagem. Uso: node ferramentas/ouvir-faixa.js musica-inteira.mp3 corte-da-abertura.mp3 (pede ffmpeg)
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ouvir } from '../src/musica/ouvir.js';
import { LACO } from '../src/musica/corte.js';

const [inteira, corte] = process.argv.slice(2),
  FS = 44100,
  /** Mesmo volume das outras músicas do jogo. */ GANHO = { inteira: '-1.9dB', corte: '-2.4dB' },
  /** Segundo da música em que o corte começa, medido por correlação. */ CORTE_EM = 49.8345,
  /** [compasso, nome, energia] conferidos pela intensidade e pelas entradas de refrão. */ SECOES = [
    [0, 'Abertura', 0.45],
    [4, 'Estrofe', 0.6],
    [24, 'Subida', 0.7],
    [28, 'Refrão', 0.95],
    [38, 'Estrofe', 0.65],
    [54, 'Subida', 0.7],
    [58, 'Refrão', 0.95],
    [68, 'Solo', 0.75],
    [76, 'Ponte', 0.5],
    [82, 'Subida', 0.7],
    [84, 'Refrão final', 1],
    [109, 'Chegada', 0.6]
  ];
const ffmpeg = (...a) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { maxBuffer: 1 << 29 });
  if (r.status) throw new Error(String(r.stderr));
  return r.stdout;
};
const amostras = (arq, canais) => {
  const b = ffmpeg('-i', arq, '-ac', String(canais), '-ar', String(FS), '-f', 'f32le', '-');
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const mil = x => Math.round(x * 1e4) / 1e4;

ffmpeg(
  '-i',
  inteira,
  '-map',
  '0:a',
  '-map_metadata',
  '-1',
  '-af',
  `volume=${GANHO.inteira}`,
  '-ar',
  String(FS),
  '-b:a',
  '128k',
  'musicas/no_brakes.mp3'
);
const x = amostras('musicas/no_brakes.mp3', 1),
  e = ouvir({ sampleRate: FS, length: x.length, numberOfChannels: 1, getChannelData: () => x }),
  m = e.montar(e.batidas, 'No Brakes'),
  c = m.compassos,
  dois = amostras('musicas/no_brakes.mp3', 2);
let i = 0;
while (Math.abs(dois[i]) <= 0.04) i++;
const grade = {
  titulo: 'No Brakes',
  bpm: 127,
  ini: mil(c[0].t),
  raiz: m.escala.raiz,
  menor: m.escala.menor,
  pulso: mil(m.pulso),
  secoes: SECOES.map(([k, nome, energia]) => ({ t: k ? mil(c[k].t) : 0, nome, energia })),
  quedas: SECOES.filter(s => s[1].startsWith('Refrão')).map(s => mil(c[s[0]].t)),
  batidas: m.batidas.map(mil),
  compassos: c.map(q => [
    q.frase,
    q.virada,
    q.golpes.map(g => [g.passo, mil(g.forca), g.altura, mil(g.dur), mil(g.t)]),
    mil(q.t),
    mil(q.dur)
  ]),
  repiques: m.repiques.map(r => ({ toques: r.toques.map(mil), fim: mil(r.fim) })),
  duracao: 211.9,
  primeiro: mil((i >> 1) / FS)
};
fs.writeFileSync('musicas/no_brakes.json', JSON.stringify(grade));

// laço: fim + compassos inteiros + começo, com a continuação da gravação sumindo por baixo da volta
const [de, ate] = LACO.compassos,
  L = Math.round((c[ate].t - c[de].t) * FS),
  s = amostras(corte, 2),
  antes = Math.round(LACO.sobra * FS),
  some = Math.round(0.03 * FS),
  no = (k, canal) => {
    const p = ((k % L) + L) % L,
      a = s[p * 2 + canal];
    return p < some ? a * Math.min(1, p / 90) + (s[(L + p) * 2 + canal] || 0) * (1 - p / some) : a;
  },
  saida = new Float32Array((L + antes * 2) * 2);
for (let k = 0; k < L + antes * 2; k++) for (const canal of [0, 1]) saida[k * 2 + canal] = no(k - antes, canal);
fs.writeFileSync('/tmp/laco.f32', Buffer.from(saida.buffer));
ffmpeg(
  '-f',
  'f32le',
  '-ac',
  '2',
  '-ar',
  String(FS),
  '-i',
  '/tmp/laco.f32',
  '-af',
  `volume=${GANHO.corte}`,
  '-b:a',
  '160k',
  'musicas/abertura.mp3'
);
console.log(
  `grade: ${c.length} compassos, ${m.repiques.length} repiques, firmeza ${e.firmeza.toFixed(3)} | laço de ${(L / FS).toFixed(4)} s`
);
console.log('no corte.js: segundos', (L / FS).toFixed(4), '| desvio do corte ao compasso', Math.round((CORTE_EM - c[de].t) * 1000), 'ms');
