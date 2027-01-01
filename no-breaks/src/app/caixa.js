/*
 * CAIXA — a caixa surpresa na tela de resultado.
 * Garante: antes de abrir, mostra as chances reais de cada raridade; tudo o que sai dela também se compra com fichas ou vem num nível de piloto.
 * Nunca: vende caixa, põe prazo ou muda desempenho.
 */
import { $, G, carro } from './estado.js';
import { BUZINAS, chances } from '../jogo/colecao.js';
import { abrirSurpresa, tocarBuzina, usarPremio } from './personalizar.js';
import { ligarSom, vibrar } from './audio.js';

/** A caixa: baú de lata com cantoneiras, fechadura em forma de alto-falante e uma fresta de luz sob a tampa. */
const BAU = `
<defs>
  <linearGradient id="bF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a4a"/><stop offset="1" stop-color="#c2331f"/></linearGradient>
  <linearGradient id="bL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a52a1b"/><stop offset="1" stop-color="#6f1710"/></linearGradient>
  <linearGradient id="bT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb27a"/><stop offset="1" stop-color="#f0603a"/></linearGradient>
  <linearGradient id="bM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="#f4c14a"/><stop offset="1" stop-color="#b97a16"/></linearGradient>
  <radialGradient id="bLuz"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe27a" stop-opacity=".8"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="110" cy="176" rx="92" ry="11" fill="#000" opacity=".28"/>
<ellipse class="fresta" cx="110" cy="78" rx="104" ry="42" fill="url(#bLuz)"/>
<path d="M22 80h146v90H28a6 6 0 0 1-6-6z" fill="url(#bF)"/>
<path d="M168 80l30-14v84a8 8 0 0 1-4 7l-26 13z" fill="url(#bL)"/>
<path d="M22 104h146M22 128h146M22 152h146" stroke="#8f2316" stroke-width="3" opacity=".55"/>
<path d="M168 104l30-14M168 128l30-15M168 152l30-15" stroke="#4d0f0a" stroke-width="3" opacity=".6"/>
<path d="M22 142v22a6 6 0 0 0 6 6h22v-9H31v-19zM168 142v28h-24v-9h15v-19z" fill="url(#bM)"/>
<path d="M168 170l26-13a8 8 0 0 0 4-7v-18l-8 4v13l-22 11z" fill="#b97a16"/>
<rect x="46" y="80" width="13" height="90" fill="url(#bM)"/><rect x="131" y="80" width="13" height="90" fill="url(#bM)"/>
<g class="tampa">
  <path d="M16 82V62c0-14 10-22 22-22h118c12 0 20 8 20 20v22z" fill="url(#bT)"/>
  <path d="M176 82V60c0-8-3-14-9-17l25-12c8 3 12 9 12 18v20z" fill="url(#bL)"/>
  <path d="M38 40l27-13h110c8 0 13 1 17 4l-25 12c-3-2-7-3-11-3z" fill="#ffd0a0"/>
  <path d="M26 60c2-8 8-11 14-11h72" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55" fill="none"/>
  <path d="M46 82V42l13-2v42zM131 82V40h13v42z" fill="url(#bM)"/>
  <path d="M59 40l24-13h-11L46 41zM144 40l23-13h-12l-24 13z" fill="#fff0c0"/>
  <path d="M14 76h162v9H14z" fill="url(#bM)"/><path d="M176 76l28-13v9l-28 13z" fill="#a86c12"/>
</g>
<g><circle cx="95" cy="98" r="21" fill="url(#bM)"/><circle cx="95" cy="98" r="15" fill="#2a1712"/><circle cx="95" cy="98" r="10" fill="none" stroke="#6b4a3a" stroke-width="2.5"/><circle cx="95" cy="98" r="4.5" fill="url(#bM)"/></g>`;
const svg = (corpo, w = 200, h = 160) => `<svg viewBox="0 0 ${w} ${h}">${corpo}</svg>`;
/** Desenho do prêmio, um por tipo. @param {any} p */
const retrato = p =>
  ({
    pintura: () =>
      svg(`<path d="M30 112c-9 0-13-6-12-14l3-14c2-9 9-14 20-15l24-3 24-22c6-6 12-8 21-8h28c10 0 16 3 22 10l19 21c14 3 21 10 21 22v13c0 7-4 10-11 10z" fill="${p.cor}"/>
        <path d="M76 64l18-17c4-4 8-5 14-5h2v22zM118 42h20c7 0 11 2 15 7l12 15h-47z" fill="#101722"/><path d="M34 80c24-6 90-8 146-2" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5" fill="none"/>
        <g fill="#14161c"><circle cx="58" cy="112" r="21"/><circle cx="146" cy="112" r="21"/></g><g fill="#d8dde6"><circle cx="58" cy="112" r="11"/><circle cx="146" cy="112" r="11"/></g>`),
    buzina: () =>
      svg(
        `<path d="M104 58l64-34v94l-64-34z" fill="${p.cor}"/><path d="M168 24c13 10 13 84 0 94z" fill="#fff" opacity=".85"/><rect x="66" y="54" width="42" height="34" rx="8" fill="#ffc23a"/><circle cx="42" cy="71" r="27" fill="#2a1712"/><circle cx="34" cy="62" r="8" fill="#fff" opacity=".25"/>
        <path d="M184 46c8 14 8 36 0 50M196 34c13 22 13 52 0 74" stroke="${p.cor}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
        214
      ),
    placa: () =>
      svg(
        `<rect x="10" y="38" width="180" height="84" rx="12" fill="#fff"/><rect x="17" y="45" width="166" height="70" rx="7" fill="${p.cor}"/><text x="100" y="98" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="52" letter-spacing="3" fill="#fff" stroke="#0004" stroke-width="1">${G.placa.replace(/[<&>]/g, '')}</text>`
      ),
    rastro: () =>
      svg(
        `<g fill="${p.cor === 'arco' ? '#ff4ad8' : p.cor}"><path d="M44 118c-22-30 6-46 2-84 26 14 34 38 28 56 6-3 9-9 10-14 10 18 6 34-6 42z"/><path d="M124 118c-22-30 6-46 2-84 26 14 34 38 28 56 6-3 9-9 10-14 10 18 6 34-6 42z"/></g><g fill="#fff" opacity=".85"><path d="M54 118c-9-14 3-22 3-38 11 10 14 28 5 38zM134 118c-9-14 3-22 3-38 11 10 14 28 5 38z"/></g><rect x="26" y="118" width="70" height="17" rx="8" fill="#3a4050"/><rect x="106" y="118" width="70" height="17" rx="8" fill="#3a4050"/>`
      ),
    fichas: () =>
      svg(
        [
          [62, 116],
          [138, 116],
          [100, 116],
          [80, 88],
          [120, 88],
          [100, 60]
        ]
          .map(
            ([x, y]) =>
              `<ellipse cx="${x}" cy="${y + 9}" rx="32" ry="14" fill="#a86c12"/><ellipse cx="${x}" cy="${y}" rx="32" ry="14" fill="#ffc23a"/><ellipse cx="${x}" cy="${y}" rx="21" ry="8.5" fill="none" stroke="#d98f14" stroke-width="3"/>`
          )
          .join('')
      )
  })[p.tipo]();
/** O que a pessoa fez na última corrida: melhora a sorte. */ let feito = { chefes: 0, estrelas: 0 };
/** @type {any} */ let premio = null;
/** Mostra a caixa fechada, com quantas há para abrir; some quando não há nenhuma. @param {{chefes:number, estrelas:number}} [novo] */
export function mostrarCaixa(novo) {
  if (novo) feito = novo;
  premio = null;
  $('caixa').hidden = !G.caixas;
  $('caixa').dataset.e = 'fechada';
  delete $('caixa').dataset.r;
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
    $('premioI').innerHTML = retrato(premio);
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
  $('bau').innerHTML = BAU;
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
