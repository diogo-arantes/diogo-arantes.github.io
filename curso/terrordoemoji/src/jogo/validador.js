/*
 * VALIDADOR — prova que uma pista não tem beco: de qualquer faixa em que o carro esteja sem ter batido, existe um caminho até o fim.
 * Garante: conta um dedo humano, com `DEDO` segundos entre um toque e outro; vale também para quem errou uma seta e saiu da linha.
 * Nunca: depende do piloto automático ou da linha das setas.
 */

/** Segundos entre dois toques seguidos. */ export const DEDO = 0.16;

/**
 * Obstáculos que tornam alguma faixa um beco. Anda do fim para o começo: uma faixa só presta se dela se alcança uma faixa que preste no obstáculo seguinte.
 * @param {{t:number, faixa:number, tipo:string}[]} obstaculos em ordem de tempo; faixa -1 = pista toda, que se passa com um toque a mais (pulo ou abaixada)
 * @returns {{i:number, faixa:number}[]} obstáculo seguinte ao beco e faixa presa; vazio = pista sã
 */
export const becos = obstaculos => {
  /** faixas que prestam logo depois do obstáculo em exame */ let presta = [true, true, true];
  const presos = [];
  let depois = 1e9;
  for (let i = obstaculos.length - 1; i >= 0; i--) {
    const o = obstaculos[i],
      prox = obstaculos[i + 1],
      folga = depois - o.t,
      agora = [0, 1, 2].map(f => {
        if (o.faixa === f) return false; // batida aqui já é erro de quem dirige, não beco
        return [0, 1, 2].some(g => presta[g] && (Math.abs(f - g) + (prox && prox.faixa < 0 ? 1 : 0)) * DEDO <= folga + 1e-6);
      });
    for (let f = 0; f < 3; f++) if (o.faixa !== f && !agora[f]) presos.push({ i: i + 1, faixa: f });
    presta = agora.map((v, f) => (o.faixa === f ? false : v));
    if (!presta.some(Boolean)) presta = [true, true, true].map((_, f) => o.faixa !== f); // já anotado: segue procurando outros
    depois = o.t;
  }
  return presos;
};

/** Tira o trânsito solto que forma beco; o que faz parte de uma manobra fica. @template {{t:number, faixa:number, tipo:string}} O @param {O[]} obstaculos @param {(o:O)=>boolean} fixo @returns {O[]} */
export const semBecos = (obstaculos, fixo) => {
  let v = obstaculos;
  for (let volta = 0; volta < 40; volta++) {
    const presos = becos(v);
    if (!presos.length) break;
    const fora = new Set();
    for (const { i } of presos)
      for (const j of [i, i - 1, i + 1])
        if (v[j] && !fixo(v[j])) {
          fora.add(j);
          break;
        }
    if (!fora.size) break;
    v = v.filter((_, i) => !fora.has(i));
  }
  return v;
};
