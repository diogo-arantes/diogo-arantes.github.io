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
import { chaveRec, musicaDa, nomeDaMusica, usaSua, valendo, virarSorteio } from './musicas.js';
import { PRONTAS } from '../musica/prontas.js';
import { encerrar } from '../compartilhar/replay.js';
import { comecar, recomecar } from './partida.js';
import { corridaDaPista, modoDaFuga } from './corrida.js';
import { desenharCasa, jogarFuga } from './casa.js';
import { faseDaFuga, configDe } from '../jogo/fuga-perfeita.js';
import { desenharMudo, ligarSom } from './audio.js';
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
export function desenharMenu() {
  $('mapa').innerHTML = Object.keys(REGIOES)
    .map(
      r =>
        `<div class="regiao" role="group" aria-label="${REGIOES[r].nome}"><h2>${REGIOES[r].nome}</h2><div>${FASES.filter(
          f => f.regiao === r
        )
          .map(
            f =>
              `<button data-f="${f.id}" aria-pressed="${f.id === G.fase}" ${liberada(f) ? '' : 'disabled'}><b>${f.nivel}</b><span class="nome">${f.nome}</span><span class="est">${liberada(f) ? estrelas(G.estrelas[f.id] || 0) : '<i>Fechada</i>'}</span></button>`
          )
          .join('')}</div></div>`
    )
    .join('');
  {
    const c = carro();
    $('carroN').textContent = `${c.nome}, ${c.estilo.toLowerCase()}`;
    $('frotaM').innerHTML = CARROS.map(
      x => `<button data-c="${x.id}" aria-pressed="${x.id === c.id}" title="${x.dom}">${x.nome}</button>`
    ).join('');
  }
  $('musicaT').textContent = `Música: ${nomeDaMusica()}`;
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
  const fuga = jogo.rota === 'perfeita';
  $('fuga').setAttribute('aria-pressed', String(fuga));
  $('livre').setAttribute('aria-pressed', String(!fuga && G.livre));
  $('campanha').setAttribute('aria-pressed', String(!fuga && !G.livre));
  $('mapa').hidden = fuga;
  $('variacoes').hidden = !fuga;
  $('subir').textContent = jogo.estante.some(r => !r.video) ? 'Subir outro arquivo' : 'Subir arquivo';
  $('conferir').hidden = !usaSua();
  $('conferir').textContent = jogo.guardada?.video ? 'Marcar batida' : 'Ajustar batida';
  for (const b of $('setas').children) b.setAttribute('aria-pressed', String(+b.dataset.n === jogo.setas));
  const f = jogo.fase,
    m = musicaDa(f),
    rec = G.quadro[chaveRec(f)]?.[0],
    e = G.estrelas[f.id] || 0;
  $('fNome').textContent = fuga ? 'Fuga Perfeita' : f.nome;
  const novo = f.nivel > 1 && f.perigos.length > FASES[f.nivel - 2].perigos.length ? NOVIDADE[f.perigos[f.perigos.length - 1]] : '',
    cl = CLIMA[f.clima] || (f.falha ? 'a linha-guia falha' : '');
  if (fuga) desenharFicha(m);
  else
    $('fInfo').textContent = [
      `${m.bpm} bpm, ${tempo(m.duracao)}`,
      novo && `Novo: ${novo}`,
      cl && cl[0].toUpperCase() + cl.slice(1),
      rec && `Recorde ${num(rec.pontos)}${rec.nota ? ', nota ' + rec.nota : ''}`
    ]
      .filter(Boolean)
      .join(' · ');
  if (!fuga)
    $('metas').innerHTML =
      ['Escape da polícia', `Precisão de ${f.precisao}%`, TEXTO_MISSAO[f.missao.tipo](f.missao.meta)]
        .map(
          (s, i) =>
            `<li>${estrelas(0)
              .split('</svg>')[0]
              .replace('class=""', `class="${(e >> i) & 1 ? 'tem' : ''}"`)}</svg>${s}</li>`
        )
        .join('') + (G.modo === 'passeio' ? '<li class="obs">No Passeio só a primeira estrela conta.</li>' : '');
  $('modos').innerHTML = Object.entries(MODOS)
    .map(([k, n]) => `<button data-d="${k}" aria-pressed="${k === (fuga ? modoDaFuga() : G.modo)}">${n}</button>`)
    .join('');
  $('fugir').textContent = 'Fugir';
  $('saldo').textContent = num(G.fichas);
  $('total').textContent = `${FASES.reduce((a, x) => a + [1, 2, 4].filter(b => (G.estrelas[x.id] || 0) & b).length, 0)}/36`;
  desenharCasa();
  if (jogo.estado === 'menu') mundo.recuo = cobre(telaDoMenu());
}
/** Ficha da Fuga Perfeita na tela de escolha. @param {Musica} m */
function desenharFicha(m) {
  $('fInfo').textContent = `${m.bpm} bpm · cerca de 1:15 · ${jogo.semente ? `pista nº ${jogo.semente}` : 'pista oficial da música'}`;
  $('metas').innerHTML =
    '<li class="obs">Todos os carros correm iguais aqui, para dar para comparar. A mesma pista volta sempre do mesmo jeito.</li>';
  $('oficial').setAttribute('aria-pressed', String(!jogo.semente));
}
/** Parte da tela inicial que está aberta: 'casa' ou 'base' (a de escolha). */
export const telaDoMenu = () => ($('casa').hidden ? 'base' : 'casa');
/** @param {'casa'|'base'} qual */
export function mostrarTela(qual) {
  $('casa').hidden = qual !== 'casa';
  $('base').hidden = qual !== 'base';
  $('capa').classList.toggle('curta', qual === 'base');
  $('menu').scrollTop = 0;
  desenharMenu();
}
/** Põe a música da vitrine para tocar perto do refrão e leva o motorista automático até o mesmo ponto. */
export function sintonizar() {
  const vivo = jogo.som?.ctx.state === 'running';
  desenharMudo();
  if (!noMenu() || !G.radio || !vivo || jogo.musica.video) {
    if (jogo.ouvindo && noMenu()) {
      jogo.som.parar(0.3);
      jogo.ouvindo = null;
    }
    return;
  }
  const fonte = jogo.musica.audio || jogo.musica.id;
  if (jogo.ouvindo !== fonte) {
    jogo.som.parar(0.45);
    const q = jogo.musica.quedas[0];
    jogo.som.tocar(jogo.musica, 0.3, Math.max(0, Math.min(jogo.musica.duracao - 45, q ? q - 7 : jogo.musica.duracao * 0.3)), 0.62);
    jogo.ouvindo = fonte;
  }
  const t = jogo.som.tempo();
  for (let x = Math.max(-1, jogo.tLivre); x < t; x += 1 / 40) {
    jogo.bot(x);
    jogo.P.atualizar(x);
  }
  jogo.tLivre = Math.max(jogo.tLivre, t);
}
/** Na Fuga Perfeita o cenário acompanha a música; nas outras, é a pista escolhida. @returns {Fase} */
const faseDaVitrine = () =>
  jogo.rota === 'perfeita' ? faseDaFuga(configDe({ musica: valendo().replace(/^p:/, '').replace('fase', 'tema') })) : jogo.fase;
