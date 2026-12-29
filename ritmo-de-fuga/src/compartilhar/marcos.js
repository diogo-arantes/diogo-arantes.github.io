/*
 * MARCOS — quantos pontos a corrida tinha a cada 5 s, para quem for desafiado comparar ao vivo.
 * Garante: no máximo 20 marcos, em ordem, só da corrida atual.
 * Nunca: guarda gestos, imagem ou som.
 */
import { PASSO_MARCO } from './desafio.js';

/** @type {number[]} */ let v = [];
export const zerarMarcos = () => {
  v = [];
};
/** Chame a cada quadro. @param {number} t @param {number} pontos */
export const marcarPontos = (t, pontos) => {
  while (v.length < 20 && t >= (v.length + 1) * PASSO_MARCO) v.push(pontos);
};
export const marcos = () => [...v];
