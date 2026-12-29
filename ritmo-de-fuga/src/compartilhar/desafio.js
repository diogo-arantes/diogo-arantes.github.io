/*
 * DESAFIO — a corrida de alguém dentro de um código curto, o link que a leva e a conversa do WhatsApp.
 * Garante: `ler` devolve um Desafio inteiro e dentro dos limites, ou null; nada do código vira HTML, endereço ou comando.
 * Nunca: leva áudio, dados pessoais além do apelido digitado, ou finge ser idêntico quando não é (`igual` = false).
 *
 * @typedef {{config:Config, impressao:number, igual:boolean, pontos:number, precisao:number, combo:number, fugiu:boolean, nome:string, marcos:number[]}} Desafio
 *   impressao = número da pista de quem mandou, para conferir se a daqui é a mesma; igual = false quando a música original não pôde ir; marcos = pontos em 5, 10, 15 s…
 */
import { FASES, MODOS } from '../jogo/fases.js';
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
const deB64 = s =>
  new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

const n36 = v => Math.round(v).toString(36);
const de36 = s => parseInt(s, 36);
const LISTA_MODOS = Object.keys(MODOS);
const LISTA_SETAS = [0.5, 1, 2];
/** Resolução dos marcos: dois caracteres por marco, como fração dos pontos finais. */ const FATIAS = 1295;

/**
 * Código curto, para o link caber numa mensagem: RF2.configuração.resultado.marcos.soma[.apelido]
 * @param {Desafio} d @returns {string}
 */
export const escrever = d => {
  const c = d.config,
    nome = encodeURIComponent(limparNome(d.nome)).replace(/\./g, '%2E'),
    config = [
      n36(c.versao),
      n36(MUSICAS.indexOf(c.musica)),
      n36(FASES.findIndex(f => f.id === c.cenario)),
      LISTA_MODOS.indexOf(c.modo),
      LISTA_SETAS.indexOf(c.setas),
      +d.igual,
      +d.fugiu
    ].join(''),
    feito = [d.impressao, d.pontos, d.precisao, d.combo].map(n36).join('-'),
    marcos = d.marcos.map(v => n36((Math.min(v, d.pontos) / Math.max(1, d.pontos)) * FATIAS).padStart(2, '0')).join(''),
    corpo = `${config}.${feito}.${marcos}`;
  return `RF2.${corpo}.${soma(corpo + nome)}${nome ? '.' + nome : ''}`;
};
/** @param {string} texto @returns {Desafio|null} */
const lerCurto = texto => {
  const m = texto.match(
    /RF2\.([0-9a-z]+)\.([0-9a-z]+-[0-9a-z]+-[0-9a-z]+-[0-9a-z]+)\.([0-9a-z]*)\.([0-9a-z]{1,8})(?:\.([\w%~-]{1,120}))?(?![\w.%-])/
  );
  if (!m || m[0].length > MAX || soma(`${m[1]}.${m[2]}.${m[3]}` + (m[5] || '')) !== m[4]) return null;
  const p = m[1].match(/^([0-9a-z]{1,3})([0-9a-z])([0-9a-z])(\d)(\d)([01])([01])$/),
    [impressao, pontos, precisao, combo] = m[2].split('-').map(de36);
  if (!p || m[3].length % 2 || m[3].length > 40) return null;
  const musica = MUSICAS[de36(p[2])],
    cenario = FASES[de36(p[3])]?.id,
    modo = LISTA_MODOS[+p[4]],
    setas = LISTA_SETAS[+p[5]],
    marcos = (m[3].match(/../g) || []).map(x => Math.round((de36(x) / FATIAS) * pontos));
  if (
    !musica ||
    !cenario ||
    !modo ||
    !setas ||
    !inteiro(impressao, 0, 4294967295) ||
    !inteiro(pontos, 0, 99999999) ||
    !inteiro(precisao, 0, 100) ||
    !inteiro(combo, 0, 9999) ||
    !marcos.every((v, i) => v <= pontos && v >= (marcos[i - 1] || 0))
  )
    return null;
  let nome = '';
  try {
    nome = limparNome(decodeURIComponent(m[5] || ''));
  } catch {
    return null;
  }
  return {
    config: { versao: de36(p[1]), musica, semente: 0, modo, setas, cenario },
    impressao,
    igual: p[6] === '1',
    pontos,
    precisao,
    combo,
    fugiu: p[7] === '1',
    nome,
    marcos
  };
};
/** Aceita o código puro ou um endereço que o contenha. @param {string} texto @returns {Desafio|null} */
export const ler = texto => {
  const t = String(texto).slice(0, 4000),
    curto = lerCurto(t);
  if (curto) return curto;
  // códigos longos, da primeira versão
  const m = t.match(/RF1\.([\w-]{20,})\.([a-z0-9]{1,8})(?![\w-])/);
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
    config: { versao, musica, semente, modo, setas, cenario: 'centro1' },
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
/** Onde o jogo está publicado: é o endereço que vai em todo link compartilhado. */ export const SITE =
  'https://hotflame.com.br/ritmo-de-fuga';
/** @param {string} codigo */ export const enderecoDe = codigo => `${SITE}#${codigo}`;
/** Endereço da conversa no WhatsApp pelo navegador; sem número, a pessoa escolhe o contato lá. @param {string} numero @param {string} texto */
export const zapDaWeb = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
/** Só os algarismos, com o 55 na frente quando a pessoa digitou DDD e número; '' se não parece um telefone. @param {string} s */
export const limparTelefone = s => {
  const fora = s.trim().startsWith('+'),
    n = s.replace(/\D/g, '').replace(/^0+/, '');
  if (fora) return n.length >= 8 && n.length <= 15 ? n : '';
  if (n.length === 10 || n.length === 11) return '55' + n;
  return /^55\d{10,11}$/.test(n) ? n : '';
};