/** Prepara a cena com um motorista automático ao fundo. */
export function vitrine() {
  const fase = faseDaVitrine();
  jogo.musica = musicaDa(jogo.fase);
  jogo.pista = gerarPista(jogo.musica, fase, 'fuga');
  jogo.P = new Partida(jogo.musica, jogo.pista, regua(1, 'passeio'), fase, carro(), () => {});
  jogo.bot = piloto(jogo.P);
  jogo.montada = null;
  pintar(fase);
  mundo.carregar(jogo.musica, jogo.pista, fase, carro());
  mundo.verEspelho = false;
  mundo.recuo = cobre(jogo.estado === 'garagem' ? 'baseG' : telaDoMenu());
  jogo.tLivre = -1;
  jogo.ritmoLivre = 1;
  sintonizar();
}
/** @param {boolean} [voltando] vem de uma corrida: o sorteio vira para a próxima música */
export function irMenu(voltando = false) {
  encerrar(false);
  clearTimeout(jogo.tarefaFim);
  document.body.classList.remove('comvideo', 'temvideo');
  $('video').className = '';
  jogo.som?.parar(0.4);
  jogo.ouvindo = null;
  jogo.som?.ctx.resume();
  jogo.estado = 'menu';
  for (const i of ['hud', 'campo', 'pausa', 'fim', 'garagem']) $(i).hidden = true;
  $('menu').hidden = false;
  $('aviso').textContent = '';
  desenharMenu();
  vitrine();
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
  setTimeout(vitrine, 20);
}
/** Troca o tipo de corrida; ao voltar para a campanha, cai na última pista aberta. @param {'perfeita'|'livre'|'campanha'} rota */
export function definirRota(rota) {
  ligarSom().efeito('clique', rota === 'livre' ? 4 : 2);
  const antes = jogo.rota,
    fase = jogo.fase;
  jogo.rota = rota === 'perfeita' ? 'perfeita' : 'pista';
  if (rota !== 'perfeita') {
    G.livre = rota === 'livre';
    if (!liberada(jogo.fase)) {
      jogo.fase = [...FASES].reverse().find(liberada) || FASES[0];
      G.fase = jogo.fase.id;
    }
    salvar();
  }
  mostrarTela('base');
  if (antes !== jogo.rota || fase !== jogo.fase) setTimeout(vitrine, 20);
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
    G[jogo.rota === 'perfeita' ? 'modoFuga' : 'modo'] = b.dataset.d;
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
  const variar = n => () => {
    ligarSom().efeito('clique', 3);
    jogo.semente = n();
    desenharMenu();
  };
  $('oficial').onclick = variar(() => 0);
  $('sortearPista').onclick = variar(() => 1 + Math.floor(Math.random() * 999998));
  $('fugir').onclick = () => (jogo.rota === 'perfeita' ? jogarFuga() : comecar(corridaDaPista()));
  $('recomecar').onclick = $('deNovo').onclick = recomecar;
  $('abrirG').onclick = abrirGaragem;
  $('proxima').onclick = async () => {
    encerrar(false);
    jogo.fase = FASES[jogo.fase.nivel];
    G.fase = jogo.fase.id;
    salvar();
    await virarSorteio();
    comecar(corridaDaPista());
  };
}
