/*
 * PREVIA — descobre o andamento de uma música pelo título do vídeo, em silêncio: procura no catálogo público do Deezer e analisa os 30 s de prévia oficial.
 * Garante: não pede permissão nenhuma, não toca nada e não guarda o áudio; devolve null quando não tem certeza de que é a mesma música.
 * Nunca: sabe em que instante do vídeo cai a primeira batida — isso vem dos toques da pessoa (ver musica/marcada.js).
 */
import { ouvir } from '../musica/ouvir.js';

const CATALOGO = 'https://api.deezer.com';
/** Milissegundos de paciência com a rede em cada passo. */ const PACIENCIA = 7000;
const prazo = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('demorou')), PACIENCIA))]);

let vez = 0;
/** O catálogo só responde a páginas por JSONP. @param {string} caminho @returns {Promise<any>} */
const pedir = caminho => {
  const nome = `rfCatalogo${++vez}`,
    s = document.createElement('script'),
    w = /** @type {any} */ (window);
  return prazo(
    new Promise((ok, no) => {
      w[nome] = ok;
      s.onerror = () => no(new Error('sem catálogo'));
      s.src = `${CATALOGO}${caminho}${caminho.includes('?') ? '&' : '?'}output=jsonp&callback=${nome}`;
      document.head.append(s);
    })
  ).finally(() => {
    s.remove();
    w[nome] = () => {}; // uma resposta atrasada cai no vazio
  });
};
const palavras = s =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
/** Enfeites que não fazem parte do nome da música. */
const ENFEITE =
  /\b(official|oficial|video ?clip|videoclipe|clipe|video|audio|lyrics?|letra|legendado|traducao|tradução|visuali[sz]er|remaster(ed)?|hd|hq|4k|mv|m\/v|full|topic|vevo)\b/gi;
/** Versões com outro andamento: o catálogo daria o ritmo errado. */
const OUTRA =
  /\b(slowed|sped ?up|speed ?up|nightcore|daycore|mashup|medley|cover|remix|ao vivo|live|acoustic|acustico|acústico|karaoke|set)\b/i;

/** O que procurar a partir do vídeo. @param {string} titulo @param {string} canal */
export const consulta = (titulo, canal) => {
  const t = titulo
      .replace(/[([{][^)\]}]*[)\]}]/g, m => (OUTRA.test(m) || /\b(ft|feat|part)\b/i.test(m) ? ' ' + m.slice(1, -1) + ' ' : ' '))
      .replace(ENFEITE, ' ')
      .replace(/[|"“”•#]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    c = canal
      .replace(/vevo$/i, '')
      .replace(ENFEITE, ' ')
      .replace(/\s*-\s*$/, '')
      .trim();
  return / [-–—] /.test(t) || !c ? t : `${c} ${t}`;
};
/**
 * A faixa do catálogo que é mesmo a do vídeo, ou null. @param {any[]} lista @param {string} titulo @param {string} canal @param {number} duracao do vídeo
 */
export const mesmaFaixa = (lista, titulo, canal, duracao) => {
  const tem = new Set([...palavras(titulo), ...palavras(canal.replace(/vevo$/i, ''))]),
    junto = palavras(titulo + ' ' + canal).join(''),
    parte = s => {
      const p = palavras(s);
      return p.length ? p.filter(x => tem.has(x) || (x.length > 3 && junto.includes(x))).length / p.length : 0;
    },
    muda = OUTRA.test(titulo);
  let melhor = null,
    nota = 0;
  for (const f of lista) {
    const nome = parte(f.title_short || f.title),
      quem = parte(f.artist?.name || '');
    if (nome < 0.75 || quem < 0.5 || (muda && !OUTRA.test(f.title)) || (!muda && OUTRA.test(f.title))) continue;
    const v = nome + quem + Math.max(0, 0.5 - Math.abs((f.duration || 0) - duracao) / 60);
    if (v > nota) [melhor, nota] = [f, v];
  }
  return melhor;
};
/** Força média de cada semicolcheia do compasso, de 0 a 1. @param {Compasso[]} compassos */
const desenho = compassos => {
  const v = Array(16).fill(0);
  for (const c of compassos) for (const g of c.golpes) v[g.passo] += g.forca / compassos.length;
  const topo = Math.max(...v) || 1;
  return v.map((y, i) => {
    const f = (0.95 * y) / topo;
    return i ? (f < 0.28 ? 0 : +f.toFixed(2)) : Math.max(0.8, +f.toFixed(2));
  });
};
/**
 * Andamento e desenho rítmico de uma prévia já decodificada, ou null se a batida não for firme e constante.
 * @param {import('../musica/espectro.js').Audio} a
 *
 * @typedef {{inicio:number, batida:number, bpm:number, padrao?:number[]}} Marca  segundos da música; padrao = força média de cada semicolcheia do compasso, 0 a 1.
 * @returns {Marca|null}
 */
export const ritmoDa = a => {
  const e = ouvir(a, 6);
  if (!e.constante || e.nitidez < 0.8) return null;
  const v = e.batidas,
    b = (v[v.length - 1] - v[0]) / (v.length - 1),
    inteiro = Math.round(60 / b),
    batida = Math.abs(60 / b - inteiro) < 0.2 ? 60 / inteiro : b; // música gravada com metrônomo tem bpm inteiro
  return { inicio: v[0], batida, bpm: +(60 / batida).toFixed(2), padrao: desenho(e.montar(v, '').compassos) };
};
/**
 * @param {string} titulo @param {string} canal @param {number} duracao do vídeo, em segundos @param {(parte:number)=>void} aoAndar 0 a 1
 * @returns {Promise<Marca|null>} só andamento e desenho valem: `inicio` é o da prévia, não o do vídeo
 */
export async function acharRitmo(titulo, canal, duracao, aoAndar) {
  try {
    aoAndar(0.15);
    const r = await pedir(`/search?limit=12&q=${encodeURIComponent(consulta(titulo, canal))}`),
      f = mesmaFaixa(r?.data || [], titulo, canal, duracao);
    if (!f?.preview) return null;
    aoAndar(0.4);
    const bytes = await prazo(fetch(f.preview).then(x => (x.ok ? x.arrayBuffer() : Promise.reject(new Error('sem prévia'))))),
      audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes);
    aoAndar(0.7);
    await new Promise(ok => setTimeout(ok, 40)); // a barra aparece antes da conta
    const m = ritmoDa(audio);
    aoAndar(1);
    return m;
  } catch {
    return null; // sem rede, sem catálogo ou sem batida: os toques resolvem
  }
}
