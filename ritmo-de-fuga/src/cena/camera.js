/*
 * CAMERA — onde a câmera fica: vitrine, garagem, corrida, momentos de cinema e a volta em torno do carro depois da fuga.
 * Garante: um momento de cinema só tira a câmera do lugar enquanto a próxima seta está a pelo menos `LEITURA` segundos; com "reduzir tremor" ela nunca sai.
 * Nunca: altera a partida nem decide quando um momento acontece (quem pede é app/partida.js, por `Mundo.momento`).
 *
 * @typedef {{tipo:'salto'|'chefe'|'voo', t:number, dura:number}} Momento
 */

/** Segundos que a pessoa precisa para ler a próxima seta com a câmera no lugar. */ export const LEITURA = 0.7;
const suavizar = x => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
/** Quanto a câmera se afasta do lugar normal, de 0 a 1. @param {Momento|null} m @param {number} t @param {number} proxima instante da próxima seta */
export const pesoDoCinema = (m, t, proxima) => {
  if (!m || t < m.t) return 0;
  const fim = Math.min(m.t + m.dura, proxima - LEITURA);
  if (fim - m.t < 0.4 || t >= fim) return 0;
  return Math.min(suavizar((t - m.t) / 0.18), suavizar((fim - t) / 0.28));
};
/** Deslocamento de cada momento: lado, altura, fundo, campo de visão e altura do olhar. */
const PLANOS = {
  salto: { x: 2.1, y: -1.75, z: -1.3, fov: -7, olha: 0.9 },
  chefe: { x: -1.6, y: -1.3, z: 0.6, fov: 6, olha: 3.2 },
  voo: { x: -2.4, y: -1.2, z: 0.4, fov: 4, olha: 0.8 }
};

/**
 * Põe a câmera no lugar e devolve a força das linhas de velocidade.
 * @param {any} c THREE.PerspectiveCamera @param {any} mundo estado visual (ver mundo.js) @param {number} t @param {any} p Partida @param {number} pulso 0 a 1 na batida @param {{garagem?:boolean, menu?:boolean}} o
 */
export function posicionar(c, mundo, t, p, pulso, { garagem, menu }) {
  const { w, h, recuo, x, vx, giro, tremor, embalo, febre, tensao, soco, calmo, cine, momentoAtual } = mundo;
  const pe = w / h,
    retr = Math.max(0, 1 - pe),
    tr = calmo ? 0 : tremor ** 2;
  if (garagem) {
    const a = t * 0.35 + 2.6,
      R = pe < 1 ? 8.6 : 6.4;
    c.fov = 40 + retr * 14;
    c.setViewOffset(w, h, pe > 1 ? w * 0.16 : 0, recuo / 2, w, h);
    c.position.set(Math.sin(a) * R, 1.75, Math.cos(a) * R);
    c.lookAt(0, 0.62, 0);
    return 0;
  }
  if (menu) {
    const a = Math.sin(t * 0.16) * 0.2 + 0.42,
      R = pe < 1 ? 9.5 : 7.2;
    c.fov = 46 + retr * 12;
    c.setViewOffset(w, h, pe > 1 ? -w * 0.1 : 0, recuo / 2, w, h);
    c.position.set(x * 0.6 + Math.sin(a) * R, 1.55, Math.cos(a) * R);
    c.lookAt(x * (pe < 1 ? 1 : 0.6) - (pe < 1 ? -0.3 : 1.6), pe < 1 ? 0.9 : 1.15, pe < 1 ? -0.6 : -4);
    return 0;
  }
  c.clearViewOffset();
  const sub = p.subida,
    y = p.altura,
    bx = p.rebaixo,
    preso = p.acabou && !p.fugiu,
    vel = Math.max(0, embalo - 0.35) * 0.9 + Math.max(0, 1 - (t - p.tTurbo) / 0.9) * 0.7 + sub * 0.5,
    alto = p.emVoo ? y : 0,
    yc = y - alto,
    m = cine ? PLANOS[momentoAtual.tipo] : null,
    volta = p.acabou && p.fugiu && !calmo ? suavizar((t - p.t) / 3.4) : 0;
  c.fov =
    58 +
    retr * 17 +
    (calmo ? 0 : embalo * 11 + pulso * (0.4 + febre * 1.1) + soco ** 2 * 19 - tensao * 5 + febre * 3 + sub * 7) +
    (m ? m.fov * cine : 0) -
    volta * 12;
  let px = x * (0.62 + sub * 0.28) + Math.sin(t * 91) * tr * 0.4 + (m ? m.x * cine * Math.min(1, pe) : 0),
    py =
      3.15 +
      retr * (1.3 - sub) +
      yc * 0.25 +
      alto * 0.69 -
      bx * 0.55 +
      Math.sin(t * 77) * tr * 0.32 +
      (preso ? 1.3 : 0) +
      (m ? m.y * cine : 0),
    pz = 7.3 + retr * (1.3 + sub * 1.6) - embalo * 0.6 - tensao * 0.3 + (p.dPulo > 0.6 ? yc * 0.55 : 0) + (m ? m.z * cine : 0),
    ox = x * (0.72 + sub * 0.2) + (calmo ? 0 : vx * 0.01),
    oy = 1.2 + yc * 0.2 + alto * 0.46 - bx * 0.1 + (m ? m.olha * cine : 0),
    oz = -11;
  if (volta) {
    // depois da fronteira a câmera dá a volta e termina de frente para o carro
    const a = volta * 2.55,
      R = pe < 1 ? 9 : 7.2;
    px += (x + Math.sin(a) * R - px) * volta;
    py += (1.5 - py) * volta;
    pz += (Math.cos(a) * R - pz) * volta;
    ox += (x - ox) * volta;
    oy += (0.8 - oy) * volta;
    oz += (0 - oz) * volta;
  }
  c.position.set(px, py, pz);
  c.lookAt(ox, oy, oz);
  if (!calmo) c.rotateZ((-vx * 0.0022 - giro * 0.06) * (1 - volta));
  return vel;
}
