/*
 * REGIAO MATA — o que fica em volta da pista na Serra do Mar: de um lado o barranco coberto de mata, com pedras e cachoeiras; do outro, o vale com bruma.
 * Garante: só camadas que se repetem (ver `Oficina`); nada invade a pista (|x| < 7); o lado alto troca ao longo do caminho, junto com o terreno (ver `encosta`).
 * Nunca: anima, ilumina ou decide regras.
 */
import * as M from './modelos/index.js';
import { encosta } from './shaders.js';

/** @param {import('./oficina.js').Oficina & {folhagem:{copa:any, fronde:any, larga:any}, agua:any, bruma:any, capim:(x0:number, x1:number, passo:number)=>void}} o */
export function montarMata({ camada, solido, sombra, gente, quadra, some, lado, dens, batS, folhagem, agua, bruma, capim }) {
  const { copa, fronde, larga } = folhagem,
    cheia = r => r() * 6,
    par = (a, folha) => [
      [a.tronco, solido],
      [a.folha, folha]
    ],
    /** Do lado do barranco, a `x` metros do eixo; some onde o lado alto está trocando. */ noAlto = (S, x, giro, e = 1) => {
      const l = encosta(S);
      return Math.abs(l) < 0.85 ? some : [-Math.sign(l) * x, 0, Math.sign(l) * (Math.PI / 2) + giro, e];
    },
    /** Do lado do vale. */ noVale = (S, x, giro, e = 1) => {
      const l = encosta(S);
      return Math.abs(l) < 0.85 ? some : [Math.sign(l) * x, 0, -Math.sign(l) * (Math.PI / 2) + giro, e];
    };

  // água primeiro: cachoeiras grandes e bicas no barranco
  const c = M.cachoeira(),
    b = M.bica(),
    PC = 236;
  camada(
    [
      [c.pedra, solido],
      [c.agua, agua]
    ],
    PC,
    (r, g) => noAlto(g * PC + 118, 11.4, 0),
    { liso: 1, desl: 118, luz: (x, S) => [x * 0.9, 1.4, S, 0.34, 0.42, 0.44, 7] }
  );
  /** Perto de uma cachoeira grande não cabe paredão nem árvore na frente. */ const naAgua = S =>
    Math.abs((((S % PC) + PC) % PC) - 118) < 24;
  camada(
    [
      [b.pedra, solido],
      [b.agua, agua]
    ],
    61,
    (r, g) => (naAgua(g * 61 + 20) ? some : noAlto(g * 61 + 20, 9.9, 0)),
    { liso: 1, desl: 20 }
  );
  for (const [i, s] of [1, 4].entries())
    camada(
      [[M.paredao(s), solido]],
      30,
      (r, g) => {
        const S = g * 30 + i * 15;
        return naAgua(S) || Math.abs(((((S - 20) % 61) + 61) % 61) - 0) < 9 || !quadra(g + i, 4, 7) ? some : noAlto(S, 9.2, 0, 1);
      },
      { liso: 1, desl: i * 15 }
    );

  // mata: massa na encosta, árvores altas, e as que dão a cara da serra
  for (const [s, passo, x0, x1] of [
    [1, 4.6, 15.5, 9],
    [2, 4.8, 22, 16],
    [3, 6, 36, 30],
    [4, 9, 60, 60]
  ])
    camada([[M.mataFechada(s), copa]], passo * dens, (r, g) => [lado(g + s) * (x0 + r() * x1), -0.9, cheia(r), 0.8 + r() * 0.6], {
      longe: 1
    });
  for (const s of [1, 2])
    camada(
      [...par(M.jequitiba(s), copa), sombra(9, 14)],
      27 * dens,
      (r, g) => (naAgua(g * 27) ? some : [lado(g + s) * (13.5 + r() * 12), 0, cheia(r), 0.8 + r() * 0.35]),
      {
        desl: s * 11
      }
    );
  for (const s of [1, 2, 3])
    camada(
      [...par(M.manaca(s), copa), sombra(5, 7)],
      25 * dens,
      (r, g) => (naAgua(g * 25 + s * 8) ? some : [lado(g + s) * (9.8 + r() * 9), 0, cheia(r), 0.9 + r() * 0.5]),
      {
        desl: s * 8
      }
    );
  for (const s of [1, 2])
    camada(
      [...par(M.bananeira(s), larga), sombra(4, 6)],
      15 * dens,
      (r, g) => (naAgua(g * 15 + s * 6) ? some : [lado(g + s) * (8.9 + r() ** 1.4 * 8), 0, cheia(r), 0.85 + r() * 0.4]),
      {
        desl: s * 6
      }
    );
  camada(par(M.bananeira(3), larga), 8 * dens, (r, g) => [lado(g) * (18 + r() * 26), 0, cheia(r), 0.9 + r() * 0.5]);
  camada(par(M.embauba(), larga), 19 * dens, (r, g) => [lado(g) * (11.5 + r() * 22), 0, cheia(r), 0.85 + r() * 0.5]);
  camada(par(M.palmito(), fronde), 11 * dens, (r, g) => [lado(g) * (10.5 + r() * 26), 0, cheia(r), 0.75 + r() * 0.5]);
  camada(par(M.samambaia(2.1), fronde), 14 * dens, (r, g) => [lado(g) * (8.8 + r() * 9), 0, cheia(r), 0.8 + r() * 0.5]);
  camada([[M.samambaia().folha, fronde]], 2.3 * dens, (r, g) => [lado(g) * (7.9 + r() ** 1.5 * 9), 0, cheia(r), 0.7 + r() * 0.7], {
    alcance: 340
  });
  camada(par(M.heliconia(), larga), 9 * dens, (r, g) => [lado(g) * (8.2 + r() * 3), 0, cheia(r), 0.8 + r() * 0.4], { alcance: 360 });
  camada(
    [[M.beijinho(), copa]],
    2 * dens,
    (r, g) => (quadra(Math.floor(g / 2), 14, 22) ? [lado(g) * (7.75 + r() * 0.9), 0, cheia(r), 0.85 + r() * 0.5] : some),
    {
      alcance: 320
    }
  );
  camada([[M.moita(), copa]], 2.2 * dens, (r, g) => [lado(g) * (9.2 + r() * 8), 0, cheia(r), 0.8 + r() * 0.8], { alcance: 460 });
  capim(7.4, 15, 1.7);
  const musgo = (_, y) => (y > 0.3 ? '#4c7034' : '#666860');
  for (const s of [2, 5])
    camada([[M.pedra(musgo, s), solido]], 21, (r, g) => [lado(g + s) * (9.2 + r() * 14), -0.3, cheia(r), 0.7 + r() ** 2 * 3.2], {
      desl: s * 4
    });

  // beira do vale: guarda-corpo, mirantes, bruma presa lá embaixo
  camada(
    [[M.guardrail(5.4), solido]],
    4,
    (r, g) => {
      const l = encosta(g * 4);
      return l > -0.6 ? [7.35, 0, Math.PI, 1] : some;
    },
    { liso: 1, alcance: 420 }
  );
  camada(
    [[M.guardrail(5.4), solido]],
    4,
    (r, g) => {
      const l = encosta(g * 4);
      return l < 0.6 ? [-7.35, 0, 0, 1] : some;
    },
    { liso: 1, alcance: 420 }
  );
  camada([[M.mirante(), solido]], 270, (r, g) => noVale(g * 270 + 60, 10, Math.PI), {
    liso: 1,
    desl: 60,
    luz: (x, S) => [x, 3.4, S, 2.2, 1.4, 0.6, 2.6]
  });
  for (const [i, x] of [34, 62, 105].entries())
    camada([[M.bruma(), bruma]], 57 + i * 26, (r, g) => {
      const S = g * (57 + i * 26),
        l = encosta(S);
      return Math.abs(l) < 0.85 ? some : [Math.sign(l) * (x + r() * 22), 14 + r() * 9, 0, 0.9 + r() * 0.7];
    });

  // gente, bichos e beira de estrada
  camada([[M.bancaFrutas(), solido], sombra(4, 5)], 197, (r, g) => noVale(g * 197 + 150, 9.9, 0.2), {
    liso: 1,
    desl: 150,
    luz: (x, S) => [x, 2.2, S, 2.2, 1.4, 0.6, 1.8]
  });
  camada([[M.capivara(), solido]], 83, (r, g) => [lado(g) * (8.5 + r() * 1.6), 0, cheia(r), 0.9 + r() * 0.3]);
  camada([[M.arara(), solido]], 44, r => [(r() - 0.5) * 44, 7 + r() * 9, cheia(r), 1.5 + r() * 0.5], { voa: 1 });
  camada([[M.poste(), solido]], 60, (r, g) => [lado(g) * 8.4, 0, g % 2 ? 0 : Math.PI, 1], {
    liso: 1,
    luz: (x, S) => [x * 0.77, 7.85, S, 2.6, 1.6, 0.75, 3]
  });
  camada([[M.varal('bandeiras'), solido]], batS * 44, () => [0, 0, 0, 1], { liso: 1, desl: batS * 12 });
  gente(47, (r, g) => [lado(g) * (8.8 + r() * 1.6), 0, cheia(r), 0.95 + r() * 0.12], 1);
}
