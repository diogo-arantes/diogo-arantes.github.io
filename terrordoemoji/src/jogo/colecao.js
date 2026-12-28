/*
 * COLECAO — buzinas, placas e rastros que personalizam o carro, e a caixa surpresa que os libera.
 * Garante: a caixa nunca repete o que a pessoa já tem (sem novidade, vira fichas); o que está em `caixa: 0` é livre desde o início.
 * Nunca: toca som, desenha ou guarda dados: recebe o que a pessoa tem e devolve o prêmio.
 *
 * @typedef {[number, number, number]} NotaBuzina  [segundos do início, altura MIDI, duração]
 * @typedef {{id:string, nome:string, caixa:0|1|2|3, timbre:'ar'|'fina'|'grave'|'sirene'|'boi'|'nave'|'tambor', notas:NotaBuzina[]}} Buzina  caixa: 0 livre, 1 comum, 2 rara, 3 lendária.
 * @typedef {{tipo:'pintura'|'buzina'|'placa'|'rastro'|'fichas', id:string, nome:string, raridade:1|2|3, cor:string, fichas:number}} Premio
 */
import { PINTURAS } from './catalogo.js';

/** @type {Buzina[]} */
export const BUZINAS = [
  {
    id: 'classica',
    nome: 'Clássica',
    caixa: 0,
    timbre: 'ar',
    notas: [
      [0, 65, 0.38],
      [0, 69, 0.38]
    ]
  },
  {
    id: 'bibi',
    nome: 'Bibi',
    caixa: 0,
    timbre: 'fina',
    notas: [
      [0, 72, 0.08],
      [0, 76, 0.08],
      [0.14, 72, 0.2],
      [0.14, 76, 0.2]
    ]
  },
  {
    id: 'caminhao',
    nome: 'Caminhão',
    caixa: 0,
    timbre: 'grave',
    notas: [
      [0, 46, 0.8],
      [0, 50, 0.8],
      [0, 53, 0.8]
    ]
  },
  {
    id: 'calhambeque',
    nome: 'Calhambeque',
    caixa: 0,
    timbre: 'sirene',
    notas: [
      [0, 57, 0.28],
      [0.3, 64, 0.42]
    ]
  },
  {
    id: 'charanga',
    nome: 'Charanga',
    caixa: 1,
    timbre: 'ar',
    notas: [
      [0, 60, 0.11],
      [0.12, 64, 0.11],
      [0.24, 67, 0.11],
      [0.36, 72, 0.16],
      [0.54, 67, 0.11],
      [0.66, 72, 0.5],
      [0.66, 76, 0.5]
    ]
  },
  {
    id: 'trem',
    nome: 'Trem',
    caixa: 1,
    timbre: 'grave',
    notas: [
      [0, 58, 0.22],
      [0, 61, 0.22],
      [0, 65, 0.22],
      [0, 68, 0.22],
      [0.32, 58, 0.9],
      [0.32, 61, 0.9],
      [0.32, 65, 0.9],
      [0.32, 68, 0.9]
    ]
  },
  {
    id: 'repique',
    nome: 'Repique',
    caixa: 2,
    timbre: 'tambor',
    notas: [
      [0, 67, 0.1],
      [0.09, 67, 0.1],
      [0.18, 72, 0.1],
      [0.27, 67, 0.1],
      [0.33, 67, 0.1],
      [0.39, 72, 0.1],
      [0.5, 76, 0.2]
    ]
  },
  { id: 'boi', nome: 'Boiada', caixa: 2, timbre: 'boi', notas: [[0, 48, 1.1]] },
  {
    id: 'nave',
    nome: 'Disco voador',
    caixa: 3,
    timbre: 'nave',
    notas: [
      [0, 84, 0.5],
      [0.4, 79, 0.6]
    ]
  }
];
/** Oito alturas para a buzina feita pela pessoa. */ export const TECLAS_BUZINA = [60, 62, 64, 65, 67, 69, 71, 72];
/** @type {{id:string, nome:string, caixa:0|1|2|3, tinta:string, fundo:string}[]} */
export const PLACAS = [
  { id: 'comum', nome: 'Comum', caixa: 0, tinta: '#1c2a52', fundo: '#efece2' },
  { id: 'preta', nome: 'Coleção', caixa: 0, tinta: '#f2f0e8', fundo: '#15151a' },
  { id: 'amarela', nome: 'Antiga', caixa: 0, tinta: '#1d1a10', fundo: '#e8b73a' },
  { id: 'cereja', nome: 'Cereja', caixa: 1, tinta: '#fff2ee', fundo: '#a3122c' },
  { id: 'mar', nome: 'Alto-mar', caixa: 1, tinta: '#bff4ff', fundo: '#0b3a66' },
  { id: 'neon', nome: 'Neon', caixa: 2, tinta: '#5bffb0', fundo: '#0a0d12' },
  { id: 'ouro', nome: 'Ouro', caixa: 3, tinta: '#4a2c00', fundo: '#ffd45a' }
];
/** Cor das chamas do nitro e do voo. 'arco' muda de cor com o tempo. @type {{id:string, nome:string, caixa:0|1|2|3, cor:string}[]} */
export const RASTROS = [
  { id: 'pista', nome: 'Cor da pista', caixa: 0, cor: '' },
  { id: 'fogo', nome: 'Fogo', caixa: 1, cor: '#ff5a14' },
  { id: 'gelo', nome: 'Gelo', caixa: 1, cor: '#7fdcff' },
  { id: 'veneno', nome: 'Veneno', caixa: 2, cor: '#8dff2f' },
  { id: 'chiclete', nome: 'Chiclete', caixa: 2, cor: '#ff4fa3' },
  { id: 'arco', nome: 'Arco-íris', caixa: 3, cor: 'arco' }
];
export const RARIDADES = ['', 'Comum', 'Rara', 'Lendária'];
/** Letras, números, espaço e hífen, em maiúsculas; no máximo 8. @param {string} s */
export const limparPlaca = s =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, '')
    .slice(0, 8);
