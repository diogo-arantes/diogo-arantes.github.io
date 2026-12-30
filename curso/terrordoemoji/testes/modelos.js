import { RF } from './rf.js';
const M = RF.modelos,
  ver = (n, g) => {
    let nan = 0,
      zero = 0;
    const N = g.attributes.normal.array,
      P = g.attributes.position.array;
    for (let i = 0; i < N.length; i += 3) {
      const l = Math.hypot(N[i], N[i + 1], N[i + 2]);
      if (!(l === l) || !(P[i] + P[i + 1] + P[i + 2] === P[i] + P[i + 1] + P[i + 2])) nan++;
      else if (l < 0.01) zero++;
    }
    if (nan || zero) console.log(n, 'nan', nan, 'zero', zero);
  };
for (const c of RF.CARROS) ver(c.id, M.carro(c.id));
ver('policia', M.carro('seda', { policia: true }));
const arg = {
  pessoa: ['#d94f3a', '#2b3242'],
  pedra: ['#888888'],
  guardaSol: ['#c8402e'],
  varal: ['luzes'],
  estacionado: ['seda'],
  portal: ['#6a5148', '#66703a'],
  cerca: [6],
  trilho: [12],
  guardrail: [4],
  posteFio: [40],
  tunel: [11],
  vinhaEstaca: [6],
  vinhaFolha: [6],
  predio: [0],
  carro: null,
  eixos: null,
  cor: null,
  Peca: null,
  letreiro: null,
  sinal: null,
  texturas: null,
  palmeira: null,
  arvore: null,
  araucaria: null
};
for (const k in M) {
  if (arg[k] === null) continue;
  try {
    ver(k, M[k](...(arg[k] || [])));
  } catch (e) {
    console.log(k, e.message.slice(0, 60));
  }
}
