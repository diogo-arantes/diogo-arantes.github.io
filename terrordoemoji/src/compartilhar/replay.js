/*
 * REPLAY — guarda os gestos da corrida, acha os melhores momentos e os refaz na tela em pé, com ou sem gravação.
 * Garante: o replay passa pelas mesmas regras, com os mesmos gestos nos mesmos instantes; ao terminar, a cena volta à partida que acabou.
 * Nunca: muda recorde, fichas ou a partida; grava vídeo (isso é de clipe.js).
 *
 * @typedef {{t:number, peso:number, nome:string}} Auge
 */
import { $, jogo, mundo } from '../app/estado.js';
import { reagir } from '../app/partida.js';
import { Partida } from '../jogo/partida.js';
import { refazerGesto } from '../jogo/fita.js';
import { PASSO_MARCO } from './desafio.js';

/** Segundos de um momento. */ export const DURA = 12;
export const LARG = 720;
export const ALT = 1280;

const fita = {
  /** @type {Gesto[]} */ gestos: [],
  /** @type {[number, number][]} */ pontos: [],
  /** @type {Auge[]} */ auges: []
};
export const rebobinar = () => {
  fita.gestos = [];
  fita.pontos = [];
  fita.auges = [];
};
export const gestos = () => fita.gestos;
/** Registra o que foi pedido à Partida. O instante precisa vir de `exato`. @param {'atualizar'|'apertar'|'soltar'|'buzinar'} o @param {number} t @param {string} [acao] */
export const anotar = (o, t, acao) => {
  if (jogo.filmando) return;
  fita.gestos.push(acao ? [o, t, acao] : [o, t]);
  if (o === 'atualizar') fita.pontos.push([t, jogo.P.pontos]);
};
/** Marca um momento especial; peso em pontos. @param {number} t @param {number} peso @param {string} nome */
export const marcarAuge = (t, peso, nome) => {
  if (!jogo.filmando) fita.auges.push({ t, peso, nome });
};
const pontosEm = t => {
  let v = 0;
  for (const [q, p] of fita.pontos) {
    if (q > t) break;
    v = p;
  }
  return v;
};
/** Pontos a cada 5 s, para o desafio comparar ao vivo. */
export const marcos = () => {
  const v = [],
    fim = fita.pontos[fita.pontos.length - 1]?.[0] || 0;
  for (let t = PASSO_MARCO; t < fim && v.length < 20; t += PASSO_MARCO) v.push(pontosEm(t));
  return v;
};
export const temFita = () => fita.pontos.length > 60;
const limite = () => Math.max(0, fita.pontos[fita.pontos.length - 1][0] - 0.2 - DURA);

/** Começo do trecho com mais pontos e mais momentos especiais. @returns {number} */
export function melhorTrecho() {
  const ate = limite();
  let melhor = 0,
    nota = -1;
  for (let t = Math.min(3, ate); t <= ate; t += 0.5) {
    const v = pontosEm(t + DURA) - pontosEm(t) + fita.auges.reduce((s, a) => s + (a.t > t + 0.8 && a.t < t + DURA - 1 ? a.peso : 0), 0);
    if (v > nota) {
      nota = v;
      melhor = t;
    }
  }
  return melhor;
}
/** Até três momentos para mostrar no resultado, em ordem de tempo. @returns {{t:number, t0:number, nome:string}[]} */
export function melhoresMomentos() {
  const v = [];
  if (!temFita()) return v;
  for (const a of [...fita.auges].sort((x, y) => y.peso - x.peso)) {
    if (v.length === 3) break;
    if (v.every(b => Math.abs(b.t - a.t) > 4 && b.nome !== a.nome))
      v.push({ t: a.t, nome: a.nome, t0: Math.max(0, Math.min(limite(), a.t - DURA * 0.6)) });
  }
  return v.sort((x, y) => x.t - y.t);
}

/**
 * Refaz um trecho. Quem chama desenha em `aoQuadro` e recebe `aoFim(true)` se foi até o fim.
 * @param {{t0:number, aoQuadro:(f:any, t:number)=>void, aoFim:(inteiro:boolean)=>void}} pedido
 */
export function rodar({ t0, aoQuadro, aoFim }) {
  encerrar(false);
  const final = jogo.P,
    c = jogo.corrida;
  let valendo = false;
  const P = new Partida(c.musica, c.pista, c.regua, c.fase, final.carro, a => valendo && a.tipo !== 'fim' && reagir(a)),
    f = (jogo.filmando = { t0, ate: t0 + DURA, t: t0 - 0.3, i: 0, P, final, aoQuadro, aoFim });
  jogo.P = P;
  mundo.enquadrar([LARG, ALT]);
  mundo.reiniciar();
  // corre até o começo do trecho; nos últimos segundos a cena acompanha, para carro e polícia já estarem no lugar
  let antes = t0 - 2;
  while (f.i < fita.gestos.length && fita.gestos[f.i][1] < t0) {
    const g = fita.gestos[f.i++];
    refazerGesto(P, g);
    if (g[0] === 'atualizar' && g[1] > antes) {
      mundo.quadroEm(g[1], Math.min(0.05, g[1] - antes), P, { seco: true });
      antes = g[1];
    }
  }
  valendo = true;
  if (P.chefe) mundo.chefeChega(P.chefe.dados.tipo);
  if (!c.musica.video) jogo.som.tocar(c.musica, 0.3, t0);
  if (P.emFebre) jogo.som.febre(true);
}
/** Um quadro do replay: chamado pelo laço enquanto `jogo.filmando` existir. @param {number} dt */
export function quadroDoReplay(dt) {
  const f = jogo.filmando,
    semSom = !!jogo.corrida.musica.video, // o player do YouTube não volta para trocar de trecho: o replay corre em silêncio
    t = (f.t = semSom ? f.t + dt : jogo.som.tempo());
  while (f.i < fita.gestos.length && fita.gestos[f.i][1] <= t) refazerGesto(f.P, fita.gestos[f.i++]);
  if (!semSom) jogo.som.bandas(mundo.bandas);
  mundo.quadroEm(Math.max(f.t0, t), dt, f.P);
  f.aoQuadro(f, t);
  $('filmeP').style.transform = `scaleX(${Math.max(0, Math.min(1, (t - f.t0) / DURA)).toFixed(3)})`;
  if (t >= f.ate) encerrar(true);
}
/** Termina ou abandona o replay. @param {boolean} inteiro */
export function encerrar(inteiro) {
  const f = jogo.filmando;
  if (!f) return;
  jogo.filmando = null;
  jogo.P = f.final;
  jogo.som.parar(inteiro ? 0.5 : 0.1);
  mundo.enquadrar(null);
  f.aoFim(inteiro);
}
