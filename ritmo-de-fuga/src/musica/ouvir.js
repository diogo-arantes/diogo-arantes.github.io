/*
 * OUVIR — entrega um áudio importado como `Musica`: batida, "1" do compasso, ataques, viradas, repiques, seções e refrões.
 * Garante: devolve o mesmo contrato `Musica` das faixas prontas; nada sai do aparelho.
 * Nunca: inventa ataques: seta só nasce de som que existe. Não mede nem decide batida: isso é de espectro.js e compasso.js.
 */
import { acharTom, medir } from './espectro.js';
import { acharBatidas, acharPorToques } from './compasso.js';
import { acharRepiques, dividir } from './forma.js';

/**
 * @param {import('./espectro.js').Audio} audio
 * @param {number} [minimo] segundos de áudio exigidos; com menos de 20, só andamento e batida são confiáveis
 * @returns {Escuta}  Lança Error se o áudio for curto demais ou silencioso.
 *
 * @typedef {{duracao:number, fps:number, onda:Float32Array, batidas:number[], nitidez:number, constante:boolean, firmeza:number, montar:(batidas:number[], titulo:string)=>Musica, bater:(toques:number[])=>number[]}} Escuta
 *   onda = volume de 0 a 1 por quadro; firmeza = fração das batidas que caem num ataque real; nitidez e constante: ver compasso.js;
 *   montar = gera a Musica com a grade dada; bater = refaz a grade seguindo o ritmo que a pessoa marcou (segundos da música).
 */
export const ouvir = (audio, minimo = 20) => {
  const E = medir(audio, minimo),
    { n, fps, env, envC, forte, brilho, media, dur } = E,
    pico = (t, raio, arr = env) => E.pico(t, raio, arr),
    { batidas, nitidez, constante } = acharBatidas(E),
    escala = acharTom(E.x, E.sr);
  const montar = (bt, titulo) => {
    const q = (bt[bt.length - 1] - bt[0]) / (bt.length - 1),
      { secoes, quedas, frase: f0 } = dividir(E, bt),
      repiques = acharRepiques(E, bt);
    /** @type {Compasso[]} */ const compassos = [];
    /** @type {{g:Golpe, a:number, v:number}[]} */ const cru = [];
    for (let i = 0; i + 4 < bt.length; i += 4) {
      const golpes = [];
      for (let s = 0; s < 16; s++) {
        const b = i + (s >> 2),
          g = bt[b] + ((bt[b + 1] - bt[b]) * (s % 4)) / 4,
          [p, f] = pico(g, 0.03);
        if (f > 1.1 || pico(g, 0.03, envC)[1] > 1.6) {
          golpes.push({ passo: s, t: p, forca: 0, altura: 60 + media(p, p + 0.12, brilho) * 40, dur: q / 2 });
          cru.push({ g: golpes[golpes.length - 1], a: pico(g, 0.03, E.ataque)[1], v: media(p + 0.01, p + 0.08, forte) });
        }
      }
      compassos.push({ t: bt[i], dur: bt[i + 4] - bt[i], frase: (((i / 4 - f0) % 4) + 4) % 4, golpes, virada: 16 });
    }
    // força de cada ataque: o quanto ele estala e o quanto soa cheio, comparado com os vizinhos de uns dois compassos
    cru.forEach((c, i) => {
      const viz = cru.slice(Math.max(0, i - 16), i + 17);
      const estalo = c.a / (Math.max(...viz.map(y => y.a)) + 1e-6),
        volume = c.v / (Math.max(...viz.map(y => y.v)) + 1e-6);
      c.g.forca = +Math.min(1, 0.75 * (estalo + volume)).toFixed(3);
    });
    // virada de bateria: a segunda metade do compasso soa bem mais cheia que a dos vizinhos
    const cheia = (c, de) => c.golpes.reduce((s, g) => s + (g.passo >= de && g.passo < de + 4 ? g.forca : 0), 0);
    compassos.forEach((c, i) => {
      const viz = compassos.slice(Math.max(0, i - 4), i + 5).filter(v => v !== c),
        acima = de => {
          const v = viz.map(y => cheia(y, de)).sort((a, b) => a - b),
            m = v[v.length >> 1] || 0;
          return cheia(c, de) - m > 0.32 - (c.frase === 3 ? 0.1 : 0) && cheia(c, de) > m * 1.22;
        };
      if (acima(12)) c.virada = acima(8) ? 8 : 12;
      const r = repiques.find(y => y.toques[0] > c.t + c.dur * 0.45 && y.toques[0] < c.t + c.dur - 0.05);
      if (r) c.virada = Math.min(c.virada, r.toques[0] < c.t + c.dur * 0.65 ? 8 : 12);
    });
    // pulso jogável: compara batida, dobro e metade. Vale o mais próximo de 0,4 s cujos pontos intermediários realmente soam
    const forcaEm = frac => {
      const v = [];
      for (let i = 4; i + 1 < bt.length; i++) v.push(Math.min(3, pico(bt[i] + (bt[i + 1] - bt[i]) * frac, 0.03)[1]));
      v.sort((a, b) => a - b);
      return v.length ? v.slice(v.length >> 2).reduce((s, y) => s + y, 0) / (v.length - (v.length >> 2)) : 0;
    };
    const f1 = forcaEm(0) || 1,
      f2 = Math.min(1, forcaEm(0.5) / f1),
      f4 = Math.min(1, (forcaEm(0.25) + forcaEm(0.75)) / 2 / f1);
    const agrado = p => -(Math.log2(p / 0.4) ** 2),
      opcoes = [
        [q * 2, -0.1],
        [q, 0],
        [q / 2, -(1 - f2) * 0.9],
        [q / 4, -0.25 - (1 - Math.min(f2, f4)) * 1.1]
      ];
    const pulso = opcoes.reduce((m, o) => (agrado(o[0]) + o[1] > agrado(m[0]) + m[1] ? o : m))[0];
    return {
      id: 'sua',
      titulo,
      pulso,
      densidade: 1,
      bpm: Math.round(60 / q),
      duracao: dur,
      batidas: bt,
      compassos,
      secoes,
      notas: [],
      repiques,
      audio: /** @type {any} */ (audio),
      quedas,
      escala
    };
  };
  const certas = batidas.filter(t => pico(t, 0.035)[1] > 1.1).length,
    topo = [...forte].sort((a, b) => a - b)[Math.floor(n * 0.98)] || 1;
  return {
    duracao: dur,
    fps,
    onda: forte.map(v => Math.min(1, v / topo)),
    batidas,
    nitidez,
    constante,
    firmeza: certas / batidas.length,
    montar,
    bater: toques => acharPorToques(E, toques)
  };
};
