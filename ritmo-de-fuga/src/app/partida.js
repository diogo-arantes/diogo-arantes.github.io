/*
 * PARTIDA (app) — começa, pausa e retoma a corrida, e traduz avisos das regras em som, partículas e texto.
 * Garante: reage só ao que `Partida` avisa; não calcula pontos.
 * Nunca: decide acerto ou colisão.
 */
import { $, G, jogo, mundo, num } from './estado.js';
import { CORES_ACAO, REGIOES } from '../cena/regioes.js';
import { ITENS } from '../jogo/catalogo.js';
import { Partida } from '../jogo/partida.js';
import { abertos } from '../jogo/objetivos.js';
import { TEXTO_MISSAO } from './textos.js';
import { ajusteDe, ligarSom, vibrar } from './audio.js';
import { atualizarCarro, recordeDa } from './corrida.js';
import { anel, borda, clarao, tarjas } from './efeitos.js';
import { aprender, tipoDe } from './tutorial.js';
import { dizer, grande, lateral, radio } from './painel.js';
import { sortearChuva } from '../cena/tempo.js';
import { xFaixa } from '../jogo/pista.js';
import { irMenu, pintar } from './menu.js';
import { terminar } from './fim.js';
import { zerarMarcos } from '../compartilhar/marcos.js';
import { tocarBuzina } from './personalizar.js';
import { afinar, precisaAfinar } from './youtube.js';
import { calarAmostra } from './amostra.js';
import { corridaDaPista, corridaPerfeita } from './corrida.js';

