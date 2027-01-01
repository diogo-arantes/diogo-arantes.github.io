/*
 * REGIAO NEVE — o que fica em volta da pista na serra nevada: pinheiros, cabanas, teleférico, lago e montanhas.
 * Garante: só camadas que se repetem (ver `Oficina`); nada invade a pista (|x| < 7).
 * Nunca: anima, ilumina ou decide regras.
 */
import * as M from './modelos/index.js';

/** @param {import('./oficina.js').Oficina} o */
export function montarNeve({ camada, solido, liso, sombra, gente, quadra, some, lado, dens, batS }) {
  const cheia = r => r() * 6;
  for (const [sem, passo, x0, x1] of [
    [1, 9, 10.8, 10],
    [4, 11, 12, 18],
    [7, 5, 27, 60]
  ])
    camada(
      sem === 7 ? [[M.pinheiro(sem), solido]] : [[M.pinheiro(sem), solido], sombra(4, 7)],
      passo * dens,
      (r, g) => [lado(g + sem) * (x0 + r() * x1), -0.2, cheia(r), 0.8 + r() * 0.75],
      sem === 7 ? { alcance: 420 } : {}
    );
  // muro de neve que o limpa-neve deixou dos dois lados
  for (const s of [1, 2])
    camada([[M.monte(s), solido]], 2.6, (r, g) => [lado(g + s) * (7.7 + r() * 0.7), -0.1, cheia(r), 0.8 + r() * 0.5], { alcance: 260 });
  camada([[M.monte(3), solido]], 7, (r, g) => [lado(g) * (11 + r() * 20), -0.15, cheia(r), 1.2 + r() * 1.6]);
  camada([[M.cabana(), solido], sombra(11, 10)], 74, (r, g) => [lado(g) * (19 + r() * 3), 0, lado(g) * -1.25, 1.05], {
    luz: (x, S) => [x * 0.82, 2, S, 2.8, 1.7, 0.7, 3.4]
  });
  camada([[M.cabana(), solido]], 131, r => [-(40 + r() * 12), 0, 1.1, 1.1], { desl: 40 });
  camada([[M.lampiaoNeve(), solido]], batS * 4, (r, g) => [lado(g) * 8.1, 0, g % 2 ? Math.PI : 0, 1], {
    liso: 1,
    luz: (x, S) => [x * 0.88, 3.75, S, 2.8, 1.7, 0.7, 2.2]
  });
  camada([[M.varal('luzes', 8, 5.6), solido]], batS * 8, (r, g) => (quadra(g, 2, 5) ? [0, 0, 0, 1] : some), { liso: 1, desl: batS * 2 });
  camada([[M.bonecoDeNeve(), solido], sombra(2, 3)], 57, (r, g) => [lado(g) * (9.4 + r()), 0, lado(g) * -0.9, 1 + r() * 0.2]);
  camada([[M.guardrail(5.4), solido]], 4, (r, g) => (quadra(g, 16, 40) ? [7.35, 0, Math.PI, 1] : some), { liso: 1, alcance: 400 });
  camada([[M.cerca(6), solido]], 6, (r, g) => (quadra(g, 12, 26) ? [-9.4, 0, 0, 1] : some), { liso: 1 });
  camada([[M.lagoGelado(), liso]], 246, () => [-23, 0, 0, 1], { desl: 120, liso: 1 });
  for (const [i, c] of ['#e0533a', '#2f8fd0', '#e8b03a'].entries())
    camada([[M.esquiador(c), solido]], 23 + i * 8, (r, g) => [lado(g + i) * (10.5 + r() * 9), 0, cheia(r), 1], { alcance: 280 });
  gente(37, (r, g) => [lado(g) * (9.6 + r() * 2), 0, cheia(r), 0.95 + r() * 0.12], 1);
  const T = 56;
  camada([[M.teleferico(T), solido]], T, () => [31, 0, 0, 1], { liso: 1, alcance: 900, comprido: T });
  for (const [i, x] of [28.2, 33.8].entries())
    camada([[M.cabine(), solido]], 28, () => [x, 9.3, 0, 1], {
      liso: 1,
      desl: 14 + i * 9,
      luz: (px, S) => [px, 10.4, S, 2, 1.4, 0.7, 1.6]
    });
  for (const s of [1, 2, 3])
    camada([[M.montanha(s), solido]], 88 + s * 21, (r, g) => [lado(g + s) * (105 + r() * 90), -3, cheia(r), 0.9 + r() * 0.8], {
      alcance: 900
    });
  camada([[M.pedra('#7e8aa0', 3), solido]], 31, (r, g) => [lado(g) * (12 + r() * 16), -0.3, cheia(r), 0.7 + r() * 1.4]);
}
