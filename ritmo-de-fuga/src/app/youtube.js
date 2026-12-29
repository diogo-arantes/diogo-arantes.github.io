/*
 * YOUTUBE — música por link: acha o ritmo em silêncio e, na primeira corrida, pede uns toques para saber onde cai a batida.
 * Garante: o som vem sempre do player oficial; nada é baixado do vídeo nem gravado; nenhuma permissão é pedida; os toques são pedidos uma vez por música.
 * Nunca: mostra o player. Enquanto o ritmo é procurado, nada toca.
 */
import { $, G, filme, jogo, salvar } from './estado.js';
import { CABEM, adotar, esquecer, usaSua } from './musicas.js';
import { acharRitmo } from '../som/previa.js';
import { doToque, encaixar } from '../musica/marcada.js';
import { idDoVideo } from '../som/video.js';
import { irMenu } from './menu.js';
import { ligarSom } from './audio.js';

/** Toques pedidos quando o andamento já é conhecido, e quando não é. */ const TOQUES = [8, 24];

/** @param {Guardada} r */ export function usarVideo(r) {
  jogo.guardada = r;
  jogo.escuta = null;
  adotar([]);
  esquentarVideo();
}
/** Deixa o vídeo da música escolhida baixado e parado no começo, para a próxima largada; falhas ficam para quando a corrida começar. */
export function esquentarVideo() {
  const id = usaSua() && jogo.guardada?.video;
  if (id)
    filme
      .aquecer(
        id,
        0,
        () => {},
        () => jogo.estado !== 'video'
      )
      .catch(() => {});
}
const dizerVideo = s => {
  $('ytAviso').textContent = s;
};
/** Erros do player: nesta tela aparecem aqui; durante a partida, voltam ao menu. */
export function falhaVideo(texto) {
  if (jogo.estado === 'video') {
    if (jogo.vd?.tocando) {
      fecharVideo();
      $('aviso').textContent = texto;
    } else dizerVideo(texto);
    return;
  }
  if (jogo.musica?.video && (jogo.estado === 'jogando' || jogo.estado === 'pausa' || jogo.estado === 'volta')) {
    irMenu();
    $('aviso').textContent = texto;
  }
}
/** O que a tela mostra: o campo do link, a procura do ritmo ou os toques. @param {'link'|'procurando'|'toques'} p */
function passo(p) {
  $('yt').dataset.p = p;
  $('ytTit').textContent = p === 'toques' ? 'Entre no ritmo' : 'Link do YouTube';
  $('ytLinha').hidden = p === 'toques';
  $('ytOuvindo').hidden = p !== 'procurando';
  $('ytPasso').hidden = $('ytZerar').hidden = $('ytPular').hidden = p !== 'toques';
}
export function abrirVideo() {
  jogo.som?.parar(0.2);
  jogo.ouvindo = null;
  jogo.estado = 'video';
  jogo.vd = null;
  $('menu').hidden = true;
  $('yt').hidden = false;
  $('ytLink').value = '';
  passo('link');
  dizerVideo('Cole o link de uma música. O jogo acha o ritmo sozinho, em silêncio.');
  $('ytLink').focus();
  filme.preparar().catch(e => jogo.estado === 'video' && !jogo.vd && dizerVideo(e.message));
}
export function fecharVideo() {
  filme.parar();
  jogo.vd = null;
  $('yt').hidden = true;
  irMenu();
}
const barra = v => {
  $('ytBarra').style.transform = `scaleX(${v.toFixed(3)})`;
};
/** Abre o vídeo do link, sem som, e procura o ritmo pelo título. */
export async function carregarVideo() {
  const id = idDoVideo($('ytLink').value);
  if (!id) {
    dizerVideo('Não reconheci esse link. Copie o endereço do vídeo, como youtube.com/watch?v=… ou youtu.be/…');
    return;
  }
  const ja = jogo.estante.find(r => r.video === id && r.marca);
  if (ja) {
    fecharVideo();
    G.musica = ja.id;
    usarVideo(ja);
    $('aviso').textContent = 'Você já tinha essa música.';
    return;
  }
  const vd = (jogo.vd = { id, toques: [], meta: 0, r: null, tocando: false, depois: null }),
    valendo = () => jogo.vd === vd;
  $('ytAbrir').disabled = true;
  dizerVideo('');
  passo('procurando');
  $('ytFalta').textContent = 'Procurando o ritmo…';
  barra(0.04);
  try {
    await filme.preparar();
    await filme.abrir(id);
    // título e duração só chegam com o player andando: ele anda mudo, e já baixa o começo da música
    filme.aquecer(id, 0, () => {}, valendo).catch(() => {});
    for (let i = 0; i < 100 && valendo() && !(filme.duracao > 1 && filme.temTitulo); i++) await new Promise(r => setTimeout(r, 100));
    if (!valendo()) return;
    const d = filme.duracao;
    if (d < 20) throw new Error(d ? 'O vídeo precisa ter pelo menos 20 segundos.' : 'O YouTube não respondeu. Tente de novo.');
    const titulo = filme.titulo,
      marca = await acharRitmo(titulo, filme.canal, d, v => valendo() && barra(0.1 + 0.9 * v));
    if (!valendo()) return;
    guardarVideo(id, titulo, d, marca);
  } catch (e) {
    if (!valendo()) return;
    jogo.vd = null;
    passo('link');
    dizerVideo(e.message);
  } finally {
    $('ytAbrir').disabled = false;
  }
}
/** Põe o vídeo na estante e volta ao menu com ele escolhido. @param {string} id @param {string} titulo @param {number} duracao @param {Marca|null} marca */
function guardarVideo(id, titulo, duracao, marca) {
  /** @type {Guardada} */ const r = {
    id: 'v' + id,
    densidade: 1,
    titulo,
    batidas: [],
    video: id,
    marca: marca ? { ...marca, inicio: 0 } : { inicio: 0, batida: 0.5, bpm: 120 },
    conhecida: !!marca,
    afinada: false,
    duracao,
    ajuste: 0
  };
  jogo.estante.unshift(r);
  if (jogo.estante.length > CABEM) esquecer(jogo.estante[jogo.estante.length - 1].id);
  G.musica = r.id;
  jogo.vd = null;
  $('yt').hidden = true;
  jogo.guardada = r;
  irMenu();
  usarVideo(r);
  const n = TOQUES[marca ? 0 : 1];
  $('aviso').textContent = marca
    ? `Ritmo encontrado: ${bpm(r.marca)} bpm. Na primeira corrida, toque ${n} vezes junto com a música para acertar a largada.`
    : `Não achei o ritmo pelo título. Na primeira corrida, toque ${n} vezes junto com a música e ele fica pronto.`;
}
const bpm = m => m.bpm.toFixed(m.bpm % 1 ? 1 : 0).replace('.', ',');

