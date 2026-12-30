/*
 * ENTRADA — teclado, toque e controle viram ações.
 * Garante: usa o instante real do gesto, não o do quadro.
 * Nunca: julga a ação.
 */
import { $, G, filme, jogo, liberada, noMenu } from './estado.js';
import { FASES } from '../jogo/fases.js';
import { alternarMudo } from './audio.js';
import { baterVideo, carregarVideo, fecharVideo } from './youtube.js';
import { pausar, recomecar, retomar } from './partida.js';
import { escolher, irMenu, telaDoMenu } from './menu.js';
import { marcar } from './batida.js';
import { passarCarro } from './garagem.js';
import { acaoPrincipal } from './casa.js';
import { tocarBuzina } from './personalizar.js';

// ---------- entrada ----------
const TECLAS = {
  ArrowLeft: 'esq',
  KeyA: 'esq',
  ArrowRight: 'dir',
  KeyD: 'dir',
  ArrowUp: 'pulo',
  KeyW: 'buzina',
  KeyH: 'buzina',
  Space: 'pulo',
  ArrowDown: 'baixo',
  KeyS: 'baixo',
  ShiftLeft: 'nitro',
  ShiftRight: 'nitro',
  KeyN: 'nitro',
  KeyX: 'voo'
};
const agir = (a, ts) => {
  if (a === 'buzina') return buzinar(ts);
  if (jogo.estado !== 'jogando' || jogo.P.acabou) return;
  const t = jogo.som.tempoDe(ts);
  jogo.P.apertar(a, t);
};
const largar = (a, ts) => {
  if (jogo.estado !== 'jogando' || jogo.P.acabou || ['nitro', 'voo', 'buzina'].includes(a)) return;
  const t = jogo.som.tempoDe(ts);
  jogo.P.soltar(a, t);
};
/** Na corrida, as regras decidem se foi no tempo; fora dela, só toca. */
const buzinar = ts => {
  if (jogo.estado === 'jogando' && !jogo.P.acabou) {
    const t = jogo.som.tempoDe(ts);
    jogo.P.buzinar(t);
  } else if (noMenu() || jogo.estado === 'jogando') tocarBuzina();
};
/** No centro da tela, dali para cima é pulo; para baixo, abaixar. Os dois cabem sob o polegar, longe dos botões e da borda. */ const PULO_ATE = 0.64;
const dedos = new Map();
const campo = $('campo');
let botoes = {};
export function lerControle() {
  let g;
  try {
    g = [...navigator.getGamepads()].find(Boolean);
  } catch {
    return;
  }
  if (!g) return;
  const b = i => !!g.buttons[i]?.pressed,
    novo = {
      esq: b(14) || g.axes[0] < -0.55,
      dir: b(15) || g.axes[0] > 0.55,
      pulo: b(0) || b(12),
      baixo: b(2) || b(13),
      nitro: b(1) || b(5),
      voo: b(3),
      buzina: b(4) || b(10),
      pausa: b(9)
    },
    ts = performance.now();
  for (const k in novo)
    if (novo[k] !== !!botoes[k]) {
      if (k === 'pausa') {
        if (novo[k]) pausar();
      } else novo[k] ? agir(k, ts) : largar(k, ts);
    }
  botoes = novo;
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  addEventListener('keydown', e => {
    if (jogo.estado === 'video') {
      if (e.code === 'Escape') fecharVideo();
      else if (
        jogo.vd &&
        !e.repeat &&
        e.target !== $('ytLink') &&
        (e.code === 'Space' || (e.code === 'Enter' && e.target === $('ytBater')))
      ) {
        e.preventDefault();
        baterVideo(e.timeStamp);
      } else if (e.code === 'Enter' && e.target === $('ytLink')) carregarVideo();
      return;
    }
    if ($('batida').open) {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        marcar(e.timeStamp);
      }
      return;
    }
    if (e.target === $('placaTexto')) {
      if (e.code === 'Escape' || e.code === 'Enter') e.target.blur();
      return;
    }
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return;
    const a = TECLAS[e.code];
    if (e.code === 'KeyM' && !e.repeat) {
      alternarMudo();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (jogo.estado === 'jogando') pausar();
      else if (jogo.estado === 'pausa') retomar();
      else if (jogo.estado === 'garagem') irMenu();
      return;
    }
    if (jogo.estado === 'pausa' && (e.code === 'Space' || e.code === 'Enter')) {
      if (e.target instanceof HTMLButtonElement && e.target !== $('voltar')) return; // o foco está em outro botão: vale o botão
      e.preventDefault();
      if (!e.repeat) retomar();
      return;
    }
    if (e.code === 'KeyR' && !e.repeat && (jogo.estado === 'jogando' || jogo.estado === 'fim' || jogo.estado === 'pausa')) {
      recomecar();
      return;
    }
    if (
      e.code === 'Space' &&
      !e.repeat &&
      ((jogo.estado === 'fim' && !jogo.P.fugiu) || (jogo.estado === 'jogando' && jogo.P.acabou && !jogo.P.fugiu))
    ) {
      e.preventDefault();
      recomecar();
      return;
    }
    if (jogo.pularFim && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      jogo.pularFim();
      return;
    }
    if (jogo.estado === 'jogando') {
      if (a) {
        e.preventDefault();
        if (!e.repeat) agir(a, e.timeStamp);
      }
      return;
    }
    if (a === 'buzina' && noMenu() && e.target !== $('placaTexto')) {
      if (!e.repeat) buzinar(e.timeStamp);
      return;
    }
    if (!e.code.startsWith('Arrow') || (a !== 'esq' && a !== 'dir')) {
      if (e.code === 'Enter' && jogo.estado === 'menu' && !(e.target instanceof HTMLButtonElement && !e.target.dataset.f)) {
        e.preventDefault();
        acaoPrincipal();
      }
      return;
    }
    const d = a === 'dir' ? 1 : -1;
    if (jogo.estado === 'garagem') passarCarro(d);
    if (jogo.estado === 'menu' && telaDoMenu() === 'base') {
      const v = FASES.filter(liberada),
        i = v.findIndex(f => f.id === G.fase);
      escolher(v[(i + d + v.length) % v.length].id);
      e.preventDefault();
    }
  });
  addEventListener('keyup', e => {
    const a = TECLAS[e.code];
    if (a) largar(a, e.timeStamp);
  });
  campo.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (jogo.som?.aviso?.tipo === 'play') return filme.continuar(); // o toque é o gesto que o celular exige
    const f = e.clientX / innerWidth,
      a = f < 0.36 ? 'esq' : f > 0.64 ? 'dir' : e.clientY < innerHeight * PULO_ATE ? 'pulo' : 'baixo';
    if (jogo.pularFim) return jogo.pularFim();
    if (jogo.P.acabou && !jogo.P.fugiu && jogo.P.t && jogo.tLivre - jogo.P.t > 0.35) return recomecar();
    dedos.set(e.pointerId, a);
    agir(a, e.timeStamp);
  });
  for (const n of ['pointerup', 'pointercancel'])
    addEventListener(n, e => {
      const p = /** @type {PointerEvent} */ (e),
        a = dedos.get(p.pointerId);
      if (a) {
        dedos.delete(p.pointerId);
        largar(a, p.timeStamp);
      }
    });
  // na pausa, um clique em qualquer lugar que não seja botão nem janela continua a corrida
  document.addEventListener('click', e => {
    if (jogo.estado === 'pausa' && !(/** @type {Element} */ (e.target).closest('button, dialog'))) retomar();
  });
  campo.addEventListener('contextmenu', e => e.preventDefault());
  $('buzinar').addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    buzinar(e.timeStamp);
  });
  $('tanque').addEventListener('pointerdown', e => {
    e.preventDefault();
    agir('nitro', e.timeStamp);
  });
  $('voar').addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    agir('voo', e.timeStamp);
  });
}
