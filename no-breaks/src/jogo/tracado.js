/*
 * TRACADO — o relevo da estrada: curvas, subidas, descidas e túneis de cada região, amarrados aos compassos da música.
 * Garante: curva e ladeira suaves, sem nenhum tranco; nos saltos, na largada e na chegada a estrada é reta; no alto de uma ladeira ainda se vê a seta a mais de um segundo de distância; túnel nunca cai em salto, refrão com chefe ou sobre outro túnel; deserto não tem túnel.
 * Nunca: muda setas, obstáculos ou tempo: é só o desenho do chão, e a mesma música na mesma fase dá sempre o mesmo traçado.
 *
 * @typedef {{curva:Float32Array, relevo:Float32Array, ladeira:Float32Array, tuneis:[number,number][]}} Tracado
 *   por amostra da pista: curva e relevo = curvatura para o lado (positivo = direita) e para cima, em 1/metro; ladeira = inclinação acumulada, em radianos (positivo = subida).
 *   tuneis = intervalos em segundos, em ordem.
 */
import { sorteio } from '../nucleo/sorteio.js';

/** Metros de estrada por segundo de música, por alto: a velocidade visual varia em volta disto. */ const METROS = 52;
/** Curvatura vertical máxima: no alto (esconde a estrada) e no fundo (mostra). */ const ALTO = 0.0011,
  FUNDO = 0.0019;
/** curva = curvatura máxima; ladeira = inclinação máxima; reta = chance de um trecho sem curva; tuneis = quantos cabem no máximo; cada = segundos entre um e outro. */
const REGIAO = {
  litoral: { curva: 0.0035, ladeira: 0.07, reta: 0.3, tuneis: 2, cada: 22 },
  serra: { curva: 0.0045, ladeira: 0.13, reta: 0.2, tuneis: 3, cada: 15 },
  deserto: { curva: 0.0026, ladeira: 0.07, reta: 0.45, tuneis: 0, cada: 0 },
  centro: { curva: 0.0022, ladeira: 0.05, reta: 0.45, tuneis: 1, cada: 30 },
  neve: { curva: 0.0041, ladeira: 0.12, reta: 0.22, tuneis: 3, cada: 16 },
  futuro: { curva: 0.0032, ladeira: 0.07, reta: 0.3, tuneis: 2, cada: 20 },
  serradomar: { curva: 0.0056, ladeira: 0.17, reta: 0.12, tuneis: 5, cada: 10 }
};

/**
 * @param {{musica:Musica, regiao:string, nivel:number, amostras:number, passo:number, t0:number, saltos:number[], ocupados:[number,number][], inicio:number, fim:number}} o
 *   amostras, passo, t0 = régua de tempo da pista; ocupados = intervalos em que não cabe túnel (chefes)
 * @returns {Tracado}
 */
export const tracar = ({ musica, regiao, nivel, amostras, passo, t0, saltos, ocupados, inicio, fim }) => {
  const R = REGIAO[regiao],
    r = sorteio(Math.round(musica.duracao * 131) + nivel * 977 + musica.compassos.length * 7),
    curva = new Float32Array(amostras),
    relevo = new Float32Array(amostras),
    ladeira = new Float32Array(amostras),
    tempo = i => t0 + i * passo,
    /** 0 onde a estrada precisa ser reta, 1 no resto */ solta = t => {
      let v = Math.min(1, Math.max(0, (t - 2.5) / 2.5), Math.max(0, (musica.duracao - 1.5 - t) / 3));
      for (const q of saltos) v = Math.min(v, Math.max(0, (Math.abs(t - q - 0.35) - 0.6) / 1.4));
      return v;
    };

  // 1. trechos de dois ou três segundos e meio, um ou mais compassos cada, com um rumo e uma inclinação
  /** @type {{t:number, c:number, h:number}[]} */ const trechos = [];
  let lado = r() < 0.5 ? -1 : 1,
    sobe = 1,
    ultimo = -9;
  for (const c of musica.compassos) {
    if (c.t - ultimo < 2.4) continue;
    ultimo = c.t;
    const reta = r() < R.reta;
    if (r() < 0.72) lado = -lado; // curva para um lado, contracurva para o outro
    if (r() < 0.62) sobe = -sobe;
    trechos.push({
      t: c.t,
      c: reta ? 0 : lado * R.curva * (0.55 + 0.45 * r()),
      h: sobe * R.ladeira * (0.35 + 0.65 * r()) * (r() < 0.2 ? 0 : 1)
    });
  }

  // 2. suaviza duas vezes: a curva chega e vai embora sem canto, e a ladeira respeita a curvatura que ainda deixa ver a estrada
  let k = -1,
    c1 = 0,
    c2 = 0,
    h1 = 0,
    h2 = 0,
    v = 0;
  for (let i = 0; i < amostras; i++) {
    const t = tempo(i);
    while (k + 1 < trechos.length && trechos[k + 1].t <= t) k++;
    const a = trechos[k],
      s = solta(t),
      fim = t > musica.duracao - 3;
    c1 += ((a && !fim ? a.c : 0) - c1) * 0.075;
    c2 += (c1 - c2) * 0.09;
    curva[i] = c2 * s;
    h1 += ((a && !fim ? a.h : 0) - h1) * 0.03;
    h2 += (h1 - h2) * 0.05;
    const quer = (h2 - v) / (passo * METROS),
      x = Math.max(-ALTO, Math.min(FUNDO, quer)) * (0.25 + 0.75 * s);
    relevo[i] = x;
    v += x * passo * METROS;
    ladeira[i] = v;
  }

  // 3. túneis: começam num "1", de preferência onde a música respira ou muda de parte
  /** @type {[number,number][]} */ const tuneis = [];
  const livre = (a, b) =>
      a > inicio + 5 &&
      b < fim - 9 &&
      saltos.every(q => q < a - 1.5 || q > b + 3) &&
      ocupados.every(([x, y]) => y < a - 1.5 || x > b + 2) &&
      tuneis.every(([x, y]) => a > y + R.cada || b < x - R.cada),
    energiaEm = t => musica.secoes.reduce((e, s) => (s.t <= t + 0.02 ? s.energia : e), musica.secoes[0].energia);
  const cand = musica.compassos
    .map(c => ({ t: c.t, n: 1 - energiaEm(c.t) + (musica.secoes.some(s => Math.abs(s.t - c.t) < 0.1) ? 0.45 : 0) + r() * 0.35 }))
    .sort((a, b) => b.n - a.n);
  for (const c of cand) {
    if (tuneis.length >= R.tuneis) break;
    for (const dura of [9.5, 7.5, 5.5]) {
      const b = musica.compassos.reduce((m, y) => (y.t <= c.t + dura ? y.t : m), c.t);
      if (b - c.t < 4.2 || !livre(c.t, b)) continue;
      tuneis.push([c.t, b]);
      break;
    }
  }
  return { curva, relevo, ladeira, tuneis: tuneis.sort((a, b) => a[0] - b[0]) };
};
