/*
 * DETECTAR — toca pedaços do vídeo, ouve cada um e devolve a batida da música.
 * Garante: ouve 15 segundos ao todo, em três pontos da música; ao terminar, por qualquer motivo, para o vídeo, devolve o volume e solta o som.
 * Nunca: escreve na tela (avisa por `aoAndar`) nem escolhe a música.
 */
import { G, filme } from './estado.js';
import { ligarSom } from './audio.js';
import { Captura } from '../som/captura.js';
import { NITIDA, acharMarca } from '../musica/trechos.js';

/** Segundos ouvidos no miolo da música: dão o andamento e o "1" do compasso. */ const LONGO = 11;
/** Segundos ouvidos perto do fim e outra vez perto do começo: acertam as casas decimais do andamento. */ const CURTO = 2;
/** @typedef {{tipo:'abrindo'|'ouvindo'|'parado'|'pensando', falta:number, feito:number}} Andamento  parado = o vídeo não começou; falta em segundos; feito de 0 a 1. */

/**
 * @param {MediaStream} stream @param {Modo} modo @param {(a:Andamento)=>void} aoAndar @param {()=>boolean} valendo false = a pessoa desistiu
 * @returns {Promise<Achado|null>} null se desistiu; lança Error com a frase para a pessoa se não ouviu nada
 */
export async function detectar(stream, modo, aoAndar, valendo) {
  const ctx = ligarSom().ctx,
    c = new Captura(ctx, stream, modo),
    d = filme.duracao;
  const total = LONGO + 2 * CURTO;
  let feitos = 0;
  /** Toca e ouve de `de` em diante. */
  const trecho = async (de, seg) => {
    let mandado = performance.now();
    filme.ir(de);
    const r = await c.ouvir(
      seg,
      () => {
        const t = filme.tempo();
        // anúncio e carregamento não contam: só vale com o vídeo andando no lugar pedido
        return filme.andando && t > de + 0.15 && t < de + seg + 6 ? t : null;
      },
      feito => {
        if (!feito && performance.now() - mandado > 5000) {
          aoAndar({ tipo: 'parado', falta: 0, feito: feitos / total });
          if (!filme.andando) filme.continuar();
          mandado = performance.now() - 2500;
        } else if (feito)
          aoAndar({ tipo: 'ouvindo', falta: Math.ceil(total - feitos - feito * seg), feito: (feitos + feito * seg) / total });
        return valendo();
      }
    );
    feitos += seg;
    return r;
  };
  try {
    await c.abrir();
    filme.volume(Math.max(40, G.vol));
    const longo = await trecho(d * 0.3, LONGO);
    if (!longo) return null;
    if (!longo.audio.getChannelData(0).some(v => v))
      throw new Error(
        modo === 'aba'
          ? 'Não chegou som desta aba. Ao permitir, deixe marcada a opção de compartilhar o áudio.'
          : 'O microfone não ouviu a música. Aumente o volume e tire o fone.'
      );
    const extras = [];
    for (const de of [d * 0.8, 4]) {
      const e = await trecho(Math.min(de, Math.max(0, d - CURTO - 3)), CURTO);
      if (!e) return null;
      extras.push(e);
    }
    aoAndar({ tipo: 'pensando', falta: 0, feito: 1 });
    await new Promise(r => setTimeout(r, 40)); // deixa o aviso aparecer antes da conta
    let a = null;
    try {
      a = acharMarca(longo, extras);
    } catch {
      /* sem batida nenhuma: a frase vem abaixo */
    }
    if (!a) throw new Error('Não encontrei uma batida nesta música.');
    return a;
  } finally {
    c.fechar();
    filme.parar();
    filme.volume(G.mudo ? 0 : G.vol);
  }
}
/** Dá para usar sem perguntar? @param {Achado} a */ export const firme = a => a.nitidez[0] >= NITIDA && a.escorrega < 0.025;
