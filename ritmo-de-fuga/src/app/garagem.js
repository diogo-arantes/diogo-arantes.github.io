/*
 * GARAGEM — escolher, comparar e personalizar o carro: pintura, placa, buzina e rastro.
 * Garante: olhar já é escolher; pintura paga só cobra uma vez; toda mudança aparece no carro na hora.
 * Nunca: muda as regras do carro.
 */
import { $, G, cobre, jogo, mundo, num, pintado, salvar } from './estado.js';
import { BUZINAS, PLACAS, RARIDADES, RASTROS, TECLAS_BUZINA, limparPlaca } from '../jogo/colecao.js';
import { CARROS, PINTURAS } from '../jogo/catalogo.js';
import { calarAmostra } from './amostra.js';
import { ligarSom } from './audio.js';
import { tem, tocarBuzina, vestir } from './personalizar.js';
import { nivelQueDa } from '../jogo/carteira.js';

export function abrirGaragem() {
  calarAmostra();
  jogo.estado = 'garagem';
  $('menu').hidden = true;
  $('garagem').hidden = false;
  jogo.iCarro = Math.max(
    0,
    CARROS.findIndex(c => c.id === G.carro)
  );
  $('frota').innerHTML = CARROS.map((c, i) => `<button data-i="${i}">${c.nome}</button>`).join('');
  $('placaTexto').value = G.placa;
  mostrarAba('pintura');
  desenharGaragem();
}
/** Valores de 0 a 1 para comparar os carros. @param {any} c */
const atributos = c => ({
  Vantagem: (c.inicio - 26) / 54,
  Nitro: (c.nitro * 100 + c.carga * 0.7 - 40) / 100,
  Blindagem: 0.12 + c.casca * 0.44,
  Febre: (c.febreSeg / 8 / c.febre - 0.4) / 1.15
});
/** Mostra o carro escolhido. Olhar já é escolher: todos são livres. */
export function desenharGaragem() {
  const c = CARROS[jogo.iCarro];
  G.carro = c.id;
  salvar();
  mundo.trocarCarro(pintado(c));
  $('cNome').textContent = c.nome;
  $('cEstilo').textContent = c.estilo;
  $('cDom').textContent = c.dom;
  $('saldoG').textContent = num(G.fichas);
  [...$('frota').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === jogo.iCarro)));
  const b = $('frota').children[jogo.iCarro],
    f = $('frota');
  f.scrollLeft = b.offsetLeft - f.clientWidth / 2 + b.clientWidth / 2;
  $('atr').innerHTML = Object.entries(atributos(c))
    .map(([n, v]) => `<li><span>${n}</span><i><u style="transform:scaleX(${Math.max(0.06, Math.min(1, v)).toFixed(2)})"></u></i></li>`)
    .join('');
  desenharTintas(c);
  desenharColecao();
  mundo.recuo = cobre('baseG');
}
export const passarCarro = d => {
  jogo.iCarro = (jogo.iCarro + d + CARROS.length) % CARROS.length;
  ligarSom().efeito('clique', jogo.iCarro);
  dizerG('');
  desenharGaragem();
};
const dizerG = s => {
  $('cFalta').textContent = s;
};

// ---------- pintura ----------

/** @param {Carro} c */
function desenharTintas(c) {
  const cor = G.cores[c.id] || c.cor;
  $('tintas').innerHTML = [{ cor: c.cor, nome: 'Original', preco: 0 }, ...PINTURAS.filter(p => p.cor !== c.cor)]
    .map(p => {
      const livre = !p.preco || G.pinturas.includes(p.cor);
      return `<button data-cor="${p.cor}" data-preco="${livre ? 0 : p.preco}" data-nome="${p.nome}" style="--c:${p.cor}" aria-pressed="${p.cor === cor}" aria-label="${p.nome}${livre ? '' : `, ${p.preco} fichas`}" title="${p.nome}">${livre ? '' : `<span class="num">${p.preco}</span>`}</button>`;
    })
    .join('');
}
/** Pinta o carro atual; na primeira vez, cobra a pintura. */
function pintarCarro(cor, preco, nome) {
  if (preco > G.fichas) {
    dizerG(`${nome} custa ${num(preco)} fichas. Faltam ${num(preco - G.fichas)}: junte nas pistas ou tire na caixa surpresa.`);
    ligarSom().efeito('erro');
    return;
  }
  if (preco) {
    G.fichas -= preco;
    G.pinturas.push(cor);
  }
  ligarSom().efeito(preco ? 'compra' : 'clique', 4);
  G.cores[CARROS[jogo.iCarro].id] = cor;
  dizerG(preco ? `${nome} liberada para todos os carros.` : '');
  desenharGaragem();
}

// ---------- placa, buzina e rastro ----------

