/*
 * OUVIDO — mede o motor que lê a música contra gabarito exato: batida, "1", refrões, repiques e ataques.
 * Garante: sai com "problemas: N"; N conta as músicas cuja batida, "1" ou refrão ficou abaixo do mínimo.
 * Nunca: entra no jogo. As músicas saem de testes/gabarito/provas.py (treze estilos que o jogo não traz) e das faixas prontas.
 * Uso: node testes/ouvido.js [PASTA dos .f32 e .json] [nomes…]   PADRÃO /tmp/provas, gerada se faltar.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { RF, semAudio } from './rf.js';

const pasta = process.argv[2] || '/tmp/provas',
  so = process.argv.slice(3),
  aqui = f => new URL(f, import.meta.url).pathname;
const rodar = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
};
if (!fs.existsSync(`${pasta}/violao~.json`)) rodar('python3', [aqui('gabarito/provas.py'), pasta]);
for (const { id } of RF.PRONTAS)
  if (!fs.existsSync(`${pasta}/_${id}.f32`))
    rodar('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      aqui(`../musicas/${id}.mp3`),
      '-ac',
      '1',
      '-ar',
      '22050',
      '-f',
      'f32le',
      `${pasta}/_${id}.f32`
    ]);
const mk = x => /** @type {any} */ ({ sampleRate: 22050, length: x.length, numberOfChannels: 1, getChannelData: () => x });
const ler = n => {
  const b = fs.readFileSync(`${pasta}/${n}.f32`);
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
};
/** Quanto duas listas de instantes coincidem, de 0 a 1 (média harmônica de achados e certos). @param {number[]} a @param {number[]} b @param {number} tol */
const junta = (a, b, tol) => {
  let c = 0,
    j = 0;
  for (const t of a) {
    while (j < b.length && b[j] < t - tol) j++;
    if (j < b.length && Math.abs(b[j] - t) <= tol) {
      c++;
      j++;
    }
  }
  return a.length + b.length ? (2 * c) / (a.length + b.length) : 1;
};
const acham = (a, b, tol) => (b.length ? b.filter(t => a.some(x => Math.abs(x - t) <= tol)).length / b.length : 1);
/** @param {string} n */
const gabarito = n => {
  if (n[0] !== '_') return JSON.parse(fs.readFileSync(`${pasta}/${n}.json`, 'utf8'));
  const m = semAudio(n.slice(1));
  return {
    batidas: m.batidas,
    uns: m.compassos.map(c => c.t),
    quedas: m.quedas,
    golpes: m.compassos.flatMap(c => c.golpes.map(g => [g.t, g.forca])),
    repiques: m.repiques.map(r => [r.toques[0], r.fim, r.toques.length])
  };
};
const nomes = fs
  .readdirSync(pasta)
  .filter(f => f.endsWith('.f32'))
  .map(f => f.slice(0, -4))
  .filter(n => !so.length || so.includes(n));
