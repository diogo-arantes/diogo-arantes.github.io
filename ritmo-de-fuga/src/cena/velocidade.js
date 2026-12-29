/*
 * VELOCIDADE — o ritmo visual da estrada: quanto ela corre na largada, no refrão, com combo e no nitro.
 * Garante: muda devagar (`FOLEGO`), para as setas chegarem sempre num passo parecido; a pessoa pode deixar tudo mais calmo ou mais rápido.
 * Nunca: mexe no instante das setas, nos pontos ou na dificuldade.
 */

/** 1 = 124 km/h. */ export const LARGADA = 0.9;
const REFRAO = 0.12,
  COMBO = 0.24,
  NITRO = 0.14;
/** Quanto a velocidade pode mudar por segundo. Acima disso as setas à frente parecem parar e depois disparar. */ const FOLEGO = 0.08;
/** O que a pessoa escolhe em Ajustes. @type {Record<string, number>} */
export const ESCOLHAS = { calma: 0.86, normal: 1, rapida: 1.2 };

/**
 * Próxima velocidade. @param {number} k atual @param {number} fator de ESCOLHAS @param {number} energia da música, 0 a 1 @param {number} embalo combo, 0 a 1
 * @param {boolean} nitro @param {number} dt segundos @returns {number}
 */
export const proxima = (k, fator, energia, embalo, nitro, dt) => {
  const alvo = fator * (LARGADA + energia * REFRAO + Math.min(1, embalo) * COMBO + (nitro ? NITRO : 0)),
    passo = (alvo - k) * (1 - Math.exp(-1.8 * dt)),
    teto = FOLEGO * fator * dt;
  return k + Math.max(-teto, Math.min(teto, passo));
};
