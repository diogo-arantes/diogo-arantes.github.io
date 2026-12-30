/*
 * MUSICA — compõe as faixas e analisa músicas importadas.
 * Garante: devolve sempre o mesmo contrato `Musica`; mesma fase => mesma música; todo golpe é um ataque audível; `compassos` é a única descrição do ritmo.
 * Nunca: toca som, decide obstáculos ou conhece regras do jogo.
 *
 * @typedef {{t:number, inst:string, midi:number, dur:number, vel:number}} Nota
 * @typedef {{passo:number, t:number, forca:number, altura:number, dur:number}} Golpe  som audível num dos 16 passos do compasso; forca de 0 a 1 é só o que soa, sem peso métrico.
 * @typedef {{t:number, dur:number, frase:number, golpes:Golpe[], virada:number}} Compasso  frase = posição 0..3 na frase de quatro compassos (0 abre, 3 fecha);
 *   virada = passo em que começa a virada de bateria que leva ao próximo "1", ou 16 se não há.
 * @typedef {{toques:number[], fim:number}} Repique  sequência rápida de tambor: instante de cada toque e do acento onde ela desemboca. É sobre os toques que a pista põe as curvas em sequência.
 * @typedef {{t:number, nome:string, energia:number}} Secao  energia de 0 a 1.
 * @typedef {{regiao:string, variacao:1|2|3, bpm:number, tom:number, forma:string[]}} Receita  tom em semitons; variacao escolhe o refrão.
 * @typedef {{id:string, titulo:string, bpm:number, duracao:number, batidas:number[], compassos:Compasso[],
 *            pulso:number, densidade:number, quedas:number[], repiques:Repique[], escala:{raiz:number, menor:boolean}, secoes:Secao[], notas:Nota[], audio:AudioBuffer|null, video?:string}} Musica  Tempos em segundos. video = id do YouTube quando o som vem do player oficial.
 *   pulso = segundos entre setas confortável para esta música (metade, igual ou dobro da batida); densidade = ajuste manual, 1 = normal.
 *   quedas = instantes em que a música "cai" num trecho forte; escala.raiz = classe de altura 0..11 (dó = 0).
 */

