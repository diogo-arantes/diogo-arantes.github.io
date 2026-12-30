/*
 * PERSONALIZAR — placa, buzina, rastro e a caixa surpresa, do lado do app.
 * Garante: só se usa o que é livre ou já saiu na caixa; caixa ganha e não aberta fica guardada.
 * Nunca: sorteia (isso é de jogo/colecao.js).
 */
import { G, carro, jogo, mundo, num, salvar } from './estado.js';
import { BUZINAS, PLACAS, RARIDADES, RASTROS, abrirCaixa } from '../jogo/colecao.js';
import { ligarSom } from './audio.js';

/** @param {'buzina'|'placa'|'rastro'} tipo @param {{id:string, caixa:number}} x */
export const tem = (tipo, x) => !x.caixa || G.colecao.includes(`${tipo}:${x.id}`);

/** Aparência atual do carro, no formato de `Mundo.vestir`. */
export const visual = () => {
  const p = PLACAS.find(x => x.id === G.estiloPlaca) || PLACAS[0];
  return { texto: G.placa, tinta: p.tinta, fundo: p.fundo, rastro: (RASTROS.find(x => x.id === G.rastro) || RASTROS[0]).cor };
};
export const vestir = () => mundo.vestir(visual());

/** Buzina escolhida; a feita pela pessoa só vale depois de ter notas. @returns {Buzina} */
export const buzinaAtual = () =>
  G.buzina === 'sua' && G.buzinaSua.length
    ? { id: 'sua', nome: 'A sua', caixa: 0, timbre: 'ar', notas: G.buzinaSua }
    : BUZINAS.find(b => b.id === G.buzina) || BUZINAS[0];
export const tocarBuzina = (b = buzinaAtual()) => ligarSom().buzina(b);

const TIPOS = { pintura: 'Pintura', buzina: 'Buzina', placa: 'Placa', rastro: 'Rastro', fichas: 'Fichas' };
/** Abre uma caixa guardada e entrega o prêmio. @param {{chefes:number, estrelas:number}} feito */
export function abrirSurpresa(feito) {
  G.caixas--;
  const p = abrirCaixa(G, feito);
  if (p.tipo === 'fichas') G.fichas += p.fichas;
  else if (p.tipo === 'pintura') G.pinturas.push(p.id);
  else G.colecao.push(`${p.tipo}:${p.id}`);
  salvar();
  return { ...p, rotulo: `${TIPOS[p.tipo]} · ${RARIDADES[p.raridade]}`, resumo: p.tipo === 'fichas' ? `Você tem ${num(G.fichas)}` : '' };
}
/** Põe o prêmio em uso na hora. @param {Premio} p */
export function usarPremio(p) {
  if (p.tipo === 'pintura') {
    G.cores[G.carro] = p.id;
    if (jogo.estado !== 'jogando') mundo.trocarCarro(carro());
  }
  if (p.tipo === 'buzina') G.buzina = p.id;
  if (p.tipo === 'placa') G.estiloPlaca = p.id;
  if (p.tipo === 'rastro') G.rastro = p.id;
  salvar();
  vestir();
  if (p.tipo === 'buzina') tocarBuzina();
}
