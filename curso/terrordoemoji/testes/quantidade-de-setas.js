import { RF } from './rf.js';
// músicas das fases com menos e mais setas continuam vencíveis
for (const d of [0.5, 1, 2]) {
  let r = [];
  for (const F of RF.FASES)
    for (const modo of Object.keys(RF.MODOS)) {
      const m = RF.compor(F.id, F.receita);
      m.densidade = d;
      const p = RF.gerarPista(m, F, modo),
        P = new RF.Partida(m, p, RF.regua(F.nivel, modo), F, RF.CARROS[0], () => {}),
        b = RF.piloto(P);
      for (let t = -2; !P.acabou; t += 0.01) {
        b(t);
        P.atualizar(t);
      }
      r.push([P.fugiu, P.batidas, P.conta.erro, p.eventos.length]);
    }
  console.log(
    'setas',
    d,
    'fugas',
    r.filter(x => x[0]).length + '/' + r.length,
    'batidas',
    r.reduce((a, x) => a + x[1], 0),
    'erros',
    r.reduce((a, x) => a + x[2], 0),
    'setas médias',
    Math.round(r.reduce((a, x) => a + x[3], 0) / r.length)
  );
}