/** @param {string} id */
function mostrarAba(id) {
  for (const b of $('abas').children) b.setAttribute('aria-selected', String(b.dataset.a === id));
  for (const p of document.querySelectorAll('.aba')) /** @type {HTMLElement} */ (p).hidden = p.id !== 'a-' + id;
  dizerG('');
  mundo.recuo = cobre('baseG');
}
/** Botão de um item da coleção; trancado mostra em que raridade sai. */
const botao = (tipo, x, marcado, estilo = '') => {
  const livre = tem(tipo, x);
  return `<button data-id="${x.id}" aria-pressed="${marcado}" class="${livre ? '' : 'trancado'}" style="${estilo}">${x.nome}${livre ? '' : `<small>${RARIDADES[x.caixa]}</small>`}</button>`;
};
function desenharColecao() {
  $('placas').innerHTML = PLACAS.map(p => botao('placa', p, p.id === G.estiloPlaca, `background:${p.fundo};color:${p.tinta}`)).join('');
  $('rastros').innerHTML = RASTROS.map(r =>
    botao(
      'rastro',
      r,
      r.id === G.rastro,
      `--r:${r.cor === 'arco' ? 'linear-gradient(90deg,#ff4f4f,#ffd23a,#4fff7a,#4fb8ff,#c06bff)' : r.cor || 'var(--acento)'}`
    )
  ).join('');
  $('buzinas').innerHTML =
    BUZINAS.map(b => botao('buzina', b, b.id === G.buzina)).join('') +
    `<button data-id="sua" aria-pressed="${G.buzina === 'sua'}">Criar a sua</button>`;
  $('compor').hidden = G.buzina !== 'sua';
  $('comporT').textContent = G.buzinaSua.length ? `${G.buzinaSua.length} de 8 notas` : 'Toque até 8 notas no ritmo que quiser';
}
/** Escolhe um item, se já for da pessoa. @param {'placa'|'rastro'|'buzina'} tipo @param {any[]} lista @param {string} campo */
const escolher = (tipo, lista, campo) => e => {
  const b = e.target.closest('button');
  if (!b) return;
  const x = lista.find(y => y.id === b.dataset.id);
  if (tipo === 'buzina' && x) tocarBuzina(x);
  if (x && !tem(tipo, x)) {
    if (tipo !== 'buzina') ligarSom().efeito('erro');
    dizerG(
      `${x.nome} vem garantida no nível ${nivelQueDa(tipo, x.id)} de piloto, ou antes, na caixa surpresa (${RARIDADES[x.caixa].toLowerCase()}).`
    );
    return;
  }
  if (tipo !== 'buzina') ligarSom().efeito('clique', 4);
  G[campo] = b.dataset.id;
  dizerG('');
  salvar();
  vestir();
  desenharColecao();
};
/** Uma nota da buzina feita pela pessoa; a pausa entre toques é guardada, até 0,6 s. @param {number} m altura MIDI */
let ultimaNota = 0;
function comporNota(m) {
  const ag = performance.now() / 1000,
    v = G.buzinaSua,
    u = v[v.length - 1];
  if (v.length >= 8) {
    dizerG('Já são 8 notas. Apague para compor outra.');
    return;
  }
  v.push([u ? +(u[0] + Math.max(0.07, Math.min(0.6, ag - ultimaNota))).toFixed(3) : 0, m, 0.2]);
  ultimaNota = ag;
  tocarBuzina({ id: 'nota', nome: '', caixa: 0, timbre: 'ar', notas: [[0, m, 0.2]] });
  salvar();
  desenharColecao();
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('frota').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) passarCarro(+b.dataset.i - jogo.iCarro);
  });
  $('abas').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    ligarSom().efeito('clique', 2);
    mostrarAba(b.dataset.a);
  });
  $('tintas').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) pintarCarro(b.dataset.cor, +b.dataset.preco, b.dataset.nome);
  });
  $('placaTexto').addEventListener('input', e => {
    e.target.value = G.placa = limparPlaca(e.target.value);
    salvar();
    vestir();
  });
  $('placas').addEventListener('click', escolher('placa', PLACAS, 'estiloPlaca'));
  $('rastros').addEventListener('click', escolher('rastro', RASTROS, 'rastro'));
  $('buzinas').addEventListener('click', escolher('buzina', BUZINAS, 'buzina'));
  $('teclas').innerHTML = TECLAS_BUZINA.map((m, i) => `<button data-m="${m}" aria-label="Nota ${i + 1}">${i + 1}</button>`).join('');
  $('teclas').addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (b) comporNota(+b.dataset.m);
  });
  $('comporOuvir').onclick = () => tocarBuzina();
  $('comporApagar').onclick = () => {
    G.buzinaSua = [];
    salvar();
    desenharColecao();
  };
}
