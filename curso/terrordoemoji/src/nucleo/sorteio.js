/*
 * SORTEIO — aleatório com semente.
 * Garante: mesma semente => mesma sequência, em qualquer aparelho.
 * Nunca: usa Math.random.
 */

/** @param {number} semente @returns {() => number} aleatório determinístico em [0,1) */
export const sorteio = semente => () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let x = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
