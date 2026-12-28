/*
 * YOUTUBE — tela de link: abre o vídeo e colhe os toques do ritmo.
 * Garante: o som vem sempre do player oficial; nada é baixado.
 * Nunca: toca vídeo fora do player visível.
 */
import { $, G, filme, jogo, salvar } from './estado.js';
import { CABEM, adotar, esquecer } from './musicas.js';
import { doToque } from '../musica/marcada.js';
import { idDoVideo } from '../som/video.js';
import { irMenu } from './menu.js';
import { ligarSom } from './audio.js';

/** @param {Guardada} r */ export function usarVideo(r) {
  jogo.guardada = r;
  jogo.setas = 1;
  jogo.escuta = null;
  adotar([]);
}
const dizerVideo = s => {
  $('ytAviso').textContent = s;
};
/** Erros do player: no preparo aparecem ali; durante a partida, voltam ao menu. */
export function falhaVideo(texto) {
  if (jogo.estado === 'video') {
    dizerVideo(texto);
    return;
  }
  if (jogo.musica?.video && (jogo.estado === 'jogando' || jogo.estado === 'pausa' || jogo.estado === 'volta')) {
    irMenu();
    $('aviso').textContent = texto;
  }
}
export function abrirVideo(r = null) {
  jogo.som?.parar(0.2);
  jogo.ouvindo = null;
  jogo.estado = 'video';
  jogo.vd = null;
  $('menu').hidden = true;
  $('yt').hidden = false;
  $('ytLink').value = r?.video ? 'https://youtu.be/' + r.video : '';
  $('ytPasso').hidden = true;
  $('ytApagar').hidden = !r;
  $('video').className = 'preparo';
  dizerVideo('Cole o link de uma música. O vídeo toca no player do YouTube e as curvas seguem o ritmo que você marcar.');
  if (r) carregarVideo();
  else $('ytLink').focus();
}
export function fecharVideo() {
  filme.parar();
  jogo.vd = null;
  $('yt').hidden = true;
  $('video').className = '';
  irMenu();
}
export async function carregarVideo() {
  const id = idDoVideo($('ytLink').value);
  if (!id) {
    dizerVideo('Não reconheci esse link. Copie o endereço do vídeo, como youtube.com/watch?v=… ou youtu.be/…');
    return;
  }
  dizerVideo('Abrindo o player…');
  $('ytAbrir').disabled = true;
  try {
    await filme.abrir(id);
    if (jogo.estado !== 'video') return;
    jogo.vd = { id, toques: [], marca: null };
    $('ytPasso').hidden = false;
    mostrarToques();
    dizerVideo('Toque o vídeo e, quando a batida entrar, marque o ritmo junto com ela. Comece no 1 do compasso (um, dois, três, quatro).');
    $('ytBater').focus();
  } catch (e) {
    dizerVideo(e.message);
  }
  $('ytAbrir').disabled = false;
}
function mostrarToques() {
  const n = jogo.vd?.toques.length || 0,
    m = jogo.vd?.marca;
  $('ytBpm').textContent = m ? m.bpm.toFixed(m.bpm % 1 ? 1 : 0).replace('.', ',') + ' bpm' : '';
  $('ytConta').textContent =
    n < 8
      ? `${n} de 8 toques`
      : !m
        ? 'Toques irregulares: continue no ritmo'
        : n < 24
          ? `${n} toques. Quanto mais, mais exato`
          : `${n} toques. Ótimo`;
  $('ytUsar').disabled = !m;
}
/** Um toque no ritmo, no instante do vídeo em que aconteceu. @param {number} carimbo */
export function baterVideo(carimbo) {
  if (!jogo.vd) return;
  if (!filme.andando) {
    filme.continuar();
    dizerVideo('Se o vídeo não começar sozinho, aperte o play nele.');
    return;
  }
  const t = filme.tempo() - Math.max(0, Math.min(0.2, (performance.now() - carimbo) / 1000)),
    q = jogo.vd.toques,
    u = q[q.length - 1];
  if (q.length && (t - u < 0.18 || t < u)) {
    if (t < u) q.length = 0;
    else return;
  }
  if (q.length && t - u > 6 && !jogo.vd.marca) q.length = 0;
  q.push(t);
  if (q.length > 96) q.shift();
  jogo.vd.marca = doToque(q);
  $('ytBater').animate([{ background: 'var(--acento)' }, {}], 160);
  mostrarToques();
}
function usarMarca() {
  if (!jogo.vd?.marca) return;
  const d = filme.duracao;
  if (d < 20) {
    dizerVideo('O vídeo precisa ter pelo menos 20 segundos.');
    return;
  }
  const v = jogo.vd,
    ja = jogo.estante.find(r => r.video === v.id),
    r = {
      ...(ja || { id: 'v' + v.id, densidade: 1 }),
      titulo: filme.titulo,
      batidas: [],
      video: v.id,
      marca: v.marca,
      duracao: d,
      ajuste: 0
    };
  if (ja) jogo.estante[jogo.estante.indexOf(ja)] = r;
  else jogo.estante.unshift(r);
  if (jogo.estante.length > CABEM) esquecer(jogo.estante[jogo.estante.length - 1].id);
  jogo.guardada = r;
  G.musica = r.id;
  fecharVideo();
  usarVideo(r);
  $('aviso').textContent = 'Pista pronta. O vídeo aparece no alto da tela enquanto você joga.';
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  filme.aoFalhar = falhaVideo;
  $('ytNovo').onclick = () => {
    ligarSom();
    abrirVideo();
  };
  $('ytAbrir').onclick = carregarVideo;
  $('ytVoltar').onclick = fecharVideo;
  $('ytUsar').onclick = usarMarca;
  $('ytZerar').onclick = () => {
    if (jogo.vd) {
      jogo.vd.toques = [];
      jogo.vd.marca = null;
      mostrarToques();
    }
  };
  $('ytBater').addEventListener('pointerdown', e => {
    e.preventDefault();
    baterVideo(e.timeStamp);
  });
  $('ytApagar').onclick = () => {
    const r = jogo.guardada;
    if (!r?.video) return;
    esquecer(r.id);
    jogo.guardada = jogo.sua = null;
    G.musica = 'sorteio';
    salvar();
    fecharVideo();
  };
  addEventListener('paste', e => {
    if (jogo.estado === 'menu' && /youtu\.?be/i.test(e.clipboardData?.getData('text') || '')) {
      const l = e.clipboardData?.getData('text') || '';
      if (idDoVideo(l)) {
        e.preventDefault();
        ligarSom();
        abrirVideo();
        $('ytLink').value = l;
        carregarVideo();
      }
    }
  });
}
