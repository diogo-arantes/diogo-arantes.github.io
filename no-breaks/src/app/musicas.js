/*
 * MUSICAS — qual música vale agora: sorteada, da fase, pronta ou da estante da pessoa.
 * Garante: `G.musica` é a única escolha ('sorteio', 'fase', 'p:ID' ou o id da estante) e só muda quando a pessoa troca; arquivos ficam só no IndexedDB deste navegador.
 * Nunca: analisa áudio (isso é de musica/ouvir.js).
 */
import { calarAmostra, pedirAmostra, tocarAmostra } from './amostra.js';
import { carregarTema } from './tema.js';
import { $, CHAVE, G, jogo, noMenu, salvar } from './estado.js';
import { compor } from '../musica/compor.js';
import { desenharMenu, vitrine } from './menu.js';
import { ligarSom } from './audio.js';
import { marcada } from '../musica/marcada.js';
import { ouvir } from '../musica/ouvir.js';
import { PRONTAS, pronta } from '../musica/prontas.js';
import { cortarDaPessoa, cortarPronta } from '../musica/corte.js';
import { temaDaFuga } from '../jogo/fuga-perfeita.js';
import { usarVideo } from './youtube.js';

// ---------- escolha ----------

/** A escolha já com o sorteio resolvido: 'fase', 'p:ID' ou o id da estante. */
export const valendo = () => (G.musica === 'sorteio' ? jogo.sorteada : G.musica);
/** A música é da estante da pessoa e já está carregada. */
export const usaSua = () => !!jogo.sua && jogo.guardada?.id === valendo();
const idPronta = () => (valendo().startsWith('p:') && prontas.has(valendo().slice(2)) ? valendo().slice(2) : '');

/** @type {Record<string, Musica>} */ const compostas = {};
/** Prontas já decodificadas, da mais antiga à mais nova; cada uma ocupa uns 35 MB de memória. @type {Map<string, Musica>} */ const prontas =
  new Map();

/** @param {Fase} f @returns {Musica} */
export const musicaDa = f => {
  const p = idPronta(),
    m = usaSua() ? jogo.sua : p ? prontas.get(p) : (compostas[f.id] = compostas[f.id] || compor(f.id, f.receita));
  m.densidade = G.setas;
  return m;
};
/** Chave de recorde: cada combinação de fase, música, quantidade de setas e modo tem o seu. @param {Fase} f */
export const chaveRec = f => {
  const p = idPronta();
  return `${f.id}${usaSua() ? ':' + jogo.sua.titulo : p ? ':' + p : ''}${G.setas === 1 ? '' : '×' + G.setas}/${G.modo}`;
};
// ---------- músicas prontas ----------

/** @type {Record<string, any>|null} */ let grades = null;
/** Áudios em base64 que já chegaram, por id: cada arquivo de `faixas/` põe o seu aqui e ele sai assim que é decodificado. */
const chegou = /** @type {Record<string,string>} */ (/** @type {any} */ (window).RF_FAIXAS = {});
/** Letras de uma faixa, por alto: serve só para a barra da abertura andar. */ const TAMANHO = 6.2e5;
/** Quem quer saber quanto da faixa já chegou. @type {(parte:number)=>void} */ let aoChegar = () => {};
/** Cada música é um arquivo à parte, carregado só quando vai tocar. @param {string} id @returns {Promise<string>} */
const textoDoAudio = async id => {
  const url = `faixas/${id}.js?v=${/** @type {any} */ (document.querySelector('meta[name="rf-faixas"]'))?.content || 0}`;
  if (location.protocol.startsWith('http'))
    try {
      const r = await fetch(url);
      if (!r.ok || !r.body) throw new Error('faixa não chegou');
      const leitor = r.body.getReader(),
        tradutor = new TextDecoder();
      let s = '';
      for (let p = await leitor.read(); !p.done; p = await leitor.read()) {
        s += tradutor.decode(p.value, { stream: true });
        aoChegar(Math.min(0.97, s.length / TAMANHO));
      }
      return s.slice(s.indexOf('="') + 2, s.lastIndexOf('"'));
    } catch {
      /* tenta como script */
    }
  return porScript(id, url);
};
/** O arquivo da faixa também é um script, para funcionar com a página aberta do disco. @param {string} id @param {string} url @returns {Promise<string>} */
const porScript = (id, url) =>
  new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => {
      const a = chegou[id];
      delete chegou[id];
      s.remove();
      a ? ok(a) : no(new Error('faixa vazia'));
    };
    s.onerror = () => {
      s.remove();
      no(new Error('faixa não chegou'));
    };
    document.head.append(s);
  });
