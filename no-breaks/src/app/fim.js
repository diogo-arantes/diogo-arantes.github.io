/*
 * FIM — encerra a corrida: estrelas, fichas, metas, nível, recorde e a tela de resultado, com TENTAR DE NOVO em primeiro lugar.
 * Garante: tudo o que se ganhou é gravado antes de a tela aparecer; de novo é um toque e não passa pelo menu.
 * Nunca: repete recompensa ao recomeçar ou diz que bateu recorde sem comparar com a marca salva.
 */
import { $, G, jogo, liberada, mundo, num, salvar } from './estado.js';
import { FASES, MODOS } from '../jogo/fases.js';
import { abertos, andamento, cumpridos } from '../jogo/objetivos.js';
import { ULTIMO, custo, experiencia, nivelDe, premioDo, subir, tituloDo } from '../jogo/carteira.js';
import { anotarMarca } from '../dados/recordes.js';
import { TEXTO_MISSAO } from './textos.js';
import { esquentarVideo } from './youtube.js';
import { dizer } from './painel.js';
import { estrelas } from './menu.js';
import { guardar, prepararSorteio } from './musicas.js';
import { mesmaDoDesafio } from './corrida.js';
import { mostrarCaixa } from './caixa.js';
import { oferecerMedir } from './ajustes.js';
import { tarjas } from './efeitos.js';
import { vibrar } from './audio.js';
import { DURA } from '../cena/final.js';
import { DURA_PRISAO } from '../cena/prisao.js';
import { jogarFuga } from './casa.js';

/** O "quase" mais verdadeiro desta partida: [título, frase]. @param {boolean} fugiu @param {number} longe melhor tempo anterior @returns {[string,string]} */
function quase(fugiu, longe) {
  const seg = n => `${n} segundo${n === 1 ? '' : 's'}`,
    P = jogo.P,
    c = jogo.corrida,
    falta = Math.max(1, Math.ceil(c.musica.duracao - P.t));
  if (fugiu) {
    const m = c.fase.missao;
    if (c.tipo === 'pista' && c.modo !== 'passeio' && !P.missaoOk && m.tipo !== 'semBatida' && P.progresso >= m.meta * 0.75)
      return ['', `Faltou pouco para a missão: ${P.progresso} de ${m.meta}.`];
    if (P.conta.erro === 1) return ['', 'Um único erro separou você de uma corrida sem falhas.'];
    return ['', ''];
  }
  const refrao = c.pista.quedas.find(v => v > P.t);
  if (falta <= 15) return [`Faltaram ${seg(falta)}`, 'A fronteira já estava logo ali.'];
  if (longe > 1 && P.t > longe + 0.5)
    return ['Seu melhor até aqui', `Você foi ${seg(Math.max(1, Math.round(P.t - longe)))} mais longe do que antes.`];
  if (longe > 1 && longe - P.t < 6) return ['Quase o seu melhor', `Faltou ${seg(Math.max(1, Math.ceil(longe - P.t)))} para igualar.`];
  if (refrao && refrao - P.t < 10) return ['Pegaram você', `A música ia explodir em ${seg(Math.max(1, Math.ceil(refrao - P.t)))}.`];
  if (!P.emFebre && P.proxFebre - P.maiorCombo > 0 && P.proxFebre - P.maiorCombo <= 6 && P.febres === 0)
    return ['Pegaram você', `Faltaram ${P.proxFebre - P.maiorCombo} acertos para a febre.`];
  return ['Pegaram você', `Você fez ${Math.min(99, Math.round((P.t / c.musica.duracao) * 100))}% do caminho.`];
}

