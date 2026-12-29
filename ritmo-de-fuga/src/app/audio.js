/*
 * AUDIO (app) — liga o som no primeiro gesto, volume, mudo e vibração.
 * Garante: o volume escolhido nunca se perde ao silenciar.
 * Nunca: agenda notas (isso é de som/som.js).
 */
import { G, filme, jogo, noMenu, salvar } from './estado.js';
import { Som } from '../som/som.js';
import { sintonizar } from './menu.js';

/** Sincronia em ms: cada vídeo tem a sua, porque o player não passa pelo áudio do jogo. */
export const ajusteDe = () => (jogo.musica?.video ? jogo.guardada?.ajuste || 0 : G.ajuste);
export const ligarSom = () => {
  if (!jogo.som) {
    jogo.som = new Som();
    jogo.som.filme = filme;
  }
  jogo.som.ajuste = ajusteDe() / 1000;
  jogo.som.ctx.resume();
  aplicarVolume();
  return jogo.som;
};
export const aplicarVolume = () => {
  const v = G.mudo ? 0 : G.vol;
  if (jogo.som) jogo.som.volume.gain.value = v / 80;
  filme.volume(v);
  desenharMudo();
};
/** O mesmo botão aparece na tela inicial, na partida e na pausa. */
export const desenharMudo = () => {
  const vivo = jogo.som?.ctx.state === 'running',
    cala = G.mudo || (jogo.estado === 'menu' && (!G.radio || !vivo)),
    s = G.mudo ? 'Sem som' : jogo.estado === 'menu' && !G.radio ? 'Sem música' : jogo.estado === 'menu' && !vivo ? 'Ligar som' : 'Som';
  for (const b of document.querySelectorAll('.mudo')) {
    b.setAttribute('aria-pressed', String(G.mudo));
    b.setAttribute('aria-label', G.mudo ? 'Ligar o som' : 'Silenciar');
    b.classList.toggle('cala', cala);
    const r = b.querySelector('span');
    if (r) r.textContent = s;
  }
};
/** Silencia ou religa tudo. Na tela inicial, o primeiro toque pode servir só para o navegador liberar o áudio. */
export function alternarMudo() {
  const vivo = jogo.som?.ctx.state === 'running' && !dormia;
  if (G.mudo) {
    G.mudo = false;
    G.radio = true;
  } else if (noMenu() && !G.radio) G.radio = true;
  else if (vivo) G.mudo = true;
  salvar();
  ligarSom();
  if (noMenu()) sintonizar();
}
/** até quando (ms da página) um aviso está usando o motor de vibração: o ritmo não passa por cima */ let ocupado = 0;
/** Vibra o celular ou o controle, onde houver suporte. @param {number|number[]} p duração em ms, ou padrão liga/desliga */
export const vibrar = (p, forca = 0.5) => {
  if (!G.vibra) return;
  const dur = Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p;
  ocupado = performance.now() + dur + 25;
  try {
    navigator.vibrate?.(p);
  } catch {
    /* bloqueado pelo navegador */
  }
  try {
    for (const g of navigator.getGamepads())
      /** @type {any} */ (g)?.vibrationActuator
        ?.playEffect('dual-rumble', {
          duration: Array.isArray(p) ? dur : Math.max(40, p * 3),
          strongMagnitude: forca,
          weakMagnitude: Math.min(1, forca * 1.4)
        })
        ?.catch?.(() => {});
  } catch {
    /* sem controle */
  }
};
let ultimoPulso = -1;
/** Vibra no dobro da batida: forte no "1", médio nos outros tempos, leve no meio deles; no refrão tudo cresce. @param {number} t segundos da música @param {boolean} forte trecho de refrão */
export function vibrarNoRitmo(t, forte) {
  if (!G.vibraRitmo || !navigator.vibrate) return;
  const bt = jogo.musica.batidas,
    a = t + 0.025; // o motor leva uns 25 ms para girar
  let i = jogo.vistos.iBatida || 0;
  while (i + 1 < bt.length && bt[i + 1] <= a) i++;
  jogo.vistos.iBatida = i;
  if (a < bt[0] || i + 1 >= bt.length) return;
  const meio = a - bt[i] >= (bt[i + 1] - bt[i]) / 2 ? 1 : 0,
    pulso = i * 2 + meio;
  if (pulso === ultimoPulso) return;
  ultimoPulso = pulso;
  if (performance.now() < ocupado) return;
  const ms = (meio ? 8 : i % 4 ? 15 : 24) * (forte ? 1.5 : 1);
  try {
    navigator.vibrate(Math.round(ms));
  } catch {
    /* bloqueado pelo navegador */
  }
}
/** true do início ao fim do gesto que acordou o áudio: esse toque liga o som, não silencia */ let dormia = false;

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  addEventListener(
    'pointerdown',
    () => {
      dormia = jogo.som?.ctx.state !== 'running';
    },
    true
  );
  addEventListener(
    'keydown',
    () => {
      dormia = jogo.som?.ctx.state !== 'running';
    },
    true
  );
  for (const b of document.querySelectorAll('.mudo'))
    b.addEventListener('click', e => {
      e.stopPropagation();
      alternarMudo();
    });
  // o navegador só libera som depois do primeiro gesto; se já estiver liberado, a música entra sozinha
  ligarSom().ctx.addEventListener('statechange', () => {
    desenharMudo();
    if (noMenu() && jogo.som.ctx.state === 'running') sintonizar();
  });
  // e se o aparelho calar o som depois (ligação, outro app), qualquer toque o religa
  for (const n of ['pointerdown', 'pointerup', 'click', 'keydown'])
    addEventListener(
      n,
      () => {
        if (jogo.som.ctx.state !== 'running' && (noMenu() || jogo.estado === 'jogando')) ligarSom();
      },
      true
    );
}
