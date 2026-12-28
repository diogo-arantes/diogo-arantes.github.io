/*
 * RF (testes) — junta o núcleo do jogo num objeto só, para os testes rodarem no Node sem tela nem som.
 * Garante: usa os mesmos módulos do jogo; carrega as músicas prontas só com a grade, sem áudio.
 * Nunca: é importado por src/.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
globalThis.THREE = createRequire(import.meta.url)('three');
const m = await Promise.all(
  [
    'musica/compor',
    'musica/ouvir',
    'musica/marcada',
    'musica/prontas',
    'jogo/fases',
    'jogo/pista',
    'jogo/catalogo',
    'jogo/partida',
    'jogo/piloto',
    'jogo/colecao',
    'jogo/fuga-perfeita',
    'jogo/fita',
    'jogo/objetivos',
    'jogo/carteira',
    'compartilhar/desafio',
    'dados/recordes',
    'dados/metricas',
    'jogo/intensidade',
    'jogo/validador',
    'musica/corte',
    'musica/trechos',
    'nucleo/sorteio'
  ].map(f => import(`../src/${f}.js`))
);
/** @type {any} */
export const RF = Object.assign({}, ...m, { modelos: await import('../src/cena/modelos/index.js') });
/** Música pronta sem áudio. @param {string} id */
export const semAudio = id => RF.pronta(id, JSON.parse(fs.readFileSync(new URL(`../musicas/${id}.json`, import.meta.url), 'utf8')), null);
