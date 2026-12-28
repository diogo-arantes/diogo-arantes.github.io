/*
 * REGIOES — paletas, cores das ações e momentos do pôr do sol.
 * Garante: as cores da interface e da cena saem daqui.
 * Nunca: calcula luz.
 */

/** Identidade de cada região: cores da interface, do chão e da vegetação. */
export const REGIOES = {
  litoral: {
    nome: 'Litoral',
    febre: ['#12d8c4', '#ff9a2a'],
    acento: '#2ff0dd',
    painel: '#33142b',
    painel2: '#54264a',
    papel: '#fff1dc',
    chao: ['#c9a878', '#a98a5c'],
    mato: '#8a8a4a',
    tom: [1, 1, 1.04],
    serra: '#46587c',
    terra: 0.5
  },
  serra: {
    nome: 'Serra',
    febre: ['#5cf04a', '#1f8dff'],
    acento: '#a4ff6e',
    painel: '#13302c',
    painel2: '#24504a',
    papel: '#fbf3dc',
    chao: ['#5c6a34', '#6f6a3c'],
    mato: '#6d7a3a',
    tom: [0.98, 1, 0.97],
    serra: '#2f4a4c',
    terra: 5.5
  },
  deserto: {
    nome: 'Deserto',
    febre: ['#1f9dff', '#ff4a2e'],
    acento: '#45d0ff',
    painel: '#3d1a1a',
    painel2: '#653028',
    papel: '#fff0d8',
    chao: ['#b0714a', '#96583a'],
    mato: '#a08a50',
    tom: [1.05, 0.96, 0.9],
    serra: '#7a3f34',
    terra: 2.4
  },
  centro: {
    nome: 'Capital',
    febre: ['#ff2f92', '#c8f02e'],
    acento: '#d9ff43',
    painel: '#260d22',
    painel2: '#4a1c40',
    papel: '#fdeff2',
    chao: ['#57524f', '#4a4644'],
    mato: '#6a6a4a',
    tom: [1.05, 0.88, 1.04],
    serra: '#3a2448',
    terra: 0
  }
};
export const CORES_ACAO = { pulo: '#ffd92e', baixo: '#ff5ad1' };
/** Quatro instantes, interpolados pela luz da fase: hora dourada, sol no horizonte, crepúsculo e noite fechada. */
export const MOMENTOS = [
  {
    zen: '#2a68b4',
    med: '#a9adc4',
    hor: '#ffb06a',
    sol: '#ffb870',
    luzN: '#ffd3a4',
    somN: '#8b86a6',
    nev: '#c9a48e',
    amb: '#9fb2d6',
    chao: '#7a6252',
    alt: 0.14,
    forca: 2.2,
    noite: 0
  },
  {
    zen: '#20407f',
    med: '#a9709a',
    hor: '#ff7a3c',
    sol: '#ff8a3e',
    luzN: '#ff9a6a',
    somN: '#564a7c',
    nev: '#b8655e',
    amb: '#8a88be',
    chao: '#6a4644',
    alt: 0.045,
    forca: 1.9,
    noite: 0.35
  },
  {
    zen: '#0b1434',
    med: '#45326c',
    hor: '#c65a48',
    sol: '#ff6c3c',
    luzN: '#b85a66',
    somN: '#272246',
    nev: '#6a4060',
    amb: '#5a5c96',
    chao: '#33283a',
    alt: -0.05,
    forca: 0.35,
    noite: 1
  },
  {
    zen: '#050914',
    med: '#0c1330',
    hor: '#2a2342',
    sol: '#4a3a5a',
    luzN: '#2c2c4a',
    somN: '#10122a',
    nev: '#1c1c34',
    amb: '#3e4980',
    chao: '#262538',
    alt: -0.2,
    forca: 0.05,
    noite: 1
  }
];
export const NOMES_COR = ['zen', 'med', 'hor', 'sol', 'luzN', 'somN', 'nev', 'amb', 'chao'];
