/*
 * TEMPO — que horas são e se chove em cada instante da corrida.
 * Garante: só funções do tempo da música; a mesma chuva guardada na corrida refaz o replay igual.
 * Nunca: desenha, faz som ou influi na pista: chuva e noite são só cenário.
 *
 * @typedef {{de:number, ate:number}} Chuva  segundos da música em que a pancada começa e termina.
 */

/** Chance de chover numa corrida, fora do deserto. */ const CHANCE = 0.5;
/** Segundos de uma pancada: de 27 a 33. */ const DURA = [27, 33];
/** Segundos para a chuva engrossar e para parar. */ const VIRADA = 3.5;
/** Segundos para o asfalto molhar e para secar. */ const MOLHA = 5,
  SECA = 14;
/** Sem chuva na largada nem no fim da música. */ const FOLGA = 9;

const rampa = (a, b, v) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
/** Pode chover aos poucos aqui? No Temporal chove a pista inteira. @param {Fase} fase */
export const podeChover = fase => fase.regiao !== 'deserto' && fase.clima !== 'chuva';
/** Decide a pancada de uma corrida; null = tempo firme. @param {Fase} fase @param {number} duracao da música @param {()=>number} [sorte] @returns {Chuva|null} */
export const sortearChuva = (fase, duracao, sorte = Math.random) => {
  if (!podeChover(fase) || sorte() >= CHANCE) return null;
  const dura = DURA[0] + (DURA[1] - DURA[0]) * sorte(),
    sobra = duracao - 2 * FOLGA - dura;
  if (sobra < 0) return null; // música curta demais para caber uma pancada
  const de = FOLGA + sobra * sorte();
  return { de, ate: de + dura };
};
/** Força da chuva agora, 0 a 1. @param {Fase} fase @param {Chuva|null} c @param {number} t */
export const chuvaEm = (fase, c, t) =>
  fase.clima === 'chuva' ? 1 : c ? rampa(c.de, c.de + VIRADA, t) * (1 - rampa(c.ate - VIRADA, c.ate, t)) : 0;
/** Quanto o asfalto está molhado, 0 a 1: demora mais que a chuva para ir embora. @param {Fase} fase @param {Chuva|null} c @param {number} t */
export const molhadoEm = (fase, c, t) =>
  fase.clima === 'chuva' ? 1 : c ? rampa(c.de, c.de + MOLHA, t) * (1 - rampa(c.ate - VIRADA, c.ate + SECA, t)) : 0;
/** Instante do céu (ver MOMENTOS): ao longo da música ou, onde anoitece, em `luz[2]` segundos. @param {Fase} fase @param {number} t @param {number} duracao */
export const luzEm = (fase, t, duracao) => {
  const [a, b, seg = duracao] = fase.luz;
  return a + (b - a) * Math.max(0, Math.min(1, t / seg));
};