/** Guarda tudo o que a corrida rendeu. @param {boolean} fugiu */
function premiar(fugiu) {
  const P = jogo.P,
    c = jogo.corrida,
    k = c.chave,
    longeAntes = G.longe[k] || 0,
    campanha = c.tipo === 'pista',
    conta = c.modo !== 'passeio',
    antes = campanha ? G.estrelas[c.fase.id] || 0 : 0,
    ganhas = !campanha || !fugiu ? 0 : 1 | (conta && P.precisao * 100 >= c.fase.precisao ? 2 : 0) | (conta && P.missaoOk ? 4 : 0),
    novas = [1, 2, 4].filter(b => ganhas & b && !(antes & b)).length,
    abriu = campanha && fugiu && !antes && !!FASES[c.fase.nivel] && !liberada(FASES[c.fase.nivel]);
  if (!fugiu) G.longe[k] = Math.max(longeAntes, P.t);
  const metas = cumpridos(G.metas, { pontos: P.pontos, recorde: c.recorde, acabou: true, fugiu, P }),
    fichas =
      Math.round((P.pegas.size + P.extras + P.fitas.size * 25) * P.carro.fichas) + novas * 100 + metas.reduce((s, o) => s + o.fichas, 0),
    nivelAntes = nivelDe(G.xp);
  G.fichas += fichas;
  G.metas.push(...metas.filter(o => o.id !== 'recorde').map(o => o.id));
  if (ganhas) G.estrelas[c.fase.id] = antes | ganhas;
  const xp = experiencia(P, metas.length);
  G.xp += xp;
  const nivel = nivelDe(G.xp),
    premios = subir(G, nivelAntes, nivel);
  // caixa surpresa: uma por fuga, mais uma por fuga com chefe derrubado; quem quase escapou também leva
  if (fugiu) G.caixas += P.derrubados ? 2 : 1;
  else if (P.t > c.musica.duracao * 0.6) G.caixas++;
  const lugar = anotarMarca(G.quadro, k, {
    pontos: P.pontos,
    nota: fugiu ? 'chegou' : '',
    precisao: Math.round(P.precisao * 100),
    combo: P.maiorCombo,
    quando: Date.now()
  });
  if (c.musica.video && jogo.guardada) guardar(jogo.guardada);
  salvar();
  jogo.metricas.contar('terminou');
  if (fugiu) jogo.metricas.contar('fugiu');
  return {
    ganhas,
    abriu,
    fichas,
    metas,
    xp,
    nivel,
    premios,
    lugar,
    longeAntes,
    feito: { chefes: P.derrubados, estrelas: [1, 2, 4].filter(b => ganhas & b).length }
  };
}

export function terminar(fugiu) {
  jogo.tLivre = jogo.P.t;
  jogo.ritmoLivre = 1;
  jogo.som.parar(fugiu ? 0.8 : 1.6);
  esquentarVideo(); // a próxima partida já começa com a música baixada
  if (!fugiu) {
    jogo.som.efeito('batida');
    jogo.som.prender();
    mundo.tremor = 0.8;
  } else {
    for (let i = 0; i < 7; i++)
      setTimeout(
        () => {
          mundo.fogos();
          jogo.som.efeito('fogos');
        },
        250 + i * 420
      );
  }
  vibrar(fugiu ? [40, 40, 40, 40, 160] : [200, 60, 200], 1);
  $('hud').classList.remove('febril', 'dobro');
  $('hud').classList.add('cena');
  tarjas(true);
  $('dica').hidden = $('radio').hidden = true;
  $('zonas').dataset.z = '';
  const r = premiar(fugiu);
  prepararSorteio();
  dizer(
    !jogo.corrida.regua.policia ? 'Chegamos!' : fugiu ? 'Fronteira!' : 'Pego!',
    'toque para pular',
    fugiu ? 'var(--acento)' : '#ff6a5e'
  );
  const mostra = () => {
    jogo.pularFim = null;
    mostrar(fugiu, r);
  };
  jogo.tarefaFim = setTimeout(mostra, G.calmo ? 2200 : (fugiu ? DURA : DURA_PRISAO) * 1000);
  const desde = performance.now();
  // quem já viu a cena toca na tela e vai direto ao resultado
  jogo.pularFim = () => {
    if (performance.now() - desde < 1100) return;
    clearTimeout(jogo.tarefaFim);
    mostra();
  };
}

