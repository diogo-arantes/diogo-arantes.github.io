/*
 * ESTADO — o que é salvo (`G`) e o que vive durante a sessão (`jogo`).
 * Garante: `G` é a única coisa gravada no aparelho; `jogo` é o único estado compartilhado entre os módulos do app.
 * Nunca: desenha interface ou aplica regras.
 */
import { ESCOLHAS } from '../cena/velocidade.js';
import { CARROS } from '../jogo/catalogo.js';
import { FASES } from '../jogo/fases.js';
import { Mundo } from '../cena/mundo.js';
import { Video } from '../som/video.js';
import { Metricas } from '../dados/metricas.js';

export const $ = id => /** @type {any} */ (document.getElementById(id));
export const CHAVE = 'ritmo-de-fuga';
/**
 * O que fica salvo no aparelho.
 * estrelas: bits 1 escapou, 2 precisão, 4 missão · musica: ver musicas.js · radio: música na tela inicial · mudo: cala tudo, sem mexer no volume ·
 * livre: todas as pistas abertas, em vez da campanha · cores: pintura por carro · colecao: 'buzina:ID', 'placa:ID' e 'rastro:ID' ganhos na caixa ·
 * longe: segundo mais distante alcançado por pista ·
 * modoFuga: dificuldade escolhida para a Fuga Perfeita, '' = a sugerida · quadro: cinco melhores marcas por configuração · metas: ids das metas cumpridas · xp: experiência ·
 * rota: tela de escolha em uso, 'perfeita' ou 'pista' · setas: 0.5 menos, 1 automático, 2 mais · telefone: último número usado no WhatsApp ·
 * nome: apelido que vai nos desafios · medir: null = ainda não respondeu se aceita as contagens · hudCompleto: painel sempre inteiro.
 * @type {{fase:string, musica:string, ultima:string, radio:boolean, mudo:boolean, cores:Record<string,string>, pinturas:string[], colecao:string[], placa:string, estiloPlaca:string, buzina:string, buzinaSua:[number,number,number][], rastro:string,
 *         modo:string, vol:number, ajuste:number, auto:boolean, calmo:boolean, vibra:boolean, vibraRitmo:boolean, longe:Record<string,number>, qualidade:string, velocidade:string, altaPadrao:boolean, temSorteio:boolean, livre:boolean, fichas:number, caixas:number, carro:string,
 *         modoFuga:string, rota:string, setas:number, capital:boolean, telefone:string, nome:string, medir:boolean|null, hudCompleto:boolean, xp:number, metas:string[], quadro:Record<string, Marca[]>, estrelas:Record<string,number>, aprendeu:Record<string,number>}}
 */
