/*
 * INSTALAR — o jogo como aplicativo: ícone na tela inicial, tela cheia e funcionando sem internet (menos o YouTube).
 * Garante: só oferece onde dá para instalar; o que fica guardado no aparelho é o próprio jogo (ver src/servico.js).
 * Nunca: insiste ou aparece durante a corrida.
 */
import { $ } from './estado.js';

/** Instalado, já abre em janela própria. */
const instalado = () =>
  matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches ||
  !!(/** @type {any} */ (navigator).standalone);
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Guarda todas as músicas no aparelho; antes de instalar, só ficam as que a pessoa ouviu. */
const guardarTudo = () => navigator.serviceWorker?.ready.then(r => r.active?.postMessage('guardar-tudo'));

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  if (!document.querySelector('link[rel="manifest"]') || !isSecureContext || location.protocol === 'file:') return;
  navigator.serviceWorker?.register('servico.js').catch(() => {});
  if (instalado()) return void guardarTudo();
  const b = $('instalar');
  /** @type {any} */ let convite = null;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    convite = e;
    b.hidden = false;
  });
  addEventListener('appinstalled', () => {
    b.hidden = true;
    guardarTudo();
  });
  b.hidden = !iphone();
  b.onclick = async () => {
    if (!convite) return $('comoInstalar').showModal();
    convite.prompt();
    if ((await convite.userChoice).outcome === 'accepted') b.hidden = true;
    convite = null;
  };
  $('ciOk').onclick = () => $('comoInstalar').close();
}