/** Resultado contra quem desafiou. @param {Corrida} c */
function desenharDuelo(c) {
  const d = c.desafio;
  $('duelo').hidden = !d;
  if (!d) return;
  const v = jogo.P.pontos - d.pontos,
    igual = mesmaDoDesafio(c),
    quem = d.nome || 'quem desafiou';
  $('duelo').textContent =
    `${v > 0 ? `Você passou ${quem} por ${num(v)} pontos.` : v ? `Faltaram ${num(-v)} pontos para passar ${quem}.` : `Empate com ${quem}.`}${igual ? '' : ' A pista não era idêntica: vale como referência.'}`;
  $('duelo').classList.toggle('venceu', v > 0);
}
/** Metas cumpridas e a próxima, com o quanto já se andou. */
function desenharMetas(c, r) {
  const P = jogo.P,
    s = { pontos: P.pontos, recorde: G.quadro[c.chave][0].pontos, acabou: true, fugiu: P.fugiu, P },
    prox = abertos(G.metas, true).sort((a, b) => andamento(b, s) - andamento(a, s))[0] || null;
  const etiqueta = (texto, classe = '') => {
      const li = document.createElement('li');
      li.textContent = texto;
      li.className = classe;
      return li;
    },
    mostra = r.metas.slice(-4), // as mais altas; o resto vira uma linha
    resto = r.metas.slice(0, -4);
  $('feitas').replaceChildren(
    ...mostra.map(o => etiqueta(`${o.texto} · +${o.fichas} fichas`)),
    ...(resto.length
      ? [etiqueta(`e mais ${resto.length} meta${resto.length > 1 ? 's' : ''} · +${resto.reduce((q, o) => q + o.fichas, 0)} fichas`)]
      : []),
    ...r.premios.map(p => etiqueta(p, 'premio'))
  );
  $('proximaMeta').hidden = !prox;
  if (prox) {
    const v = Math.min(prox.meta, prox.valor(s));
    $('proximaMeta').querySelector('b').textContent = prox.texto;
    $('proximaMeta').querySelector('span').textContent = prox.meta > 1 ? `${v}/${prox.meta}` : `vale ${prox.fichas} fichas`;
    $('proximaMeta').querySelector('u').style.transform = `scaleX(${andamento(prox, s).toFixed(3)})`;
  }
  const p = r.nivel < ULTIMO && premioDo(r.nivel + 1);
  $('nivelT').textContent = `${tituloDo(r.nivel)}, nível ${r.nivel} · +${r.xp} de experiência${p ? ` · próximo prêmio: ${p.nome}` : ''}`;
  $('nivelB').style.transform =
    `scaleX(${r.nivel >= ULTIMO ? 1 : ((G.xp - custo(r.nivel)) / (custo(r.nivel + 1) - custo(r.nivel))).toFixed(3)})`;
}
/** Sugere mudar de dificuldade quando a corrida mostra que é hora, sem mexer sozinho. */
function sugerir(c, fugiu) {
  const e = $('sugestao'),
    ordem = Object.keys(MODOS),
    i = ordem.indexOf(c.modo);
  let para = '';
  jogo.seguidas = fugiu ? 0 : (jogo.seguidas || 0) + 1;
  if (c.tipo === 'perfeita' && !c.desafio) {
    if (jogo.seguidas >= 2 && i > 0) para = ordem[i - 1];
    else if (fugiu && jogo.P.precisao >= 0.85 && i < 2) para = ordem[i + 1];
  }
  e.hidden = !para;
  if (!para) return;
  e.textContent = ordem.indexOf(para) > i ? `Subir para ${MODOS[para]}` : `Tentar no ${MODOS[para]}`;
  e.onclick = () => {
    G.modoFuga = para;
    salvar();
    jogarFuga();
  };
}

