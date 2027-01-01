/*
 * TEMA — a música das telas antes da corrida: um trecho de No Brakes que repete sem parar.
 * Garante: é sempre a mesma, qualquer que seja a música escolhida para jogar, e não recomeça quando a pessoa troca de tela ou de opção.
 * Nunca: toca durante a corrida, o resultado, a calibração, os toques do YouTube ou a amostra de uma música (amostra.js).
 */
import { $, G, jogo, noMenu } from './estado.js';
import { LACO, doLaco } from '../musica/corte.js';
import { decodificar } from './musicas.js';

/** Volume do tema em relação ao da corrida. */ const VOLUME = 0.62;
/** Repetições na grade da cena de fundo: quase quatro minutos até a vitrine recomeçar. */ const VEZES = 10;
/** @type {AudioBuffer|null} */ let audio = null;
/** @type {Musica|null} */ let grade = null;

/** @type {Promise<void>|null} */ let vindo = null;
/** Baixa o tema, insistindo se a rede falhar; é a primeira coisa que o jogo carrega. */
export function carregarTema() {
  vindo =
    vindo ||
    (async () => {
      for (let vez = 0; !audio; vez++)
        try {
          audio = await decodificar('abertura');
        } catch (e) {
          if (vez > 1) throw e;
          await new Promise(r => setTimeout(r, 700));
        }
      sintonizar();
    })();
  return vindo;
}
/** Música que move a cena de fundo: as setas da vitrine caem na batida do tema. @returns {Musica} */
export const musicaDoTema = () => {
  grade = grade || doLaco(JSON.parse($('grades').textContent)[LACO.faixa], VEZES);
  grade.densidade = G.setas;
  return grade;
};
/** Telas em que o tema toca. */
const tela = () => (noMenu() && !jogo.amostra) || (jogo.estado === 'video' && !jogo.vd?.tocando);
/** Liga ou desliga o tema conforme a tela, o ajuste e o navegador. Chamar de novo não recomeça a música. */
export function sintonizar() {
  if (!jogo.som) return;
  if (tela() && G.radio && audio && jogo.som.ctx.state === 'running') jogo.som.ligarLaco(audio, LACO.sobra, LACO.segundos, VOLUME);
  else jogo.som.pararLaco(0.3);
}
/** Segundo do laço que está soando, ou -1. */
export const tempoDoTema = () => (jogo.som?.noLaco ? jogo.som.tempoDoLaco() % LACO.segundos : -1);
