import { RF } from './rf.js';
// voo e itens: pousa na linha, nunca bate no voo, itens alcançáveis, tudo vencível
let voos = 0,
  ruins = 0,
  bat = 0,
  fug = 0,
  n = 0,
  durs = [],
  peg = 0,
  tot = 0,
  folg = [],
  err = 0,
  porTipo = {};
for (const F of RF.FASES)
  for (const modo of Object.keys(RF.MODOS)) {
    const m = RF.compor(F.id, F.receita),
      p = RF.gerarPista(m, F, modo);
    for (const ini of [3, 9, 17, 26]) {
      let P;
      const av = [];
      P = new RF.Partida(m, p, RF.regua(F.nivel, modo), F, RF.CARROS[0], a => {
        av.push(a);
        if (a.tipo === 'decolou') {
          voos++;
          durs.push(P.pouso - P.tVoo);
        }
        if (a.tipo === 'pousou') {
          let f = 1;
          for (const e of p.eventos) {
            if (e.t > P.t) break;
            f = e.para;
          }
          if (f !== P.faixa) ruins++;
          const px = p.eventos.find(e => e.t > P.t);
          if (px) folg.push(px.t - P.t);
        }
      });
      const b = RF.piloto(P);
      let f = 0;
      for (let t = -2; !P.acabou; t += 1 / 100) {
        b(t);
        if (t > ini && P.voos && !P.emVoo && t > f) {
          P.apertar('voo', t);
          f = t + 7;
        }
        P.atualizar(t);
      }
      bat += P.batidas;
      fug += P.fugiu;
      err += P.conta.erro;
      n++;
      peg += P.itens.size;
      tot += p.itens.length;
    }
    for (const i of p.itens) porTipo[i.tipo] = (porTipo[i.tipo] || 0) + 1;
  }
folg.sort((a, b) => a - b);
console.log(
  'partidas',
  n,
  'fugas',
  fug,
  'voos',
  voos,
  'duração',
  Math.min(...durs).toFixed(2),
  'a',
  Math.max(...durs).toFixed(2),
  '| pouso fora da faixa',
  ruins,
  'batidas',
  bat,
  'erros',
  err,
  '| folga após pouso min/mediana',
  folg[0].toFixed(2),
  folg[folg.length >> 1].toFixed(2),
  '| itens por corrida',
  (tot / n).toFixed(1),
  'pegos',
  ((peg / tot) * 100).toFixed(0) + '%',
  porTipo
);
