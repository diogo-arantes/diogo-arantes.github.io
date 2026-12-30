import fs from 'node:fs';
import { RF } from './rf.js';
// a curva cai nos pontos-chave? "1" coberto, repetição na frase, sequências
const olha = (nome, m, F, modo, mostra) => {
  const p = RF.gerarPista(m, F, modo),
    ev = p.eventos,
    C = m.compassos.filter(c => c.t >= ev[0].t - 0.05 && c.t <= m.duracao - 3);
  const um = C.filter(c =>
      ev.some(e => Math.abs(e.t - c.t) < 0.06 || Math.abs(e.t - (c.golpes.find(g => g.passo == 0)?.t ?? c.t)) < 0.01)
    ).length,
    ids = [...new Set(ev.map(e => e.rajada).filter(Boolean))],
    tam = ids.map(i => ev.filter(e => e.rajada == i).length),
    emUm = ids.filter(i => {
      const f = ev.filter(e => e.rajada == i).pop();
      return C.some(c => Math.abs(c.t - f.t) < 0.06);
    }).length;
  let v = 9;
  for (let i = 1; i < ev.length; i++) v = Math.min(v, ev[i].t - ev[i - 1].t);
  console.log(
    nome.padEnd(16),
    modo.padEnd(6),
    '| "1" com curva',
    um + '/' + C.length,
    '| sequências',
    ids.length,
    'tamanhos',
    tam.join(','),
    'terminam no 1:',
    emUm,
    '| menor vão',
    v.toFixed(2),
    '| por s',
    (ev.length / m.duracao).toFixed(2)
  );
  if (mostra)
    for (const c of C.slice(mostra[0], mostra[1])) {
      const l = Array(16).fill('.');
      for (const e of ev) {
        const s = Math.round(((e.t - c.t) / c.dur) * 16);
        if (s >= 0 && s < 16 && e.t < c.t + c.dur - 0.03)
          l[s] = e.queda
            ? 'V'
            : e.rajada
              ? e.acao == 'dir'
                ? '>'
                : '<'
              : e.acao[0] == 'd'
                ? 'D'
                : e.acao[0] == 'e'
                  ? 'E'
                  : e.acao == 'pulo'
                    ? '^'
                    : '_';
      }
      console.log('    ', c.frase, l.join('').replace(/(....)/g, '$1|'), c.virada < 16 ? 'virada@' + c.virada : '');
    }
};
RF.FASES.forEach((F, i) => olha(F.nome, RF.compor(F.id, F.receita), F, 'fuga', [0, 3, 7, 11].includes(i) ? [4, 16] : 0));
for (const i of [0, 3, 8, 10]) {
  const u = fs.readFileSync(`/tmp/f${i}.f32`),
    x = new Float32Array(u.buffer, u.byteOffset, u.length / 4),
    e = RF.ouvir({ sampleRate: 22050, length: x.length, numberOfChannels: 1, getChannelData: () => x }),
    m = e.montar(e.batidas, 'x');
  for (const k of [0, 5, 11]) olha('ouvida ' + i + ' fase ' + (k + 1), m, RF.FASES[k], 'fuga', k == 5 && i < 9 ? [4, 16] : 0);
}