/** @type {Map<string, Promise<void>>} */ const abrindo = new Map();
/** Decodifica uma pronta e a deixa em memória (guarda as duas últimas). @param {string} id */
function abrirPronta(id) {
  if (prontas.has(id)) return Promise.resolve();
  if (!abrindo.has(id))
    abrindo.set(
      id,
      prepararPronta(id).finally(() => abrindo.delete(id))
    );
  return /** @type {Promise<void>} */ (abrindo.get(id));
}
/** Baixa e decodifica um arquivo de faixas/. @param {string} id @returns {Promise<AudioBuffer>} */
export async function decodificar(id) {
  const bin = atob((await textoDoAudio(id)).trim()),
    bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new OfflineAudioContext(2, 1, 44100).decodeAudioData(bytes.buffer);
}
/** @param {string} id */
async function prepararPronta(id) {
  const audio = await decodificar(id);
  grades = grades || JSON.parse($('grades').textContent);
  prontas.set(id, pronta(id, grades[id], audio));
  for (const velho of prontas.keys()) if (prontas.size > 2 && 'p:' + velho !== valendo()) prontas.delete(velho);
}
/** Enquanto a música escolhida não chega. O JOGAR AGORA não trava: ele sabe esperar e tem plano B. */
const travar = v => {
  for (const i of ['fugir', 'subir']) $(i).disabled = v;
};
let vezMusica = 0;
/** Carrega a música que está valendo, se for pronta, e atualiza a vitrine. */
async function carregarValendo() {
  const v = valendo(),
    vez = ++vezMusica;
  if (!v.startsWith('p:') || idPronta()) return mostrarNova();
  $('aviso').textContent = 'Carregando a música…';
  travar(true);
  try {
    await abrirPronta(v.slice(2));
  } catch {
    if (vez === vezMusica) {
      // sem a faixa, toca o tema da pista, que não depende de arquivo; a escolha da pessoa fica guardada
      if (G.musica === 'sorteio') jogo.sorteada = 'fase';
      else G.musica = 'fase';
      $('aviso').textContent = 'Essa música não chegou. Confira a internet e escolha de novo.';
    }
  }
  if (vez !== vezMusica) return;
  if (idPronta()) $('aviso').textContent = '';
  travar(false);
  mostrarNova();
}
function mostrarNova() {
  if (!noMenu()) return;
  desenharMenu();
  vitrine();
  tocarAmostra();
}

// ---------- versão curta, para a Fuga Perfeita ----------

/** Último corte feito: o áudio de um só ocupa uns 26 MB. @type {{de:any, musica:Musica}|null} */ let corte = null;
/** @param {string} id 'tema', 'sua' ou o id de uma pronta @returns {Promise<Musica>} */
export async function musicaCurta(id) {
  if (id === 'tema') return temaDaFuga();
  if (id !== 'sua') await abrirPronta(id);
  const de = id === 'sua' ? jogo.sua : prontas.get(id);
  if (!de) throw new Error('música ausente');
  if (corte?.de !== de) corte = { de, musica: id === 'sua' ? cortarDaPessoa(de) : cortarPronta(id, grades[id], de.audio) };
  return corte.musica;
}

// ---------- sorteio ----------