const TOM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "0E5:3 8G#4:2" => [{passo, midi, dur}] em semicolcheias */
const frase = s =>
  [...s.matchAll(/(\d+)([A-G])([#b]?)(\d):(\d+)/g)].map(m => ({
    passo: +m[1],
    midi: 12 * (+m[4] + 1) + TOM[m[2]] + (m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0),
    dur: +m[5]
  }));
const PARTITURAS = {
  litoral: {
    titulo: 'Litoral',
    acordes: [
      [53, 57, 60, 64],
      [55, 59, 62, 65],
      [52, 55, 59, 62],
      [57, 60, 64, 67]
    ],
    raizes: [41, 43, 40, 45],
    bumbo: 'x...x...x...x...',
    palma: '....x.......x...',
    prato: 'o.x.o.x.o.x.o.xo',
    baixo: 'x..8..x.8..x.x8.',
    arpejo: 'x.x..x.x..x.x.x.',
    verso: ['4C5:2 6A4:2 10C5:2 12D5:4', '4D5:2 6B4:2 10D5:2 12E5:4', '4E5:2 6D5:2 10B4:2 12G4:4', '0A4:6 8C5:2 12B4:4'],
    refrao: [
      '0E5:3 3D5:3 6C5:2 8D5:2 10E5:2 12A4:4',
      '0D5:3 3C5:3 6B4:2 8C5:2 10D5:2 12G4:4',
      '0B4:3 3D5:3 6E5:2 8G5:3 11E5:3 14D5:2',
      '0C5:6 8A4:2 10C5:2 12D5:2 14E5:2'
    ],
    refrao2: [
      '0C5:2 2E5:2 4G5:4 8E5:2 10D5:2 12C5:4',
      '0D5:2 2G5:2 4B5:4 8A5:2 10G5:2 12D5:4',
      '0G5:3 3E5:3 6B4:2 8D5:4 12E5:4',
      '0E5:3 3D5:3 6C5:2 8A4:4 12B4:2 14C5:2'
    ]
  },
  serra: {
    titulo: 'Serra',
    acordes: [
      [50, 57, 60, 65],
      [50, 53, 58, 62],
      [53, 57, 60, 65],
      [52, 55, 60, 64]
    ],
    raizes: [38, 34, 41, 36],
    bumbo: 'x...x...x...x...',
    palma: '....x.......x...',
    prato: '..x...x...x...x.',
    baixo: '..x.x.x...x.x.8.',
    arpejo: 'x.xx.xx.x.xx.xx.',
    verso: ['0D5:4 6F5:2 8E5:4 14D5:2', '0D5:6 8C5:4 14Bb4:2', '0C5:4 6F5:2 8E5:4 14C5:2', '0D5:4 4E5:4 8C5:8'],
    refrao: [
      '0A4:2 2D5:2 4F5:4 8E5:2 10F5:2 12D5:4',
      '0F5:3 3E5:3 6D5:2 8Bb4:4 12D5:4',
      '0C5:2 2F5:2 4A5:4 8G5:2 10A5:2 12F5:4',
      '0G5:3 3F5:3 6E5:2 8C5:4 12E5:4'
    ],
    refrao2: [
      '0D5:3 3E5:3 6F5:2 8A5:4 12F5:4',
      '0D5:3 3F5:3 6Bb5:2 8A5:4 12F5:4',
      '0A5:3 3G5:3 6F5:2 8C5:4 12F5:4',
      '0E5:3 3F5:3 6G5:2 8E5:4 12C5:4'
    ]
  },
  deserto: {
    titulo: 'Deserto',
    solo: 'corda',
    acordes: [
      [57, 60, 64, 69],
      [55, 59, 62, 67],
      [53, 57, 60, 65],
      [52, 56, 59, 64]
    ],
    raizes: [45, 43, 41, 40],
    bumbo: 'x..x..x.x..x..x.',
    palma: '....x.......x..x',
    prato: 'x.x.x.x.x.x.x.x.',
    baixo: 'x..x..x.8..x..x.',
    arpejo: 'x..x..x.x..x..x.',
    verso: ['0E4:3 3A4:3 6C5:2 8B4:4 12A4:4', '0D4:3 3G4:3 6B4:2 8A4:4 12G4:4', '0C4:3 3F4:3 6A4:2 8G4:4 12F4:4', '0E4:4 4G#4:4 8B4:8'],
    refrao: [
      '0A4:3 3B4:1 4C5:4 8E5:4 12D5:2 14C5:2',
      '0B4:6 6G4:2 8B4:4 12D5:4',
      '0A4:3 3G4:1 4F4:4 8A4:4 12C5:4',
      '0B4:4 4G#4:4 8E5:4 12D5:2 14B4:2'
    ],
    refrao2: [
      '0E5:2 2E5:2 4A5:4 8G5:2 10E5:2 12C5:4',
      '0D5:2 2D5:2 4G5:4 8F5:2 10D5:2 12B4:4',
      '0C5:2 2C5:2 4F5:4 8E5:2 10C5:2 12A4:4',
      '0B4:3 3C5:3 6B4:2 8G#4:4 12E4:4'
    ]
  },
  centro: {
    titulo: 'Centro',
    acordes: [
      [52, 55, 59, 64],
      [52, 55, 60, 64],
      [54, 57, 62, 66],
      [54, 59, 62, 66]
    ],
    raizes: [40, 36, 38, 35],
    bumbo: 'x..x..x...x..x..',
    palma: '....x.......x...',
    prato: 'x.x.x.xxx.x.x.xx',
    baixo: 'x.xx..x.x.8x..x.',
    arpejo: 'x..x..x.x..x..x.',
    verso: [
      '0E4:2 3G4:1 6B4:2 8A4:2 11G4:1 14E4:2',
      '0E4:2 3G4:1 6C5:2 8B4:2 11G4:1 14E4:2',
      '0F#4:2 3A4:1 6D5:2 8B4:2 11A4:1 14F#4:2',
      '0F#4:4 4D4:4 8E4:2 10F#4:2 12B4:4'
    ],
    refrao: [
      '0E5:2 3E5:1 4G5:2 6E5:2 8B5:3 11A5:3 14G5:2',
      '0G5:3 3E5:3 6C5:2 8E5:2 10G5:2 12A5:4',
      '0F#5:2 3F#5:1 4A5:2 6F#5:2 8D6:3 11A5:3 14F#5:2',
      '0F#5:3 3D5:3 6B4:2 8D5:2 10E5:2 12F#5:4'
    ],
    refrao2: [
      '0E5:3 3G5:3 6B5:2 8A5:2 10G5:2 12E5:4',
      '0C5:3 3E5:3 6G5:2 8E5:2 10D5:2 12C5:4',
      '0D5:3 3F#5:3 6A5:2 8B5:2 10A5:2 12F#5:4',
      '0B4:2 2D5:2 4F#5:4 8E5:2 10D5:2 12B4:4'
    ]
  },
  neve: {
    titulo: 'Neve',
    acordes: [
      [54, 59, 62, 66],
      [55, 59, 62, 67],
      [54, 57, 62, 66],
      [52, 57, 61, 64]
    ],
    raizes: [35, 43, 38, 45],
    bumbo: 'x.....x.x.....x.',
    palma: '....x.......x...',
    prato: 'x.x.x.x.x.x.x.x.',
    baixo: 'x.....x.x...8.x.',
    arpejo: 'x.xx.xx.x.xx.xx.',
    verso: ['0B4:4 6D5:2 8F#5:8', '0D5:4 6B4:2 8G4:8', '0A4:4 6D5:2 8F#5:4 12E5:4', '0C#5:6 8A4:8'],
    refrao: [
      '0F#5:3 3D5:3 6B4:2 8D5:4 12F#5:4',
      '0G5:4 4F#5:2 6D5:2 8B4:8',
      '0A4:3 3D5:3 6F#5:2 8E5:4 12D5:4',
      '0E5:6 6C#5:2 8A4:4 12C#5:4'
    ],
    refrao2: [
      '0B5:4 4A5:2 6F#5:2 8D5:4 12F#5:4',
      '0G5:3 3B5:3 6A5:2 8G5:4 12D5:4',
      '0F#5:3 3A5:3 6F#5:2 8D5:4 12E5:4',
      '0C#5:3 3E5:3 6A5:2 8G5:4 12E5:4'
    ]
  },
  serradomar: {
    titulo: 'Serra do Mar',
    // baião no modo mixolídio, com a quarta aumentada que dá o sotaque
    acordes: [
      [57, 61, 64, 67],
      [55, 59, 62, 67],
      [57, 62, 66, 69],
      [57, 61, 64, 69]
    ],
    raizes: [45, 43, 38, 45],
    bumbo: 'x..x..x.x..x..x.',
    palma: '....x.......x..x',
    prato: 'x.oxx.oxx.oxx.ox',
    baixo: 'x..x..8.x..x..8.',
    arpejo: 'x.xx.x.xx.xx.x.x',
    verso: ['0A4:3 3C#5:3 6E5:2 8D#5:2 10E5:2 12C#5:4', '0B4:3 3D5:3 6B4:2 8G4:8', '0A4:3 3D5:3 6F#5:2 8E5:4 12D5:4', '0C#5:6 6B4:2 8A4:8'],
    refrao: [
      '0E5:2 2G5:1 3E5:3 6C#5:2 8A4:2 10C#5:2 12E5:4',
      '0D5:2 2G5:1 3D5:3 6B4:2 8G4:4 12B4:2 14D5:2',
      '0F#5:2 2A5:1 3F#5:3 6D5:2 8A4:4 12D5:2 14F#5:2',
      '0E5:3 3D#5:3 6E5:2 8A5:4 12E5:4'
    ],
    refrao2: [
      '0A5:3 3G5:3 6E5:2 8G5:2 10E5:2 12C#5:4',
      '0G5:3 3D5:3 6B4:2 8D5:2 10G5:2 12B5:4',
      '0A5:3 3F#5:3 6D5:2 8F#5:2 10A5:2 12F#5:4',
      '0E5:2 2C#5:2 4E5:4 8A5:4 12G5:4'
    ]
  },
  futuro: {
    titulo: 'Cidade 2099',
    acordes: [
      [53, 56, 60, 65],
      [53, 56, 61, 65],
      [51, 56, 60, 63],
      [51, 55, 58, 63]
    ],
    raizes: [41, 37, 44, 39],
    bumbo: 'x...x...x...x...',
    palma: '....x.......x..x',
    prato: '..x...x...x...x.',
    baixo: 'x.x8x.x8x.x8x.x8',
    arpejo: 'xxx.xxx.xxx.xxx.',
    verso: [
      '0F4:2 3Ab4:2 6C5:2 8Bb4:4 12Ab4:4',
      '0F4:2 3Ab4:2 6Db5:2 8C5:4 12Ab4:4',
      '0Eb4:2 3Ab4:2 6C5:2 8Bb4:4 12Ab4:4',
      '0Eb4:2 3G4:2 6Bb4:2 8G4:8'
    ],
    refrao: [
      '0C5:2 3C5:1 4F5:2 6Eb5:2 8C5:3 11Ab4:3 14Bb4:2',
      '0Db5:3 3F5:3 6Ab5:2 8F5:4 12Eb5:4',
      '0C5:2 3C5:1 4Eb5:2 6Ab5:2 8G5:3 11Eb5:3 14C5:2',
      '0Bb4:3 3Eb5:3 6G5:2 8F5:4 12Eb5:4'
    ],
    refrao2: [
      '0F5:3 3Ab5:3 6C6:2 8Bb5:2 10Ab5:2 12F5:4',
      '0F5:3 3Db5:3 6Ab5:2 8F5:4 12Db5:4',
      '0Eb5:3 3C5:3 6Ab5:2 8G5:2 10Ab5:2 12Eb5:4',
      '0G5:2 2Bb5:2 4G5:4 8Eb5:4 12Bb4:4'
    ]
  }
};
const NOMES = { intro: 'Abertura', verso: 'Estrofe', pre: 'Subida', refrao: 'Refrão', ponte: 'Ponte', saida: 'Divisa' };
const ENERGIA = { intro: 0.25, verso: 0.5, pre: 0.68, refrao: 1, ponte: 0.3, saida: 0.5 };
/** Tônica de cada partitura antes da transposição: [classe de altura, menor?] @type {Record<string,[number,boolean]>} */
const TONICA = {
  litoral: [0, false],
  serra: [2, true],
  deserto: [9, true],
  centro: [4, true],
  neve: [11, true],
  futuro: [5, true],
  serradomar: [9, false]
};
/** @param {string} id @param {Receita} rec @returns {Musica} */
export const compor = (id, rec) => {
  const p = PARTITURAS[rec.regiao],
    passo = 60 / rec.bpm / 4,
    solo = p.solo || 'melodia';
  const notas = [],
    compassos = [],
    secoes = [],
    batidas = [];
  /** @type {Repique[]} */ const repiques = [];
  const por = (t, inst, midi, dur, vel) => notas.push({ t, inst, midi: midi && midi + rec.tom, dur, vel });
  let c = 0,
    refroes = 0; // compasso absoluto; quantos refrões já passaram
  rec.forma.forEach(f => {
    const tipo = f.replace(/\d+/, ''),
      n = +f.match(/\d+/)[0];
    if (tipo === 'refrao') refroes++;
    const cantado = rec.variacao === 2 || (rec.variacao === 3 && refroes % 2 === 0) ? p.refrao2 : p.refrao;
    secoes.push({ t: c * 16 * passo, nome: NOMES[tipo], energia: ENERGIA[tipo] });
    if (tipo === 'refrao' || tipo === 'saida') por(c * 16 * passo, 'ataque', 0, 1.6, 0.8);
    if (tipo === 'pre') por(c * 16 * passo, 'subida', 0, n * 16 * passo, 0.8);
    const n_1 = n - 1;
    for (let b = 0; b < n; b++, c++) {
      const h = c % 4,
        t0 = c * 16 * passo,
        ac = p.acordes[h],
        raiz = p.raizes[h];
      const cheio = tipo === 'refrao',
        ritmo = tipo === 'verso' || cheio || tipo === 'pre';
      const mel = tipo === 'saida' ? [] : frase((cheio ? cantado : p.verso)[h]);
      const canta = cheio || tipo === 'ponte' || tipo === 'verso',
        fecha = ritmo && tipo !== 'pre' && b % 4 === 3,
        vai = fecha ? (cheio ? 8 : 12) : 16,
        golpes = []; // a cada quatro compassos, virada de tambor
      ac.forEach(m => por(t0, 'cama', m, 16 * passo * (tipo === 'saida' ? 2 : 0.98), cheio ? 0.8 : 0.6));
      for (let q = 0; q < 16; q++) {
        const t = t0 + q * passo;
        let forca = 0; // só soma o que realmente soa; a métrica apenas desempata no fim
        if (q % 4 === 0) batidas.push(t);
        if (tipo === 'saida') {
          if (q === 0 && b === 0) por(t, 'bumbo', 0, 0.3, 1);
          continue;
        }
        const vira = tipo === 'pre' && b === n - 1,
          tambor = q >= vai && (q % 2 === 0 || (cheio && q > 12));
        if (ritmo && !vira && p.bumbo[q] === 'x') {
          por(t, 'bumbo', 0, 0.3, 1);
          forca += 0.25;
        }
        if (tambor) {
          por(t, 'tambor', 57 - (q - vai) * 2, 0.2, 0.7 + (q - vai) * 0.04);
          forca += 0.45;
        }
        if (ritmo && !vira && !tambor && p.palma[q] === 'x') {
          por(t, 'palma', 0, 0.2, cheio ? 1 : 0.8);
          forca += 0.3;
        }
        if (vira && (q < 8 ? q % 2 === 0 : true)) {
          por(t, 'palma', 0, 0.1, 0.35 + q * 0.04);
          forca += 0.5;
        }
        if (p.prato[q] !== '.' && tipo !== 'ponte')
          por(t, p.prato[q] === 'o' || q % 4 !== 2 ? 'prato' : 'aberto', 0, 0.1, tipo === 'intro' ? 0.4 : 0.7);
        if (p.baixo[q] !== '.' && tipo !== 'ponte') {
          por(t, 'baixo', raiz + (p.baixo[q] === '8' ? 12 : 0), passo * 1.7, tipo === 'intro' ? 0.6 : 1);
          forca += 0.15;
        }
        if (p.arpejo[q] === 'x' && tipo !== 'verso')
          por(t, 'arpejo', ac[(q * 5 + c) % 4] + 12 + (q % 3 === 2 ? 12 : 0), passo * 1.4, tipo === 'refrao' ? 0.45 : 0.7);
        const m = mel.find(x => x.passo === q);
        if (m && canta) {
          por(t, cheio ? solo : 'sino', m.midi, m.dur * passo * 0.95, cheio ? 1 : 0.8);
          if (cheio && c % 8 > 3) por(t, 'sino', m.midi + 12, m.dur * passo * 0.8, 0.35);
          forca += 0.55;
        }
        if (forca >= 0.15)
          golpes.push({ passo: q, t, forca: Math.min(1, forca), altura: m ? m.midi : raiz + 24, dur: m && canta ? m.dur * passo : passo });
      }
      {
        const tq = notas
          .filter(n => n.t >= t0 - 1e-6 && (n.inst === 'tambor' || (n.inst === 'palma' && tipo === 'pre' && b === n_1)))
          .map(n => n.t);
        if (tq.length > 2) repiques.push({ toques: tq, fim: t0 + 16 * passo });
      }
      compassos.push({ t: t0, dur: 16 * passo, frase: b % 4, golpes, virada: tipo === 'pre' && b === n - 1 ? 8 : vai });
    }
  });
  const duracao = c * 16 * passo;
  batidas.push(duracao);
  return {
    id,
    titulo: p.titulo,
    bpm: rec.bpm,
    duracao,
    batidas,
    compassos,
    secoes,
    notas,
    repiques,
    audio: null,
    pulso: passo * 4,
    densidade: 1,
    quedas: secoes.filter((s, i) => i && s.nome === 'Refrão' && secoes[i - 1].nome !== 'Refrão').map(s => s.t),
    escala: { raiz: (((TONICA[rec.regiao][0] + rec.tom) % 12) + 12) % 12, menor: TONICA[rec.regiao][1] }
  };
};