export const G = {
  rota: 'perfeita',
  fase: 'centro1',
  setas: 1,
  musica: 'sorteio',
  ultima: '',
  modo: 'fuga',
  modoFuga: '',
  nome: '',
  telefone: '',
  livre: true,
  carro: 'brisa',
  // personalização
  cores: {},
  pinturas: [],
  colecao: [],
  placa: 'FUG 4D98',
  estiloPlaca: 'comum',
  buzina: 'classica',
  buzinaSua: [],
  rastro: 'pista',
  // ajustes
  radio: true,
  mudo: false,
  vol: 80,
  ajuste: 0,
  auto: true,
  calmo: matchMedia('(prefers-reduced-motion:reduce)').matches,
  vibra: true,
  vibraRitmo: true,
  hudCompleto: false,
  medir: null,
  qualidade: 'alta',
  velocidade: 'normal',
  // progresso
  fichas: 0,
  caixas: 0,
  xp: 0,
  metas: [],
  longe: {},
  quadro: {},
  estrelas: {},
  aprendeu: {},
  // conversões já feitas
  altaPadrao: true,
  temSorteio: true,
  capital: true
};
try {
  const s = JSON.parse(localStorage.getItem(CHAVE) || '{}');
  if (s.dif) {
    // converte o que foi salvo na primeira versão, que tinha três pistas soltas
    const r = {};
    for (const k in s.recordes || {}) {
      const [f, d] = k.split('/'),
        id = ['litoral', 'serra', 'centro'].includes(f) ? f + 1 : f;
      r[`${id}/${d}`] = s.recordes[k];
      if (id !== f && s.recordes[k].nota) (s.estrelas = s.estrelas || {})[id] = 1;
    }
    s.recordes = r;
    s.modo = s.dif;
    delete s.dif;
    delete s.fase;
  }
  if (!s.altaPadrao) {
    if (s.qualidade === 'auto') s.qualidade = 'alta';
    s.altaPadrao = true;
  } // alta virou o padrão; escolhas explícitas de média e leve são mantidas
  if (s.musica === 'sua') s.musica = 'ultima'; // antes só cabia uma música, guardada com a chave `ultima`
  if (!s.temSorteio) {
    // o sorteio virou o padrão; quem usa a própria música continua com ela
    if (!s.musica || s.musica === 'fase') s.musica = 'sorteio';
    s.temSorteio = true;
  }
  if (!s.capital) {
    // a Capital virou a primeira pista; depois disso vale a última escolhida
    if (s.livre !== false) s.fase = 'centro1';
    s.capital = true;
  }
  delete s.filmar;
  delete s.verVideo;
  if (s.carros) {
    s.fichas = (s.fichas || 0) + s.carros.reduce((a, c) => a + ({ faisca: 600, jagunco: 1500, carcara: 3000 }[c] || 0), 0);
    delete s.carros;
  } // carros deixaram de ser vendidos: devolve as fichas
  delete s.tudo;
  if (s.recordes) {
    // antes só a melhor marca de cada pista era guardada
    s.quadro = s.quadro || {};
    for (const k in s.recordes)
      s.quadro[k] = [{ pontos: s.recordes[k].pontos, nota: s.recordes[k].nota, precisao: 0, combo: 0, quando: 0 }];
    if (Object.values(s.recordes).some(r => r.nota)) s.metas = ['escapar']; // quem já fugiu não começa pelo Passeio
    delete s.recordes;
  }
  Object.assign(G, s);
  // toda visita abre com som, mesmo que a última tenha terminado muda
  G.mudo = false;
  G.radio = true;
  G.vol = Math.max(G.vol || 80, 40);
} catch {
  /* sem armazenamento: segue com os padrões */
}
export const salvar = () => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(G));
  } catch {
    /* idem */
  }
};
export const num = n => Math.round(n).toLocaleString('pt-BR');
export const tempo = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const liberada = f => G.rota === 'perfeita' || G.livre || f.nivel === 1 || !!G.estrelas[f.id] || !!G.estrelas[FASES[f.nivel - 2].id];
export const faseDe = id => FASES.find(f => f.id === id) || FASES[0];
if (G.fase === 'sua') {
  G.fase = 'centro1';
  G.musica = 'ultima';
}
if (!liberada(faseDe(G.fase))) G.fase = 'litoral1'; // antes, a música do jogador era uma fase à parte
/**
 * Estado da sessão, compartilhado pelos módulos do app. Nada daqui é salvo.
 * @typedef {{id:string, arquivo?:Blob, titulo:string, batidas:number[], densidade:number, grade?:number, video?:string, marca?:Marca, duracao?:number, ajuste?:number, conhecida?:boolean, afinada?:boolean}} Guardada
 *   música da pessoa; grade = versão da análise que gerou as batidas; com `video`, a grade vem de `marca` `ajuste` é a sincronia própria dele, em ms; conhecida = andamento achado no catálogo; afinada = false enquanto faltam os toques que dizem onde cai a batida.
 */
