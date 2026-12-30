/*
 * BATIDA — janela de ajuste: ouvir a grade com clique, dobrar, deslocar ou refazer com toques.
 * Garante: fechar sem confirmar não muda nada.
 * Nunca: altera a música carregada antes do OK.
 */
import { $, jogo } from './estado.js';
import { afinar } from './youtube.js';
import { calarAmostra } from './amostra.js';
import { adotar, esquecer, trocarMusica } from './musicas.js';
import { desenharMenu, irMenu, vitrine } from './menu.js';
import { ligarSom } from './audio.js';

const bpmDe = b => (60 * (b.length - 1)) / (b[b.length - 1] - b[0]);
/** Abre a conferência: toca a música com um clique em cada batida encontrada. */
function conferir() {
  calarAmostra();
  if (jogo.guardada?.video) {
    afinar(irMenu);
    return;
  }
  if (!jogo.escuta || !jogo.guardada) return;
  const b = jogo.guardada.batidas;
  jogo.estado = 'batida';
  jogo.ed = { batidas: b, toques: [], tocando: false, musica: jogo.escuta.montar(b, jogo.guardada.titulo) };
  $('bTit').textContent = jogo.guardada.titulo;
  $('batida').showModal();
  $('bOk').focus();
  const forte = jogo.ed.musica.secoes.reduce((a, s) => (s.energia > a.energia ? s : a));
  mudarGrade(b);
  ouvirDe(Math.max(0, Math.min(jogo.escuta.duracao - 12, forte.t - 1)));
}
function ouvirDe(t) {
  if (!jogo.ed) return;
  ligarSom().pararLaco(0.1);
  jogo.som.tocar(jogo.ed.musica, 0.12, t);
  jogo.ed.tocando = true;
  if ($('bClique').checked) jogo.som.guiar(jogo.ed.batidas);
  $('bTocar').textContent = 'Parar';
}
/** Encerra a conferência sem mexer na grade guardada. */
function fecharBatida() {
  if (!jogo.ed) return;
  clearTimeout(tToque);
  calar();
  jogo.ed = null;
  if (jogo.estado === 'batida') jogo.estado = 'menu';
}
function calar() {
  if (!jogo.ed) return;
  jogo.som.guiar(null);
  jogo.som.parar(0.1);
  jogo.ed.tocando = false;
  $('bTocar').textContent = 'Ouvir';
}
/** @param {number[]} b @param {string} [texto] */
function mudarGrade(b, texto) {
  if (!jogo.ed || !jogo.escuta) return;
  jogo.ed.batidas = b;
  const v = bpmDe(b),
    f = jogo.escuta.firmeza;
  $('bBpm').textContent = v.toFixed(v % 1 > 0.05 && v % 1 < 0.95 ? 1 : 0).replace('.', ',');
  $('bMetade').disabled = v < 80;
  $('bDobro').disabled = v > 130;
  $('bConf').textContent =
    texto ||
    (f > 0.8
      ? 'Batida encontrada com firmeza. Ouça: o clique deve cair junto com a música, e o mais agudo no 1 do compasso, onde sempre há curva.'
      : f > 0.55
        ? 'Batida encontrada. Ouça: o clique deve cair junto com a música.'
        : 'Ouça: o clique deve cair junto com a música.');
  if (jogo.ed.tocando && $('bClique').checked) jogo.som.guiar(b);
}
export function marcar(ts) {
  if (!jogo.ed || !jogo.escuta) return;
  if (!jogo.ed.tocando) ouvirDe(Math.max(0, jogo.ed.musica.secoes[0].t));
  const t = jogo.som.tempoDe(ts),
    q = jogo.ed.toques;
  if (q.length && t - q[q.length - 1] > 2.2) q.length = 0;
  if (q.length && t - q[q.length - 1] < 0.15) return;
  q.push(t);
  if (q.length > 16) q.shift();
  jogo.som.guiar(null);
  $('bToques').textContent = q.length < 8 ? `${q.length} de 8` : '';
  clearTimeout(tToque);
  tToque = setTimeout(() => {
    if (!jogo.ed || !jogo.escuta) return;
    if (jogo.ed.toques.length >= 6)
      mudarGrade(jogo.escuta.bater(jogo.ed.toques), 'Grade refeita pelo seu ritmo e encaixada nos ataques da música. Confira o clique.');
    else mudarGrade(jogo.ed.batidas);
    jogo.ed.toques = [];
    $('bToques').textContent = '';
  }, 1400);
}
let tToque = 0;
/** Onda dos 6 segundos em volta do ponto que está tocando, com as batidas marcadas. */
export function desenharOnda() {
  if (!jogo.ed || !jogo.escuta) return;
  const c = $('bOnda'),
    d = Math.min(2, devicePixelRatio || 1),
    w = c.clientWidth * d,
    h = c.clientHeight * d;
  if (c.width !== Math.round(w)) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext('2d'),
    st = getComputedStyle(document.documentElement),
    papel = st.getPropertyValue('--papel'),
    ac = st.getPropertyValue('--acento');
  const t = jogo.ed.tocando ? jogo.som.tempo() : jogo.ed.t || 0;
  jogo.ed.t = t;
  if (t > jogo.escuta.duracao) calar();
  const x = s => ((s - t) / 6 + 0.35) * w,
    t0 = t - 2.1,
    o = jogo.escuta.onda,
    passo = 3 * d;
  g.clearRect(0, 0, w, h);
  g.fillStyle = papel;
  for (let p = 0; p < w; p += passo) {
    const s = t0 + (p / w) * 6;
    if (s < 0 || s > jogo.escuta.duracao) continue;
    const v = o[Math.round(s * jogo.escuta.fps)] || 0,
      a = Math.max(d, v ** 1.4 * h * 0.62);
    g.globalAlpha = s < t ? 0.45 : 0.8;
    g.fillRect(p, h * 0.56 - a / 2, passo * 0.6, a);
  }
  g.globalAlpha = 1;
  jogo.ed.batidas.forEach((b, i) => {
    if (b < t0 || b > t0 + 6) return;
    const um = i % 4 === 0,
      perto = Math.max(0, 1 - Math.abs(t - b) / 0.12) * (t >= b - 0.02 ? 1 : 0);
    g.fillStyle = ac;
    g.fillRect(x(b) - d * (um ? 1.5 : 1), um ? 0 : h * 0.14, d * (um ? 3 : 2), h);
    g.beginPath();
    g.arc(x(b), um ? 9 * d : h * 0.14, d * ((um ? 7 : 4) + perto * 7), 0, 7);
    g.fill();
  });
  g.fillStyle = '#ff6a5e';
  g.fillRect(x(t) - d, 0, 2 * d, h);
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('conferir').onclick = () => conferir();
  $('bOk').onclick = () => {
    if (!jogo.ed) return;
    const b = jogo.ed.batidas;
    fecharBatida();
    $('batida').close();
    adotar(b);
  };
  $('bRemover').onclick = () => {
    if (!jogo.ed || !jogo.guardada) return;
    const id = jogo.guardada.id;
    fecharBatida();
    $('batida').close();
    esquecer(id);
    jogo.guardada = jogo.sua = jogo.escuta = null;
    trocarMusica('sorteio');
  };
  $('bCancelar').onclick = () => $('batida').close();
  $('batida').addEventListener('close', () => {
    if (!jogo.ed) return;
    fecharBatida();
    desenharMenu();
    vitrine();
  });
  $('bTocar').onclick = () => {
    if (!jogo.ed) return;
    if (jogo.ed.tocando) calar();
    else ouvirDe(Math.min(jogo.ed.t || 0, (jogo.escuta?.duracao || 1) - 1));
  };
  $('bClique').onchange = () => {
    if (jogo.ed?.tocando) jogo.som.guiar($('bClique').checked ? jogo.ed.batidas : null);
  };
  $('bMetade').onclick = () => jogo.ed && mudarGrade(jogo.ed.batidas.filter((_, i) => i % 2 === 0));
  $('bDobro').onclick = () =>
    jogo.ed && mudarGrade(jogo.ed.batidas.flatMap((t, i, v) => (i + 1 < v.length ? [t, (t + v[i + 1]) / 2] : [t])));
  $('bContra').onclick = () => jogo.ed && mudarGrade(jogo.ed.batidas.slice(0, -1).map((t, i) => (t + jogo.ed.batidas[i + 1]) / 2));
  $('bUm').onclick = () => jogo.ed && mudarGrade(jogo.ed.batidas.slice(1));
  $('bAuto').onclick = () => jogo.escuta && mudarGrade(jogo.escuta.batidas);
  $('bBater').addEventListener('pointerdown', e => {
    e.preventDefault();
    marcar(e.timeStamp);
  });
  $('bOnda').addEventListener('pointerdown', e => {
    if (!jogo.ed || !jogo.escuta) return;
    const r = $('bOnda').getBoundingClientRect();
    ouvirDe(Math.max(0, Math.min(jogo.escuta.duracao - 1, (jogo.ed.t || 0) + ((e.clientX - r.left) / r.width - 0.35) * 6)));
  });
}
