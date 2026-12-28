/*
 * MANDAR — desafios do lado do app: cria o código da corrida que acabou, abre o que veio no endereço ou colado, e manda imagem ou texto.
 * Garante: só vira desafio o que passou por `ler`; endereço ou código estragado é avisado em português e ignorado; a janela diz quando a comparação não será idêntica.
 * Nunca: escreve texto recebido como HTML nem segue endereços que vieram no código.
 */
import { $, G, jogo, num, salvar } from './estado.js';
import { MODOS } from '../jogo/fases.js';
import { configDe, montarFuga, temaDaFuga } from '../jogo/fuga-perfeita.js';
import { impressao } from '../jogo/pista.js';
import { enderecoDe, escrever, ler, limparNome } from '../compartilhar/desafio.js';
import { baixar, copiar, podeMandar } from '../compartilhar/arquivo.js';
import { fazerCartao } from '../compartilhar/cartao.js';
import { encerrar, marcos } from '../compartilhar/replay.js';
import { desenharCasa } from './casa.js';
import { irMenu, mostrarTela } from './menu.js';
import { ligarSom } from './audio.js';

/** Onde o jogo está publicado, se a versão souber (ver ferramentas/montar.js). */
const ENDERECO = /** @type {any} */ (document.querySelector('meta[name="rf-endereco"]'))?.content || '';
const emoldurada = () => {
  try {
    return window.top !== window;
  } catch {
    return true;
  }
};
/** O desafio da corrida que acabou. Música da pessoa e pistas da campanha não viajam: vai o tema do jogo, avisado. @returns {Desafio} */
function desafioDaCorrida() {
  const P = jogo.P,
    c = jogo.corrida,
    viaja = c.tipo === 'perfeita' && c.config.musica !== 'sua',
    config = viaja ? c.config : configDe({ musica: 'tema', modo: c.modo, semente: 0, setas: 1 });
  return {
    config,
    impressao: impressao(viaja ? c.pista : montarFuga(config, temaDaFuga()).pista),
    igual: viaja,
    pontos: P.pontos,
    precisao: Math.round(P.precisao * 100),
    combo: P.maiorCombo,
    fugiu: P.fugiu,
    nome: G.nome,
    marcos: viaja ? marcos() : []
  };
}
/** Texto pronto para colar numa conversa. */
function textoDoDesafio() {
  const d = desafioDaCorrida(),
    codigo = escrever(d),
    url = enderecoDe(codigo, location, emoldurada());
  return `Fiz ${num(d.pontos)} pontos no Ritmo de Fuga (${MODOS[d.config.modo]}, ${d.precisao}%). Me passa?\n${url || `${ENDERECO ? `Jogue em ${ENDERECO}, toque` : 'Abra o jogo, toque'} em "Tenho um desafio" e cole:\n${codigo}`}`;
}
const desenhar = () => {
  const d = desafioDaCorrida();
  $('dTexto').value = textoDoDesafio();
  $('dAviso').textContent = d.igual
    ? 'Quem abrir corre exatamente a mesma pista que você.'
    : 'Esta corrida usou uma música ou pista que não vai junto. Quem abrir corre o tema do jogo, e a comparação não é idêntica.';
  $('dEstado').textContent = '';
};
function abrirDesafio() {
  encerrar(false);
  ligarSom();
  $('dNome').value = G.nome;
  $('dMandar').hidden = !navigator.share;
  desenhar();
  $('desafiar').showModal();
}
async function mandarImagem() {
  encerrar(false);
  const arq = await fazerCartao();
  if (!arq) {
    $('dEstado').textContent = 'A imagem não saiu.';
    return;
  }
  jogo.metricas.contar('imagem');
  if (podeMandar(arq)) navigator.share({ files: [arq], text: textoDoDesafio() }).catch(() => {});
  else $('dEstado').textContent = (await baixar(arq)) || 'Imagem baixada.';
}

/** @param {string} texto @returns {boolean} */
function receber(texto) {
  const d = ler(texto);
  if (!d) return false;
  jogo.desafio = d;
  jogo.metricas.contar('desafioAberto');
  return true;
}

/** Liga os elementos da página a este módulo e abre o desafio que veio no endereço. */
export function iniciar() {
  $('desafiarB').onclick = abrirDesafio;
  $('dNome').oninput = () => {
    G.nome = limparNome($('dNome').value);
    salvar();
    desenhar();
  };
  $('dCopiar').onclick = async () => {
    jogo.metricas.contar('desafioCriado');
    $('dEstado').textContent = (await copiar(textoDoDesafio(), $('dTexto')))
      ? 'Copiado. É só colar na conversa.'
      : 'Copie o texto selecionado acima.';
  };
  $('dMandar').onclick = () => {
    jogo.metricas.contar('desafioCriado');
    navigator.share({ title: 'Ritmo de Fuga', text: textoDoDesafio() }).catch(() => {});
  };
  $('dImagem').onclick = mandarImagem;
  $('dFechar').onclick = () => $('desafiar').close();
  $('tenhoDesafio').onclick = () => {
    $('cCodigo').value = '';
    $('cAviso').textContent = '';
    $('colar').showModal();
  };
  $('cAbrir').onclick = () => {
    if (!receber($('cCodigo').value)) {
      $('cAviso').textContent = 'Este código não é válido. Copie de novo a mensagem inteira que você recebeu.';
      return;
    }
    $('colar').close();
    mostrarTela('casa');
  };
  $('cFechar').onclick = () => $('colar').close();
  const doEndereco = () => {
    if (!/RF\d\./.test(location.hash)) return;
    const ok = receber(location.hash);
    try {
      history.replaceState(null, '', location.pathname + location.search); // recarregar não reabre um desafio já visto
    } catch {
      /* página sem histórico */
    }
    if (jogo.estado === 'fim') irMenu();
    mostrarTela('casa');
    $('conviteErro').hidden = ok;
  };
  addEventListener('hashchange', doEndereco);
  doEndereco();
  desenharCasa();
}
