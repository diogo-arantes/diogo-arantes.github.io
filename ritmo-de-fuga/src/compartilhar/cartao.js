/*
 * CARTAO — imagem em pé com a cena e o resultado, para ir junto da mensagem no celular.
 * Garante: sai em qualquer navegador com canvas; só mostra números da corrida que acabou.
 * Nunca: inclui dado pessoal além do apelido e da placa.
 */
import { $, G, jogo, mundo, num } from '../app/estado.js';
import { REGIOES } from '../cena/regioes.js';

const W = 1080,
  H = 1350;
/** @returns {Promise<File|null>} */
export async function fazerCartao() {
  const P = jogo.P,
    R = REGIOES[jogo.corrida.fase.regiao],
    tela = document.createElement('canvas'),
    g = /** @type {CanvasRenderingContext2D} */ (tela.getContext('2d'));
  tela.width = W;
  tela.height = H;
  mundo.enquadrar([W, H]);
  mundo.quadro = 0;
  mundo.quadroEm(jogo.tLivre, 0.016, P);
  g.drawImage($('tela'), 0, 0, W, H);
  mundo.enquadrar(null);
  const texto = (s, x, y, px, cor, peso = 800, estilo = 'italic') => {
    g.font = `${estilo} ${peso} ${px}px "Barlow Condensed", sans-serif`;
    g.fillStyle = cor;
    g.fillText(s, x, y);
  };
  g.shadowColor = R.painel;
  g.shadowBlur = 30;
  texto('Ritmo de Fuga', 64, 150, 116, R.papel);
  g.shadowBlur = 0;
  g.fillStyle = R.painel;
  g.fillRect(0, H - 430, W, 430);
  texto(num(P.pontos), 64, H - 270, 190, R.acento);
  texto(`${jogo.corrida.titulo}  ·  ${jogo.corrida.musica.titulo.slice(0, 28)}`, 68, H - 205, 44, R.papel, 700);
  texto(
    `Precisão ${Math.round(P.precisao * 100)}%   Combo ${P.maiorCombo}${P.fugiu ? `   Nota ${P.nota}` : ''}`,
    68,
    H - 145,
    44,
    R.papel,
    600,
    'normal'
  );
  texto(`${G.nome ? G.nome + ': ' : ''}consegue me passar?`, 64, H - 62, 62, R.papel);
  g.textAlign = 'right';
  texto(G.placa, W - 64, H - 62, 44, R.papel, 700);
  const b = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', 0.88));
  return b && new File([/** @type {Blob} */ (b)], 'ritmo-de-fuga.jpg', { type: 'image/jpeg' });
}
