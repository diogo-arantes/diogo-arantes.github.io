/*
 * AMOSTRA — nas Configurações, toca na hora a música em que a pessoa clicou, no lugar do tema das telas.
 * Garante: clicar numa música liga o som; clicar em outra cala a primeira e toca a nova; ao sair das Configurações o tema volta.
 * Nunca: escolhe ou carrega música (isso é de musicas.js) nem toca durante a corrida.
 */
import { $, G, filme, jogo, noMenu, salvar } from './estado.js';
import { esquentarVideo } from './youtube.js';
import { ligarSom } from './audio.js';
import { musicaDa, valendo } from './musicas.js';
import { sintonizar } from './menu.js';
import { temaDaFuga } from '../jogo/fuga-perfeita.js';

/** Volume da amostra em relação ao da corrida. */ const VOLUME = 0.8;
/** Segundos antes do refrão em que ela começa: dá para ouvir a virada chegar. */ const ANTES = 5;
let fim = 0;

/** A pessoa quer ouvir a música que está escolhendo: cala o que toca e religa o som, se estava mudo. */
export function pedirAmostra() {
  G.mudo = false;
  salvar();
  calar();
  jogo.amostra = 'espera';
  ligarSom().pararLaco(0.25);
}
/** Toca a escolhida, se ela foi pedida e já chegou. */
export function tocarAmostra() {
  if (!jogo.amostra || !noMenu()) return;
  calar();
  const m = G.rota === 'perfeita' && valendo() === 'fase' ? temaDaFuga() : musicaDa(jogo.fase),
    forte = m.quedas[0] ?? m.secoes.reduce((a, s) => (s.energia > a.energia ? s : a)).t,
    de = m.video ? Math.min(45, m.duracao * 0.3) : Math.max(0, Math.min(m.duracao - 20, forte - ANTES));
  jogo.amostra = 'toca';
  ligarSom().pararLaco(0.25);
  if (m.video) filme.tocar(m.video, de);
  else jogo.som.tocar(m, 0.1, de, VOLUME);
  fim = setTimeout(calarAmostra, (m.duracao - de - 1) * 1000);
}
function calar() {
  clearTimeout(fim);
  if (jogo.amostra !== 'toca') return;
  jogo.som?.parar(0.2);
  filme.parar();
}
/** Encerra a amostra e devolve o tema das telas. @param {string} [texto] o que dizer, se ela parou por erro */
export function calarAmostra(texto = '') {
  if (!jogo.amostra) return;
  calar();
  jogo.amostra = '';
  if (texto) $('aviso').textContent = texto;
  if (!noMenu()) return;
  sintonizar();
  esquentarVideo();
}
