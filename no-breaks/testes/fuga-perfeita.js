/*
 * FUGA PERFEITA (teste) — duração, repetição, justiça e arco de intensidade em muitas sementes.
 */
import fs from 'node:fs';
import { RF } from './rf.js';
const grade = id => JSON.parse(fs.readFileSync(new URL(`../musicas/${id}.json`, import.meta.url), 'utf8')),
  musica = id => (id === 'tema' ? RF.temaDaFuga() : RF.cortarPronta(id, grade(id), null));
let ruins = 0;
const erro = (...a) => (ruins++, console.log('ERRO', ...a));
const correr = (c, desvio, falha) => {
  const P = new RF.Partida(
      c.musica,
      c.pista,
      c.regua,
      c.fase,
      RF.carroNeutro(RF.CARROS[3]),
      a => (avisos[a.tipo] = (avisos[a.tipo] || 0) + 1)
    ),
    b = RF.piloto(P, desvio, falha);
  for (let t = -2; t < c.musica.duracao + 1 && !P.acabou; t += 1 / 120) {
    b(t);
    P.atualizar(t);
  }
  return P;
};
let avisos = {},
  sementes = 0;
const fuga = { passeio: [0, 0], fuga: [0, 0], implacavel: [0, 0] };
for (const id of RF.MUSICAS) {
  const m = musica(id);
  if (m.duracao < RF.CURTA || m.duracao > RF.LONGA) erro(id, 'duração', m.duracao);
  for (let i = 1; i < m.compassos.length; i++)
    if (Math.abs(m.compassos[i].t - m.compassos[i - 1].t - m.compassos[i - 1].dur) > 0.002) erro(id, 'compasso solto', i);
  for (const modo of Object.keys(RF.MODOS))
    for (let semente = 0; semente < 25; semente++) {
      const cfg = RF.configDe({ musica: id, semente, modo }),
        a = RF.montarFuga(cfg, m),
        b = RF.montarFuga({ ...cfg }, musica(id)),
        p = a.pista;
      sementes++;
      if (RF.impressao(p) !== RF.impressao(b.pista)) erro(id, modo, semente, 'pista diferente na segunda geração');
      if (semente && RF.impressao(p) === RF.impressao(RF.montarFuga({ ...cfg, semente: 0 }, m).pista)) erro(id, 'semente sem efeito');
      const presos = RF.becos(p.obstaculos);
      if (presos.length) erro(id, modo, semente, 'beco em', p.obstaculos[presos[0].i]?.t);
      avisos = {};
      const P = correr(a, 0, 0);
      if (!P.fugiu || P.batidas) erro(id, modo, semente, 'as setas levam a uma batida', P.batidas);
      if (
        modo === 'passeio' &&
        (p.chefes.length || P.cerco || P.distancia !== 100 || p.obstaculos.some(o => o.tipo === 'contramao' || o.tipo === 'espinhos'))
      )
        erro(id, 'polícia no Passeio');
      const fraco = correr(a, 0.12, 0.2);
      fuga[modo][0] += fraco.fugiu;
      fuga[modo][1]++;
      const q = (x, y) => p.eventos.filter(e => e.t >= x * m.duracao && e.t < y * m.duracao).length / ((y - x) * m.duracao);
      if (!semente)
        console.log(
          id.padEnd(10),
          modo.padEnd(10),
          m.duracao.toFixed(1) + ' s',
          'setas/s por ato',
          [q(0, 0.2), q(0.2, 0.47), q(0.47, 0.8), q(0.8, 0.96)].map(v => v.toFixed(1)).join(' '),
          '| chefes',
          p.chefes.length,
          '| saltos',
          p.quedas.map(t => t.toFixed(0)).join(),
          '| cerco',
          p.intensidade.cercos.map(c => c.n + '@' + c.t.toFixed(0)).join(' '),
          '| pontos',
          P.pontos
        );
      if (!semente && !(q(0, 0.2) < q(0.47, 0.8))) erro(id, modo, 'o arco não sobe');
      if (!semente && p.quedas[p.quedas.length - 1] < m.duracao - 9) erro(id, modo, 'sem salto final');
    }
}
console.log(
  'sementes',
  sementes,
  '| jogador fraco (erra 20%, desvio de 120 ms) escapa:',
  Object.entries(fuga)
    .map(([k, [a, b]]) => `${k} ${a}/${b}`)
    .join(', ')
);
console.log('problemas:', ruins);