/** A música da primeira corrida de quem não escolheu nenhuma; as seguintes saem do sorteio. */ const PRIMEIRA = 'p:no_brakes';
const SORTEAVEIS = ['fase', ...PRONTAS.map(p => 'p:' + p.id)];
/** Próxima música do sorteio, nunca igual à anterior; as prontas têm preferência sobre o tema da fase. */
const sortear = () => {
  const v = [...SORTEAVEIS, ...SORTEAVEIS.slice(1)].filter(x => x !== G.ultima);
  G.ultima = v[Math.floor(Math.random() * v.length)];
  salvar();
  return G.ultima;
};
/** Deixa a próxima sorteada decodificada enquanto a pessoa lê o resultado. */
export function prepararSorteio() {
  if (G.musica !== 'sorteio' || jogo.proxima) return;
  jogo.proxima = sortear();
  if (jogo.proxima.startsWith('p:')) abrirPronta(jogo.proxima.slice(2)).catch(() => (jogo.proxima = 'fase'));
}
/** Passa para a próxima sorteada. Devolve quando ela puder tocar. */
export async function virarSorteio() {
  if (G.musica !== 'sorteio') return;
  jogo.sorteada = jogo.proxima || sortear();
  jogo.proxima = '';
  await carregarValendo();
}

/** Espera o tema das telas, que toca assim que a abertura sai. @param {(parte:number)=>void} aoAndar 0 a 1 */
export async function carregarAbertura(aoAndar) {
  aoChegar = aoAndar;
  await carregarTema();
  aoChegar = () => {};
}

// ---------- música da pessoa ----------

/** Uma transação no banco do navegador; cada música é um registro com a grade pronta. */
const banco = (modo, acao) =>
  new Promise((ok, erro) => {
    const a = indexedDB.open(CHAVE, 1);
    a.onupgradeneeded = () => a.result.createObjectStore('musica');
    a.onerror = () => erro(a.error);
    a.onsuccess = () => {
      const r = acao(a.result.transaction('musica', modo).objectStore('musica'));
      r.onsuccess = () => {
        ok(r.result);
        a.result.close();
      };
      r.onerror = () => erro(r.error);
    };
  });
/** Sem espaço ou sem permissão, vale só nesta visita. @param {Guardada} r */
export const guardar = r => {
  banco('readwrite', s => s.put(r, r.id)).catch(() => {});
};
/** @param {string} id */
export const esquecer = id => {
  jogo.estante = jogo.estante.filter(r => r.id !== id);
  banco('readwrite', s => s.delete(id)).catch(() => {});
};
export const CABEM = 20;
/** Versão do motor que lê a batida; mudar faz as músicas já guardadas serem ouvidas de novo. */ const GRADE = 3;

/** Lê o arquivo, acha a batida e já troca a pista. Com `salva`, reaproveita a grade guardada. @param {Blob} arq @param {Guardada|null} [salva] */
async function importar(arq, salva = null) {
  const vez = ++vezMusica,
    titulo = salva?.titulo || /** @type {File} */ (arq.name || 'Sua música').replace(/\.[^.]+$/, '');
  $('aviso').textContent = salva ? `Carregando ${titulo}…` : `Ouvindo ${titulo} para achar a batida…`;
  travar(true);
  try {
    const audio = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await arq.arrayBuffer());
    await new Promise(r => setTimeout(r, 40)); // deixa o aviso aparecer antes da análise
    if (vez !== vezMusica) return;
    const escuta = ouvir(audio),
      igual = jogo.estante.findIndex(r => r.titulo === titulo),
      id = igual < 0 ? 'm' + Date.now().toString(36) : jogo.estante[igual].id,
      reg = salva || { id, arquivo: arq, titulo, batidas: escuta.batidas, densidade: 1, grade: GRADE };
    if (reg.grade !== GRADE) Object.assign(reg, { batidas: escuta.batidas, grade: GRADE }); // lida por um motor antigo: ouve de novo
    jogo.escuta = escuta;
    jogo.guardada = reg;
    if (igual < 0) jogo.estante.unshift(reg);
    else jogo.estante[igual] = reg;
    if (jogo.estante.length > CABEM) esquecer(jogo.estante[jogo.estante.length - 1].id);
    $('aviso').textContent = salva ? '' : 'Pista pronta. O arquivo fica só neste navegador.';
    adotar(reg.batidas);
  } catch (e) {
    if (vez !== vezMusica) return;
    calarAmostra();
    if (!usaSua()) {
      G.musica = 'fase';
      desenharMenu();
    }
    $('aviso').textContent = e instanceof DOMException ? 'Não consegui ler esse arquivo. Tente um MP3, WAV, M4A ou OGG.' : e.message;
  }
  travar(false);
}
/** Monta a música carregada com esta grade e mostra a pista. @param {number[]} batidas */
export function adotar(batidas) {
  const g = jogo.guardada;
  if (!g || (!jogo.escuta && !g.video)) return;
  g.batidas = batidas;
  guardar(g);
  jogo.sua =
    g.video && g.marca
      ? marcada(g.titulo, g.marca, g.duracao || 180, g.video)
      : /** @type {Escuta} */ (jogo.escuta).montar(batidas, g.titulo);
  G.musica = g.id;
  salvar();
  mostrarNova();
}