/** Tudo o que a caixa pode dar e a pessoa ainda não tem. @param {{pinturas:string[], colecao:string[]}} tem  colecao = 'buzina:id', 'placa:id', 'rastro:id' @returns {Premio[]} */
export const faltam = tem => [
  ...PINTURAS.filter(p => p.preco && !tem.pinturas.includes(p.cor)).map(p => ({
    tipo: 'pintura',
    id: p.cor,
    nome: p.nome,
    raridade: p.preco < 400 ? 1 : p.preco < 900 ? 2 : 3,
    cor: p.cor,
    fichas: 0
  })),
  ...BUZINAS.filter(b => b.caixa && !tem.colecao.includes('buzina:' + b.id)).map(b => ({
    tipo: 'buzina',
    id: b.id,
    nome: b.nome,
    raridade: b.caixa,
    cor: '#ffc23a',
    fichas: 0
  })),
  ...PLACAS.filter(b => b.caixa && !tem.colecao.includes('placa:' + b.id)).map(b => ({
    tipo: 'placa',
    id: b.id,
    nome: b.nome,
    raridade: b.caixa,
    cor: b.fundo,
    fichas: 0
  })),
  ...RASTROS.filter(b => b.caixa && !tem.colecao.includes('rastro:' + b.id)).map(b => ({
    tipo: 'rastro',
    id: b.id,
    nome: b.nome,
    raridade: b.caixa,
    cor: b.cor === 'arco' ? '#ff4fa3' : b.cor,
    fichas: 0
  }))
];
const LENDARIA = 0.97,
  RARA = 0.68,
  FICHAS = 0.25;
const ajuda = feito => feito.chefes * 0.09 + feito.estrelas * 0.03;
/** Chances de cada raridade, em %, pela mesma conta do sorteio. @param {{chefes:number, estrelas:number}} feito */
export const chances = feito => {
  const lendaria = Math.round(Math.min(1, 1 - LENDARIA + ajuda(feito)) * 100),
    ateRara = Math.round(Math.min(1, 1 - RARA + ajuda(feito)) * 100);
  return { comum: 100 - ateRara, rara: ateRara - lendaria, lendaria };
};
/**
 * Sorteia o prêmio. Uma em cada quatro caixas traz fichas; chefes derrubados e estrelas melhoram a raridade.
 * @param {{pinturas:string[], colecao:string[]}} tem @param {{chefes:number, estrelas:number}} feito @param {() => number} [r] @returns {Premio}
 */
export const abrirCaixa = (tem, feito, r = Math.random) => {
  const sorte = r() + ajuda(feito),
    raridade = /** @type {1|2|3} */ (sorte > LENDARIA ? 3 : sorte > RARA ? 2 : 1),
    lista = faltam(tem);
  if (r() >= FICHAS)
    for (const q of [raridade, 1, 2, 3]) {
      const v = lista.filter(p => p.raridade === q);
      if (v.length) return v[Math.floor(r() * v.length)];
    }
  const fichas = [0, 80, 180, 500][raridade] + Math.round(r() * 8) * 10;
  return { tipo: 'fichas', id: '', nome: `${fichas} fichas`, raridade, cor: '#ffc23a', fichas };
};
