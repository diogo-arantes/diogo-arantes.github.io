/*
 * FITA — o registro de uma corrida: tudo o que foi pedido à `Partida`, na ordem e no instante exato.
 * Garante: refazer a fita sobre a mesma pista dá os mesmos pontos; por isso um resultado pode ser conferido por quem não viu a corrida.
 * Nunca: guarda imagem ou som, nem confia nos pontos que vieram de fora.
 *
 * @typedef {['atualizar'|'apertar'|'soltar'|'buzinar', number, string?]} Gesto
 */
import { Partida } from './partida.js';

/** Instante com quatro casas: cabe em texto e volta idêntico. @param {number} t */
export const exato = t => Math.round(t * 1e4) / 1e4;
const ACOES = ['esq', 'dir', 'pulo', 'baixo', 'nitro', 'voo'];

/** @param {any} P Partida @param {Gesto} g */
export const refazerGesto = (P, [o, t, acao]) => {
  if (o === 'atualizar') P.atualizar(t);
  else if (o === 'buzinar') P.buzinar(t);
  else P[o](acao, t);
};
/** Corre a fita inteira. @param {{musica:Musica, pista:Pista, regua:Regua, fase:Fase}} corrida @param {Carro} carro @param {Gesto[]} fita */
export const refazer = (corrida, carro, fita) => {
  const P = new Partida(corrida.musica, corrida.pista, corrida.regua, corrida.fase, carro, () => {});
  for (const g of fita) refazerGesto(P, g);
  return P;
};
/**
 * Confere um resultado. É a regra que um ranking público usaria: recalcula, não acredita.
 * @param {{musica:Musica, pista:Pista, regua:Regua, fase:Fase}} corrida @param {Carro} carro @param {Gesto[]} fita @param {{pontos:number, fugiu:boolean}} dito
 * @returns {{ok:boolean, motivo:string, pontos:number}}
 */
export const conferir = (corrida, carro, fita, dito) => {
  const nao = motivo => ({ ok: false, motivo, pontos: 0 });
  if (!Array.isArray(fita) || fita.length < 60 || fita.length > 60000) return nao('fita ausente ou fora de tamanho');
  let antes = -30,
    quadro = -30;
  for (const g of fita) {
    if (!Array.isArray(g) || !Number.isFinite(g[1]) || g[1] > corrida.musica.duracao + 2) return nao('instante inválido');
    if (g[0] === 'atualizar') {
      if (g[1] < antes - 0.2) return nao('tempo andou para trás');
      if (quadro > 0 && g[1] - quadro > 3) return nao('buraco na fita');
      quadro = g[1];
    } else if (g[0] === 'apertar' || g[0] === 'soltar') {
      if (!ACOES.includes(/** @type {string} */ (g[2]))) return nao('ação desconhecida');
    } else if (g[0] !== 'buzinar') return nao('registro desconhecido');
    antes = Math.max(antes, g[1]);
  }
  const P = refazer(corrida, carro, fita);
  if (!P.acabou) return nao('a corrida não terminou');
  if (P.pontos !== dito.pontos || P.fugiu !== dito.fugiu) return { ok: false, motivo: 'pontos não batem', pontos: P.pontos };
  return { ok: true, motivo: '', pontos: P.pontos };
};
