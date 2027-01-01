/*
 * PILOTO — motorista automático da tela inicial e dos testes.
 * Garante: sem erro nem falha, vence qualquer pista.
 * Nunca: usa informação que o jogador não teria.
 */
import { sorteio } from '../nucleo/sorteio.js';

/** Motorista automático (menu e testes). @param {any} p Partida @param {number} erro desvio máximo em segundos @returns {(t:number)=>void} */
export const piloto = (p, erro = 0, falha = 0, voa = false) => {
  const r = sorteio(99);
  let i = 0,
    solta = null,
    alvo = null;
  return t => {
    const evs = p.pista.eventos;
    if (solta && t >= solta.t) {
      p.soltar(solta.acao, t);
      solta = null;
    }
    while (i < evs.length) {
      alvo = alvo ?? evs[i].t + (r() * 2 - 1) * erro;
      if (t < alvo) break;
      if (r() >= falha) {
        p.apertar(evs[i].acao, t);
        solta = { acao: evs[i].acao, t: evs[i].t + evs[i].segura };
      }
      i++;
      alvo = null;
    }
    if (p.nitro >= 100) p.apertar('nitro', t);
    if (voa && p.voos && t > 6) p.apertar('voo', t);
  };
};
