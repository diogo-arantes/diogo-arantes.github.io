/*
 * TRECHOS (teste) — ouve só pedaços das cinco músicas prontas, cuja grade é conhecida, e compara a batida achada com a verdadeira.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { RF } from './rf.js';
const FS = 24000;
let ruins = 0,
  foraDoUm = 0;
const r = RF.sorteio(9);
for (const id of ['retrovisor', 'giro', 'ultima', 'fumaca', 'baile']) {
  const g = JSON.parse(fs.readFileSync(new URL(`../musicas/${id}.json`, import.meta.url), 'utf8')),
    cru = spawnSync(
      'ffmpeg',
      ['-v', 'error', '-i', new URL(`../musicas/${id}.mp3`, import.meta.url).pathname, '-ac', '1', '-ar', String(FS), '-f', 'f32le', '-'],
      { maxBuffer: 1 << 28 }
    ).stdout,
    x = new Float32Array(cru.buffer.slice(cru.byteOffset, cru.byteOffset + (cru.length & ~3))),
    atraso = RF.atrasoDoArquivo({ sampleRate: FS, length: x.length, getChannelData: () => x }, g.primeiro);
  for (const [nome, ruido, erroDoRelogio] of [
    ['limpo', 0, 0],
    ['microfone', 0.06, 0.012]
  ]) {
    const D = x.length / FS,
      trecho = (de, seg) => {
        const y = x.slice(Math.round(de * FS), Math.round((de + seg) * FS));
        if (ruido) {
          // sala: um eco curto, menos grave e chiado
          let p = 0;
          for (let i = 0; i < y.length; i++) {
            p += (y[i] - p) * 0.02;
            y[i] = y[i] - 0.7 * p + (i > 700 ? 0.25 * y[i - 700] : 0) + (r() - 0.5) * 2 * ruido;
          }
        }
        return {
          em: de + (r() - 0.5) * 2 * erroDoRelogio,
          audio: { sampleRate: FS, length: y.length, numberOfChannels: 1, getChannelData: () => y }
        };
      },
      a = RF.acharMarca(trecho(D * 0.3, 20.5), [trecho(D * 0.78, 4), trecho(D * 0.06, 4)]),
      q = 60 / g.bpm,
      t0 = g.ini + atraso,
      { inicio, batida, bpm } = a.marca,
      dobro = Math.log2(batida / q),
      erro = t => {
        const k = (inicio + batida * Math.round((t - inicio) / batida) - t0) / Math.min(q, batida);
        return Math.abs(k - Math.round(k)) * Math.min(q, batida) * 1000;
      },
      um = ((Math.round((inicio - t0) / q) % 4) + 4) % 4,
      ok = Math.abs(dobro - Math.round(dobro)) < 0.002 && erro(2) < 30 && erro(D - 5) < 30;
    if (um) foraDoUm++;
    if (!ok) ruins++;
    console.log(
      ok ? 'ok  ' : 'ERRO',
      id.padEnd(10),
      nome.padEnd(9),
      'bpm',
      bpm,
      'de',
      g.bpm,
      '| erro no começo',
      erro(2).toFixed(0),
      'ms, no fim',
      erro(D - 5).toFixed(0),
      'ms | "1" fora por',
      um,
      '| nitidez',
      a.nitidez.map(v => v.toFixed(1)).join('·'),
      'escorrega',
      (a.escorrega * 1000).toFixed(0),
      'ms | padrão',
      a.marca.padrao.join(' ')
    );
    const m = RF.marcada('x', a.marca, D, 'v'),
      p = RF.gerarPista(m, RF.FASES[4], 'fuga');
    if (p.eventos.length < 30 || RF.becos(p.obstaculos).length) (ruins++, console.log('ERRO pista', id, p.eventos.length));
  }
}
// silêncio e chiado não viram batida firme
const y = Float32Array.from({ length: FS * 21 }, () => (r() - 0.5) * 0.4),
  chiado = { em: 10, audio: { sampleRate: FS, length: y.length, numberOfChannels: 1, getChannelData: () => y } };
try {
  const a = RF.acharMarca(chiado, []);
  console.log('chiado: nitidez', a.nitidez.map(v => v.toFixed(1)).join('·'));
} catch (e) {
  console.log('chiado:', e.message);
}
try {
  RF.acharMarca(
    { em: 0, audio: { sampleRate: FS, length: y.length, numberOfChannels: 1, getChannelData: () => new Float32Array(y.length) } },
    []
  );
  ruins++;
  console.log('ERRO silêncio virou batida');
} catch (e) {
  console.log('silêncio:', e.message);
}
console.log('"1" do compasso fora do lugar em', foraDoUm, 'de 10 (as setas continuam na batida)');
console.log('problemas:', ruins);
