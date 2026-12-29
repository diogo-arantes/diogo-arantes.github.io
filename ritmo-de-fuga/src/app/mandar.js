/*
 * MANDAR — compartilhar a corrida que acabou e abrir o desafio que veio num link ou colado.
 * Garante: só vira desafio o que passou por `ler`; link estragado é avisado em português e ignorado; o texto mandado é o que está à vista no campo.
 * Nunca: manda mensagem sozinho (quem aperta enviar é a pessoa, no WhatsApp), escreve texto recebido como HTML nem segue endereços que vieram no código.
 */
import { $, G, jogo, num, salvar } from './estado.js';
import { MODOS } from '../jogo/fases.js';
import { configDe, montarFuga, temaDaFuga } from '../jogo/fuga-perfeita.js';
import { impressao } from '../jogo/pista.js';
import { enderecoDe, escrever, ler, limparNome, limparTelefone, zapDaWeb } from '../compartilhar/desafio.js';
import { copiar, podeMandar } from '../compartilhar/arquivo.js';
import { fazerCartao } from '../compartilhar/cartao.js';
import { marcos } from '../compartilhar/marcos.js';
import { desenharCasa } from './casa.js';
import { irMenu, mostrarTela } from './menu.js';
import { ligarSom } from './audio.js';

/** O desafio da corrida que acabou. Música da pessoa e pistas da campanha não viajam: vai o tema do jogo, avisado. @returns {Desafio} */
function desafioDaCorrida() {
  const P = jogo.P,
    c = jogo.corrida,
    viaja = c.tipo === 'perfeita' && c.config.musica !== 'sua',
    config = viaja ? c.config : configDe({ musica: 'tema', modo: c.modo, cenario: c.config?.cenario || c.fase.id });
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
const linkDaCorrida = () => enderecoDe(escrever(desafioDaCorrida()));
/** Mensagem pronta: resultado, link do jogo e o convite. */
function mensagem() {
  const P = jogo.P;
  return `Fiz ${num(P.pontos)} pontos no Ritmo de Fuga (${MODOS[jogo.corrida.modo]}, ${Math.round(P.precisao * 100)}%).\n${linkDaCorrida()}\nConsegue me passar?`;
}

/** Imagem da corrida para ir com a mensagem; feita ao abrir a parte do WhatsApp, porque o envio precisa sair direto do toque. @type {File|null} */
let imagem = null;
function abrirMandar() {
  ligarSom();
  imagem = null;
  $('dNome').value = G.nome;
  $('dTexto').value = mensagem();
  $('dAviso').textContent = desafioDaCorrida().igual
    ? 'Quem abrir o link corre exatamente a mesma pista que você.'
    : 'A sua música não vai junto: quem abrir o link corre com a música do jogo.';
  $('dEstado').textContent = '';
  $('dZap').hidden = true;
  $('desafiar').showModal();
}
async function abrirZap() {
  $('dZap').hidden = false;
  $('dFone').value = G.telefone;
  $('dLink').hidden = $('dImagem').hidden = true;
  $('dEstado').textContent = '';
  $('dFone').focus();
  if (matchMedia('(pointer:coarse)').matches) {
    imagem = await fazerCartao().catch(() => null);
    $('dImagem').hidden = !imagem || !podeMandar(imagem);
  }
}
const ANDROID = /Android/i.test(navigator.userAgent),
  IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/**
 * Abre a conversa no app e, se ele não responder, deixa o link do navegador.
 * O navegador não conta quais apps existem: a saída é chamar o WhatsApp e ver se a página perdeu a vez.
 */
async function mandarZap() {
  const numero = limparTelefone($('dFone').value),
    texto = $('dTexto').value;
  if (!numero) {
    $('dEstado').textContent = 'Digite o número com DDD, como 11 91234-5678. De outro país, comece com + e o código.';
    $('dFone').focus();
    return;
  }
  G.telefone = $('dFone').value.trim();
  salvar();
  jogo.metricas.contar('desafioCriado');
  const web = zapDaWeb(numero, texto),
    app = `send?phone=${numero}&text=${encodeURIComponent(texto)}`;
  $('dLink').href = web;
  $('dLink').hidden = false;
  $('dEstado').textContent = 'Abrindo o WhatsApp…';
  let saiu = false;
  const sair = () => (saiu = true);
  addEventListener('blur', sair, { once: true });
  document.addEventListener('visibilitychange', sair, { once: true });
  try {
    if (ANDROID) location.href = `intent://${app}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(web)};end`;
    else if (IOS)
      window.open(web, '_blank'); // no iPhone este link abre o app, se houver, ou a página
    else location.href = `whatsapp://${app}`;
  } catch {
    /* a página está num quadro que não deixa sair: o link abaixo resolve */
  }
  await new Promise(r => setTimeout(r, 2200));
  removeEventListener('blur', sair);
  document.removeEventListener('visibilitychange', sair);
  $('dEstado').textContent = saiu
    ? 'Se a conversa não abriu, use o link abaixo.'
    : 'O WhatsApp não abriu neste aparelho. Use o link abaixo.';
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
  $('desafiarB').onclick = abrirMandar;
  $('dNome').oninput = () => {
    G.nome = limparNome($('dNome').value);
    salvar();
    $('dTexto').value = $('dTexto').value.replace(/https?:\/\/\S*#RF2\.\S*/, linkDaCorrida()); // o apelido vai dentro do link; o resto do texto é da pessoa
  };
  $('dCopiar').onclick = async () => {
    jogo.metricas.contar('desafioCriado');
    if (await copiar($('dTexto'))) $('copiado').showModal();
    else $('dEstado').textContent = 'Copie o texto selecionado acima e envie para seu amigo.';
  };
  $('coOk').onclick = () => $('copiado').close();
  $('dZapB').onclick = abrirZap;
  $('dAbrir').onclick = mandarZap;
  $('dFone').onkeydown = e => {
    if (e.key === 'Enter') mandarZap();
  };
  $('dImagem').onclick = () => {
    if (!imagem) return;
    jogo.metricas.contar('imagem');
    navigator.share({ files: [imagem], text: $('dTexto').value }).catch(() => {});
  };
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
