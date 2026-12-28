/*
 * CORRIDA — o que vai ser corrido: Fuga Perfeita, desafio recebido, campanha ou modo livre, no mesmo formato.
 * Garante: toda corrida nasce aqui e carrega consigo música, pista, régua, carro e chave de recorde; repetir é usar o mesmo objeto.
 * Nunca: começa a partida (isso é de partida.js) ou decide acertos.
 *
 * @typedef {{tipo:'perfeita'|'pista', config:Config|null, desafio:Desafio|null, fase:Fase, modo:string, musica:Musica, pista:Pista, regua:Regua, carro:Carro, chave:string, titulo:string, chuva?:import('../cena/tempo.js').Chuva|null}} Corrida
 *   config só existe na Fuga Perfeita; titulo é o nome que aparece na largada; chuva é sorteada a cada largada (partida.js) e vale também para o replay.
 */
import { G, carro, jogo } from './estado.js';
import { carroNeutro, chaveDe, configDe, montarFuga } from '../jogo/fuga-perfeita.js';
import { VERSAO, gerarPista, impressao } from '../jogo/pista.js';
import { regua } from '../jogo/fases.js';
import { melhorDe } from '../dados/recordes.js';
import { chaveRec, musicaCurta, musicaDa, valendo } from './musicas.js';

/** Quanto a pessoa aceita esperar por uma música que ainda está chegando. */ const ESPERA = 2500;

/** A pista escolhida na tela de escolha. @returns {Corrida} */
export function corridaDaPista() {
  const fase = jogo.fase,
    musica = musicaDa(fase);
  return {
    tipo: 'pista',
    config: null,
    desafio: null,
    fase,
    modo: G.modo,
    musica,
    pista: gerarPista(musica, fase, G.modo),
    regua: regua(fase.nivel, G.modo),
    carro: carro(),
    chave: chaveRec(fase),
    titulo: fase.nome
  };
}
/** Dificuldade da Fuga Perfeita: a escolhida ou, para quem nunca escapou, Passeio. */
export const modoDaFuga = () => G.modoFuga || (G.metas.includes('escapar') ? 'fuga' : 'passeio');
/** Id de música da Config para a escolha atual: 'fase' não existe fora da campanha e vira o tema próprio. */
const musicaDaEscolha = () => {
  const v = valendo();
  return v.startsWith('p:') ? v.slice(2) : v === 'fase' ? 'tema' : 'sua';
};
/** A configuração do JOGAR AGORA neste momento. @returns {Config} */
export const configAtual = () => configDe({ musica: musicaDaEscolha(), semente: jogo.semente, modo: modoDaFuga(), setas: jogo.setas });

/** @param {Config} config @param {Desafio|null} [desafio] @returns {Promise<Corrida>} */
export async function corridaPerfeita(config, desafio = null) {
  let c = config,
    m = /** @type {Musica|null} */ (null);
  const tarde = new Promise(ok => setTimeout(() => ok(null), desafio ? 20000 : ESPERA));
  try {
    m = await Promise.race([musicaCurta(c.musica), tarde]);
  } catch {
    /* arquivo ilegível: cai no tema */
  }
  if (!m) {
    // a música não chegou a tempo: o tema próprio não depende de arquivo nenhum
    c = { ...config, musica: 'tema' };
    m = await musicaCurta('tema');
  }
  const f = montarFuga(c, /** @type {Musica} */ (m));
  return {
    tipo: 'perfeita',
    ...f,
    desafio,
    carro: carroNeutro(carro()),
    chave: chaveDe(c, c.musica === 'sua' ? f.musica.titulo : ''),
    titulo: 'Fuga Perfeita'
  };
}
/** A corrida daqui é a mesma de quem desafiou? @param {Corrida} c */
export const mesmaDoDesafio = c =>
  !!c.desafio &&
  c.desafio.igual &&
  c.desafio.config.versao === VERSAO &&
  c.desafio.config.musica === c.config?.musica &&
  c.desafio.impressao === impressao(c.pista);
/** Melhor marca nesta configuração. @param {Corrida} c */
export const recordeDa = c => melhorDe(G.quadro, c.chave);
/** O carro pode ter mudado de cor entre uma tentativa e outra. @param {Corrida} c @returns {boolean} true se mudou */
export function atualizarCarro(c) {
  const a = carro();
  if (a.id === c.carro.id && a.cor === c.carro.cor) return false;
  c.carro = c.tipo === 'perfeita' ? carroNeutro(a) : a;
  return true;
}
