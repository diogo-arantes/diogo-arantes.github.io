/*
 * YOUTUBE — tela de link: abre o vídeo, detecta a batida sozinha e, se não der, colhe os toques da pessoa. Também mostra ou oculta o vídeo na corrida.
 * Garante: o som vem sempre do player oficial; nada é baixado nem gravado; sem permissão para ouvir, marcar à mão continua funcionando; um vídeo parado nunca fica oculto.
 * Nunca: pede permissão sem um clique da pessoa.
 */
import { $, G, filme, jogo, mundo, salvar } from './estado.js';
import { CABEM, adotar, esquecer, usaSua } from './musicas.js';
import { doToque } from '../musica/marcada.js';
import { idDoVideo } from '../som/video.js';
import { irMenu } from './menu.js';
import { ligarSom } from './audio.js';
import { modoDeOuvir, pedirSom, soltar } from '../som/captura.js';
import { detectar, firme } from './detectar.js';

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
const COMO = {
  aba: 'Cole o link de uma música. O navegador vai pedir para ouvir esta aba: aceite com o áudio marcado, e a batida sai sozinha em 15 segundos.',
  microfone:
    'Cole o link de uma música. O navegador vai pedir o microfone: deixe o volume alto e sem fone (nesse modo a música toca, porque é o microfone que ouve), e a batida sai sozinha em 15 segundos.',
  '': 'Cole o link de uma música, toque o vídeo e marque o ritmo junto com ele.'
};
const A_MAO = 'Toque o vídeo e, quando a batida entrar, marque o ritmo junto com ela. Comece no 1 do compasso (um, dois, três, quatro).';
export function abrirVideo(r = null) {
  jogo.som?.parar(0.2);
  jogo.ouvindo = null;
  jogo.estado = 'video';
  jogo.vd = null;
  $('menu').hidden = true;
  $('yt').hidden = false;
  $('ytLink').value = r?.video ? 'https://youtu.be/' + r.video : '';
  $('ytApagar').hidden = !r;
  $('video').className = 'preparo';
  passo('link');
  dizerVideo(COMO[modoDeOuvir()]);
  if (r) carregarVideo(false);
  else {
    $('ytLink').focus();
    filme.preparar().catch(e => jogo.estado === 'video' && !jogo.vd && dizerVideo(e.message)); // avisa cedo, antes de pedir qualquer permissão
  }
}
export function fecharVideo() {
  filme.parar();
  jogo.vd = null;
  $('yt').hidden = true;
  $('video').className = '';
  irMenu();
}
/** Durante a escuta a tela fica só com a barra; o vídeo continua no lugar, transparente. @param {boolean} sim */
function soBarra(sim) {
  $('video').classList.toggle('oculto', sim);
  $('yt').classList.toggle('escuta', sim);
}
/** O que a tela mostra: só o link, a escuta em andamento ou a marcação. @param {'link'|'ouvindo'|'marcar'} p */
function passo(p) {
  soBarra(p === 'ouvindo');
  $('ytPasso').hidden = p !== 'marcar';
  $('ytOuvindo').hidden = p !== 'ouvindo';
  $('ytUsar').hidden = $('ytZerar').hidden = p !== 'marcar';
  $('ytDetectar').hidden = p !== 'marcar' || !modoDeOuvir();
  $('ytMao').hidden = p !== 'ouvindo';
}
/** Abre o vídeo do link; com `sozinho`, já ouve a música e acha a batida. Chame direto do clique, por causa da permissão. @param {boolean} [sozinho] */
export async function carregarVideo(sozinho = true) {
  const id = idDoVideo($('ytLink').value);
  if (!id) {
    dizerVideo('Não reconheci esse link. Copie o endereço do vídeo, como youtube.com/watch?v=… ou youtu.be/…');
    return;
  }
  const ja = jogo.estante.find(r => r.video === id && r.marca);
  if (sozinho && ja) {
    fecharVideo();
    G.musica = ja.id;
    usarVideo(ja);
    $('aviso').textContent = 'Você já tinha essa música. A pista está pronta.';
    return;
  }
  const modo = sozinho ? modoDeOuvir() : '';
  let stream = null;
  dizerVideo('Abrindo o player…');
  $('ytAbrir').disabled = true;
  try {
    await filme.preparar();
    if (modo) stream = await pedirSom(modo).catch(() => null);
    if (stream) {
      passo('ouvindo');
      mostrarEscuta({ tipo: 'abrindo', falta: 0, feito: 0 });
      dizerVideo('');
    }
    await filme.abrir(id);
    if (jogo.estado !== 'video') return soltar(stream);
    jogo.vd = { id, toques: [], marca: null };
    mostrarToques();
    if (stream) escutar(stream, modo);
    else {
      passo('marcar');
      dizerVideo(modo ? `Sem a permissão para ouvir, a batida fica por sua conta. ${A_MAO}` : A_MAO);
      $('ytBater').focus();
    }
  } catch (e) {
    soltar(stream);
    passo('link');
    dizerVideo(e.message);
  }
  $('ytAbrir').disabled = false;
}
/** Ouve o vídeo aberto e, se a batida for firme, já monta a pista. @param {MediaStream} stream @param {Modo} modo */
async function escutar(stream, modo) {
  const vd = jogo.vd;
  vd.ouvindo = true;
  passo('ouvindo');
  mostrarEscuta({ tipo: 'abrindo', falta: 0, feito: 0 });
  dizerVideo('');
  try {
    // o vídeo só informa a duração depois de começar
    filme.ir(0);
    for (let i = 0; i < 60 && filme.duracao < 1 && jogo.vd === vd; i++) await new Promise(r => setTimeout(r, 250));
    if (jogo.vd !== vd) return soltar(stream);
    if (filme.duracao < 40) throw new Error('Para detectar sozinho, o vídeo precisa ter pelo menos 40 segundos.');
    const a = await detectar(stream, modo, mostrarEscuta, () => jogo.vd === vd && vd.ouvindo);
    if (jogo.vd !== vd) return;
    vd.ouvindo = false;
    if (!a) {
      passo('marcar');
      dizerVideo(A_MAO);
      return;
    }
    vd.marca = a.marca;
    if (firme(a)) return usarMarca();
    passo('marcar');
    mostrarToques();
    dizerVideo('Achei uma batida, mas sem firmeza. Dá para usar assim, detectar de novo ou marcar o ritmo você mesmo.');
  } catch (e) {
    soltar(stream);
    if (jogo.vd !== vd) return;
    vd.ouvindo = false;
    filme.parar();
    passo('marcar');
    dizerVideo(`${e.message} Você também pode marcar o ritmo: toque junto com a batida, começando no 1.`);
  }
}
/** @param {Andamento} a */
function mostrarEscuta(a) {
  soBarra(a.tipo !== 'parado'); // o vídeo só reaparece se a pessoa precisar apertar o play
  $('ytBarra').style.transform = `scaleX(${a.feito.toFixed(3)})`;
  $('ytFalta').textContent = {
    abrindo: 'Abrindo a música…',
    ouvindo: a.falta === 1 ? 'Ouvindo. Falta 1 segundo' : `Ouvindo. Faltam ${a.falta} segundos`,
    pensando: 'Achando a batida…',
    parado: 'Aperte o play no vídeo para eu ouvir'
  }[a.tipo];
}
/** Detecta de novo no vídeo já aberto. */
async function detectarDeNovo() {
  const modo = modoDeOuvir(),
    stream = await pedirSom(modo).catch(() => null);
  if (!jogo.vd) return soltar(stream);
  if (stream) escutar(stream, modo);
  else
    dizerVideo(
      modo === 'aba'
        ? 'Preciso da permissão com o áudio desta aba marcado para detectar sozinho.'
        : 'Preciso da permissão do microfone para detectar sozinho.'
    );
}

