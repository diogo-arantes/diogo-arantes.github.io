/*
 * VOLTAR — o botão voltar do celular (e do navegador) dentro do jogo: na corrida pausa; nas outras telas fecha a que está aberta.
 * Garante: só sai do jogo quem está na primeira tela.
 * Nunca: muda o endereço da página.
 */
import { $, jogo } from './estado.js';
import { fecharVideo } from './youtube.js';
import { irMenu, mostrarTela, telaDoMenu } from './menu.js';
import { pausar, repausar } from './partida.js';

/** Depois de pausar, um segundo toque muito rápido não derruba a corrida. */ const FOLGA = 700;
let pausouEm = -FOLGA;

/** Trata um "voltar". @returns {boolean} false = não havia nada para fechar: pode sair */
function recuarTela() {
  const janela = /** @type {HTMLDialogElement|null} */ ([...document.querySelectorAll('dialog[open]')].pop() || null);
  if (janela) {
    janela.id === 'batida' ? $('bCancelar').click() : janela.close();
    return true;
  }
  switch (jogo.estado) {
    case 'jogando':
      if (jogo.pularFim) jogo.pularFim();
      else {
        pausar();
        pausouEm = performance.now();
      }
      return true;
    case 'volta':
      repausar();
      pausouEm = performance.now();
      return true;
    case 'pausa':
      if (performance.now() - pausouEm > FOLGA) irMenu(true);
      return true;
    case 'video':
      fecharVideo();
      return true;
    case 'fim':
      irMenu(true);
      return true;
    case 'garagem':
      irMenu();
      return true;
    default:
      if (telaDoMenu() === 'casa') return false;
      mostrarTela('casa');
      return true;
  }
}
/** Deixa uma parada extra no histórico: é ela que o botão voltar consome. */
const armar = () => {
  if (!history.state?.rf) history.pushState({ rf: 1 }, '');
};

/** Liga o histórico a este módulo. */
export function iniciar() {
  addEventListener('popstate', () => {
    if (history.state?.rf || location.hash) return; // endereço com desafio não é "voltar": quem cuida é casa.js
    if (recuarTela()) armar();
    else history.back();
  });
  // o navegador só respeita a parada extra se ela nascer de um gesto
  for (const n of ['pointerup', 'keydown']) addEventListener(n, armar, true);
}
