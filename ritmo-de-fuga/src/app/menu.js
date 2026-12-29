/*
 * MENU — a cena da tela inicial e a tela de escolha: tipo de corrida, pista, carro, música e dificuldade.
 * Garante: a vitrine toca e joga sozinha no mesmo ponto da música.
 * Nunca: calcula pontos; a primeira tela, com o JOGAR AGORA, é de casa.js.
 */
import { $, G, carro, cobre, faseDe, jogo, liberada, mundo, noMenu, num, salvar, tempo } from './estado.js';
import { CARROS } from '../jogo/catalogo.js';
import { CLIMA, NOVIDADE, TEXTO_MISSAO } from './textos.js';
import { FASES, MODOS, regua } from '../jogo/fases.js';
import { Partida } from '../jogo/partida.js';
import { REGIOES } from '../cena/regioes.js';
import { abrirGaragem } from './garagem.js';
import { deFundo, chaveRec, musicaDa, usaSua, valendo, virarSorteio } from './musicas.js';
import { PRONTAS } from '../musica/prontas.js';
import { comecar, recomecar } from './partida.js';
import { corridaDaPista, modoDaFuga } from './corrida.js';
import { desenharCasa, jogarFuga } from './casa.js';
import { faseDaFuga, configDe } from '../jogo/fuga-perfeita.js';
import { desenharMudo, ligarSom } from './audio.js';
import { esquentarVideo } from './youtube.js';
import { gerarPista } from '../jogo/pista.js';
import { piloto } from '../jogo/piloto.js';

export const estrelas = n =>
  [1, 2, 4]
    .map(
      b =>
        `<svg viewBox="0 0 20 20" class="${n & b ? 'tem' : ''}"><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z"/></svg>`
    )
    .join('');