let ruins = 0;
const soma = { bat: 0, um: 0, que: 0, falso: 0, rep: 0, gol: 0, certo: 0 };
const pc = v => String(Math.round(v * 100)).padStart(4);
console.log('música'.padEnd(14), 'bpm'.padEnd(12), 'batida   "1"  refrão(falsos)  repique ataques certos  desvio');
for (const n of nomes) {
  const G = gabarito(n),
    x = ler(n),
    T0 = Date.now(),
    e = RF.ouvir(mk(x)),
    m = e.montar(e.batidas, n),
    ms = Date.now() - T0,
    fim = G.batidas[G.batidas.length - 1],
    dentro = v => v.filter(t => t > 1.5 && t < Math.min(fim, x.length / 22050) - 1),
    bpm = v => (60 * (v.length - 1)) / (v[v.length - 1] - v[0]);
  let gb = dentro(G.batidas),
    gu = dentro(G.uns);
  const eb = dentro(m.batidas),
    eu = dentro(m.compassos.map(c => c.t));
  // contar em dobro ou pela metade ainda é estar no ritmo: a comparação usa o nível de quem leu
  const r = bpm(eb) / bpm(gb);
  if (r > 1.8 && r < 2.2) {
    gb = gb.flatMap((t, i) => (i + 1 < gb.length ? [t, (t + gb[i + 1]) / 2] : [t]));
    gu = gu.flatMap((t, i) => (i + 1 < gu.length ? [t, (t + gu[i + 1]) / 2] : [t]));
  }
  const alvoB = r > 0.45 && r < 0.55 ? gb.filter(t => eb.some(y => Math.abs(y - t) < 0.12)) : gb,
    alvoU = r > 0.45 && r < 0.55 ? gu.filter((_, i) => i % 2 === (gu.findIndex(t => eu.some(y => Math.abs(y - t) < 0.1)) & 1)) : gu,
    bat = junta(eb, alvoB, 0.07) * (r > 0.45 && r < 0.55 ? Math.min(1, (2 * alvoB.length) / gb.length) : 1),
    um = junta(eu, alvoU, 0.07),
    que = acham(m.quedas, G.quedas, 0.15),
    falso = m.quedas.filter(t => !G.quedas.some(q => Math.abs(q - t) < 0.15)).length,
    rep = acham(
      m.repiques.map(v => v.fim),
      G.repiques.filter(v => v[2] >= 4).map(v => v[1]),
      0.2
    ),
    meus = m.compassos.flatMap(c => c.golpes.map(g => g.t)),
    todos = G.golpes.map(g => g[0]),
    gol = acham(
      meus,
      G.golpes.filter(g => g[1] >= 0.45).map(g => g[0]),
      0.045
    ),
    certo = acham(todos, meus, 0.045),
    d = eb.map(t => Math.min(...gb.map(y => Math.abs(y - t)))).sort((a, b) => a - b);
  const ok = bat > 0.9 && um > 0.8 && que >= 0.5;
  if (!ok) ruins++;
  soma.bat += bat;
  soma.um += um;
  soma.que += que;
  soma.falso += falso;
  soma.rep += rep;
  soma.gol += gol;
  soma.certo += certo;
  console.log(
    n.padEnd(14),
    `${bpm(eb).toFixed(1)}/${bpm(dentro(G.batidas)).toFixed(1)}`.padEnd(12),
    pc(bat),
    pc(um),
    '  ',
    pc(que),
    `(${falso})`,
    '      ',
    pc(rep),
    '  ',
    pc(gol),
    pc(certo),
    '  ',
    `${Math.round(d[d.length >> 1] * 1000)} ms`,
    ok ? '' : '  << abaixo do mínimo',
    `${ms} ms`
  );
}
// prévias de 30 s, como as do catálogo usadas nos links do YouTube: o andamento tem de sair exato
let previas = 0;
for (const n of nomes) {
  const x = ler(n),
    G = gabarito(n).batidas,
    certo = (60 * (G.length - 1)) / (G[G.length - 1] - G[0]);
  for (const p of [0.05, 0.45]) {
    const i = Math.floor(x.length * p),
      m = RF.ritmoDa(mk(x.slice(i, i + 22050 * 30))),
      firme = n.endsWith('~') || n === '_no_brakes', // andamento vivo: o certo é não confiar, ou chegar perto
      ok = firme || (m && [0.5, 1, 2].some(k => Math.abs(m.bpm / certo / k - 1) < 0.0004));
    if (!ok) {
      previas++;
      console.log('prévia errada:', n, p, m?.bpm, 'de', certo.toFixed(2));
    }
  }
}
console.log('prévias erradas:', previas, 'de', nomes.length * 2);
ruins += previas;
// quem corrige à mão manda: a grade refeita cai onde a pessoa tocou, mesmo no contratempo e com a mão imprecisa
for (const n of ['rock', 'samba', '_giro', 'balada', 'shuffle'].filter(n => nomes.includes(n)))
  for (const fora of [0, 0.5]) {
    const G = gabarito(n).batidas,
      q = G[31] - G[30],
      toques = G.slice(30, 40).map((t, i) => t + fora * q + [0.03, -0.02, 0.05, 0.01, -0.03, 0.04, 0, 0.02, -0.01, 0.03][i]),
      b = RF.ouvir(mk(ler(n))).bater(toques),
      erro = toques.map(t => b.reduce((m, x) => (Math.abs(x - t) < Math.abs(m) ? x - t : m), 9)).sort((x, y) => x - y)[5],
      certo = (b[b.length - 1] - b[0]) / (b.length - 1) / q;
    if (Math.abs(erro) > 0.06 || Math.abs(certo - 1) > 0.02) {
      ruins++;
      console.log('ERRO nos toques:', n, fora, erro.toFixed(3), certo.toFixed(3));
    }
  }
const chiado = Float32Array.from({ length: 22050 * 30 }, (_, i) => Math.sin(i * i * 12.9898) * 0.2);
if (RF.ritmoDa(mk(chiado))) {
  ruins++;
  console.log('ERRO: chiado virou batida');
}
const N = nomes.length;
console.log(
  `média: batida ${pc(soma.bat / N)}  "1" ${pc(soma.um / N)}  refrão ${pc(soma.que / N)} (falsos ${soma.falso})  repique ${pc(soma.rep / N)}  ataques ${pc(soma.gol / N)} certos ${pc(soma.certo / N)}`
);
console.log('problemas:', ruins);
