import { RF, semAudio } from './rf.js';
// as 5 músicas prontas em todas as fases: vencíveis, com as setas em cima dos ataques e dos repiques
let ruins = 0;
for (const { id } of RF.PRONTAS) {
  const m = semAudio(id),
    ataques = [...m.compassos.flatMap(c => c.golpes.map(g => g.t)), ...m.repiques.flatMap(r => r.toques)];
  for (const dens of [1, 0.5, 2])
    for (const modo of Object.keys(RF.MODOS)) {
      m.densidade = dens;
      let ev = 0,
        fora = 0,
        cob = 0,
        poss = 0,
        fug = 0,
        bat = 0,
        um = 0,
        uns = 0,
        men = 9;
      for (const F of RF.FASES) {
        const D = RF.regua(F.nivel, modo),
          p = RF.gerarPista(m, F, modo),
          P = new RF.Partida(m, p, D, F, RF.CARROS[0], () => {}),
          b = RF.piloto(P);
        for (let t = -2; !P.acabou; t += 0.01) {
          b(t);
          P.atualizar(t);
        }
        fug += P.fugiu;
        bat += P.batidas;
        ev += p.eventos.length;
        for (const e of p.eventos) if (!ataques.some(a => Math.abs(a - e.t) < 0.004)) fora++;
        p.eventos.forEach((e, i) => {
          if (i) men = Math.min(men, e.t - p.eventos[i - 1].t);
        });
        for (const r of m.repiques) {
          if (r.toques[0] < 4 || m.quedas.some(q => Math.abs(q - r.fim) < 0.6)) continue;
          poss++;
          const n = p.eventos.filter(e => e.t >= r.toques[0] - 0.01 && e.t <= r.fim + 0.01);
          if (n.length >= 3) cob++;
        }
        for (const c of m.compassos)
          if (c.t > 4 && c.t < m.duracao - 4) {
            uns++;
            if (p.eventos.some(e => Math.abs(e.t - c.t) < 0.01)) um++;
          }
      }
      if (fug < 12 || bat) ruins++;
      console.log(
        id.padEnd(11),
        'setas',
        dens,
        modo.padEnd(11),
        'fugas',
        fug + '/12 batidas',
        bat,
        '| por s',
        (ev / 12 / m.duracao).toFixed(2),
        '| fora de ataque',
        ((fora / ev) * 100).toFixed(1) + '%',
        '| repiques com sequência',
        Math.round((cob / poss) * 100) + '%',
        '| "1" com curva',
        Math.round((um / uns) * 100) + '%',
        '| menor vão',
        men.toFixed(3)
      );
    }
}
console.log('problemas:', ruins);
