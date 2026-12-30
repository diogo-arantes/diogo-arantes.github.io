import { RF } from './rf.js';
let ruins = 0;
for (const F of RF.FASES) {
  const m = RF.compor(F.id, F.receita);
  for (const modo of Object.keys(RF.MODOS)) {
    const p = RF.gerarPista(m, F, modo),
      D = RF.regua(F.nivel, modo);
    const c = {};
    p.obstaculos.forEach(o => (c[o.tipo] = (c[o.tipo] || 0) + 1));
    const roda = (e, f, fit) => {
      const P = new RF.Partida(m, p, D, F, RF.CARROS[0], () => {});
      const bot = RF.piloto(P, e, f);
      let k = 0,
        v = null;
      for (let t = -2; t < m.duracao + 1 && !P.acabou; t += 1 / 120) {
        bot(t);
        if (fit) {
          const x = p.fitas[k];
          if (x && !v && t > x.t - 0.3) {
            const d = x.faixa > P.faixa ? 'dir' : 'esq';
            P.apertar(d, t);
            v = d;
          }
          if (x && v && t > x.t + 0.02) {
            P.apertar(v == 'dir' ? 'esq' : 'dir', t);
            v = null;
            k++;
          }
        }
        P.atualizar(t);
      }
      return P;
    };
    const a = roda(0, 0),
      b = roda(0.09, 0.04),
      d = roda(0.13, 0.12),
      g = roda(0, 0, 1);
    const s = P => `${P.fugiu ? 'fugiu' : 'PEGO@' + P.t.toFixed(0)} ${(P.precisao * 100).toFixed(0)}% d${P.distancia.toFixed(0)}`;
    if (a.batidas || !a.fugiu || p.fitas.length < 3 || g.fitas.size < 3 || g.batidas) ruins++;
    console.log(
      F.nome,
      modo,
      m.duracao.toFixed(0) + 's ev',
      p.eventos.length,
      `(${(p.eventos.length / m.duracao).toFixed(1)}/s)`,
      '| perfeito bat',
      a.batidas,
      'rasp',
      a.raspoes,
      'nit',
      a.nitros,
      '| bom',
      s(b),
      '| fraco',
      s(d),
      '| fitas',
      g.fitas.size,
      '/',
      p.fitas.length,
      'bat',
      g.batidas,
      modo == 'fuga' ? JSON.stringify(c) : ''
    );
  }
}
console.log('pistas com problema:', ruins);
for (const F of RF.FASES) {
  const m = RF.compor(F.id, F.receita),
    p = RF.gerarPista(m, F, 'fuga');
  console.log(
    F.nome,
    'túneis',
    p.tuneis.map(v => v.map(x => x.toFixed(1)).join('-')).join(' '),
    'turbos',
    p.turbos.length,
    'radares',
    p.radares.length
  );
}
