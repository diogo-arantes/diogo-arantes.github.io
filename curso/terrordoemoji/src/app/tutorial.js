/*
 * TUTORIAL — ensina cada comando na hora em que ele é preciso, sem parar a corrida.
 * Garante: uma dica por vez, com o toque ou a tecla certa; some depois que a pessoa acerta aquele gesto `VEZES` vezes; no toque, acende a área da tela a tocar.
 * Nunca: pausa, cobre a mira ou volta a ensinar o que já foi aprendido.
 */
import { $, G, jogo } from './estado.js';
import { DICAS } from './textos.js';
import { grande } from './painel.js';

/** Acertos para considerar aprendido. */ export const VEZES = 3;
const BASICOS = ['lado', 'pulo'];
const grosso = matchMedia('(pointer:coarse)').matches;
/** Área do toque de cada gesto. */ const ZONA = { esq: 'esq', dir: 'dir', pulo: 'alto', baixo: 'baixo' };

export const tipoDe = e => (e.segura ? 'segura' : e.acao === 'pulo' || e.acao === 'baixo' ? e.acao : 'lado');
export const sabe = k => (G.aprendeu[k] || 0) >= VEZES;
export const novato = () => !BASICOS.every(sabe);

/** Conta um acerto do gesto; no que fecha a lição, avisa. @param {string} k @param {number} [n] */
export function aprender(k, n = 1) {
  if (jogo.filmando) return;
  const antes = novato(),
    faltava = !sabe(k);
  G.aprendeu[k] = (G.aprendeu[k] || 0) + n;
  if (!faltava) return;
  jogo.vistos.licao = '';
  if (sabe(k)) jogo.som.efeito('pronto');
  if (antes && !novato()) {
    grande('Pegou o jeito!', 'agora é no ritmo');
    jogo.metricas.contar('tutorial');
  }
}
/** Qual dica cabe agora: [lição, área da tela]. @param {number} t @returns {[string, string]} */
function licao(t) {
  const P = jogo.P;
  if (P.emVoo) return (G.aprendeu.ceu || 0) < 2 ? ['ceu', ''] : ['', ''];
  if (P.nitro >= 100 && !sabe('nitro')) return ['nitro', ''];
  if (P.voos && t > 24 && P.combo > 5 && !novato() && !G.aprendeu.voo) return ['voo', ''];
  for (let i = P.iE; i < jogo.pista.eventos.length; i++) {
    const e = jogo.pista.eventos[i];
    if (e.t > t + 2.6) break;
    if (P.juizos[i]) continue;
    const k = tipoDe(e);
    return sabe(k) ? ['', ''] : [k, e.t < t + 1.3 ? ZONA[e.acao] : ''];
  }
  return ['', ''];
}
/** Chamado a cada quadro da corrida. @param {number} t */
export function ensinar(t) {
  const [k, zona] = jogo.P.acabou ? ['', ''] : licao(t);
  if (jogo.vistos.licao !== k) {
    jogo.vistos.licao = k;
    const el = $('dica');
    el.hidden = !k;
    if (k) {
      const [teclas, texto, toque] = DICAS[k],
        conta = Math.min(VEZES, G.aprendeu[k] || 0);
      el.innerHTML =
        (grosso
          ? `<span>${toque}</span>`
          : teclas
              .split('|')
              .map(q => `<kbd>${q}</kbd>`)
              .join('') + `<span>${texto}</span>`) +
        (k in ZONA || k === 'lado' || k === 'segura'
          ? `<i class="conta" aria-hidden="true">${[0, 1, 2].map(i => `<b class="${i < conta ? 'sim' : ''}"></b>`).join('')}</i>`
          : '');
    }
  }
  const z = grosso ? zona : '';
  if (jogo.vistos.zona !== z) {
    jogo.vistos.zona = z;
    $('zonas').dataset.z = z;
  }
}