/** @param {boolean} fugiu @param {ReturnType<typeof premiar>} r */
function mostrar(fugiu, r) {
  const P = jogo.P,
    c = jogo.corrida,
    campanha = c.tipo === 'pista';
  jogo.estado = 'fim';
  $('hud').hidden = true;
  $('campo').hidden = true;
  mundo.verEspelho = false;
  tarjas(false);
  $('fim').hidden = false;
  $('fim').scrollTop = 0;
  const q = quase(fugiu, r.longeAntes);
  const policia = c.regua.policia,
    metros = Math.round(P.distancia);
  $('fimTit').textContent = !policia ? 'Passeio completo' : fugiu ? 'Você escapou' : q[0];
  $('fim').classList.toggle('pego', !fugiu);
  $('trilha').hidden = fugiu;
  if (!fugiu) {
    const pc = v => (Math.min(1, v / c.musica.duracao) * 100).toFixed(1) + '%';
    $('trilha').innerHTML =
      c.musica.secoes.map((s, i) => `<i style="flex:${((c.musica.secoes[i + 1]?.t ?? c.musica.duracao) - s.t).toFixed(1)}"></i>`).join('') +
      `<u style="width:${pc(P.t)}"></u>${r.longeAntes > 1 ? `<s style="left:${pc(r.longeAntes)}"></s>` : ''}<b style="left:${pc(P.t)}"></b>`;
  }
  $('fimTxt').textContent =
    (!policia
      ? 'Você chegou ao fim da estrada.'
      : fugiu
        ? `Você cruzou a fronteira ${metros} ${metros === 1 ? 'metro' : 'metros'} à frente da polícia.`
        : q[1]) +
    (fugiu && q[1] ? ' ' + q[1] : '') +
    (r.abriu ? ` ${FASES[c.fase.nivel].nome} foi liberada.` : '');
  // pontuação e recorde pessoal
  $('fimPontos').textContent = num(P.pontos);
  $('fimMedia').textContent = `${Math.round(P.precisao * 100)}%`;
  const dif = P.pontos - c.recorde;
  $('fimRec').textContent = !c.recorde
    ? 'Sua primeira marca nesta configuração'
    : dif > 0
      ? `Recorde! ${num(dif)} acima do anterior`
      : `Seu recorde: ${num(c.recorde)}${r.lugar ? ` · esta foi sua ${r.lugar}ª melhor` : ''}`;
  $('fimRec').classList.toggle('novo', c.recorde > 0 && dif > 0);
  desenharDuelo(c);
  desenharMetas(c, r);
  sugerir(c, fugiu);
  $('fimMetas').hidden = !campanha;
  if (campanha)
    $('fimMetas').innerHTML = [
      policia ? 'Escapou da polícia' : 'Chegou ao fim da estrada',
      `Precisão de ${c.fase.precisao}%`,
      TEXTO_MISSAO[c.fase.missao.tipo](c.fase.missao.meta)
    ]
      .map(
        (s, i) =>
          `<li class="${(r.ganhas >> i) & 1 ? 'sim' : ''}">${estrelas((r.ganhas >> i) & 1 ? 1 : 0).split('</svg>')[0]}</svg>${s}${i === 2 && c.fase.missao.tipo !== 'semBatida' ? ` (${P.progresso})` : ''}</li>`
      )
      .join('');
  $('numeros').innerHTML = [
    ['Maior combo', P.maiorCombo],
    ['Perfeitos seguidos', P.maiorPerfeitos],
    ['Sequências', `${P.sequencias}/${c.pista.eventos.filter(e => e.fim).length}`],
    ['Raspões', P.raspoes],
    ...(c.pista.chefes.length ? [['Chefes', `${P.derrubados}/${c.pista.chefes.length}`]] : []),
    ...(P.estrelas ? [['Estrelas', P.estrelas]] : []),
    ['Fichas', '+' + num(r.fichas)]
  ]
    .map(([a, b]) => `<div><b class="num">${b}</b>${a}</div>`)
    .join('');
  const cs = [
    ['perfeito', 'Perfeito', 'var(--acento)'],
    ['bom', 'Bom', 'var(--papel)'],
    ['cedo', 'Fora do tempo', '#b98a5e'],
    ['erro', 'Errou', '#ff6a5e']
  ];
  $('barra').innerHTML = cs
    .filter(([k]) => P.conta[k])
    .map(([k, , cor]) => `<i style="flex-grow:${P.conta[k]};background:${cor}"></i>`)
    .join('');
  $('legenda').innerHTML = cs.map(([k, n, cor]) => `<span><i style="background:${cor}"></i>${n} ${P.conta[k]}</span>`).join('');
  mostrarCaixa(r.feito);
  oferecerMedir();
  $('proxima').hidden = !(campanha && fugiu && FASES[c.fase.nivel]);
  $('outra').textContent = 'Voltar';
  $('deNovoT').textContent = policia ? 'Tentar de novo' : 'De novo';
  $('deNovo').focus({ preventScroll: true });
}
