/*
 * PRONTAS — as músicas produzidas em musicas/ (áudio + grade exata) convertidas para o contrato `Musica`.
 * Garante: batidas, golpes, viradas e repiques vêm da partitura, não de análise; o atraso que cada navegador soma ao MP3 é medido e corrigido.
 * Nunca: sintetiza, toca ou decide qual música usar.
 *
 * A página traz as grades em <script id="grades">; cada áudio é um arquivo em faixas/.
 * @typedef {{titulo:string, bpm:number, ini:number, primeiro:number, raiz:number, menor:boolean, pulso:number, duracao:number, quedas:number[], secoes:Secao[], repiques:Repique[],
 *            batidas?:number[], compassos:any[]}} Grade  compasso = [posição na frase, passo da virada, golpes [passo, força, altura MIDI, duração]].
 *   Gravação de fora, com andamento que varia, traz `batidas` e os instantes reais: compasso + [início, duração], golpe + [instante]. Ver ferramentas/ouvir-faixa.js.
 */

/** @type {{id:string, nome:string, estilo:string}[]} */
export const PRONTAS = [
  { id: 'no_brakes', nome: 'No Brakes', estilo: 'hard rock' },
  { id: 'retrovisor', nome: 'Retrovisor', estilo: 'rock de sintetizador' },
  { id: 'giro', nome: 'Giro Vermelho', estilo: 'drum and bass' },
  { id: 'ultima', nome: 'Última Volta', estilo: 'eurobeat' },
  { id: 'fumaca', nome: 'Fumaça de Pneu', estilo: 'phonk de drift' },
  { id: 'baile', nome: 'Baile no Viaduto', estilo: 'funk 150' },
  { id: 'poeira', nome: 'Poeira no Retão', estilo: 'piseiro' },
  { id: 'farol', nome: 'Farol Azul', estilo: 'synthwave lento' },
  { id: 'motor_aberto', nome: 'Motor Aberto', estilo: 'rock pesado' },
  { id: 'fume', nome: 'Vidro Fumê', estilo: 'trap' },
  { id: 'freio', nome: 'Luz de Freio', estilo: 'eletrônica' }
];
/** Segundos que o arquivo decodificado está adiantado ou atrasado em relação à produção. @param {AudioBuffer} audio @param {number} primeiro */
export const atrasoDoArquivo = (audio, primeiro) => {
  const a = audio.getChannelData(0),
    b = audio.numberOfChannels > 1 ? audio.getChannelData(1) : a,
    lim = Math.min(a.length, audio.sampleRate * 0.5);
  for (let i = 0; i < lim; i++) if (Math.max(Math.abs(a[i]), Math.abs(b[i])) > 0.04) return i / audio.sampleRate - primeiro;
  return 0;
};
/** @param {string} id @param {Grade} g @param {AudioBuffer|null} audio @returns {Musica} */
export const pronta = (id, g, audio) => {
  const d = audio ? atrasoDoArquivo(audio, g.primeiro) : 0,
    passo = 60 / g.bpm / 4,
    t0 = g.ini + d;
  const compassos = g.compassos.map(([frase, virada, golpes, em, dura], c) => {
    if (g.batidas)
      return {
        t: em + d,
        dur: dura,
        frase,
        virada,
        golpes: golpes.map(([p, forca, altura, dur, q]) => ({ passo: p, t: q + d, forca, altura, dur }))
      };
    const t = t0 + c * 16 * passo;
    return {
      t,
      dur: 16 * passo,
      frase,
      virada,
      golpes: golpes.map(([p, forca, altura, dur]) => ({ passo: p, t: t + p * passo, forca, altura, dur }))
    };
  });
  return {
    id,
    titulo: g.titulo,
    bpm: g.bpm,
    duracao: g.duracao + d,
    batidas: g.batidas?.map(t => t + d) || Array.from({ length: g.compassos.length * 4 + 1 }, (_, i) => t0 + i * passo * 4),
    compassos,
    secoes: g.secoes.map(s => ({ ...s, t: s.t ? s.t + d : 0 })),
    quedas: g.quedas.map(t => t + d),
    repiques: g.repiques.map(r => ({ toques: r.toques.map(t => t + d), fim: r.fim + d })),
    notas: [],
    audio,
    pulso: g.pulso,
    densidade: 1,
    escala: { raiz: g.raiz, menor: g.menor }
  };
};
