/*
 * REGIAO FUTURO — a Cidade 2099: torres de néon, arcos de luz no compasso, monotrilho, naves e hologramas.
 * Garante: só camadas que se repetem (ver `Oficina`); arcos caem no "1" do compasso; nada invade a pista (|x| < 7).
 * Nunca: anima, ilumina ou decide regras.
 */
import * as M from './modelos/index.js';

/** @param {import('./oficina.js').Oficina} o */
export function montarFuturo({ camada, solido, liso, janelas, sombra, gente, letra, some, quadra, lado, batS, livre }) {
  const frente = s => (s > 0 ? -Math.PI / 2 : Math.PI / 2),
    CORES = ['#00e5ff', '#ff2bd6', '#8a6bff', '#5dffe0'];
  /** Prédio e moldura de néon com as mesmas medidas. */
  const torre = (v, cor, passo, x0, x1, h0, h1, desl) =>
    camada(
      [
        [M.predio(v), janelas],
        [M.nervuras(cor, v), solido]
      ],
      passo,
      (r, g) => {
        const w = 9 + r() * 7;
        return [lado(g) * (x0 + r() * x1 + w / 2), 0, 0, w, h0 + r() ** 2 * h1, 9 + r() * 6];
      },
      { desl }
    );
  torre(0, CORES[0], 19, 15.5, 2, 22, 34, 0);
  torre(1, CORES[1], 19, 15.5, 2, 26, 40, 9.5);
  torre(2, CORES[2], 23, 36, 40, 50, 80, 0);
  torre(0, CORES[3], 23, 36, 50, 44, 70, 11);
  camada([[M.espiral(), solido]], 310, (r, g) => [lado(g) * 68, 0, r() * 6, 1], { alcance: 900 });
  for (const s of [-1, 1]) camada([[M.fitaDeLuz(6), solido]], 6, () => [s * 6.25, 0, 0, 1], { liso: 1, alcance: 420 });
  for (const [i, c] of [CORES[0], CORES[1]].entries())
    camada([[M.arcoNeon(c), solido]], batS * 16, (r, g) => (livre(g * batS * 16 + batS * 8 * i) ? [0, 0, 0, 1] : some), {
      liso: 1,
      desl: batS * 8 * i,
      alcance: 560
    });
  camada([[M.posteAnel(), solido], sombra(1, 7)], 21, (r, g) => [lado(g) * 8.9, 0, g % 2 ? 0 : Math.PI, 1], {
    liso: 1,
    luz: (x, S) => [x * 0.9, 7.4, S, 1.2, 2.4, 3, 2.8]
  });
  camada([[M.viga(24), liso]], 24, () => [-12.4, 0, 0, 1], { liso: 1, comprido: 24 });
  for (const [i, [v, c]] of /** @type {[number,string][]} */ ([
    [0, '#00e5ff'],
    [1, '#ff2bd6'],
    [2, '#ffe14a']
  ]).entries())
    camada([[M.holograma(v, c), solido]], 97 + i * 31, (r, g) => [lado(g + i) * 11.6, 0, frente(lado(g + i)) + 0.5, 1], {
      desl: i * 40,
      luz: (x, S) => {
        const k = M.cor(c);
        return [x, 4, S, k.r * 2.6, k.g * 2.6, k.b * 2.6, 6];
      }
    });
  for (const [i, c] of ['#d8dfee', '#e0533a', '#3a7be0'].entries())
    camada([[M.nave(c), solido]], 61 + i * 23, (r, g) => [lado(g) * (12 + r() * 30), 15 + r() * 22, 0, 1.2], { voa: 1 });
  for (const [i, [s, sub, c]] of [
    ['RÁDIO FUGA', 'ao vivo de 2099', '#5dffe0'],
    ['NÉON & CIA', 'luz sob medida', '#ff5ad8'],
    ['PNEU JAGUNÇO', 'agora com ímã', '#ffe14a'],
    ['BAR LUA', 'aberto sempre', '#8ab4ff']
  ].entries()) {
    const l = M.letreiro(7, 3, c, '#0a0b1e');
    l.pinta(s, sub);
    const q = new M.T.PlaneGeometry(7, 3);
    q.translate(0, 8.4, 0.16);
    camada(
      [
        [
          new M.Peca()
            .por(M.bloco(7.4, 3.4, 0.24, 0.1), '#14162c', { r: 0.4, m: 0.6 }, 0, 8.4, 0)
            .por(new M.T.BoxGeometry(7.6, 0.1, 0.34), c, { e: 4, t: 0.32 }, 0, 6.66, 0)
            .por(M.cil(0.16, 0.12, 6.8, 8), '#23263a', { m: 0.7, r: 0.35 }, 0, 3.4, -0.1)
            .fim(),
          solido
        ],
        [q, letra(l.textura, 1.8)]
      ],
      83 + i * 19,
      (r, g) => [lado(g + i) * 13.2, 0, lado(g + i) * -0.36, 1],
      { desl: i * 21 }
    );
  }
  for (const [k, c] of ['seda', 'hatch'].entries())
    camada(
      [[M.estacionado(c), solido], sombra(2.6, 4.6)],
      [19, 27][k],
      (r, g) => (r() < 0.6 ? [lado(g + k) * 7.6, 0, lado(g + k) > 0 ? 0 : Math.PI, 1] : some),
      { alcance: 330, desl: k * 5 }
    );
  gente(9, (r, g) => [lado(g) * (9.6 + r() * 2.4), 0, r() < 0.5 ? 0 : Math.PI, 0.95 + r() * 0.12]);
  gente(29, (r, g) => (quadra(g, 5, 7) ? [lado(g) * (9.8 + r() * 1.6), 0, r() * 6, 0.95 + r() * 0.12] : some), 1);
}
