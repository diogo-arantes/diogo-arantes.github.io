/*
 * BONECO (modelos) — gente articulada, para as cenas em que alguém anda, abre porta ou levanta as mãos.
 * Garante: cada peça tem a origem na junta (ombro, cotovelo, quadril, joelho), pende para baixo e olha para -z, como os carros; em pé, a sola fica em y = 0.
 * Nunca: anima: quem põe os ângulos é a cena. As pessoas paradas da beira da estrada são `pessoa`, em cenario.js.
 *
 * @typedef {{camisa:string, calca:string, pele:string, cabelo:string, sapato?:string, farda?:boolean}} Roupa  farda = quepe, distintivo, cinto e luvas
 */
import { Peca, bloco, bola, cil, torno } from './pecas.js';

/** Alturas das juntas, em metros. */
export const JUNTAS = { quadril: 0.9, ombro: 0.5, largoOmbro: 0.225, largoQuadril: 0.1, coxa: 0.44, braco: 0.29 };

/** @param {Roupa} v */
export const boneco = ({ camisa, calca, pele, cabelo, sapato = '#18181b', farda = false }) => {
  const pano = { r: 0.9 },
    corpo = new Peca()
      // tronco, com a origem no quadril
      .por(
        torno(
          [
            [0.02, -0.04],
            [0.15, -0.03],
            [0.155, 0.08],
            [0.15, 0.2],
            [0.175, 0.36],
            [0.17, 0.48],
            [0.09, 0.555],
            [0.055, 0.58]
          ],
          18
        ),
        (_, y) => (y < 0.06 ? calca : camisa),
        pano,
        0,
        0,
        0,
        0,
        0,
        0,
        [1.22, 1, 0.74]
      )
      .por(cil(0.052, 0.05, 0.12, 10), pele, { r: 0.8 }, 0, 0.6, 0)
      .por(bola(0.112, 16), pele, { r: 0.75 }, 0, 0.745, -0.005, 0, 0, 0, [0.88, 1.12, 0.98])
      .por(bola(0.018, 6), pele, { r: 0.75 }, 0, 0.735, -0.116)
      .por(bola(0.119, 14), cabelo, { r: 0.95 }, 0, 0.785, 0.016, 0, 0, 0, [0.9, 0.92, 0.98]);
  for (const s of [-1, 1])
    corpo
      .por(bola(0.0135, 6), '#101010', { r: 0.3 }, s * 0.038, 0.757, -0.104)
      .por(bola(0.024, 6), pele, { r: 0.8 }, s * 0.1, 0.745, 0, 0, 0, 0, [0.5, 1, 0.8]);
  if (farda) {
    corpo
      .por(cil(0.125, 0.135, 0.055, 20), '#141c33', { r: 0.8 }, 0, 0.835, -0.005)
      .por(cil(0.15, 0.142, 0.035, 20), '#1b2542', { r: 0.8 }, 0, 0.878, -0.005)
      .por(bloco(0.2, 0.012, 0.09, 0.006), '#07080c', { r: 0.25 }, 0, 0.812, -0.135, -0.2)
      .por(bloco(0.036, 0.042, 0.012, 0.005), '#e2b93a', { r: 0.3, m: 0.9 }, 0, 0.845, -0.13)
      .por(bloco(0.05, 0.06, 0.012, 0.006), '#e2b93a', { r: 0.3, m: 0.9 }, -0.09, 0.4, -0.125)
      .por(bloco(0.4, 0.05, 0.27, 0.02), '#0b0b0e', { r: 0.5 }, 0, 0.045, 0)
      .por(bloco(0.05, 0.045, 0.02, 0.006), '#c9ccd2', { r: 0.3, m: 0.9 }, 0, 0.045, -0.135)
      .por(bloco(0.055, 0.12, 0.05, 0.012), '#0b0b0e', { r: 0.5 }, 0.2, -0.01, 0);
    for (const s of [-1, 1]) corpo.por(bloco(0.09, 0.014, 0.05, 0.005), '#e2b93a', { r: 0.4, m: 0.6 }, s * 0.15, 0.525, 0, 0, 0, s * -0.3);
  } else {
    // jaqueta aberta, com zíper e gola
    corpo
      .por(bloco(0.075, 0.4, 0.02, 0.008), '#f1ece0', { r: 0.9 }, 0, 0.3, -0.118)
      .por(bloco(0.26, 0.05, 0.2, 0.02), camisa, pano, 0, 0.55, 0.005);
  }
  const mao = farda ? '#15161a' : pele,
    manga = new Peca().por(bola(0.064, 10), camisa, pano).por(cil(0.056, 0.048, 0.29, 10), camisa, pano, 0, -0.145, 0),
    antebraco = new Peca()
      .por(bola(0.049, 8), camisa, pano)
      .por(cil(0.048, 0.04, 0.2, 10), camisa, pano, 0, -0.1, 0)
      .por(cil(0.034, 0.03, 0.05, 8), mao, { r: 0.8 }, 0, -0.215, 0)
      .por(bloco(0.07, 0.085, 0.034, 0.014), mao, { r: 0.8 }, 0, -0.275, 0);
  // dedos abertos: é por eles que se lê a mão erguida de longe
  for (let i = 0; i < 4; i++)
    antebraco.por(bloco(0.0145, 0.07, 0.018, 0.006), mao, { r: 0.8 }, (i - 1.5) * 0.021, -0.345, 0, 0, 0, (i - 1.5) * 0.1);
  antebraco.por(bloco(0.016, 0.055, 0.018, 0.006), mao, { r: 0.8 }, 0.047, -0.27, 0, 0, 0, 0.75);
  const coxa = new Peca().por(bola(0.082, 10), calca, pano).por(cil(0.08, 0.062, 0.44, 10), calca, pano, 0, -0.22, 0),
    canela = new Peca()
      .por(bola(0.062, 8), calca, pano)
      .por(cil(0.06, 0.05, 0.4, 10), calca, pano, 0, -0.2, 0)
      .por(bloco(0.1, 0.08, 0.26, 0.03), sapato, { r: 0.6 }, 0, -0.42, -0.045);
  return { corpo: corpo.fim(), manga: manga.fim(), antebraco: antebraco.fim(), coxa: coxa.fim(), canela: canela.fim() };
};

/** Porta solta, com a dobradiça na origem e o vidro em cima; fechada, ela se estende para +z. @param {string} cor @param {boolean} [tinta] recebe a cor do carro @param {string} [faixa] */
export const porta = (cor, tinta = false, faixa = '') => {
  const p = new Peca()
    .por(bloco(0.07, 0.56, 1.02, 0.03), cor, { r: 0.22, m: 0.35, t: tinta ? 1 : 0 }, 0, 0.56, 0.51)
    .por(bloco(0.05, 0.05, 0.92, 0.02), '#0b0b0d', { r: 0.5 }, 0, 0.86, 0.5)
    .por(bloco(0.03, 0.34, 0.84, 0.012), '#16222a', { r: 0.06, m: 0.5 }, 0.05, 1.03, 0.5, 0, 0, 0.22)
    .por(bloco(0.03, 0.03, 0.16, 0.01), '#c9ccd2', { r: 0.25, m: 0.9 }, -0.045, 0.72, 0.86);
  if (faixa) p.por(bloco(0.02, 0.09, 0.8, 0.008), faixa, { r: 0.4 }, -0.035, 0.66, 0.46);
  return p.fim();
};
