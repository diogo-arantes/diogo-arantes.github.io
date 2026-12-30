/*
 * DESAFIO — a corrida de alguém dentro de um código curto: configuração, resultado e os pontos a cada 5 s.
 * Garante: `ler` devolve um Desafio inteiro e dentro dos limites, ou null; nada do código vira HTML, endereço ou comando.
 * Nunca: leva áudio, dados pessoais além do apelido digitado, ou finge ser idêntico quando não é (`igual` = false).
 *
 * @typedef {{config:Config, impressao:number, igual:boolean, pontos:number, precisao:number, combo:number, fugiu:boolean, nome:string, marcos:number[]}} Desafio
 *   impressao = número da pista de quem mandou, para conferir se a daqui é a mesma; igual = false quando a música original não pôde ir; marcos = pontos em 5, 10, 15 s…
 */
import { MUSICAS, modoValido } from '../jogo/fuga-perfeita.js';

const MAX = 700;
export const PASSO_MARCO = 5;
/** Apelido: letras, números, espaço, ponto, hífen e sublinhado; até 12. @param {unknown} s */
export const limparNome = s =>
  String(s ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
const soma = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
const b64 = s =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const deB64 = s =>
  new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

/** @param {Desafio} d @returns {string} */
export const escrever = d => {
  const c = d.config,
    dif = d.marcos.map((v, i) => v - (d.marcos[i - 1] || 0)),
    corpo = b64(
      JSON.stringify([
        c.versao,
        c.musica,
        c.semente,
        c.modo,
        c.setas,
        d.impressao,
        +d.igual,
        d.pontos,
        d.precisao,
        d.combo,
        +d.fugiu,
        limparNome(d.nome),
        dif
      ])
    );
  return `RF1.${corpo}.${soma(corpo)}`;
};
/** Aceita o código puro ou um endereço que o contenha. @param {string} texto @returns {Desafio|null} */
export const ler = texto => {
  const m = String(texto)
    .slice(0, 4000)
    .match(/RF1\.([\w-]{20,})\.([a-z0-9]{1,8})(?![\w-])/);
  if (!m || m[1].length > MAX || soma(m[1]) !== m[2]) return null;
  let v;
  try {
    v = JSON.parse(deB64(m[1]));
  } catch {
    return null;
  }
  if (!Array.isArray(v) || v.length !== 13) return null;
  const [versao, musica, semente, modo, setas, impressao, igual, pontos, precisao, combo, fugiu, nome, dif] = v;
  if (
    !inteiro(versao, 1, 9999) ||
    !MUSICAS.includes(musica) ||
    !inteiro(semente, 0, 999999) ||
    !(typeof modo === 'string' && modoValido(modo)) ||
    ![0.5, 1, 2].includes(setas) ||
    !inteiro(impressao, 0, 4294967295) ||
    !inteiro(igual, 0, 1) ||
    !inteiro(pontos, 0, 99999999) ||
    !inteiro(precisao, 0, 100) ||
    !inteiro(combo, 0, 9999) ||
    !inteiro(fugiu, 0, 1) ||
    typeof nome !== 'string' ||
    !Array.isArray(dif) ||
    dif.length > 20 ||
    !dif.every(x => inteiro(x, 0, 9999999))
  )
    return null;
  let s = 0;
  return {
    config: { versao, musica, semente, modo, setas },
    impressao,
    igual: !!igual,
    pontos,
    precisao,
    combo,
    fugiu: !!fugiu,
    nome: limparNome(nome),
    marcos: dif.map(x => (s += x))
  };
};
/** Endereço com o desafio, ou null quando a página não tem um endereço que outra pessoa possa abrir. @param {string} codigo @param {Location} onde @param {boolean} emoldurada */
export const enderecoDe = (codigo, onde, emoldurada) =>
  emoldurada || !/^https?:$/.test(onde.protocol) ? null : `${onde.origin}${onde.pathname}#${codigo}`;