export const jogo = {
  /** @type {any} contagens do funil (ver dados/metricas.js) */
  metricas: null,
  /** 'menu' | 'garagem' | 'video' | 'batida' | 'calibra' | 'jogando' | 'pausa' | 'volta' | 'fim' */
  estado: 'menu',
  /** pista escolhida @type {Fase} */
  fase: faseDe(G.fase),
  /** @type {any} Som, criado no primeiro uso */
  som: null,

  // música
  /** música da pessoa já montada @type {Musica|null} */
  sua: null,
  /** análise do arquivo carregado @type {Escuta|null} */
  escuta: null,
  /** @type {Guardada[]} */
  estante: [],
  /** registro dono de `escuta` e `sua` @type {Guardada|null} */
  guardada: null,
  /** música que saiu no sorteio, e a próxima, já carregada: 'fase' ou 'p:ID' */
  sorteada: 'fase',
  /** música tocando nas Configurações: '' = nenhuma, 'espera' = pedida, 'toca' = soando @type {''|'espera'|'toca'} */ amostra: '',
  /** pula a cena do fim; null fora dela @type {(()=>void)|null} */
  pularFim: null,
  proxima: '',
  /** o que toca no menu (áudio ou id da composição); null = silêncio, e a vitrine anda em `tLivre` */
  /** diferença entre o relógio do tema e o da cena de fundo */ noTema: 0,

  // corrida
  /** o que está sendo corrido ou acabou de ser (ver corrida.js) @type {Corrida|null} */
  corrida: null,
  /** desafio aberto, esperando ser aceito @type {Desafio|null} */
  desafio: null,
  /** @type {any} Partida em curso (ou a da vitrine) */
  P: null,
  /** @type {Musica|null} */
  musica: null,
  /** @type {Pista|null} */
  pista: null,
  /** motorista automático da vitrine @type {((t:number)=>void)|null} */
  bot: null,
  /** corrida cuja cena já está carregada, para recomeçar sem remontar @type {Corrida|null} */
  montada: null,
  /** relógio quando não há música tocando, e sua velocidade */
  tLivre: 0,
  ritmoLivre: 1,
  /** laço congelado pelos testes */
  parado: false,
  tarefaFim: 0,

  // painel da corrida
  contagem: 0,
  secao: -1,
  /** últimos valores desenhados, para só mexer na tela quando mudam @type {any} */
  vistos: {},
  /** refrão cuja tensão já começou */
  tenso: -1,
  ultimoMult: 1,
  /** já se sabia da chuva: o trovão só anuncia a que chega */
  chovia: false,
  /** instante do último salto de refrão */
  voou: -9,

  // telas
  /** vídeo em preparo: `id` já aberto no player e os toques feitos sobre ele @type {{id:string, toques:number[], marca:any}|null} */
  vd: null,
  /** janela de ajuste da batida @type {{batidas:number[], toques:number[], tocando:boolean, musica:Musica, t?:number}|null} */
  ed: null,
  iCarro: 0
};
export const mundo = new Mundo($('tela'), $('espelho'));
export const niveis = { auto: 2, alta: 2, media: 1, leve: 0 };
if (G.qualidade !== 'auto') mundo.qualidade(niveis[G.qualidade]);
mundo.pressa = ESCOLHAS[G.velocidade] || 1;
/** Player do YouTube; `aoFalhar` é ligado por youtube.js. */
export const filme = new Video($('video'), () => {});
export const pintado = c => ({ ...c, cor: G.cores[c.id] || c.cor });
export const carro = () => pintado(CARROS.find(c => c.id === G.carro) || CARROS[0]);
/** Pixels da cena cobertos pelo painel de baixo, contando que no celular ele rola. @param {string} id */
export const cobre = id => {
  const e = $(id);
  return Math.max(0, Math.min(e.offsetHeight, innerHeight - e.offsetTop));
};
export const noMenu = () => jogo.estado === 'menu' || jogo.estado === 'garagem';
const MEDIDAS = 'ritmo-de-fuga-metricas';
jogo.metricas = new Metricas({
  permitido: () => G.medir === true,
  agora: () => Date.now(),
  ler: () => {
    try {
      return JSON.parse(localStorage.getItem(MEDIDAS) || 'null');
    } catch {
      return null;
    }
  },
  gravar: c => {
    try {
      if (c) localStorage.setItem(MEDIDAS, JSON.stringify(c));
      else localStorage.removeItem(MEDIDAS);
    } catch {
      /* sem armazenamento */
    }
  }
});
