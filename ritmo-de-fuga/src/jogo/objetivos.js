/*
 * OBJETIVOS — metas curtas de habilidade, em escadas: cumprida uma, aparece a próxima da mesma escada.
 * Garante: ordem e prêmio fixos, sem sorteio e sem prazo; uma meta só paga uma vez, menos bater o recorde, que se renova.
 * Nunca: guarda progresso (recebe a lista das cumpridas) ou altera a partida.
 *
 * @typedef {{pontos:number, recorde:number, acabou:boolean, fugiu:boolean, P:any}} Situacao  P = Partida; recorde = marca a bater, 0 se não há.
 * @typedef {{id:string, texto:string, curto:string, meta:number, fichas:number, valor:(s:Situacao)=>number}} Objetivo  cumprido quando valor >= meta.
 */

const sim = b => (b ? 1 : 0);
/** Passeio não tem de quem escapar. @param {Situacao} s */ const fugiu = s => s.fugiu && s.P.D.policia;
const escada = (id, metas, fichas, texto, curto, valor) =>
  metas.map((m, i) => ({ id: `${id}${m}`, texto: texto(m), curto, meta: m, fichas: fichas[i], valor }));
/** Escadas na ordem em que aparecem. @type {Objetivo[][]} */
export const ESCADAS = [
  [
    { id: 'escapar', texto: 'Escape da polícia', curto: 'Fuga', meta: 1, fichas: 60, valor: s => sim(fugiu(s)) },
    { id: 'limpa', texto: 'Escape sem bater em nada', curto: 'Sem bater', meta: 1, fichas: 150, valor: s => sim(fugiu(s) && !s.P.batidas) },
    {
      id: 'semErro',
      texto: 'Escape sem errar nenhuma seta',
      curto: 'Sem errar',
      meta: 1,
      fichas: 400,
      valor: s => sim(fugiu(s) && !s.P.conta.erro)
    }
  ],
  escada(
    'combo',
    [15, 30, 60, 100],
    [60, 120, 220, 400],
    m => `Chegue a ${m} de combo`,
    'Combo',
    s => s.P.maiorCombo
  ),
  escada(
    'cinco',
    [5, 10, 20],
    [80, 160, 320],
    m => `Acerte ${m} perfeitos seguidos`,
    'Perfeitos',
    s => s.P.maiorPerfeitos
  ),
  escada(
    'precisao',
    [80, 90, 95],
    [80, 180, 350],
    m => `Termine com ${m}% de precisão`,
    'Precisão',
    s => (s.acabou && s.fugiu ? Math.floor(s.P.precisao * 100) : 0)
  ),
  escada(
    'nitro',
    [1, 3],
    [50, 120],
    m => (m > 1 ? `Use o nitro ${m} vezes` : 'Use o nitro uma vez'),
    'Nitros',
    s => s.P.nitros
  ),
  [
    { id: 'chefe', texto: 'Derrube o chefe do refrão', curto: 'Chefe', meta: 1, fichas: 150, valor: s => s.P.derrubados },
    { id: 'ceu', texto: 'Voe e pegue 20 estrelas', curto: 'Estrelas', meta: 20, fichas: 200, valor: s => s.P.estrelas }
  ],
  escada(
    'raspao',
    [15, 40],
    [80, 180],
    m => `Passe raspando por ${m} obstáculos`,
    'Raspões',
    s => s.P.raspoes
  ),
  escada(
    'buzina',
    [5, 15],
    [60, 140],
    m => `Buzine ${m} vezes em cima da batida`,
    'Buzinas',
    s => s.P.buzinasNoTempo
  )
];
/** Renova-se a cada corrida, quando já existe uma marca. @type {Objetivo} */
export const BATER_RECORDE = {
  id: 'recorde',
  texto: 'Bata o seu recorde',
  curto: 'Recorde',
  meta: 1,
  fichas: 50,
  valor: s => sim(s.recorde > 0 && s.pontos > s.recorde)
};

/** Metas abertas: a primeira que falta em cada escada, na ordem. @param {string[]} feitos @param {boolean} [temRecorde] @returns {Objetivo[]} */
export const abertos = (feitos, temRecorde = false) => {
  const v = ESCADAS.map(e => e.find(o => !feitos.includes(o.id))).filter(Boolean);
  return /** @type {Objetivo[]} */ (temRecorde ? [...v.slice(0, 2), BATER_RECORDE, ...v.slice(2)] : v);
};
/** Tudo o que esta corrida cumpriu, inclusive degraus seguidos da mesma escada. @param {string[]} feitos @param {Situacao} s @returns {Objetivo[]} */
export const cumpridos = (feitos, s) => {
  const v = [];
  for (const e of ESCADAS)
    for (const o of e) {
      if (feitos.includes(o.id)) continue;
      if (o.valor(s) < o.meta) break;
      v.push(o);
    }
  if (BATER_RECORDE.valor(s)) v.push(BATER_RECORDE);
  return v;
};
/** 0 a 1. @param {Objetivo} o @param {Situacao} s */
export const andamento = (o, s) => Math.max(0, Math.min(1, o.valor(s) / o.meta));
