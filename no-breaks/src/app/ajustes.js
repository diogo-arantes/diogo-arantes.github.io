/*
 * AJUSTES — volume, sincronia, vibração, qualidade, painel, contagens de uso e a calibração por cliques.
 * Garante: toda mudança vale na hora e fica salva.
 * Nunca: interrompe a partida.
 */
import { ESCOLHAS } from '../cena/velocidade.js';
import { $, G, jogo, mundo, niveis, noMenu, salvar } from './estado.js';
import { ajusteDe, aplicarVolume, ligarSom, vibrar } from './audio.js';
import { calarAmostra } from './amostra.js';
import { desenharMenu, sintonizar, vitrine } from './menu.js';

// ---------- calibração ----------
function calibrar() {
  $('painel').close();
  calarAmostra();
  ligarSom();
  jogo.som.parar(0.1);
  jogo.som.pararLaco(0.1);
  const seg = 0.6,
    n = 16,
    d = [];
  jogo.estado = 'calibra';
  $('calibra').showModal();
  $('calTxt').textContent = 'Ouça os cliques e aperte qualquer tecla, ou toque aqui, junto com cada um.';
  $('calBola').textContent = '';
  jogo.som.ajuste = 0;
  jogo.som.cliques(n, seg);
  const toque = e => {
    if (e.repeat || e.key === 'Escape') return;
    e.preventDefault();
    const t = jogo.som.tempoDe(e.timeStamp),
      i = Math.round(t / seg);
    if (i < 0 || i >= n) return;
    $('calBola').textContent = String(i + 1);
    if (i > 2) d.push(t - i * seg);
  };
  addEventListener('keydown', toque);
  $('calibra').addEventListener('pointerdown', toque);
  let fechado = false;
  const fim = ok => {
    if (fechado) return;
    fechado = true;
    removeEventListener('keydown', toque);
    $('calibra').removeEventListener('pointerdown', toque);
    jogo.som.ajuste = G.ajuste / 1000;
    if (ok && d.length > 5) {
      d.sort((a, b) => a - b);
      G.ajuste = Math.max(-150, Math.min(350, Math.round(d[d.length >> 1] * 1000)));
      jogo.som.ajuste = G.ajuste / 1000;
      salvar();
      $('calTxt').textContent = `Pronto: sincronia em ${G.ajuste} ms.`;
    } else if (ok) $('calTxt').textContent = 'Foram poucos toques. Tente de novo acompanhando todos os cliques.';
    if (jogo.estado === 'calibra') {
      jogo.estado = 'menu';
      vitrine();
    }
  };
  const tf = setTimeout(() => fim(true), (n * seg + 1.2) * 1000);
  $('calibra').onclose = () => {
    clearTimeout(tf);
    fim(false);
  };
}
// ---------- contagens de uso ----------
/** Aceita ou recusa; recusar apaga o que havia. @param {boolean} sim */
function permitirMedir(sim) {
  G.medir = sim;
  jogo.metricas.permitir(sim);
  salvar();
  $('medir').checked = sim;
  $('pedido').hidden = true;
}
/** Pergunta uma vez só, no fim da primeira corrida, sem travar nada. */
export const oferecerMedir = () => {
  $('pedido').hidden = G.medir !== null;
};
const verContagens = () => {
  const r = jogo.metricas.resumo(),
    sn = v => (v ? 'sim' : 'ainda não');
  $('contagens').textContent = [
    `Começou uma corrida: ${sn(r.comecou)}${r.primeiraEm ? `, ${r.primeiraEm} s depois de abrir` : ''}`,
    `Terminou uma corrida: ${sn(r.terminou)}`,
    `Jogou de novo: ${sn(r.segunda)} (${r.corridas} corridas, ${r.revanches} revanches)`,
    `Voltou no dia seguinte: ${sn(r.diaSeguinte)} (${r.dias} dias)`,
    `Compartilhou: ${sn(r.compartilhou)}`
  ].join('\n');
  $('contagens').hidden = false;
};
const mostrar = () => {
  $('volV').textContent = G.vol + '%';
  $('sinV').textContent = Math.round(G.ajuste) + ' ms';
  $('sin').disabled = G.auto;
};

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('ajustar').onclick = $('ajustar2').onclick = () => {
    $('vol').value = G.vol;
    $('sin').value = G.ajuste;
    $('auto').checked = G.auto;
    $('calmo').checked = G.calmo;
    $('vibra').checked = G.vibra;
    $('vibraR').checked = G.vibraRitmo;
    $('completo').checked = G.hudCompleto;
    $('medir').checked = G.medir === true;
    $('contagens').hidden = true;
    $('versao').textContent = `Versão ${/** @type {any} */ (document.querySelector('meta[name="rf-versao"]'))?.content || 'de teste'}`;
    $('vibraNao').hidden = 'vibrate' in navigator;
    $('radioA').checked = G.radio;
    $('qual').value = G.qualidade;
    $('pressa').value = G.velocidade;
    $('calibrar').hidden = jogo.estado !== 'menu';
    mostrar();
    $('painel').showModal();
  };
  $('fechar').onclick = () => {
    $('painel').close();
    if (jogo.estado === 'menu') {
      desenharMenu();
    }
  };
  $('verMedidas').onclick = verContagens;
  $('pedidoSim').onclick = () => permitirMedir(true);
  $('pedidoNao').onclick = () => permitirMedir(false);
  $('calibrar').onclick = calibrar;
  $('calFechar').onclick = () => $('calibra').close();
  $('painel').addEventListener('input', e => {
    G.vol = +$('vol').value;
    G.auto = $('auto').checked;
    if (e.target === $('sin')) G.ajuste = +$('sin').value;
    G.calmo = $('calmo').checked;
    if (G.vibra !== $('vibra').checked) {
      G.vibra = $('vibra').checked;
      vibrar(40);
    }
    if (G.vibraRitmo !== $('vibraR').checked) {
      G.vibraRitmo = $('vibraR').checked;
      if (G.vibraRitmo) vibrar([20, 180, 10, 180, 20, 180, 10], 0.3);
    }
    G.hudCompleto = $('completo').checked;
    $('hud').classList.toggle('completo', G.hudCompleto);
    if (e.target === $('medir')) permitirMedir($('medir').checked);
    if (G.radio !== $('radioA').checked) {
      G.radio = $('radioA').checked;
      if (noMenu()) sintonizar();
    }
    if (G.qualidade !== $('qual').value) {
      G.qualidade = $('qual').value;
      mundo.qualidade(niveis[G.qualidade]);
    }
    G.velocidade = $('pressa').value;
    mundo.pressa = ESCOLHAS[G.velocidade] || 1;
    mundo.calmo = G.calmo;
    if (e.target === $('vol')) G.mudo = false;
    aplicarVolume();
    if (jogo.som) {
      if (jogo.musica?.video && jogo.guardada && e.target === $('sin')) jogo.guardada.ajuste = G.ajuste;
      jogo.som.ajuste = ajusteDe() / 1000;
    }
    mostrar();
    salvar();
  });
}
