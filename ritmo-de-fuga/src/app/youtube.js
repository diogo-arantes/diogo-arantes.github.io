/*
 * YOUTUBE — música por link: acha o ritmo em silêncio e, logo em seguida, pede uns toques para saber onde cai a batida.
 * Garante: o som vem sempre do player oficial; nada é baixado do vídeo nem gravado; nenhuma permissão é pedida; os toques são pedidos uma vez por música, no máximo `TOQUES[1]`, e nunca são recusados.
 * O navegador não deixa a página ouvir o vídeo: por isso o andamento vem de uma prévia da música, e o lugar da batida, da pessoa.
 * Nunca: mostra o player. Enquanto o ritmo é procurado, nada toca.
 */
import { $, G, filme, jogo, salvar } from './estado.js';
import { CABEM, adotar, esquecer, usaSua } from './musicas.js';
import { acharRitmo } from '../som/previa.js';
import { encaixar, marcaDosToques } from '../musica/marcada.js';
import { idDoVideo } from '../som/video.js';
import { irMenu } from './menu.js';
import { calarAmostra } from './amostra.js';
import { ligarSom } from './audio.js';

/** Toques pedidos quando o andamento já é conhecido, e quando não é. */ const TOQUES = [8, 15];

/** @param {Guardada} r */ export function usarVideo(r) {
  jogo.guardada = r;
  jogo.escuta = null;
  adotar([]);
  esquentarVideo();
}
/** Deixa o vídeo da música escolhida baixado e parado no começo, para a próxima largada; falhas ficam para quando a corrida começar. */
export function esquentarVideo() {
  const id = usaSua() && jogo.guardada?.video;
  if (id && !jogo.amostra)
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
  if (jogo.amostra) return calarAmostra(texto);
  if (jogo.musica?.video && (jogo.estado === 'jogando' || jogo.estado === 'pausa' || jogo.estado === 'volta')) {
    irMenu();
    $('aviso').textContent = texto;
  }
}
/** O que a tela mostra: o campo do link, a procura do ritmo ou os toques. @param {'link'|'procurando'|'toques'} p */
function passo(p) {
  $('yt').dataset.p = p;
  $('ytTit').textContent = p === 'toques' ? 'Toque no ritmo' : 'Música do YouTube';
  $('ytLinha').hidden = p === 'toques';
  $('ytOuvindo').hidden = p !== 'procurando';
  $('ytPasso').hidden = $('ytZerar').hidden = $('ytPular').hidden = p !== 'toques';
}
export function abrirVideo() {
  calarAmostra();
  jogo.estado = 'video';
  jogo.vd = null;
  $('menu').hidden = true;
  $('yt').hidden = false;
  $('ytLink').value = '';
  passo('link');
  dizerVideo('Cole o link de uma música.');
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
    if (precisaAfinar()) afinar(irMenu);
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
    marcarNova(id, titulo, d, marca);
  } catch (e) {
    if (!valendo()) return;
    jogo.vd = null;
    passo('link');
    dizerVideo(e.message);
  } finally {
    $('ytAbrir').disabled = false;
  }
}
/** Com o ritmo procurado, colhe os toques e só então põe a música na estante; quem desiste não fica com ela pela metade.
 *  @param {string} id @param {string} titulo @param {number} duracao @param {Marca|null} marca */
function marcarNova(id, titulo, duracao, marca) {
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
  pedirToques(r, () => {
    jogo.estante = [r, ...jogo.estante.filter(x => x.id !== r.id)];
    if (jogo.estante.length > CABEM) esquecer(jogo.estante[jogo.estante.length - 1].id);
    G.musica = r.id;
    jogo.guardada = r;
    irMenu();
    usarVideo(r);
    $('aviso').textContent = `Música pronta: ${bpm(r.marca)} bpm.`;
  });
}
const bpm = m => m.bpm.toFixed(m.bpm % 1 ? 1 : 0).replace('.', ',');

// ---------- toques: onde cai a batida ----------

/** Falta saber onde cai a batida desta música? */
export const precisaAfinar = () => !!jogo.guardada?.video && jogo.guardada.afinada === false && usaSua();
/** Refaz os toques da música escolhida; no fim, chama `depois`. @param {()=>void} depois */
export function afinar(depois) {
  const r = jogo.guardada;
  if (!r?.video) return;
  calarAmostra();
  pedirToques(r, () => {
    adotar([]);
    depois();
  });
}
/** Toca o vídeo do começo e colhe os toques. @param {Guardada} r @param {()=>void} depois chamado com `r.marca` já certa */
function pedirToques(r, depois) {
  jogo.som?.pararLaco(0.2);
  jogo.estado = 'video';
  $('menu').hidden = true;
  $('yt').hidden = false;
  jogo.vd = { id: r.video, toques: [], meta: TOQUES[r.conhecida ? 0 : 1], r, tocando: true, depois };
  passo('toques');
  dizerVideo(
    `${r.conhecida ? `Ritmo encontrado: ${bpm(r.marca)} bpm. ` : ''}Quando a batida entrar, toque ${jogo.vd.meta} vezes junto com ela, começando no 1. É só desta vez.`
  );
  mostrarToques();
  $('ytBater').focus();
  filme.volume(G.mudo ? 0 : G.vol);
  filme.tocar(/** @type {string} */ (r.video), 0);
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
  if (q.length < 3 && t - u > 3) q.length = 0; // um ou dois toques soltos na introdução não contam
  q.push(t);
  $('ytBater').animate([{ background: 'var(--acento)', transform: 'scale(1.05)' }, {}], 170);
  if (q.length < vd.meta) return mostrarToques();
  if (vd.meta < TOQUES[1] && !encaixar(q, vd.r.marca)) {
    // o andamento achado não bate com o que a pessoa ouve: os toques que faltam até o limite resolvem
    vd.meta = TOQUES[1];
    dizerVideo('Continue tocando, só mais um pouco.');
    return mostrarToques();
  }
  concluir(marcaDosToques(q, vd.r.conhecida ? vd.r.marca : null));
}
/** @param {Marca} marca */
function concluir(marca) {
  const { r, depois } = jogo.vd;
  filme.parar();
  Object.assign(r, { marca, afinada: true, ajuste: 0 });
  jogo.vd = null;
  $('yt').hidden = true;
  jogo.estado = 'menu';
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
