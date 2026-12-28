import { RF, semAudio } from './rf.js';
// chefes: existem em toda pista com refrão, são derrubáveis por quem joga bem e escapam de quem joga mal; a caixa não repete
const ms = RF.FASES.map(F => [F, RF.compor(F.id, F.receita)]);
for (const { id } of RF.PRONTAS) for (const k of [0, 5, 11]) ms.push([RF.FASES[k], semAudio(id)]);
for (const modo of Object.keys(RF.MODOS))
  for (const [nome, erro, falha] of [
    ['perfeito', 0, 0],
    ['bom', 0.09, 0.04],
    ['fraco', 0.13, 0.12]
  ]) {
    let tot = 0,
      caiu = 0,
      fug = 0,
      sem = 0,
      dur = [];
    for (const [F, m] of ms) {
      const D = RF.regua(F.nivel, modo),
        p = RF.gerarPista(m, F, modo);
      if (!p.chefes.length) sem++;
      p.chefes.forEach(c => dur.push(c.ate - c.t));
      tot += p.chefes.length;
      const P = new RF.Partida(m, p, D, F, RF.CARROS[0], () => {}),
        b = RF.piloto(P, erro, falha);
      for (let t = -2; !P.acabou; t += 0.01) {
        b(t);
        P.atualizar(t);
      }
      caiu += P.derrubados;
      fug += P.fugiu;
    }
    console.log(
      modo.padEnd(11),
      nome.padEnd(9),
      'chefes',
      tot,
      'derrubados',
      caiu,
      '| fugas',
      fug + '/' + ms.length,
      '| pistas sem chefe',
      sem,
      '| duração',
      Math.min(...dur).toFixed(1) + ' a ' + Math.max(...dur).toFixed(1)
    );
  }
const G = { pinturas: [], colecao: [] },
  r = RF.sorteio(3),
  c = {};
let n = 0;
for (; RF.faltam(G).length && n < 999; n++) {
  const p = RF.abrirCaixa(G, { chefes: 1, estrelas: 1 }, r);
  c[p.tipo] = (c[p.tipo] || 0) + 1;
  if (p.tipo === 'pintura') {
    if (G.pinturas.includes(p.id)) throw 1;
    G.pinturas.push(p.id);
  } else if (p.tipo !== 'fichas') {
    const k = p.tipo + ':' + p.id;
    if (G.colecao.includes(k)) throw 2;
    G.colecao.push(k);
  }
}
console.log('caixas até completar', n, c, RF.abrirCaixa(G, { chefes: 0, estrelas: 0 }, r).tipo, RF.limparPlaca('são João 123!!'));
