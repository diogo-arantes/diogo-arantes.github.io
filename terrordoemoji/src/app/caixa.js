/*
 * CAIXA — a caixa surpresa na tela de resultado.
 * Garante: antes de abrir, mostra as chances reais de cada raridade; tudo o que sai dela também se compra com fichas ou vem num nível de piloto.
 * Nunca: vende caixa, põe prazo ou muda desempenho.
 */
import { $, G, carro } from './estado.js';
import { BUZINAS, chances } from '../jogo/colecao.js';
import { abrirSurpresa, tocarBuzina, usarPremio } from './personalizar.js';
import { ligarSom, vibrar } from './audio.js';

/** O que a pessoa fez na última corrida: melhora a sorte. */ let feito = { chefes: 0, estrelas: 0 };
/** @type {any} */ let premio = null;
/** Mostra a caixa fechada, com quantas há para abrir; some quando não há nenhuma. @param {{chefes:number, estrelas:number}} [novo] */
export function mostrarCaixa(novo) {
  if (novo) feito = novo;
  premio = null;
  $('caixa').hidden = !G.caixas;
  $('caixa').dataset.e = 'fechada';
  $('caixaT').textContent = G.caixas > 1 ? `${G.caixas} caixas surpresa` : 'Caixa surpresa';
  const c = chances(feito);
  $('chances').textContent = `Comum ${c.comum}%, rara ${c.rara}%, lendária ${c.lendaria}%. Uma em cada quatro traz fichas.`;
}
function abrir() {
  if ($('caixa').dataset.e !== 'fechada' || !G.caixas) return;
  $('caixa').dataset.e = 'tremendo';
  ligarSom().efeito('caixa');
  vibrar([20, 40, 20, 40, 30, 30, 40, 20, 60], 0.6);
  setTimeout(() => {
    premio = abrirSurpresa(feito);
    feito = { chefes: 0, estrelas: 0 };
    $('caixa').dataset.e = 'aberta';
    $('caixa').dataset.r = premio.raridade;
    $('caixa').style.setProperty('--c', premio.cor);
    $('premioR').textContent = premio.rotulo;
    $('premioN').textContent = premio.nome;
    $('premioS').textContent = premio.resumo;
    $('usar').hidden = premio.tipo === 'fichas';
    $('usar').textContent = premio.tipo === 'pintura' ? `Pintar o ${carro().nome}` : 'Usar agora';
    $('outraCaixa').hidden = !G.caixas;
    ligarSom().efeito('premio', premio.raridade);
    if (premio.tipo === 'buzina') setTimeout(() => tocarBuzina(BUZINAS.find(b => b.id === premio.id)), 700);
    vibrar(premio.raridade > 1 ? [60, 40, 120] : 50, 0.9);
  }, 850);
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('caixaB').onclick = abrir;
  $('outraCaixa').onclick = () => {
    mostrarCaixa();
    abrir();
  };
  $('usar').onclick = () => {
    usarPremio(premio);
    $('usar').hidden = true;
    $('premioS').textContent = 'Já está no carro.';
  };
}
