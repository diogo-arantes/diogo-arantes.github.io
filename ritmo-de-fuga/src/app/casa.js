/*
 * CASA — a primeira tela: uma ação principal, JOGAR AGORA, e os outros caminhos menores em volta.
 * Garante: um toque leva direto à corrida, com carro, pista, música e dificuldade já resolvidos; um desafio aberto toma o lugar da ação principal.
 * Nunca: exige escolha, e nunca espera mais que uns segundos por uma música.
 */
import { $, G, jogo, num, salvar, tempo } from './estado.js';
import { abertos } from '../jogo/objetivos.js';
import { chaveDe, temaDaFuga } from '../jogo/fuga-perfeita.js';
import { LONGA } from '../musica/corte.js';
import { MODOS } from '../jogo/fases.js';
import { melhorDe } from '../dados/recordes.js';
import { custo, nivelDe, premioDo, tituloDo, ULTIMO } from '../jogo/carteira.js';
import { comecar } from './partida.js';
import { configAtual, corridaDaPista, corridaPerfeita } from './corrida.js';
import { definirRota, mostrarTela, telaDoMenu } from './menu.js';
import { ligarSom } from './audio.js';
import { chaveRec, musicaDa, nomeDaMusica } from './musicas.js';
import { REGIOES } from '../cena/regioes.js';

export function desenharCasa() {
  const c = configAtual(),
    d = jogo.desafio,
    perfeita = G.rota === 'perfeita',
    marca = melhorDe(G.quadro, perfeita ? chaveDe(c, c.musica === 'sua' ? jogo.sua?.titulo || '' : '') : chaveRec(jogo.fase)),
    meta = abertos(G.metas, marca > 0)[0],
    n = nivelDe(G.xp);
  $('convite').hidden = !d;
  if (d) {
    $('conviteT').textContent = `${d.nome || 'Alguém'} desafiou você: ${num(d.pontos)} pontos`;
    $('conviteS').textContent =
      `${MODOS[d.config.modo]}, ${d.precisao}% de precisão, combo ${d.combo}.${d.igual ? '' : ' A música original não veio junto: a pista será outra, e a comparação não é idêntica.'}`;
  }
  $('jogar').textContent = d ? 'Aceitar desafio' : 'Jogar agora';
  $('jogarInfo').textContent = d
    ? ''
    : [
        `${jogo.fase.nome}, ${REGIOES[jogo.fase.regiao].nome}`,
        perfeita && c.musica === 'tema' ? temaDaFuga().titulo : nomeDaMusica().split(',')[0],
        MODOS[perfeita ? c.modo : G.modo],
        tempo(
          !perfeita ? musicaDa(jogo.fase).duracao : c.musica === 'sua' && jogo.sua && jogo.sua.duracao <= LONGA ? jogo.sua.duracao : 75
        ),
        marca && `recorde ${num(marca)}`
      ]
        .filter(Boolean)
        .join(' · ');
  $('casaMeta').textContent = meta ? `Próxima meta: ${meta.texto.toLowerCase()}` : 'Todas as metas cumpridas';
  const p = n < ULTIMO && premioDo(n + 1);
  $('casaNivel').textContent = `${tituloDo(n)}, nível ${n}${p ? ` · no ${n + 1}: ${p.nome}` : ''}`;
  $('casaXp').style.transform = `scaleX(${n >= ULTIMO ? 1 : ((G.xp - custo(n)) / (custo(n + 1) - custo(n))).toFixed(3)})`;
}
let ocupado = false;
/** Fuga Perfeita na configuração atual, ou a do desafio. @param {Desafio|null} [d] */
export async function jogarFuga(d = null) {
  if (ocupado) return;
  ocupado = true;
  ligarSom();
  const b = [$('jogar'), $('fugir')];
  for (const e of b) e.classList.add('espera');
  try {
    const c = await corridaPerfeita(d ? d.config : configAtual(), d);
    if (jogo.estado === 'menu' || jogo.estado === 'fim') comecar(c);
  } finally {
    ocupado = false;
    for (const e of b) e.classList.remove('espera');
  }
}
/** JOGAR AGORA: aceita o desafio aberto ou repete o último tipo de corrida escolhido. */
async function jogarUltima() {
  if (jogo.desafio || G.rota === 'perfeita') return jogarFuga(jogo.desafio);
  ligarSom();
  for (let i = 0; i < 25 && $('fugir').disabled; i++) await new Promise(r => setTimeout(r, 100)); // a música ainda está chegando
  if (jogo.estado === 'menu') comecar(corridaDaPista());
}
/** O que o Enter faz: a ação principal da tela aberta. */
export const acaoPrincipal = () => (telaDoMenu() === 'casa' ? $('jogar') : $('fugir')).click();

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('jogar').onclick = jogarUltima;
  $('recusar').onclick = () => {
    jogo.desafio = null;
    desenharCasa();
  };
  $('mudar').onclick = () => definirRota(G.rota === 'perfeita' ? 'perfeita' : G.livre ? 'livre' : 'campanha');
  $('irCampanha').onclick = () => definirRota('campanha');
  $('irLivre').onclick = () => definirRota('livre');
  mostrarTela('casa');
  salvar();
}
