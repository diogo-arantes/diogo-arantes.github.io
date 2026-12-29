/*
 * VELOCIDADE — o ritmo visual da estrada: quanto ela corre na largada, no refrão, com combo e no nitro.
 * Garante: a base é rápida, e o que se soma no refrão e no nitro é pouco e chega aos poucos, porque é ali que há mais setas para ler.
 * Nunca: mexe no instante das setas, nos pontos ou na dificuldade.
 */

/** 1 = 124 km/h. Para acelerar o jogo, mude aqui: a base vale o tempo todo e não atrapalha a leitura. */ export const LARGADA = 0.902;
/** Quanto a energia da música soma. */ const REFRAO = 0.2;
/** Quanto o combo cheio soma; no nitro o embalo passa de 1 e soma um pouco mais. */ const EMBALO = 0.42;
/** O que a pessoa escolhe em Ajustes. @type {Record<string, number>} */
export const ESCOLHAS = { calma: 0.88, normal: 1, rapida: 1.12 };

/**
 * Próxima velocidade. @param {number} k atual @param {number} fator de ESCOLHAS @param {number} energia da música, 0 a 1 @param {number} embalo 0 a 1 pelo combo, 1,35 no nitro
 * @param {number} dt segundos @returns {number}
 */
export const proxima = (k, fator, energia, embalo, dt) =>
  k + (fator * (LARGADA + energia * REFRAO + embalo * EMBALO) - k) * (1 - Math.exp(-1.8 * dt));
