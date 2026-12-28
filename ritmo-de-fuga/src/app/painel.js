/*
 * PAINEL — tudo o que se lê durante a corrida.
 * Garante: só mostra; o texto muda apenas quando o valor muda.
 * Nunca: altera a partida.
 */
import { legendar } from '../compartilhar/clipe.js';
import { $, G, jogo, mundo, num } from './estado.js';
import { RADIO } from './textos.js';
import { ITENS } from '../jogo/catalogo.js';
import { clarao, tarjas } from './efeitos.js';
import { ensinar, novato } from './tutorial.js';
import { andamento } from '../jogo/objetivos.js';

const trovejar = () => {
  jogo.som.efeito('trovao');
  clarao(0.5);
};
let animG;
/** Texto grande no alto da pista, para os momentos raros. */
export const grande = (s, sub) => {
  legendar('grande', s, sub);
  const e = $('grande');
  e.children[0].textContent = s;
  e.children[1].textContent = sub;
  animG?.cancel();
  animG = e.animate(
    [
      { opacity: 0, transform: 'translateX(-50%) scale(2.1) rotate(-3deg)' },
      { opacity: 1, transform: 'translateX(-50%) scale(.94) rotate(-3deg)', offset: 0.13 },
      { opacity: 1, transform: 'translateX(-50%) scale(1) rotate(-3deg)', offset: 0.2 },
      { opacity: 1, transform: 'translateX(-50%) scale(1.03) rotate(-3deg)', offset: 0.78 },
      { opacity: 0, transform: 'translateX(-50%) scale(1.25) rotate(-3deg)' }
    ],
    { duration: 1050, easing: 'ease-out' }
  );
};
export const lateral = s => {
  const e = $('raspou');
  e.textContent = s;
  e.animate(
    [
      { opacity: 1, transform: 'skewX(-8deg) translateX(-14px)' },
      { opacity: 1, transform: 'skewX(-8deg)', offset: 0.15 },
      { opacity: 1, transform: 'skewX(-8deg)', offset: 0.7 },
      { opacity: 0, transform: 'skewX(-8deg)' }
    ],
    { duration: 750 }
  );
};
let anim;
export function dizer(txt, sub, c) {
  legendar('juizo', txt, c);
  const e = $('juizo'),
    a = mundo.ancora();
  e.textContent = txt;
  if (sub) {
    const s = document.createElement('small');
    s.textContent = sub;
    e.append(s);
  }
  e.style.color = c;
  const fino = innerWidth < 700 && innerHeight > 560,
    base = `translate(-50%,-100%) translate(${fino ? innerWidth / 2 : Math.max(320, Math.min(innerWidth - 400, a.x)).toFixed(0)}px,${(fino ? (jogo.musica.video && G.verVideo ? 450 : 262) : Math.min(innerHeight - 14, a.y + 34)).toFixed(0)}px)`;
  anim?.cancel();
  anim = e.animate(
    [
      { opacity: 1, transform: base + ' scale(1.25) rotate(-3deg)' },
      { opacity: 1, transform: base + ' scale(1) rotate(-3deg)', offset: 0.18 },
      { opacity: 1, transform: base + ' scale(1) rotate(-3deg)', offset: 0.65 },
      { opacity: 0, transform: base + ' translateY(-22px) rotate(-3deg)' }
    ],
    { duration: 620 }
  );
}
const NOME_CHEFE = { gaviao: 'Gavião', arraia: 'Arraia' };
/** Barra do chefe; some quando não há nenhum. */
function desenharChefe() {
  const c = jogo.P.chefe,
    chave = c ? c.dados.tipo : '';
  if (jogo.vistos.chefe !== chave) {
    jogo.vistos.chefe = chave;
    $('chefe').hidden = !c;
    $('hud').classList.toggle('comchefe', !!c);
    if (c) $('chefe').querySelector('b').textContent = NOME_CHEFE[c.dados.tipo];
  }
  if (c) esticar(barras.chefe, c.vida / c.dados.vida);
}
let tMeta = 0;
/** Mostra a missão ou a meta só quando importa: no começo, quando falta pouco e quando se cumpre. @param {number} t */
function desenharMeta(t) {
  const P = jogo.P,
    c = jogo.corrida,
    mi = c.fase.missao,
    s = { pontos: P.pontos, recorde: c.recorde, acabou: false, fugiu: false, P };
  let texto = '',
    ok = false;
  if (c.tipo === 'pista') {
    const pc = mi.tipo === 'fichas' ? '%' : '';
    ok = P.missaoOk;
    if (mi.tipo === 'semBatida') texto = P.batidas ? 'Missão perdida' : 'Sem batidas';
    else if (P.progresso >= mi.meta * 0.7 || G.hudCompleto)
      texto = `${{ combo: 'Combo', raspao: 'Raspões', fichas: 'Fichas', fitas: 'Fitas', nitro: 'Nitros' }[mi.tipo]} ${P.progresso}${pc}/${mi.meta}${pc}`;
  } else {
    const o = c.metas.find(x => !x.feita && x.meta > 1 && andamento(x, s) >= 0.7);
    if (o) {
      ok = andamento(o, s) >= 1;
      texto = ok ? `Meta: ${o.texto.toLowerCase()}` : `${o.curto} ${o.valor(s)}/${o.meta}`;
      if (ok) {
        o.feita = true;
        jogo.som.efeito('fita');
      }
    }
  }
  if (texto && texto !== jogo.vistos.meta) tMeta = t + (ok ? 2.6 : 3.2);
  jogo.vistos.meta = texto || jogo.vistos.meta;
  if (texto) {
    por('missao', texto);
    $('missao').classList.toggle('ok', ok && t > 3);
  }
  $('missao').hidden = !(G.hudCompleto && texto) && (t < 0.2 || t > tMeta);
}
/** Diferença para quem desafiou, a cada marco de 5 s. */
function compararDesafio(t) {
  const d = jogo.corrida.desafio,
    i = Math.floor(t / 5) - 1;
  if (!d || i < 0 || i >= d.marcos.length || jogo.vistos.marco === i) return;
  jogo.vistos.marco = i;
  const v = jogo.P.pontos - d.marcos[i],
    e = $('rival');
  e.textContent = `${v >= 0 ? '+' : '−'}${num(Math.abs(v))} ${v >= 0 ? 'à frente' : 'atrás'}`;
  e.className = v >= 0 ? 'num frente' : 'num';
  e.getAnimations().forEach(a => a.cancel());
  e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2200 });
}
let tRadio = 0;
/** O rádio da polícia fala quando entra mais uma viatura no cerco. @param {number} n viaturas */
export function radio(n) {
  const c = jogo.corrida,
    l = [...RADIO[c.musica.id === 'sua' ? 'sua' : c.fase.regiao], ...RADIO.comum],
    e = $('radio');
  e.querySelector('b').textContent = `Polícia: ${n} viaturas`;
  e.querySelector('span').textContent = n === 3 ? 'Todas as unidades, fechem a pista!' : l[(jogo.secao + c.fase.nivel * 3) % l.length];
  e.hidden = false;
  jogo.som.efeito('radio');
  clearTimeout(tRadio);
  tRadio = setTimeout(() => {
    e.hidden = true;
  }, 3200);
}
/** Barras que mudam a cada quadro, achadas uma vez só. */
const barras = {
  chefe: $('chefe').querySelector('u'),
  febre: $('febre'),
  viatura: $('viatura').querySelector('u'),
  tanque: $('tanque').querySelector('u')
};
/** @type {WeakMap<Element, string>} */ const esticado = new WeakMap();
/** Largura de uma barra, de 0 a 1; só toca na página quando o valor muda. @param {any} e @param {number} v */
const esticar = (e, v) => {
  const s = v.toFixed(3);
  if (esticado.get(e) === s) return;
  esticado.set(e, s);
  e.style.transform = `scaleX(${s})`;
};
// ---------- painel ----------
let painelAntes = {};
const por = (id, v) => {
  if (painelAntes[id] !== v) {
    painelAntes[id] = v;
    $(id).textContent = v;
  }
};
export function atualizarPainel(t) {
  desenharChefe();
  por('pontos', num(jogo.P.pontos));
  por('media', `Precisão ${jogo.P.julgadas ? Math.round(jogo.P.precisao * 100) + '%' : '—'}`);
  por('mult', 'x' + jogo.P.multiplicador * jogo.P.fator);
  por('combo', jogo.P.combo ? `Combo ${jogo.P.combo}` : 'Sem combo');
  por('metros', String(Math.round(jogo.P.distancia)));
  por('kmh', String(Math.round(Math.max(0, 124 * mundo.k * (jogo.P.acabou && !jogo.P.fugiu ? jogo.ritmoLivre : 1)))));
  if (jogo.P.multiplicador * jogo.P.fator > jogo.ultimoMult && !G.calmo)
    $('mult').animate([{ transform: 'scale(1.55)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  jogo.ultimoMult = jogo.P.multiplicador * jogo.P.fator;
  {
    const f = jogo.P.emFebre
      ? (jogo.P.febreAte - t) / jogo.P.carro.febreSeg
      : Math.max(0, 1 - (jogo.P.proxFebre - jogo.P.combo) / jogo.P.limiar);
    esticar(barras.febre, Math.max(0, Math.min(1, f)));
  }
  {
    const r = jogo.corrida.recorde,
      e = $('recordeVivo'),
      passou = r > 0 && jogo.P.pontos > r;
    if (passou && e.hidden && t > 5) {
      e.hidden = false;
      jogo.som.efeito('marco', 4);
      grande('Recorde!', 'agora é só aumentar');
    }
    if (passou) por('recordeVivo', `+${num(jogo.P.pontos - r)} acima do recorde`);
  }
  {
    const q = jogo.pista.quedas.find(v => v > t),
      d = 240 / jogo.musica.bpm;
    if (q !== undefined && t > q - d && jogo.tenso !== q) {
      jogo.tenso = q;
      if (!jogo.musica.audio || jogo.musica.id === 'sua') jogo.som.tensao(q, d); // as prontas já trazem a própria subida
    }
    if (jogo.voou > 0) {
      if (jogo.P.t >= jogo.tenso - 0.02 && jogo.P.t - jogo.voou < 1) {
        mundo.explodir(true);
        if (jogo.corrida.tipo === 'perfeita' && jogo.tenso === jogo.pista.quedas[jogo.pista.quedas.length - 1])
          grande('Último salto!', 'a fronteira é logo ali');
        else grande('Explodiu!', 'refrão em dobro');
        jogo.voou = -9;
      } else if (jogo.P.t - jogo.voou > 1) jogo.voou = -9;
    }
  }
  desenharMeta(t);
  compararDesafio(t);
  tarjas(mundo.cine > 0.25);
  esticar(barras.viatura, jogo.P.distancia / 100);
  esticar(barras.tanque, jogo.P.emNitro ? 1 - (t - jogo.P.tNitro) / 5 : jogo.P.nitro / 100);
  {
    const n = jogo.P.voos,
      u = jogo.P.emVoo ? (jogo.P.pouso - t) / (jogo.P.pouso - jogo.P.tVoo) : 0,
      chave = `${n}|${jogo.P.emVoo}`;
    if (jogo.vistos.voos !== chave) {
      jogo.vistos.voos = chave;
      $('voar').classList.toggle('pronto', n > 0 && !jogo.P.emVoo);
      $('voar').classList.toggle('noAr', jogo.P.emVoo);
      $('voar').disabled = !n && !jogo.P.emVoo;
      [...$('cargas').children].forEach((e, i) => e.classList.toggle('tem', i < n));
    }
    $('voar').style.setProperty('--v', Math.max(0, u).toFixed(3));
  }
  {
    const at = Object.keys(jogo.P.ate).filter(k => jogo.P.ate[k] > t);
    if (jogo.P.casca) at.push('escudo');
    const chave = at.join() + jogo.P.casca;
    if (jogo.vistos.ef !== chave) {
      jogo.vistos.ef = chave;
      $('efeitos').innerHTML = at
        .map(
          k =>
            `<li data-k="${k}" style="--c:${ITENS[k].cor}">${ITENS[k].nome}${k === 'escudo' && jogo.P.casca > 1 ? ' ×' + jogo.P.casca : ''}<i><u></u></i></li>`
        )
        .join('');
    }
    for (const e of $('efeitos').children) {
      const k = /** @type {any} */ (e).dataset.k;
      esticar(e.lastChild.firstChild, k === 'escudo' ? 1 : Math.max(0, Math.min(1, (jogo.P.ate[k] - t) / ITENS[k].dura)));
    }
  }
  $('hud').classList.toggle('voando', jogo.P.emVoo);
  $('hud').classList.toggle('sumido', jogo.P.invisivel);
  $('tanque').classList.toggle('pronto', jogo.P.nitro >= 100);
  $('hud').classList.toggle('temNitro', jogo.P.nitro >= 100 || jogo.P.emNitro);
  $('hud').classList.toggle('temVoo', jogo.P.emVoo || (jogo.P.voos > 0 && t > 22 && t < jogo.musica.duracao - 7 && !novato()));
  $('hud').classList.toggle('perto', jogo.P.distancia < 26);
  $('hud').classList.toggle('carta', t < 0.2);
  const ss = jogo.musica.secoes,
    r = $('rota').children;
  let s = 0;
  for (let i = 0; i < ss.length; i++) {
    const f = ss[i + 1]?.t ?? jogo.musica.duracao;
    if (t >= ss[i].t) s = i;
    r[i].style.setProperty('--p', Math.max(0, Math.min(1, (t - ss[i].t) / (f - ss[i].t))).toFixed(3));
  }
  if (s !== jogo.secao && t > 1 && !jogo.P.acabou) {
    jogo.secao = s;
    if (s && mundo.chove) trovejar();
  }
  if (mundo.chove !== jogo.chovia) {
    jogo.chovia = mundo.chove;
    if (mundo.chove && t > 1) trovejar();
  }
  jogo.som.chuva(jogo.P.acabou || !mundo.chove ? 0 : 1);
  jogo.som.perigo(jogo.P.acabou ? 0 : Math.max(0, 1 - jogo.P.distancia / 45));
  ensinar(t);
  if (t < 0) {
    const n = Math.ceil(-t / (60 / jogo.musica.bpm)),
      v = n > 3 ? 0 : n;
    if (v !== jogo.contagem) {
      jogo.contagem = v;
      $('contagem').hidden = !v;
      $('contagem').textContent = v;
      if (v) jogo.som.efeito('conta', v === 1 ? 1 : 0);
    }
  } else if (jogo.contagem) {
    jogo.contagem = 0;
    $('contagem').hidden = true;
  }
}
