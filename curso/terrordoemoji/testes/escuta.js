import fs from 'node:fs';
import { RF } from './rf.js';
const analisar = (audio, titulo) => {
  const e = RF.ouvir(audio);
  return e.montar(e.batidas, titulo);
};
const est = v => {
  v = v.slice().sort((a, b) => a - b);
  const q = p => v[Math.floor(p * (v.length - 1))];
  return `mediana ${q(0.5).toFixed(0)}ms p5 ${q(0.05).toFixed(0)} p95 ${q(0.95).toFixed(0)}`;
};
const mk = (x, sr) => ({ sampleRate: sr, length: x.length, numberOfChannels: 1, getChannelData: () => x });
const perto = (v, t) => v.reduce((m, x) => (Math.abs(x - t) < Math.abs(m) ? x - t : m), 9) * 1000;
RF.FASES.forEach((F, i) => {
  const b = fs.readFileSync(`/tmp/f${i}.f32`),
    x = new Float32Array(b.buffer, b.byteOffset, b.length / 4),
    m = RF.compor(F.id, F.receita);
  const a = analisar(mk(x, 22050), 'x');
  const ac = a.compassos.flatMap(c => c.golpes.map(g => g.t)),
    ev = RF.gerarPista(m, F, 'fuga').eventos.filter(e => e.t < 78 && e.t % 8 > 0.2);
  const e1 = ev.map(e => perto(ac, e.t));
  const forte = e1.filter(v => Math.abs(v) < 40).length / e1.length;
  const bt = a.batidas.filter(t => t > 8 && t < 76).map(t => perto(m.batidas, t));
  console.log(
    F.nome,
    F.receita.bpm,
    '| manobras com ataque audível:',
    (forte * 100).toFixed(0) + '%',
    est(e1.filter(v => Math.abs(v) < 40)),
    '| importada: bpm',
    a.bpm,
    'batidas',
    est(bt)
  );
});
// andamento que varia (banda ao vivo) + suingue, 44.1 kHz
const sr = 44100,
  x = new Float32Array(sr * 60),
  v = [];
let t = 0.4,
  k = 0;
while (t < 59) {
  v.push(t);
  for (const [d, f, g] of [
    [0, k % 2 ? 190 : 60, 0.7],
    [(0.62 * 60) / 104, 3000, 0.12]
  ])
    for (let i = 0; i < 4000; i++) {
      const j = (((t + d) * sr) | 0) + i;
      if (j < x.length) x[j] += Math.sin((i * f * 6.283) / sr) * Math.exp(-i / 900) * g;
    }
  t += 60 / (104 + 6 * Math.sin(t / 9));
  k++;
}
const a = analisar(mk(x, sr), 'v');
console.log('andamento variável:', a.bpm, est(a.batidas.filter(t => t > 2 && t < 57).map(t => perto(v, t))));
// introdução em silêncio, 74 bpm lento, 172 bpm rápido, e correção por toques imprecisos
console.log('--- correções');
const faz = (bpm, ini, dur, contra) => {
  const sr = 44100,
    x = new Float32Array(sr * dur),
    v = [];
  let k = 0;
  for (let t = ini; t < dur - 0.3; t += 60 / bpm, k++) {
    v.push(t);
    for (const [d, f, g] of [
      [0, k % 2 ? 190 : 60, 0.7],
      [30 / bpm, contra ? 80 : 5000, contra ? 0.8 : 0.15]
    ])
      for (let i = 0; i < 4000; i++) {
        const j = (((t + d) * sr) | 0) + i;
        if (j < x.length) x[j] += Math.sin((i * f * 6.283) / sr) * Math.exp(-i / 900) * g;
      }
  }
  return [mk(x, sr), v];
};
for (const [bpm, ini, c] of [
  [74, 3.21, 0],
  [92, 0.1, 0],
  [128, 6.4, 0],
  [172, 1.13, 0],
  [100, 0.5, 1]
]) {
  const [au, v] = faz(bpm, ini, 60, c);
  const T0 = Date.now(),
    e = RF.ouvir(au),
    ms = Date.now() - T0;
  const m = e.montar(e.batidas, 'x');
  const toq = v.slice(20, 30).map((t, i) => t + [0.03, -0.02, 0.05, 0.01, -0.03, 0.04, 0, 0.02, -0.01, 0.03][i]);
  const b2 = e.bater(toq);
  console.log(
    bpm,
    'auto',
    m.bpm,
    est(e.batidas.filter(t => t > ini && t < 59).map(t => perto(v, t))),
    'firmeza',
    e.firmeza.toFixed(2),
    '| por toque',
    ((60 * (b2.length - 1)) / (b2[b2.length - 1] - b2[0])).toFixed(1),
    est(b2.filter(t => t > ini && t < 59).map(t => perto(v, t))),
    '| eventos',
    RF.gerarPista(m, RF.FASES[5], 'fuga').eventos.length,
    ms + 'ms'
  );
}
