/*
 * LACO — o único laço de quadro do jogo.
 * Garante: o tempo da partida vem sempre de `Som.tempo()`; a imagem é desenhada um quadro à frente.
 * Nunca: trata entrada fora de `lerControle`.
 */
import { $, G, cobre, filme, jogo, mundo, noMenu, salvar } from './estado.js';
import { atualizarPainel } from './painel.js';
import { desenharOnda } from './batida.js';
import { lerControle } from './entrada.js';
import { pausar } from './partida.js';
import { telaDoMenu, vitrine } from './menu.js';
import { anotar, quadroDoReplay } from '../compartilhar/replay.js';
import { exato } from '../jogo/fita.js';
import { vibrarNoRitmo } from './audio.js';

let vigia = 0;
let ultimo = 0;
let lentos = 0;
let quadros = 0;
// ---------- laço ----------
/** Espectro de faz de conta, no pulso da música, para quando não há áudio a medir. @param {Float32Array} b */
const pulsar = (b, t) => {
  const x = (Math.max(0, t) * jogo.musica.bpm) / 60;
  for (let i = 0; i < 8; i++) b[i] = 0.3 + 0.5 * Math.exp(-3 * ((x * (i % 3 ? 2 : 1) + i * 0.25) % 1));
};
export function quadro(agora) {
  requestAnimationFrame(quadro);
  if (jogo.parado) return;
  const bruto = (agora - ultimo) / 1000 || 0.016,
    dt = Math.min(0.05, bruto);
  ultimo = agora;
  if (jogo.estado === 'video') {
    filme.tempo();
    return;
  }
  /* ler a cada quadro é o que mantém o relógio do vídeo exato */ if (jogo.estado === 'pausa' || jogo.estado === 'volta') return;
  lerControle();
  if (jogo.filmando) return quadroDoReplay(dt);
  if (jogo.estado === 'menu' || jogo.estado === 'garagem' || jogo.estado === 'calibra' || jogo.estado === 'batida') {
    if (jogo.estado === 'batida') desenharOnda();
    if (jogo.ouvindo) jogo.tLivre = Math.max(jogo.tLivre, jogo.som.tempo());
    else jogo.tLivre += dt;
    if (jogo.tLivre > jogo.musica.duracao - 4) {
      jogo.ouvindo = null;
      vitrine();
    }
    jogo.bot(jogo.tLivre);
    jogo.P.atualizar(jogo.tLivre);
    if (jogo.ouvindo) jogo.som.bandas(mundo.bandas);
    else pulsar(mundo.bandas, jogo.P.t);
    mundo.quadroEm(jogo.tLivre, dt, jogo.P, jogo.estado === 'garagem' ? { garagem: true } : { menu: true });
  } else {
    let t;
    if (jogo.P.acabou) {
      if (!jogo.P.fugiu) jogo.ritmoLivre = Math.max(0, jogo.ritmoLivre - dt * 0.75);
      else if (jogo.estado === 'fim') jogo.ritmoLivre = Math.max(0, jogo.ritmoLivre - dt * 0.12);
      jogo.tLivre += dt * jogo.ritmoLivre;
      t = jogo.tLivre;
    } else {
      t = exato(jogo.som.tempo());
      jogo.P.atualizar(t);
      if (jogo.P.t === t) anotar('atualizar', t);
      if (jogo.estado === 'jogando' && t > 0) vibrarNoRitmo(t, jogo.P.noRefrao || !!jogo.P.chefe || jogo.P.emFebre);
      if (jogo.musica.video) pulsar(mundo.bandas, t);
      else jogo.som.bandas(mundo.bandas);
      if (jogo.som.esperando !== !$('espera').hidden) $('espera').hidden = !jogo.som.esperando;
      $('video').classList.toggle('anda', !jogo.som.esperando && t > 0.5);
      $('video').classList.toggle('preso', jogo.som.esperando);
    }
    mundo.quadroEm(jogo.P.acabou ? t : t + Math.min(dt, 0.017), dt, jogo.P);
    if (jogo.estado === 'jogando') atualizarPainel(t); // desenha um quadro à frente: é quando a imagem aparece
  }
  // qualidade automática: só reduz depois de dois períodos lentos seguidos
  if (agora > 4000 && !document.hidden) {
    quadros++;
    if (bruto > 0.0235) lentos++;
    if (quadros === 70) {
      vigia = lentos > 40 ? vigia + 1 : 0;
      if (vigia > 1 && G.qualidade === 'auto' && mundo.nivel > 0) {
        mundo.qualidade(mundo.nivel - 1);
        vigia = 0;
      }
      quadros = lentos = 0;
    }
  }
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pausar();
      salvar();
      if (noMenu()) jogo.som?.ctx.suspend();
    } else if (noMenu()) jogo.som?.ctx.resume();
    ultimo = performance.now();
  });
  new ResizeObserver(() => {
    mundo.recuo = cobre(jogo.estado === 'garagem' ? 'baseG' : telaDoMenu()) || mundo.recuo;
    mundo.medir();
  }).observe($('tela'));
}