/** Cores da região na interface. @param {Fase} [fase] */
export function pintar(fase = jogo.fase) {
  const c = REGIOES[fase.regiao],
    s = document.documentElement.style;
  s.setProperty('--papel', c.papel);
  s.setProperty('--acento', c.acento);
  s.setProperty('--painel', c.painel);
  s.setProperty('--painel2', c.painel2);
  s.setProperty('--fa', c.febre[0]);
  s.setProperty('--fb', c.febre[1]);
}
// ---------- menu ----------
/** Ordem das regiões onde tudo está aberto. */ const VITRINE = ['centro', 'litoral', 'serra', 'deserto', 'neve', 'futuro'];
/** O que cada quantidade de setas quer dizer, com o botão apertado. */
const SETAS = {
  0.5: 'Só as batidas mais fortes viram seta. Mais fácil.',
  1: 'A música decide: poucas setas nas partes calmas, mais no refrão.',
  2: 'Quase toda batida vira seta. Mais difícil.'
};
export function desenharMenu() {
  const fuga = G.rota === 'perfeita',
    solta = fuga || G.livre;
  // a campanha segue a ordem em que as pistas se abrem; fora dela, a Capital vem primeiro
  $('mapa').innerHTML = (solta ? VITRINE : Object.keys(REGIOES))
    .map(
      r =>
        `<div class="regiao" role="group" aria-label="${REGIOES[r].nome}"><h2>${REGIOES[r].nome}</h2><div>${FASES.filter(
          f => f.regiao === r
        )
          .map(
            (f, i) =>
              `<button data-f="${f.id}" aria-pressed="${f.id === G.fase}" ${liberada(f) ? '' : 'disabled'}><b>${solta ? i + 1 : f.nivel}</b><span class="nome">${f.nome}</span><span class="est">${fuga ? '' : liberada(f) ? estrelas(G.estrelas[f.id] || 0) : '<i>Fechada</i>'}</span></button>`
          )
          .join('')}</div></div>`
    )
    .join('');
  {
    const c = carro();
    $('frotaM').innerHTML = CARROS.map(
      x => `<button data-c="${x.id}" aria-pressed="${x.id === c.id}" title="${x.dom}">${x.nome}</button>`
    ).join('');
  }
  $('prontas').innerHTML = [['sorteio', 'Aleatória'], ['fase', 'Tema da fase'], ...PRONTAS.map(p => ['p:' + p.id, p.nome])]
    .map(
      ([id, n]) =>
        `<button data-m="${id}" aria-pressed="${G.musica === id}" class="${id !== G.musica && id === valendo() ? 'tocando' : ''}">${n}</button>`
    )
    .join('');
  $('estante').replaceChildren(
    ...jogo.estante.map(r => {
      const b = document.createElement('button');
      b.dataset.m = r.id;
      b.title = r.titulo;
      b.textContent = (r.video ? '▶ ' : '♪ ') + (r.titulo.length > 22 ? r.titulo.slice(0, 21) + '…' : r.titulo);
      b.setAttribute('aria-pressed', String(r.id === G.musica));
      return b;
    })
  );
  $('fuga').setAttribute('aria-pressed', String(fuga));
  $('livre').setAttribute('aria-pressed', String(!fuga && G.livre));
  $('campanha').setAttribute('aria-pressed', String(!fuga && !G.livre));
  $('subir').textContent = jogo.estante.some(r => !r.video) ? 'Subir outro arquivo' : 'Subir arquivo';
  $('conferir').hidden = !usaSua();
  $('conferir').textContent = jogo.guardada?.video ? 'Acertar o ritmo' : 'Ajustar batida';
  $('apagarSua').hidden = !usaSua();
  for (const b of $('setas').children) b.setAttribute('aria-pressed', String(+b.dataset.n === G.setas));
  const f = jogo.fase,
    m = musicaDa(f),
    rec = G.quadro[chaveRec(f)]?.[0],
    e = G.estrelas[f.id] || 0;
  $('fNome').textContent = f.nome;
  const novo = f.nivel > 1 && f.perigos.length > FASES[f.nivel - 2].perigos.length ? NOVIDADE[f.perigos[f.perigos.length - 1]] : '',
    cl = CLIMA[f.clima] || (f.falha ? 'a linha-guia falha' : '');
  if (fuga) desenharFicha(m);
  else
    $('fInfo').textContent = [
      `${m.bpm} bpm, ${tempo(m.duracao)}`,
      novo && `Novo: ${novo}`,
      cl && cl[0].toUpperCase() + cl.slice(1),
      rec && `Recorde ${num(rec.pontos)}`
    ]
      .filter(Boolean)
      .join(' · ');
  if (!fuga)
    $('metas').innerHTML =
      [
        G.modo === 'passeio' ? 'Chegue ao fim da estrada' : 'Escape da polícia',
        `Precisão de ${f.precisao}%`,
        TEXTO_MISSAO[f.missao.tipo](f.missao.meta)
      ]
        .map(
          (s, i) =>
            `<li>${estrelas(0)
              .split('</svg>')[0]
              .replace('class=""', `class="${(e >> i) & 1 ? 'tem' : ''}"`)}</svg>${s}</li>`
        )
        .join('') + (G.modo === 'passeio' ? '<li class="obs">No Passeio só a primeira estrela conta.</li>' : '');
  const modo = fuga ? modoDaFuga() : G.modo;
  $('modos').innerHTML = Object.entries(MODOS)
    .map(([k, n]) => `<button data-d="${k}" aria-pressed="${k === modo}">${n}</button>`)
    .join('');
  $('fugir').textContent = modo === 'passeio' ? 'Começar' : 'Fugir';
  $('setasT').textContent = SETAS[G.setas];
  $('saldo').textContent = num(G.fichas);
  $('total').textContent =
    `${FASES.reduce((a, x) => a + [1, 2, 4].filter(b => (G.estrelas[x.id] || 0) & b).length, 0)}/${FASES.length * 3}`;
  desenharCasa();
  if (jogo.estado === 'menu') recuar();
}
/** Põe o carro no meio do que a interface deixa livre. */
export function recuar() {
  const lado = telaDoMenu() === 'base' && $('base').offsetLeft > 0;
  mundo.recuo = jogo.estado === 'garagem' ? cobre('baseG') : lado ? 0 : cobre(telaDoMenu());
  mundo.recuoLado = jogo.estado !== 'garagem' && lado ? innerWidth - $('base').offsetLeft : 0;
}
/** Ficha da Fuga Perfeita na tela de escolha. @param {Musica} m */
function desenharFicha(m) {
  $('fInfo').textContent = `${m.bpm} bpm · cerca de 1:15 · ${REGIOES[jogo.fase.regiao].nome}`;
  $('metas').innerHTML = '<li class="obs">Todos os carros correm iguais aqui, para dar para comparar.</li>';
}
/** Parte da tela inicial que está aberta: 'casa' ou 'base' (a de escolha). */
export const telaDoMenu = () => ($('casa').hidden ? 'base' : 'casa');
/** @param {'casa'|'base'} qual */
export function mostrarTela(qual) {
  $('casa').hidden = qual !== 'casa';
  $('base').hidden = qual !== 'base';
  $('menu').classList.toggle('config', qual === 'base');
  $('menu').scrollTop = $('opcoes').scrollTop = 0;
  desenharMenu();
}
/** Põe a música da vitrine para tocar perto do refrão e leva o motorista automático até o mesmo ponto. */
export function sintonizar() {
  const vivo = jogo.som?.ctx.state === 'running';
  desenharMudo();
  const alheia = jogo.musica.video ? deFundo() : null; // o vídeo não toca no menu: entra a música de abertura, só como fundo
  if (!noMenu() || !G.radio || !vivo || (jogo.musica.video && !alheia)) {
    if (jogo.ouvindo && noMenu()) {
      jogo.som.parar(0.3);
      jogo.ouvindo = null;
    }
    return;
  }
  const m = alheia || jogo.musica,
    fonte = m.audio || m.id;
  jogo.aoFundo = !!alheia;
  if (jogo.ouvindo !== fonte) {
    jogo.som.parar(0.45);
    const q = m.quedas[0];
    jogo.som.tocar(m, 0.3, Math.max(0, Math.min(m.duracao - 45, q ? q - 7 : m.duracao * 0.3)), 0.62);
    jogo.ouvindo = fonte;
  }
  if (alheia) return;
  const t = jogo.som.tempo();
  for (let x = Math.max(-1, jogo.tLivre); x < t; x += 1 / 40) {
    jogo.bot(x);
    jogo.P.atualizar(x);
  }
  jogo.tLivre = Math.max(jogo.tLivre, t);
}
/** Na Fuga Perfeita a pista escolhida empresta só a paisagem. @returns {Fase} */
const faseDaVitrine = () => (G.rota === 'perfeita' ? faseDaFuga(configDe({ cenario: G.fase })) : jogo.fase);
/** Prepara a cena com um motorista automático ao fundo. @param {Fase} [fase] outra pista, só para mostrar */
export function vitrine(fase = faseDaVitrine()) {
  jogo.musica = musicaDa(jogo.fase);
  jogo.pista = gerarPista(jogo.musica, fase, 'fuga');
  jogo.P = new Partida(jogo.musica, jogo.pista, regua(1, 'passeio'), fase, carro(), () => {});
  jogo.bot = piloto(jogo.P);
  jogo.montada = null;
  pintar(fase);
  mundo.carregar(jogo.musica, jogo.pista, fase, carro());
  mundo.verEspelho = false;
  recuar();
  jogo.tLivre = -1;
  jogo.ritmoLivre = 1;
  sintonizar();
}
/** Troca a vitrine depois de a tela responder ao toque; desiste se a pessoa já saiu para a corrida, que seria trocada por baixo. */
const vitrineJa = () => setTimeout(() => noMenu() && vitrine(), 20);
/** @param {boolean} [voltando] vem de uma corrida: o sorteio vira para a próxima música */
export function irMenu(voltando = false) {
  clearTimeout(jogo.tarefaFim);
  jogo.som?.parar(0.4);
  jogo.ouvindo = null;
  jogo.som?.ctx.resume();
  jogo.estado = 'menu';
  for (const i of ['hud', 'campo', 'pausa', 'fim', 'garagem']) $(i).hidden = true;
  $('menu').hidden = false;
  $('aviso').textContent = '';
  desenharMenu();
  vitrine();
  esquentarVideo();
  if (voltando === true) virarSorteio();
}
export function escolher(id) {
  ligarSom().efeito('clique', faseDe(id).nivel);
  if (id === G.fase) return;
  G.fase = id;
  jogo.fase = faseDe(id);
  salvar();
  desenharMenu();
  $('mapa').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  vitrineJa();
}
/** Troca o tipo de corrida; ao voltar para a campanha, cai na última pista aberta. @param {'perfeita'|'livre'|'campanha'} rota */
export function definirRota(rota) {
  ligarSom().efeito('clique', rota === 'livre' ? 4 : 2);
  const antes = G.rota,
    fase = jogo.fase;
  G.rota = rota === 'perfeita' ? 'perfeita' : 'pista';
  if (rota !== 'perfeita') {
    G.livre = rota === 'livre';
    if (!liberada(jogo.fase)) {
      jogo.fase = [...FASES].reverse().find(liberada) || FASES[0];
      G.fase = jogo.fase.id;
    }
  }
  salvar();
  mostrarTela('base');
  if (antes !== G.rota || fase !== jogo.fase) vitrineJa();
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('mapa').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) escolher(b.dataset.f);
  });
  $('modos').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    ligarSom().efeito('clique', 2);
    G[G.rota === 'perfeita' ? 'modoFuga' : 'modo'] = b.dataset.d;
    salvar();
    desenharMenu();
  });
  $('pintarM').onclick = () => $('abrirG').click();
  $('frotaM').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || jogo.estado !== 'menu') return;
    ligarSom().efeito('clique', 3);
    G.carro = b.dataset.c;
    salvar();
    mundo.trocarCarro(carro());
    desenharMenu();
  });
  for (const rota of ['perfeita', 'livre', 'campanha'])
    $(rota === 'perfeita' ? 'fuga' : rota).onclick = () => definirRota(/** @type {any} */ (rota));
  $('fechaBase').onclick = () => mostrarTela('casa');
  $('fugir').onclick = () => (G.rota === 'perfeita' ? jogarFuga() : comecar(corridaDaPista()));
  $('recomecar').onclick = $('deNovo').onclick = recomecar;
  $('abrirG').onclick = abrirGaragem;
  $('proxima').onclick = async () => {
    jogo.fase = FASES[jogo.fase.nivel];
    G.fase = jogo.fase.id;
    salvar();
    await virarSorteio();
    comecar(corridaDaPista());
  };
}