let toques = [];
/** @param {Corrida} c @param {boolean} [rapido] é a mesma corrida de novo: reaproveita a cena e encurta a contagem */
export function comecar(c, rapido = false) {
  if (c.musica.video && precisaAfinar()) {
    // primeira vez desta música: uns toques dizem onde cai a batida, e a pista é refeita com ela
    afinar(async () => comecar(c.config ? await corridaPerfeita(c.config, c.desafio) : corridaDaPista()));
    return;
  }
  zerarMarcos();
  jogo.estado = 'jogando';
  calarAmostra();
  const mesma = rapido && !atualizarCarro(c) && jogo.montada === c;
  jogo.corrida = jogo.montada = c;
  c.recorde = recordeDa(c);
  c.metas = abertos(G.metas, c.recorde > 0).map(o => ({ ...o, feita: false }));
  clearTimeout(jogo.tarefaFim);
  ligarSom();
  jogo.som.pararLaco(0.35);
  jogo.musica = c.musica;
  jogo.pista = c.pista;
  jogo.P = new Partida(c.musica, c.pista, c.regua, c.fase, c.carro, reagir);
  jogo.bot = null;
  jogo.som.ajuste = ajusteDe() / 1000;
  pintar(c.fase);
  mundo.calmo = G.calmo;
  if (mesma) mundo.reiniciar();
  else mundo.carregar(c.musica, c.pista, c.fase, c.carro);
  mundo.chuva = c.chuva = sortearChuva(c.fase, c.musica.duracao);
  mundo.verEspelho = c.regua.policia;
  jogo.tenso = -1;
  jogo.ultimoMult = 1;
  comboAntes = 0;
  for (const i of ['menu', 'pausa', 'fim', 'garagem']) $(i).hidden = true;
  $('hud').hidden = false;
  $('campo').hidden = false;
  /** @type {any} */ (document.activeElement)?.blur();
  const ss = jogo.musica.secoes;
  $('rota').innerHTML =
    ss.map((s, i) => `<i style="flex:${((ss[i + 1]?.t ?? jogo.musica.duracao) - s.t).toFixed(1)}"></i>`).join('') +
    jogo.pista.fitas.map(f => `<b style="left:${((f.t / jogo.musica.duracao) * 100).toFixed(1)}%"></b>`).join('');
  $('juizo').style.opacity = 0;
  $('chefe').hidden = $('espera').hidden = true;
  $('dica').hidden = $('radio').hidden = true;
  jogo.vistos = {};
  jogo.secao = -1;
  toques = [];
  jogo.estado = 'jogando';
  jogo.contagem = 0;
  $('hud').classList.toggle('carta', true);
  $('hud').classList.toggle('completo', G.hudCompleto);
  $('hud').classList.toggle('passeio', !c.regua.policia);
  $('pausaT').textContent = c.regua.policia ? 'Fuga pausada' : 'Passeio pausado';
  $('cartaT').textContent = c.titulo;
  $('cartaM').textContent = c.desafio
    ? `Bata os ${num(c.desafio.pontos)} de ${c.desafio.nome || 'quem desafiou'}`
    : c.tipo === 'pista'
      ? TEXTO_MISSAO[c.fase.missao.tipo](c.fase.missao.meta)
      : c.regua.policia
        ? c.metas[0]?.texto || 'Escape da polícia'
        : 'Só você, a música e a estrada';
  jogo.metricas.contar('comecou');
  {
    const b = 60 / jogo.musica.bpm;
    jogo.som.tocar(jogo.musica, mesma || jogo.musica.video ? Math.max(1, b * 2 + 0.1) : Math.max(2.2, b * 4 + 0.15));
  }
  $('hud').classList.remove('febril', 'dobro', 'voando', 'sumido', 'comchefe', 'cena');
  tarjas(false);
  $('recordeVivo').hidden = true;
  mostrarZonas();
}
/** No toque, as áreas de pular e de abaixar aparecem na largada: são as duas que ninguém adivinha. */
function mostrarZonas() {
  if (matchMedia('(pointer: coarse)').matches)
    for (const e of document.querySelectorAll('#zonas .alto, #zonas .baixo'))
      e.animate({ opacity: [0, 0.7, 0.7, 0], offset: [0, 0.12, 0.8, 1] }, 4600);
}
/** Outra vez a mesma corrida, na hora. */
export function recomecar() {
  if (jogo.estado === 'pausa') jogo.som.continuar();
  jogo.metricas.contar('revanche');
  comecar(jogo.corrida, true);
}
export function pausar() {
  if (jogo.estado !== 'jogando' || jogo.P.acabou) return;
  jogo.estado = 'pausa';
  jogo.som.pausar();
  $('pausa').hidden = false;
  $('contagem').hidden = true;
  $('voltar').focus();
}
/** Volta à pausa no meio da contagem de retomada. */
export function repausar() {
  if (jogo.estado !== 'volta') return;
  jogo.estado = 'pausa';
  $('pausa').hidden = false;
  $('contagem').hidden = true;
}
export function retomar() {
  $('pausa').hidden = true;
  /** @type {any} */ (document.activeElement)?.blur();
  jogo.estado = 'volta';
  let n = 3;
  const c = $('contagem');
  c.hidden = false;
  const passo = () => {
    if (jogo.estado !== 'volta') return;
    if (!n) {
      c.hidden = true;
      jogo.estado = 'jogando';
      jogo.som.continuar();
      return;
    }
    c.textContent = n--;
    setTimeout(passo, 550);
  };
  passo();
}
let comboAntes = 0;
export function reagir(a) {
  const ac = REGIOES[jogo.corrida.fase.regiao].acento,
    x = xFaixa(jogo.P.faixa),
    RUIM = '#ff6a5e';
  switch (a.tipo) {
    case 'juizo': {
      const j = a.juizo;
      if (j === 'erro') {
        jogo.som.efeito('erro');
        anel('erro', RUIM);
        borda('erro');
        if (comboAntes > 5) jogo.som.tombo(comboAntes);
        vibrar([35, 30, 45], 0.7);
      }
      comboAntes = jogo.P.combo;
      if (j === 'perfeito' || j === 'bom') {
        jogo.som.abrir(j === 'perfeito');
        jogo.som.acerto(jogo.P.combo, j === 'perfeito', jogo.P.emFebre);
        vibrar(j === 'perfeito' ? 14 : 7, 0.22);
        aprender(tipoDe(a.evento));
        anel(j, CORES_ACAO[a.evento.acao] || ac);
        mundo.faiscas(
          j === 'perfeito' ? 22 : 9,
          [xFaixa(a.evento.de), 1.35, -2],
          CORES_ACAO[a.evento.acao] || ac,
          j === 'perfeito' ? 12 : 7
        );
      }
      const ms = Math.round(a.desvio * 1000);
      dizer(
        { perfeito: 'Perfeito', bom: 'Bom', cedo: 'Fora do tempo', erro: 'Errou' }[j],
        j === 'bom' ? (ms < 0 ? 'um pouco cedo' : 'um pouco tarde') : '',
        j === 'perfeito' ? 'var(--acento)' : j === 'erro' ? RUIM : 'var(--papel)'
      );
      break;
    }
    case 'toque':
      sincronizar(a.desvio);
      break;
    case 'batida':
      jogo.som.efeito('batida');
      if (comboAntes > 5) jogo.som.tombo(comboAntes);
      comboAntes = 0;
      vibrar([90, 40, 60], 1);
      jogo.som.abafar();
      mundo.tremor = 1;
      mundo.faiscas(40, [x, 0.9, -2.4], '#ffc27a', 15);
      mundo.fumaca(8, [x, 0.6, -2], 0.5, 1.8);
      borda('batida');
      dizer(a.obstaculo.tipo === 'contramao' ? 'Batida de frente' : 'Batida', '', RUIM);
      break;
    case 'casca':
      jogo.som.efeito('batida');
      vibrar(70, 0.8);
      mundo.tremor = 0.7;
      mundo.faiscas(30, [x, 0.9, -2.4], '#ffc27a', 13);
      dizer('Blindagem segurou', jogo.P.casca ? 'ainda aguenta mais uma' : 'a próxima conta', 'var(--papel)');
      break;
    case 'oleo':
      jogo.som.efeito('oleo');
      borda('batida');
      jogo.som.abafar();
      mundo.tremor = 0.4;
      dizer('Óleo', '', RUIM);
      break;
    case 'furo':
      jogo.som.efeito('furo');
      borda('batida');
      vibrar([25, 25, 25, 25, 60], 0.8);
      jogo.som.abafar();
      mundo.tremor = 0.6;
      dizer('Pneu furado', 'nitro vazou', RUIM);
      break;
    case 'atropelo':
      jogo.som.efeito('atropelo');
      vibrar(40, 0.8);
      mundo.tremor = 0.5;
      mundo.faiscas(28, [x, 1, -2.4], ac, 18);
      break;
    case 'raspao':
      jogo.som.efeito('raspao');
      lateral(`Raspão +${40 * jogo.P.carro.raspao * jogo.P.multiplicador * jogo.P.fator}`);
      break;
    case 'sequencia':
      jogo.som.efeito('marco', Math.min(5, a.n - 2));
      vibrar([10, 18, 10, 18, 24], 0.5);
      mundo.faiscas(10 + a.n * 5, [x, 1.2, -2], '#ffffff', 13);
      lateral(`Sequência de ${a.n} +${60 * a.n * jogo.P.multiplicador * jogo.P.fator}`);
      break;
    case 'moeda':
      jogo.som.efeito('moeda', a.i);
      mundo.faiscas(2, [x, 0.7, -1.6], '#ffc23a', 4);
      break;
    case 'fita':
      jogo.som.efeito('fita');
      mundo.faiscas(26, [x, 1.2, -1.6], '#ffb04a', 10);
      dizer(`Fita ${a.n} de ${jogo.pista.fitas.length}`, '', '#ffce7a');
      break;
    case 'turbo':
      jogo.som.efeito('turbo');
      vibrar(35, 0.5);
      clarao(0.18);
      mundo.faiscas(24, [x, 0.3, 0], ac, 12);
      dizer('Turbo', '', 'var(--acento)');
      break;
    case 'febre':
      jogo.som.febre(true);
      jogo.som.efeito('febre');
      vibrar([20, 30, 20, 30, 60], 0.8);
      clarao(0.4);
      mundo.confete(70);
      mundo.soco = 0.6;
      $('hud').classList.add('febril');
      grande('Febre!', 'pontos em dobro');
      break;
    case 'febreFim':
      jogo.som.febre(false);
      jogo.som.efeito('febreFim');
      $('hud').classList.remove('febril');
      break;
    case 'queda':
      mundo.explodir(false);
      clarao(0.55);
      vibrar([120], 1);
      $('hud').classList.add('dobro');
      setTimeout(() => $('hud').classList.remove('dobro'), 4000);
      break;
    case 'voo':
      jogo.voou = jogo.P.t;
      mundo.momento('salto', jogo.P.t, 1);
      break;
    case 'marco':
      jogo.som.efeito('marco', Math.floor(a.n / 25));
      vibrar([12, 24, 18], 0.4);
      if (!jogo.P.emFebre) grande(String(a.n), `de combo, +${num(a.bonus)}`);
      else lateral(`Combo ${a.n} +${num(a.bonus)}`);
      break;
    case 'radar':
      jogo.som.efeito('radar');
      clarao(0.55);
      if (a.bonus) lateral(`Sorria pro radar! +${a.bonus}`);
      break;
    case 'derrapou':
      if (a.completa) {
        jogo.som.efeito('perfeito');
        dizer('Derrapagem', '', 'var(--acento)');
      }
      break;
    case 'pulo':
      jogo.som.efeito('pulo');
      mundo.fumaca(5, [x, 0.2, 1], 0.7, 1.2);
      break;
    case 'baixo':
      jogo.som.efeito('baixo');
      break;
    case 'nitroPronto':
      jogo.som.efeito('pronto');
      break;
    case 'nitro':
      jogo.som.efeito('nitro');
      aprender('nitro', 3);
      clarao(0.3);
      dizer('Nitro', 'pontos em dobro', 'var(--acento)');
      break;
    case 'decolou':
      mundo.momento('voo', jogo.P.t, 1.1);
      jogo.som.efeito('decolar');
      aprender('voo');
      vibrar([30, 20, 40, 20, 90], 0.9);
      clarao(0.35);
      mundo.soco = 0.7;
      mundo.fumaca(14, [x, 0.3, 1.4], 1, 2.2);
      mundo.faiscas(40, [x, 0.5, 1], ac, 16);
      grande('Voando!', 'por cima de tudo');
      break;
    case 'pousou':
      jogo.som.efeito('pousar');
      aprender('ceu');
      vibrar([60, 20, 30], 0.8);
      mundo.tremor = 0.55;
      mundo.fumaca(12, [x, 0.2, 1], 0.9, 2);
      mundo.faiscas(26, [x, 0.15, 1.2], '#ffc27a', 12);
      if (jogo.P.ceu.length && jogo.P.ceu.every(e => e.pega)) {
        jogo.som.efeito('fita');
        grande('Céu limpo!', 'todas as estrelas');
      }
      break;
    case 'estrela':
      jogo.som.efeito('estrela', a.n);
      vibrar(6, 0.2);
      mundo.faiscas(5, [x, 4.6, -1.4], '#ffd84a', 6);
      break;
    case 'item': {
      const i = ITENS[a.item];
      jogo.som.efeito('item');
      if (a.item === 'fantasma') jogo.som.efeito('fantasma');
      vibrar([14, 20, 30], 0.5);
      clarao(0.16);
      mundo.faiscas(34, [x, 1.2, -1.6], i.cor, 13);
      dizer(i.nome, i.texto, i.cor);
      break;
    }
    case 'atravessou':
      jogo.som.efeito('raspao');
      mundo.faiscas(20, [x, 1, -2], '#b48cff', 10);
      lateral('Atravessou!');
      break;
    case 'chefeChegou':
      mundo.chefeChega(a.chefe.tipo);
      jogo.som.efeito('chefe');
      vibrar([60, 40, 60, 40, 120], 0.9);
      grande(a.chefe.tipo === 'gaviao' ? 'Gavião!' : 'Arraia!', 'acerte no tempo para derrubar');
      break;
    case 'dano':
      mundo.disparar(a.n > 1 ? '#ffffff' : ac);
      jogo.som.efeito('dano');
      break;
    case 'chefeCaiu':
      mundo.momento('chefe', jogo.P.t, 1.2);
      mundo.chefeCai();
      jogo.som.efeito('explosao');
      vibrar([90, 30, 90, 30, 200], 1);
      clarao(0.6);
      grande('Derrubado!', 'você ganhou um voo');
      break;
    case 'chefeFugiu':
      mundo.chefeFoge();
      dizer('Ele escapou', 'e avisou a polícia', RUIM);
      break;
    case 'buzinou':
      tocarBuzina();
      if (a.noTempo) lateral(`Buzina no tempo +${30 * jogo.P.multiplicador * jogo.P.fator}`);
      break;
    case 'cinco':
      jogo.som.efeito('marco', 2);
      vibrar([10, 20, 10], 0.4);
      mundo.faiscas(18, [x, 1.4, -2], '#ffffff', 11);
      lateral(`${a.n} perfeitos seguidos +${a.bonus}`);
      break;
    case 'cerco':
      if (a.n > a.antes && jogo.P.t > 3) radio(a.n);
      break;
    case 'alivio':
      if (a.liga) dizer('Respire', 'a polícia perdeu você de vista', 'var(--papel)');
      break;
    case 'fim':
      terminar(a.fugiu);
  }
}
/** Sincronia automática: persegue devagar a mediana dos toques, sem reagir a toques dispersos. */
function sincronizar(d) {
  toques.push(d);
  if (toques.length > 14) toques.shift();
  if (!G.auto || toques.length < 6 || toques.length % 2) return;
  const o = [...toques].sort((a, b) => a - b),
    m = o[o.length >> 1],
    faixa = o[Math.floor(o.length * 0.8)] - o[Math.floor(o.length * 0.2)];
  if (Math.abs(m) < 0.012 || faixa > 0.11) return;
  const p = Math.max(-0.03, Math.min(0.03, m * 0.45)),
    novo = Math.max(-150, Math.min(350, ajusteDe() + p * 1000));
  toques = toques.map(v => v - (novo - ajusteDe()) / 1000);
  if (jogo.musica.video && jogo.guardada) jogo.guardada.ajuste = novo;
  else G.ajuste = novo;
  jogo.som.ajuste = novo / 1000;
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('voltar').onclick = retomar;
  $('sair').onclick = $('outra').onclick = () => irMenu(true);
  $('cVoltar').onclick = () => irMenu();
  $('pausar').onclick = pausar;
}
