/*
 * DIREÇÃO (teste) — o carro só muda de faixa por causa da mão: toque atrasado não pode virar duas trocas, e a troca aparece rápido.
 */
import { RF } from './rf.js';
const m = RF.temaDaFuga();
let duplas = 0,
  toques = 0,
  atrasados = 0;
for (let semente = 0; semente < 12; semente++)
  for (const modo of ['passeio', 'fuga', 'implacavel']) {
    const c = RF.montarFuga(RF.configDe({ musica: 'tema', semente, modo }), m),
      P = new RF.Partida(
        c.musica,
        { ...c.pista, obstaculos: [] },
        { ...c.regua, policia: false },
        c.fase,
        RF.carroNeutro(RF.CARROS[2]),
        () => {}
      ),
      r = RF.sorteio(semente + 7),
      // mão de gente: 45 ms de atraso médio, com variação; um toque em cada oito sai bem atrasado
      dedos = c.pista.eventos
        .filter(e => e.acao === 'esq' || e.acao === 'dir')
        .map(e => {
          const tarde = r() < 0.125;
          return { e, tarde, t: e.t + (tarde ? c.regua.bom + 0.02 + r() * 0.12 : 0.045 + (r() - 0.5) * 0.12) };
        })
        .sort((a, b) => a.t - b.t);
    let i = 0;
    for (let t = -2; !P.acabou; t += 1 / 120) {
      for (; i < dedos.length && dedos[i].t <= t; i++) {
        const { e, tarde, t: q } = dedos[i],
          prox = c.pista.eventos.find(x => x.t > e.t),
          antes = P.faixa;
        P.apertar(e.acao, q);
        P.soltar(e.acao, q + 0.05);
        toques++;
        if (!tarde || (prox && prox.t - q < c.regua.bom)) continue; // colado na seta seguinte: vale para ela
        atrasados++;
        if (antes === e.para && P.faixa !== e.para) duplas++;
      }
      P.atualizar(t);
    }
  }
console.log(`toques ${toques}, atrasados ${atrasados}, trocas em dobro ${duplas}`);
console.log('problemas:', duplas);
