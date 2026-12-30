/*
 * CLIPE — o replay em vídeo 9:16, com placar, nome do jogo e convite; mostra, grava, baixa e compartilha.
 * Garante: o vídeo nasce e fica no aparelho; música da pessoa só entra no arquivo se ela disser que pode usá-la, e música do YouTube nunca entra.
 * Nunca: envia nada sozinho.
 */
import { $, G, jogo, num } from '../app/estado.js';
import { guardar } from '../app/musicas.js';
import { REGIOES } from '../cena/regioes.js';
import { ALT, DURA, LARG, encerrar, melhorTrecho, rodar, temFita } from './replay.js';
import { baixar, podeMandar } from './arquivo.js';

const FORMATOS = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm'
];
/** Segundos finais com o convite por cima. */ const CONVITE = 2.2;
const podeGravar = () =>
  !!(/** @type {any} */ (globalThis).MediaRecorder && HTMLCanvasElement.prototype.captureStream && jogo.corrida?.musica.duracao);
const ehDaPessoa = () => jogo.corrida.musica.id === 'sua';
/** A música pode ir dentro do arquivo? As do jogo foram feitas para ele. */
const levaMusica = () => !jogo.corrida.musica.video && (!ehDaPessoa() || !!jogo.guardada?.minha);

/** Textos que aparecem por cima do vídeo: o painel avisa por aqui. */
const faixas = { grande: { s: '', sub: '', em: -9 }, juizo: { s: '', cor: '', em: -9 } };
export const legendar = (tipo, s, extra) => {
  if (jogo.filmando) faixas[tipo] = { s, sub: extra, cor: extra, em: performance.now() / 1000 };
};

/** Desenha a cena com placar, textos, música e placa em volta. @param {any} f @param {number} t */
function compor(f, t) {
  const P = f.P,
    g = f.g,
    R = REGIOES[jogo.corrida.fase.regiao],
    fonte = (px, peso = 800, estilo = 'italic') => (g.font = `${estilo} ${peso} ${px}px "Barlow Condensed", sans-serif`),
    texto = (s, x, y, cor, borda = 0) => {
      if (borda) {
        g.lineWidth = borda;
        g.strokeStyle = R.painel;
        g.lineJoin = 'round';
        g.strokeText(s, x, y);
      }
      g.fillStyle = cor;
      g.fillText(s, x, y);
    };
  g.drawImage($('tela'), 0, 0, LARG, ALT);
  g.textBaseline = 'alphabetic';
  // placar
  g.textAlign = 'left';
  g.fillStyle = R.painel;
  g.fillRect(36, 44, 300, 116);
  fonte(76);
  texto(num(P.pontos), 56, 114, R.papel);
  fonte(30, 600, 'normal');
  texto(P.combo ? `Combo ${P.combo}` : 'Sem combo', 58, 148, R.papel);
  g.fillStyle = R.acento;
  g.fillRect(336, 44, 116, 116);
  g.textAlign = 'center';
  fonte(66);
  texto('x' + P.multiplicador * P.fator, 394, 124, R.painel);
  g.textAlign = 'right';
  fonte(44);
  texto('Ritmo de Fuga', LARG - 36, 88, R.papel, 9);
  fonte(27, 600, 'normal');
  if (levaMusica()) texto('♪ ' + jogo.corrida.musica.titulo.slice(0, 26), LARG - 36, 124, R.papel, 7);
  // chefe
  if (P.chefe) {
    const v = P.chefe.vida / P.chefe.dados.vida;
    g.fillStyle = R.painel;
    g.fillRect(110, 186, 500, 26);
    g.fillStyle = '#ff3b4e';
    g.fillRect(114, 190, 492 * v, 18);
  }
  // textos do momento
  const ag = performance.now() / 1000,
    G1 = faixas.grande,
    J = faixas.juizo;
  g.textAlign = 'center';
  if (ag - G1.em < 1.1) {
    const k = ag - G1.em,
      esc = k < 0.12 ? 2 - (k / 0.12) * 1 : 1;
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, k * 12, (1.1 - k) * 5));
    g.translate(LARG / 2, 330);
    g.rotate(-0.05);
    g.scale(esc, esc);
    fonte(118);
    texto(G1.s, 0, 0, R.febre[1], 18);
    fonte(40, 700);
    texto(G1.sub || '', 0, 46, R.papel, 10);
    g.restore();
  }
  if (ag - J.em < 0.55) {
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, (0.55 - (ag - J.em)) * 6));
    fonte(74);
    texto(J.s, LARG / 2, 1090, J.cor?.startsWith('#') ? J.cor : J.cor === 'var(--papel)' ? R.papel : R.acento, 14);
    g.restore();
  }
  // assinatura e, no fim, o convite com o resultado da corrida inteira
  const c = t - (f.ate - CONVITE);
  if (c > 0) {
    const k = Math.min(1, c / 0.25);
    g.fillStyle = R.painel;
    g.fillRect(0, ALT - 250 * k, LARG, 250);
    fonte(78);
    texto(`${num(f.final.pontos)} pontos`, LARG / 2, ALT - 250 * k + 96, R.acento);
    fonte(46);
    texto('Me passa se conseguir', LARG / 2, ALT - 250 * k + 152, R.papel);
    fonte(30, 600, 'normal');
    texto(`Ritmo de Fuga  ·  ${jogo.corrida.titulo}`, LARG / 2, ALT - 250 * k + 200, R.papel);
  } else {
    fonte(34, 700);
    texto(`${P.carro.nome}  ·  ${G.placa}`, LARG / 2, ALT - 44, R.papel, 9);
  }
}

