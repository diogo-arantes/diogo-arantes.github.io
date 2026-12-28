/*
 * FUGA PERFEITA — a corrida curta (60 a 90 s) do botão JOGAR AGORA: configuração, cenário e pista.
 * Garante: a mesma Config dá sempre a mesma pista, em qualquer aparelho; todos os carros correm iguais, para a comparação ser justa.
 * Nunca: lê o que está salvo, toca som ou depende do carro escolhido (dele só a aparência vale).
 *
 * @typedef {{versao:number, musica:string, semente:number, modo:string, setas:number}} Config
 *   musica = id de uma pronta, 'tema' (composta na hora, existe em qualquer aparelho) ou 'sua' (só neste aparelho); semente 0 = pista oficial da música.
 */
import { compor } from '../musica/compor.js';
import { FASES, MODOS, regua } from './fases.js';
import { ARCO } from './intensidade.js';
import { CARROS } from './catalogo.js';
import { VERSAO, gerarPista } from './pista.js';
import { PRONTAS } from '../musica/prontas.js';

/** Cenário de cada música, todos com o sol se pondo durante a corrida. */
const CENARIO = {
  retrovisor: 'litoral3',
  giro: 'serra3',
  ultima: 'deserto1',
  fumaca: 'centro1',
  baile: 'litoral2',
  tema: 'serra1',
  sua: 'litoral3'
};
/** Nível equivalente da campanha em cada dificuldade. */ const NIVEL = { passeio: 2, fuga: 5, implacavel: 9 };
/** Mesmo no Passeio a polícia se mexe, devagar: sem isso não há fuga. */ const DRENO = { passeio: 0.16, fuga: 0.4, implacavel: 0.75 };
const TEMA = {
  regiao: 'serra',
  bpm: 138,
  tom: 2,
  variacao: 3,
  forma: ['intro4', 'verso8', 'pre4', 'refrao8', 'pre4', 'refrao8', 'refrao4', 'saida2']
};

export const MUSICAS = [...PRONTAS.map(p => p.id), 'tema'];
/** @param {Partial<Config>} c @returns {Config} */
export const configDe = c => ({ versao: VERSAO, musica: 'tema', semente: 0, modo: 'fuga', setas: 1, ...c });
/** Identifica a configuração nos recordes: só resultados de mesma chave se comparam. @param {Config} c @param {string} [titulo] da música da pessoa */
export const chaveDe = (c, titulo = '') =>
  `fp${c.versao}:${c.musica}${titulo ? ':' + titulo : ''}${c.semente ? '#' + c.semente : ''}${c.setas === 1 ? '' : '×' + c.setas}/${c.modo}`;

/** @type {Musica|null} */ let tema = null;
export const temaDaFuga = () => (tema = tema || Object.assign(compor('perfeita', TEMA), { titulo: 'Asfalto Quente' }));

/** Fase própria: o cenário vem da campanha; perigos e missão são da Fuga Perfeita. @param {Config} c @returns {Fase} */
export const faseDaFuga = c => {
  const base = FASES.find(f => f.id === CENARIO[c.musica]) || FASES[0],
    nivel = NIVEL[c.modo];
  return {
    ...base,
    id: 'perfeita',
    nome: 'Fuga Perfeita',
    nivel,
    perigos: FASES[nivel - 1].perigos,
    clima: '',
    falha: false,
    luz: base.luz[2] ? base.luz : [0.5, 1.7], // onde anoitece, anoitece aqui também
    missao: { tipo: 'combo', meta: 30 },
    precisao: 80
  };
};
/** O salto final cai no "1" do último trecho, quando a música fecha. @param {Musica} m @returns {Musica} */
const comSaltoFinal = m => {
  const s = m.secoes[m.secoes.length - 1],
    ok = s.t > m.duracao - 9 && s.t < m.duracao - 3 && m.quedas.every(q => Math.abs(q - s.t) > 4);
  return ok ? { ...m, quedas: [...m.quedas, s.t] } : m;
};
/** Desempenho único: o carro escolhido só empresta nome e aparência. @param {Carro} carro */
export const carroNeutro = carro => ({
  ...CARROS[0],
  id: carro.id,
  nome: carro.nome,
  cor: carro.cor,
  inicio: 60,
  nitro: 1,
  casca: 0,
  raspao: 1,
  fichas: 1,
  febre: 1,
  febreSeg: 8,
  carga: 0,
  voos: 1
});
/**
 * Tudo de que uma `Partida` precisa. @param {Config} c @param {Musica} musica já no corte curto
 * @returns {{config:Config, fase:Fase, modo:string, musica:Musica, pista:Pista, regua:Regua}}
 */
export const montarFuga = (c, musica) => {
  const fase = faseDaFuga(c),
    m = comSaltoFinal({ ...musica, densidade: c.setas });
  return {
    config: c,
    fase,
    modo: c.modo,
    musica: m,
    pista: gerarPista(m, fase, c.modo, { semente: c.semente, arco: ARCO }),
    regua: { ...regua(fase.nivel, c.modo), dreno: DRENO[c.modo] }
  };
};
/** Os cinco atos da corrida, em segundos: [nome, começo]. @param {Musica} m */
export const atos = m => {
  const d = m.duracao,
    ultima = m.quedas[m.quedas.length - 1] ?? d * 0.95,
    auge = m.quedas[m.quedas.length - 2] ?? d * 0.55;
  return [
    ['Abertura', 0],
    ['Perseguição', d * 0.2],
    ['Auge', auge],
    ['Fuga final', Math.max(auge + 8, d * 0.8)],
    ['Desfecho', ultima]
  ];
};
/** @param {string} m */ export const modoValido = m => Object.prototype.hasOwnProperty.call(MODOS, m);
