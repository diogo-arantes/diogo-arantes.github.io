/*
 * ABERTURA — a primeira tela: carrega a música que abre o jogo e só deixa entrar com o som ligado.
 * Garante: ninguém vê o menu em silêncio. O navegador só libera som depois de um toque, então o toque para entrar é o que o liga.
 * Nunca: prende a pessoa: sem internet ou sem áudio no aparelho, entra depois de `PACIENCIA` ou do segundo toque.
 */
import { $, jogo } from './estado.js';
import { ligarSom } from './audio.js';
import { sintonizar } from './menu.js';

/** Milissegundos à espera da música antes de seguir com o tema da pista. */ const PACIENCIA = 15000;
/** Quanto esperar o navegador ligar o som depois do toque. */ const LIGAR = 900;
const espera = ms => new Promise(r => setTimeout(r, ms));
const ligado = () => jogo.som?.ctx.state === 'running';
const barra = v => {
  $('splashB').style.transform = `scaleX(${v.toFixed(3)})`;
};

/** Segura a tela até a música estar pronta e o som ligado. @param {(aoAndar:(parte:number)=>void)=>Promise<unknown>} carregar */
export async function abrir(carregar) {
  const tela = $('splash');
  // no iPhone, sem isto a chave de silencioso cala o jogo
  try {
    /** @type {any} */ (navigator).audioSession.type = 'playback';
  } catch {
    /* só existe no Safari */
  }
  let toques = 0;
  /** @type {(v?:unknown)=>void} */ let tocou = () => {};
  const tocar = e => {
    if (tela.hidden) return;
    e.stopImmediatePropagation(); // este toque é só da abertura
    if (e.type === 'keydown' && (e.repeat || ['Tab', 'ShiftLeft', 'ShiftRight'].includes(e.code))) return;
    ligarSom();
    if (e.type === 'pointerdown') return; // no celular o que vale para o som é soltar o dedo
    toques++;
    tocou();
  };
  const GESTOS = ['pointerdown', 'click', 'keydown'];
  for (const n of GESTOS) addEventListener(n, tocar, true);
  // o som pode ligar sozinho um pouco depois, quando o navegador permite
  ligarSom().ctx.addEventListener('statechange', () => ligado() && tocou());
  tela.classList.add('viva');
  $('carregando').textContent = 'Carregando a música…';
  barra(0.05);
  await Promise.race([carregar(v => barra(0.05 + v * 0.95)).catch(() => {}), espera(PACIENCIA)]);
  barra(1);
  while (!ligado()) {
    // quem já tocou durante o carregamento não precisa tocar de novo
    if (toques) {
      for (let i = 0; i < LIGAR / 50 && !ligado(); i++) await espera(50);
      if (ligado() || toques > 1) break;
    }
    tela.classList.add('pronta');
    $('carregando').textContent = toques ? 'O som ainda não ligou. Toque mais uma vez.' : '';
    $('entrar').hidden = false;
    $('entrar').focus({ preventScroll: true });
    await new Promise(r => (tocou = r));
  }
  sintonizar();
  tela.classList.add('some');
  for (const n of GESTOS) removeEventListener(n, tocar, true);
  await espera(350);
  tela.hidden = true;
}