/** Grava um trecho. Resolve com o arquivo, ou null se foi interrompido. @param {number} t0 @returns {Promise<File|null>} */
function gravar(t0) {
  return new Promise((ok, erro) => {
    const tela = $('gravura'),
      stream = tela.captureStream(30),
      tipo = FORMATOS.find(q => MediaRecorder.isTypeSupported(q)) || '',
      pedacos = [];
    /** @type {MediaRecorder|null} */ let r = null;
    let vale = false;
    rodar({
      t0,
      aoQuadro: compor,
      aoFim: inteiro => {
        vale = inteiro;
        if (r && r.state !== 'inactive') setTimeout(() => r.stop(), inteiro ? 250 : 0);
        else ok(null);
      }
    });
    jogo.filmando.g = pincel();
    for (const faixa of jogo.som.capturar(levaMusica()).getAudioTracks()) stream.addTrack(faixa);
    try {
      r = new MediaRecorder(stream, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: 7e6, audioBitsPerSecond: 160000 });
    } catch (e) {
      erro(e);
      return;
    }
    r.ondataavailable = e => e.data.size && pedacos.push(e.data);
    r.onstop = () => {
      const mime = (r.mimeType || tipo || 'video/webm').split(';')[0];
      ok(vale ? new File(pedacos, `ritmo-de-fuga.${mime.includes('mp4') ? 'mp4' : 'webm'}`, { type: mime }) : null);
    };
    r.start(500);
  });
}
const pincel = () => {
  const tela = $('gravura');
  tela.width = LARG;
  tela.height = ALT;
  return tela.getContext('2d');
};

// ---------- tela de resultado ----------

/** @type {File|null} */ let pronto = null;
let endereco = '';
/** começo do trecho em exibição */ let trecho = 0;
/** @param {'convite'|'vendo'|'gravando'|'pronto'|'falhou'} estado */
const mostrar = estado => {
  $('filme').dataset.e = estado;
  $('filmeT').textContent = {
    convite: 'Seu melhor momento',
    vendo: `Replay de ${DURA} segundos`,
    gravando: 'Gravando o seu melhor momento…',
    pronto: 'Vídeo pronto',
    falhou: 'O vídeo não saiu. A imagem e o desafio funcionam sem ele.'
  }[estado];
  $('filmeGravar').hidden = !podeGravar();
  $('minhaL').hidden = !ehDaPessoa() || !!jogo.corrida.musica.video;
  $('minha').checked = !!jogo.guardada?.minha;
};
/** Prepara a área do replay e, se a pessoa quiser, já começa a gravar. */
export function abrirFilme() {
  pronto = null;
  $('filme').hidden = !temFita();
  if ($('filme').hidden) return;
  trecho = melhorTrecho();
  mostrar('convite');
  if (G.filmar && podeGravar()) filmar();
}
/** Só assiste. @param {number} [t0] */
export function assistir(t0 = trecho) {
  trecho = t0;
  jogo.metricas.contar('replay');
  rodar({ t0, aoQuadro: compor, aoFim: () => jogo.estado === 'fim' && mostrar('convite') });
  jogo.filmando.g = pincel();
  mostrar('vendo');
}
async function filmar() {
  $('filmeV').removeAttribute('src');
  let arq = null;
  const espera = gravar(trecho);
  mostrar('gravando');
  try {
    arq = await espera;
  } catch {
    encerrar(false);
  }
  if (jogo.estado !== 'fim' || jogo.filmando) return;
  if (!arq || arq.size < 20000) return mostrar(arq ? 'falhou' : 'convite');
  pronto = arq;
  URL.revokeObjectURL(endereco);
  endereco = URL.createObjectURL(arq);
  $('filmeV').src = endereco;
  $('filmeMandar').hidden = !podeMandar(arq);
  mostrar('pronto');
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('filmeGravar').onclick = filmar;
  $('filmeVer').onclick = () => assistir();
  $('filmeParar').onclick = () => encerrar(false);
  $('filmeMandar').onclick = () => {
    if (!pronto) return;
    jogo.metricas.contar('clipe');
    navigator
      .share({ files: [pronto], title: 'Ritmo de Fuga', text: `Fiz ${num(jogo.P.pontos)} pontos em ${jogo.corrida.titulo}. Me passa?` })
      .catch(() => {});
  };
  $('filmeBaixar').onclick = async () => {
    if (!pronto) return;
    jogo.metricas.contar('clipe');
    const erro = await baixar(pronto);
    if (erro) $('filmeT').textContent = erro;
  };
  $('minha').onchange = () => {
    if (!jogo.guardada) return;
    jogo.guardada.minha = $('minha').checked;
    guardar(jogo.guardada);
  };
  document.addEventListener('visibilitychange', () => document.hidden && encerrar(false));
}
