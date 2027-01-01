/*
 * TESTES (ganchos) — expõe `window.RF` para os testes automáticos fotografarem e inspecionarem o jogo.
 * Garante: não muda nada enquanto não for chamado.
 * Nunca: é usado pelo jogo.
 */
import * as M from '../cena/modelos/index.js';
import { $, G, faseDe, jogo, mundo } from './estado.js';
import { abrirGaragem, desenharGaragem } from './garagem.js';
import { atualizarPainel } from './painel.js';
import { comecar } from './partida.js';
import { corridaDaPista, corridaPerfeita } from './corrida.js';
import { configDe } from '../jogo/fuga-perfeita.js';
import { desenharMenu, irMenu } from './menu.js';
import { CARROS, ITENS, PINTURAS } from '../jogo/catalogo.js';
import { sorteio } from '../nucleo/sorteio.js';
import { idDoVideo } from '../som/video.js';
import { piloto } from '../jogo/piloto.js';

/** @type {any} */
const RF = /** @type {any} */ (globalThis.RF = { modelos: M, PINTURAS, CARROS, ITENS, pilotar: piloto, idDoVideo, sorteio, jogo });

/** Igual a `RF.cena`, na Fuga Perfeita. @param {any} config */
RF.fuga = async (config, t, o) => correrAte(await corridaPerfeita(configDe(config)), t, o);
/** A cena do fim `seg` segundos de verdade depois da fronteira. */
RF.final = (id, modo, seg) => {
  RF.cena(id, modo, 9999, {});
  clearTimeout(jogo.tarefaFim);
  $('hud').hidden = true;
  let t = jogo.P.t;
  for (let s = 0; s < seg; s += 1 / 60) {
    t += mundo.final.ritmo / 60;
    mundo.quadroEm(t, 1 / 60, jogo.P, { seco: true });
  }
  mundo.quadro = 0;
  mundo.quadroEm(t, 1 / 60, jogo.P);
};
/** A cena da prisão, `seg` segundos depois de a polícia pegar o carro no segundo `t` da pista. */
RF.prisao = (id, seg, t = 30) => {
  RF.cena(id, 'fuga', t, { dist: 6 });
  jogo.P.acabou = true;
  jogo.P.fugiu = false;
  $('hud').hidden = true;
  let u = jogo.P.t,
    ritmo = 1;
  for (let s = 0; s < seg; s += 1 / 60) {
    ritmo = Math.max(0, ritmo - 0.72 / 60);
    u += ritmo / 60;
    mundo.quadroEm(u, 1 / 60, jogo.P, { seco: true });
  }
  mundo.quadro = 0;
  mundo.quadroEm(u, 1 / 60, jogo.P);
};
/** Congela o laço e desenha a partida no instante t com piloto automático. */
RF.cena = (id, modo, t, o) => {
  G.fase = id;
  jogo.fase = faseDe(id);
  G.modo = modo;
  G.rota = 'pista';
  desenharMenu();
  return correrAte(corridaDaPista(), t, o);
};
const correrAte = (
  corrida,
  t,
  { erro = 0, falha = 0, dist = null, dt = 1 / 60, preparo = 3, passo = null, novo = false, chuva = null } = {}
) => {
  jogo.parado = true;
  $('splash').hidden = true;
  if (!novo) G.aprendeu = { lado: 9, segura: 9, pulo: 9, baixo: 9, nitro: 9, voo: 9, ceu: 9 };
  comecar(corrida);
  mundo.chuva = corrida.chuva = chuva;
  jogo.som.parar(0);
  const b = piloto(jogo.P, erro, falha);
  $('contagem').hidden = true;
  jogo.contagem = 0;
  for (let x = -2; x < t && !jogo.P.acabou; x += dt) {
    b(x);
    passo?.(jogo.P, x);
    jogo.P.atualizar(x);
    if (x > t - preparo) {
      mundo.bandas.fill(0.6);
      mundo.quadroEm(x, dt, jogo.P, { seco: true });
    }
  }
  if (dist !== null) {
    jogo.P.distancia = dist;
    for (let i = 0; i < 90; i++) mundo.quadroEm(jogo.P.t, 1 / 30, jogo.P, { seco: true });
  }
  mundo.quadro = 0;
  mundo.quadroEm(jogo.P.t, dt, jogo.P);
  atualizarPainel(jogo.P.t);
  document.getAnimations().forEach(a => /** @type {any} */ (a.effect).target.id === 'clarao' && a.cancel());
  return { pontos: jogo.P.pontos, luzes: mundo.nL };
};
RF.vitrine = (id, t, gar = -1) => {
  jogo.parado = true;
  $('splash').hidden = true;
  G.fase = id;
  jogo.fase = faseDe(id);
  if (gar < 0) G.rota = 'pista';
  irMenu();
  if (gar >= 0) {
    abrirGaragem();
    jogo.iCarro = gar;
    desenharGaragem();
  }
  const o = gar >= 0 ? { garagem: true } : { menu: true };
  for (let x = 0; x < t; x += 1 / 60) {
    jogo.bot(x);
    jogo.P.atualizar(x);
    if (x > t - 3) mundo.quadroEm(x, 1 / 60, jogo.P, { ...o, seco: true });
  }
  mundo.quadro = 0;
  mundo.quadroEm(t, 1 / 60, jogo.P, o);
};
/** Põe uma geometria qualquer no lugar do carro e a fotografa. */
RF.foto = (geo, ang) => {
  RF.vitrine('litoral1', 3, 0);
  mundo.casco.children[0].geometry = geo();
  mundo.rodas.forEach(r => (r.visible = false));
  mundo.quadroEm(ang / 0.35, 0.001, jogo.P, { garagem: true });
};
RF.estado = () => ({
  estado: jogo.estado,
  P: jogo.P,
  som: jogo.som,
  musica: jogo.musica,
  pista: jogo.pista,
  mundo,
  G,
  ed: jogo.ed,
  escuta: jogo.escuta,
  sua: jogo.sua
});