function mostrarToques() {
  const n = jogo.vd?.toques.length || 0,
    m = jogo.vd?.marca;
  $('ytBpm').textContent = m ? m.bpm.toFixed(m.bpm % 1 ? 1 : 0).replace('.', ',') + ' bpm' : '';
  $('ytConta').textContent =
    n < 8
      ? m && !n
        ? 'detectados'
        : `${n} de 8 toques`
      : !m
        ? 'Toques irregulares: continue no ritmo'
        : n < 24
          ? `${n} toques. Quanto mais, mais exato`
          : `${n} toques. Ótimo`;
  $('ytUsar').disabled = !m;
}
/** Um toque no ritmo, no instante do vídeo em que aconteceu. @param {number} carimbo */
export function baterVideo(carimbo) {
  if (!jogo.vd || jogo.vd.ouvindo) return;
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
  jogo.vd.marca = doToque(q); // o primeiro toque já troca a batida detectada pela da pessoa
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
  $('aviso').textContent =
    `Pista pronta em ${r.marca.bpm.toFixed(r.marca.bpm % 1 ? 1 : 0).replace('.', ',')} bpm. Se as setas saírem do ritmo, use Marcar batida.`;
}

// ---------- vídeo na corrida ----------

/** Mostra ou oculta o vídeo e arruma o painel em volta. Oculto, ele continua tocando; se parar, reaparece (ver laco.js). */
export function arrumarVideo() {
  const tem = !!jogo.musica?.video,
    mostra = tem && G.verVideo;
  document.body.classList.toggle('temvideo', tem);
  document.body.classList.toggle('comvideo', mostra);
  $('video').classList.toggle('oculto', tem && !mostra);
  mundo.verEspelho = !mostra;
  $('verVideo').setAttribute('aria-pressed', String(mostra));
  $('verVideo').querySelector('span').textContent = mostra ? 'Ocultar vídeo' : 'Mostrar vídeo';
}
export function alternarVideo() {
  if (!jogo.musica?.video) return;
  G.verVideo = !G.verVideo;
  salvar();
  arrumarVideo();
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  filme.aoFalhar = falhaVideo;
  $('ytNovo').onclick = () => {
    ligarSom();
    abrirVideo();
  };
  $('ytAbrir').onclick = () => carregarVideo();
  $('ytDetectar').onclick = detectarDeNovo;
  $('ytMao').onclick = () => {
    if (jogo.vd) jogo.vd.ouvindo = false;
  };
  $('verVideo').addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    alternarVideo();
  });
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