// ---------- toques: onde cai a batida ----------

/** Falta saber onde cai a batida desta música? */
export const precisaAfinar = () => !!jogo.guardada?.video && jogo.guardada.afinada === false && usaSua();
/** Toca a música e colhe os toques; no fim, chama `depois`. @param {()=>void} depois */
export function afinar(depois) {
  const r = jogo.guardada;
  if (!r?.video) return;
  jogo.som?.parar(0.2);
  jogo.ouvindo = null;
  jogo.estado = 'video';
  $('menu').hidden = true;
  $('yt').hidden = false;
  jogo.vd = { id: r.video, toques: [], meta: TOQUES[r.conhecida ? 0 : 1], r, tocando: true, depois };
  passo('toques');
  dizerVideo('Quando a batida entrar, toque junto com ela. Comece no 1: um, dois, três, quatro. É só uma vez por música.');
  mostrarToques();
  $('ytBater').focus();
  filme.volume(G.mudo ? 0 : G.vol);
  filme.tocar(r.video, 0);
}
function mostrarToques() {
  const { toques, meta } = jogo.vd,
    falta = meta - toques.length;
  $('ytNum').textContent = String(falta);
  $('ytConta').textContent = toques.length ? (falta === 1 ? 'falta 1' : `faltam ${falta}`) : 'toque aqui, no ritmo';
}
/** Um toque no ritmo, no instante do vídeo em que aconteceu. @param {number} carimbo */
export function baterVideo(carimbo) {
  const vd = jogo.vd;
  if (!vd?.tocando) return;
  if (!filme.andando) {
    filme.continuar(); // o toque é o gesto que o celular exige para soltar o som
    return;
  }
  const t = filme.tempo() - Math.max(0, Math.min(0.2, (performance.now() - carimbo) / 1000)),
    q = vd.toques,
    u = q[q.length - 1];
  if (q.length && t > u && t - u < 0.18) return;
  if (q.length && (t < u || t - u > 3)) q.length = 0; // pulou ou parou de tocar: começa de novo
  q.push(t);
  $('ytBater').animate([{ background: 'var(--acento)', transform: 'scale(1.05)' }, {}], 170);
  if (q.length < vd.meta) return mostrarToques();
  const certa = vd.r.conhecida ? encaixar(q, vd.r.marca) : doToque(q);
  if (certa) return concluir(certa);
  if (vd.r.conhecida) {
    // o andamento do catálogo não é o deste vídeo: vale o que a pessoa está marcando
    vd.r.conhecida = false;
    vd.meta = TOQUES[1];
    dizerVideo('Este vídeo tem outro andamento. Continue tocando.');
  } else {
    q.length = 0;
    dizerVideo('Os toques saíram irregulares. Tente de novo, um toque por batida.');
  }
  mostrarToques();
}
/** @param {Marca} marca */
function concluir(marca) {
  const { r, depois } = jogo.vd;
  filme.parar();
  Object.assign(r, { marca, afinada: true, ajuste: 0 });
  jogo.vd = null;
  $('yt').hidden = true;
  jogo.estado = 'menu';
  adotar([]);
  jogo.som?.efeito('pronto');
  depois();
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
  $('ytZerar').onclick = () => {
    if (!jogo.vd) return;
    jogo.vd.toques = [];
    mostrarToques();
    filme.ir(0);
  };
  $('ytPular').onclick = () => {
    if (!jogo.vd) return;
    jogo.vd.toques = [];
    mostrarToques();
    filme.ir(Math.min(filme.duracao - 25, filme.tempo() + 15));
  };
  $('ytBater').addEventListener('pointerdown', e => {
    e.preventDefault();
    baterVideo(e.timeStamp);
  });
  $('apagarSua').onclick = () => {
    const r = jogo.guardada;
    if (!r) return;
    esquecer(r.id);
    jogo.guardada = jogo.sua = null;
    G.musica = 'sorteio';
    salvar();
    irMenu(true);
  };
  addEventListener('paste', e => {
    const l = e.clipboardData?.getData('text') || '';
    if (jogo.estado !== 'menu' || !/youtu\.?be/i.test(l) || !idDoVideo(l) || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    ligarSom();
    abrirVideo();
    $('ytLink').value = l;
    carregarVideo();
  });
}
