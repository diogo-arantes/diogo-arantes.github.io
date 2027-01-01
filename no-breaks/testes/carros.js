import fs from 'node:fs';
import { RF } from './rf.js';
const roda = (m, F, modo, c, erro, falha, pista) => {
  const p = pista || RF.gerarPista(m, F, modo),
    P = new RF.Partida(m, p, RF.regua(F.nivel, modo), F, c, () => {}),
    b = RF.piloto(P, erro, falha);
  for (let t = -2; !P.acabou; t += 1 / 90) {
    b(t);
    P.atualizar(t);
  }
  return P;
};
console.log('carro        fugas/12 perfeito | fugas/36 com erros | pontos médios');
const M = RF.FASES.map(F => RF.compor(F.id, F.receita)),
  PI = RF.FASES.map((F, i) => RF.gerarPista(M[i], F, 'fuga'));
for (const c of RF.CARROS) {
  let a = 0,
    b = 0,
    s = 0;
  RF.FASES.forEach((F, i) => {
    const P = roda(M[i], F, 'fuga', c, 0, 0, PI[i]);
    a += P.fugiu;
    s += P.pontos;
    for (const [e, f] of [
      [0.04, 0.04],
      [0.05, 0.08],
      [0.06, 0.12]
    ])
      b += roda(M[i], F, 'fuga', c, e, f, PI[i]).fugiu;
  });
  console.log(c.id.padEnd(12), a, b, Math.round(s / 12));
}
// setas menos/auto/mais numa música importada lenta e numa rápida
for (const i of [0, 3, 8]) {
  const u = fs.readFileSync('/tmp/f' + i + '.f32'),
    x = new Float32Array(u.buffer, u.byteOffset, u.length / 4),
    e = RF.ouvir({ sampleRate: 22050, length: x.length, numberOfChannels: 1, getChannelData: () => x });
  for (const d of [0.5, 1, 2]) {
    const m = e.montar(e.batidas, 'x');
    m.densidade = d;
    let ok = 0,
      n = [],
      pior = 9;
    for (const F of RF.FASES)
      for (const modo of Object.keys(RF.MODOS)) {
        const p = RF.gerarPista(m, F, modo);
        const P = roda(m, F, modo, RF.CARROS[0], 0, 0, p);
        ok += P.fugiu && !P.batidas;
        if (modo === 'fuga') n.push(p.eventos.length / m.duracao);
        for (let k = 1; k < p.eventos.length; k++) pior = Math.min(pior, p.eventos[k].t - p.eventos[k - 1].t);
      }
    console.log(
      m.bpm,
      'setas',
      d,
      'limpas',
      ok + '/36',
      'por s',
      Math.min(...n).toFixed(2),
      'a',
      Math.max(...n).toFixed(2),
      'menor vão',
      pior.toFixed(2)
    );
  }
}