/** Troca a música escolhida: 'sorteio', 'fase', 'p:ID' ou um id da estante. @param {string} id */
export function trocarMusica(id) {
  const r = jogo.estante.find(x => x.id === id);
  if (id !== 'sorteio' && id === G.musica && (!r || usaSua())) {
    if (!$('fugir').disabled) tocarAmostra(); // ainda chegando, ela toca sozinha quando chegar
    return;
  }
  vezMusica++;
  travar(false);
  $('aviso').textContent = '';
  G.musica = r || id === 'sorteio' || id.startsWith('p:') ? id : 'fase';
  salvar();
  desenharMenu();
  if (id === 'sorteio') virarSorteio();
  else if (r?.video) usarVideo(r);
  else if (r && jogo.guardada?.id !== id) importar(/** @type {Blob} */ (r.arquivo), r);
  else carregarValendo();
}

/** Lê a estante guardada; registros antigos não têm id nem densidade. */
async function abrirEstante() {
  const v = await banco('readonly', s => s.getAll()),
    k = await banco('readonly', s => s.getAllKeys());
  jogo.estante.push(
    ...v
      .map((r, i) => ({ densidade: 1, ...r, id: String(k[i]) }))
      .filter(r => (r.arquivo || r.video) && !jogo.estante.some(x => x.id === r.id))
      .reverse()
  );
}

/** Liga os elementos da página a este módulo e carrega a música escolhida na última visita. */
export function iniciar() {
  $('arquivo').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    pedirAmostra();
    importar(f);
  });
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer?.files[0];
    if (f && jogo.estado === 'menu') importar(f);
  });
  $('subir').onclick = () => {
    ligarSom();
    $('arquivo').click();
  };
  $('musica').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    pedirAmostra();
    trocarMusica(b.dataset.m);
  });
  $('setas').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    ligarSom().efeito('clique', 2);
    G.setas = +b.dataset.n;
    salvar();
    desenharMenu();
    vitrine();
  });
  if (G.musica === 'sorteio') jogo.proxima = G.ultima = PRIMEIRA;
  // o tema das telas vem primeiro; a música da corrida, bem maior, só depois dele
  carregarTema()
    .catch(() => {})
    .then(() => {
      if (jogo.proxima) virarSorteio();
      else if (G.musica.startsWith('p:')) carregarValendo();
    });
  abrirEstante()
    .catch(() => {}) // sem IndexedDB: nada guardado
    .then(() => {
      const r = jogo.estante.find(x => x.id === G.musica);
      if (!r && !['sorteio', 'fase'].includes(G.musica) && !G.musica.startsWith('p:')) trocarMusica('sorteio');
      else if (jogo.estado === 'menu') desenharMenu();
      if (r && !jogo.sua) r.video ? usarVideo(r) : importar(r.arquivo, r);
    });
}
