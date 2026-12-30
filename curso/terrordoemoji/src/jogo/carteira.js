/*
 * CARTEIRA — nível de piloto: experiência ganha jogando e os prêmios fixos de cada nível.
 * Garante: cada nível diz antes qual é o prêmio; todos são aparência ou fichas, nenhum muda desempenho; nada aqui é sorteado.
 * Nunca: tira experiência ou nível de ninguém.
 */
import { PINTURAS } from './catalogo.js';
import { BUZINAS, PLACAS, RASTROS } from './colecao.js';

/** Título e prêmio de cada nível a partir do 2: [título, tipo, id]. */
const NIVEIS = [
  ['Novato', '', ''],
  ['Fujão', 'placa', 'cereja'],
  ['Fujão', 'fichas', '150'],
  ['Pé na tábua', 'rastro', 'fogo'],
  ['Pé na tábua', 'buzina', 'charanga'],
  ['Foragido', 'placa', 'mar'],
  ['Foragido', 'buzina', 'boi'],
  ['Foragido', 'rastro', 'gelo'],
  ['Procurado', 'buzina', 'trem'],
  ['Procurado', 'rastro', 'veneno'],
  ['Procurado', 'placa', 'neon'],
  ['Lenda da estrada', 'buzina', 'repique'],
  ['Lenda da estrada', 'rastro', 'chiclete'],
  ['Lenda da estrada', 'buzina', 'nave'],
  ['Lenda da estrada', 'placa', 'ouro'],
  ['Fantasma da fronteira', 'rastro', 'arco']
];
export const ULTIMO = NIVEIS.length;
const LISTAS = { placa: PLACAS, rastro: RASTROS, buzina: BUZINAS };
const NOMES = { placa: 'Placa', rastro: 'Rastro', buzina: 'Buzina', pintura: 'Pintura' };

/** Experiência total para chegar ao nível n. @param {number} n */
export const custo = n => (n - 1) * 100 + ((n - 1) * (n - 2) * 45) / 2;
/** @param {number} xp */
export const nivelDe = xp => {
  let n = 1;
  while (n < ULTIMO && xp >= custo(n + 1)) n++;
  return n;
};
/** O que o nível dá, já com nome para mostrar. @param {number} n @returns {{tipo:string, id:string, nome:string, fichas:number}|null} */
export const premioDo = n => {
  const p = NIVEIS[n - 1];
  if (!p || !p[1]) return null;
  if (p[1] === 'fichas') return { tipo: 'fichas', id: '', nome: `${p[2]} fichas`, fichas: +p[2] };
  const x = p[1] === 'pintura' ? PINTURAS.find(q => q.cor === p[2]) : LISTAS[p[1]].find(q => q.id === p[2]);
  return { tipo: p[1], id: p[2], nome: `${NOMES[p[1]]} ${x.nome}`, fichas: 0 };
};
/** Nível que entrega este item. @param {string} tipo @param {string} id */
export const nivelQueDa = (tipo, id) => NIVEIS.findIndex(n => n[1] === tipo && n[2] === id) + 1;
export const tituloDo = n => NIVEIS[Math.min(ULTIMO, n) - 1][0];
/** Experiência de uma corrida: terminar conta, dirigir bem conta mais. @param {any} P Partida @param {number} metas quantas metas ela cumpriu */
export const experiencia = (P, metas) =>
  Math.round(20 + 50 * Math.min(1, Math.max(0, P.t / P.musica.duracao)) + (P.fugiu ? 60 * P.precisao : 0) + P.derrubados * 20 + metas * 40);
/** Entrega os prêmios dos níveis atravessados; quem já tem o item recebe 200 fichas no lugar. @param {{colecao:string[], fichas:number}} dono @param {number} de @param {number} ate @returns {string[]} */
export const subir = (dono, de, ate) => {
  const ganhos = [];
  for (let n = de + 1; n <= ate; n++) {
    const p = premioDo(n);
    if (!p) continue;
    const chave = `${p.tipo}:${p.id}`;
    if (p.tipo === 'fichas') dono.fichas += p.fichas;
    else if (dono.colecao.includes(chave)) {
      dono.fichas += 200;
      ganhos.push(`Nível ${n}: ${p.nome}, que você já tinha, virou 200 fichas`);
      continue;
    } else dono.colecao.push(chave);
    ganhos.push(`Nível ${n}: ${p.nome}`);
  }
  return ganhos;
};
