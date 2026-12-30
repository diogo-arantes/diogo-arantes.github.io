/*
 * EFEITOS — respostas visuais por cima da cena: anel do acerto, borda de erro e batida, clarão e tarjas de cinema.
 * Garante: perfeito, bom, erro e batida têm formas diferentes, não só cores; clarões passam por `Limite`; "reduzir tremor" tira clarões e tarjas.
 * Nunca: cobre a mira por mais de meio segundo ou muda a partida.
 */
import { $, G, mundo } from './estado.js';
import { Limite } from '../nucleo/limite.js';

const claroes = new Limite(3, 1, 0.34);
/** @param {number} v 0 a 1 */
export const clarao = v => {
  if (G.calmo || !claroes.passa(performance.now() / 1000)) return;
  $('clarao').animate([{ opacity: Math.min(0.45, v) }, { opacity: 0 }], { duration: 320 });
};
let vez = 0;
/** Marca do acerto em volta do carro. @param {'perfeito'|'bom'|'erro'} tipo @param {string} cor */
export function anel(tipo, cor) {
  const e = /** @type {HTMLElement} */ ($('aneis').children[vez++ % $('aneis').children.length]),
    a = mundo.ancora(0.6, 0.35),
    lugar = `translate(${a.x.toFixed(0)}px,${a.y.toFixed(0)}px) translate(-50%,-50%)`;
  e.className = tipo;
  e.style.color = cor;
  e.getAnimations().forEach(x => x.cancel());
  if (tipo === 'erro')
    e.animate(
      [
        { opacity: 0.95, transform: `${lugar} translateX(-9px)` },
        { opacity: 0.95, transform: `${lugar} translateX(9px)`, offset: 0.25 },
        { opacity: 0.9, transform: `${lugar} translateX(-6px)`, offset: 0.5 },
        { opacity: 0, transform: lugar }
      ],
      { duration: 340 }
    );
  else
    e.animate(
      [
        { opacity: tipo === 'perfeito' ? 0.95 : 0.6, transform: `${lugar} scale(.55)` },
        { opacity: 0, transform: `${lugar} scale(${tipo === 'perfeito' ? 1.5 : 1.05})` }
      ],
      { duration: tipo === 'perfeito' ? 380 : 260, easing: 'cubic-bezier(.1,.7,.3,1)' }
    );
}
/** Borda da tela: fina no erro, grossa na batida. @param {'erro'|'batida'} tipo */
export function borda(tipo) {
  const e = $('borda');
  e.className = tipo;
  e.getAnimations().forEach(x => x.cancel());
  e.animate([{ opacity: tipo === 'batida' ? 0.85 : 0.5 }, { opacity: 0 }], { duration: tipo === 'batida' ? 620 : 300, easing: 'ease-out' });
}
/** Tarjas de cinema, enquanto a câmera estiver fora do lugar. @param {boolean} v */
export const tarjas = v => $('tarjas').classList.toggle('fecha', v && !G.calmo);
