/*
 * FASES — a campanha (21 pistas em 7 regiões), os modos e a régua de dificuldade.
 * Garante: toda dificuldade do jogo sai de `regua(nivel, modo)`.
 * Nunca: gera pista ou julga jogada.
 */

/** Formas das faixas compostas: partes e quantos compassos cada uma dura. */
const F2 = ['intro2', 'verso8', 'pre4', 'refrao8', 'verso4', 'ponte4', 'pre4', 'refrao8', 'saida2'];
const F4 = ['intro2', 'verso8', 'pre4', 'refrao8', 'verso8', 'pre4', 'refrao8', 'ponte4', 'pre4', 'refrao8', 'refrao4', 'saida2'];
const F1 = ['intro4', 'verso8', 'pre4', 'refrao8', 'ponte4', 'pre2', 'refrao8', 'saida2'];
const F3 = ['intro2', 'pre2', 'refrao8', 'verso8', 'pre4', 'refrao8', 'ponte4', 'pre4', 'refrao8', 'saida2'];
/** Cidade e campo começam com o sol no horizonte e escurecem em um minuto. */ const ANOITECE = [0.75, 3, 60];
/** Na Cidade 2099 é sempre noite. */ const NOITE = [2.45, 2.9];
/** @type {any[][]} regiao, nome, bpm, tom, variacao, forma, perigo novo, luz, clima, falha, missao, precisao */
const LISTA = [
  ['litoral', 'Beira-mar', 108, 0, 1, F1, '', [0, 0.8], '', 0, ['fichas', 70], 75],
  ['litoral', 'Ressaca', 114, 2, 2, F1, 'obra', [0.4, 1.3], '', 0, ['raspao', 30], 78],
  ['litoral', 'Maré alta', 120, -3, 3, F2, 'baixo', [0.9, 1.9], '', 0, ['combo', 30], 80],
  ['serra', 'Pé da serra', 118, 0, 1, F2, 'oleo', ANOITECE, '', 0, ['fitas', 3], 80],
  ['serra', 'Neblina', 124, 3, 2, F2, '', ANOITECE, 'neblina', 0, ['semBatida', 0], 82],
  ['serra', 'Curva da onça', 132, -2, 3, F3, 'fechada', ANOITECE, '', 0, ['raspao', 42], 82],
  ['deserto', 'Reta sem fim', 122, 0, 1, F2, 'contramao', [0.1, 1], '', 0, ['combo', 45], 84],
  ['deserto', 'Poeira', 130, 2, 2, F3, '', [0.5, 1.2], 'poeira', 0, ['nitro', 3], 84],
  ['deserto', 'Cânion', 138, -3, 3, F3, 'espinhos', [0.9, 2], '', 0, ['fichas', 90], 86],
  ['centro', 'Marginal', 138, 0, 1, F3, '', ANOITECE, '', 0, ['raspao', 36], 86],
  ['centro', 'Temporal', 146, 2, 2, F4, '', ANOITECE, 'chuva', 0, ['semBatida', 0], 88],
  ['centro', 'Fronteira', 152, -2, 3, F4, '', ANOITECE, '', 1, ['combo', 90], 90],
  ['neve', 'Primeira neve', 128, 0, 1, F2, '', [0.2, 1.4], '', 0, ['fitas', 3], 86],
  ['neve', 'Aurora', 140, 2, 2, F3, '', [1.6, 3, 40], '', 0, ['raspao', 40], 88],
  ['neve', 'Nevasca', 150, -2, 3, F4, '', [0.7, 1.7], 'nevasca', 0, ['semBatida', 0], 88],
  ['futuro', 'Linha alta', 140, 0, 1, F3, '', NOITE, '', 0, ['nitro', 3], 88],
  ['futuro', 'Distrito neon', 148, 2, 2, F4, '', NOITE, '', 0, ['combo', 90], 90],
  ['futuro', 'Último nível', 156, -2, 3, F4, '', NOITE, '', 1, ['combo', 110], 92],
  ['serradomar', 'Caminho do mar', 126, 0, 1, F3, '', [-1, 0.5], '', 0, ['fichas', 100], 88],
  ['serradomar', 'Véu de noiva', 134, 3, 2, F2, '', [-0.75, 1.1], 'neblina', 0, ['fitas', 3], 90],
  ['serradomar', 'Descida da serra', 144, -2, 3, F4, '', [-0.3, 2.2], '', 0, ['semBatida', 0], 90]
];
/** @type {Fase[]} */ export const FASES = LISTA.map((l, i) => ({
  id: l[0] + ((i % 3) + 1),
  regiao: l[0],
  nome: l[1],
  nivel: i + 1,
  receita: { regiao: l[0], bpm: l[2], tom: l[3], variacao: l[4], forma: l[5] },
  perigos: LISTA.slice(0, i + 1)
    .map(x => x[6])
    .filter(Boolean),
  luz: l[7],
  clima: l[8],
  falha: !!l[9],
  missao: { tipo: l[10][0], meta: l[10][1] },
  precisao: l[11]
}));
export const MODOS = { passeio: 'Passeio', fuga: 'Fuga', implacavel: 'Implacável' };
/** Régua de dificuldade: do nível 12 em diante quem aperta é a música. @param {number} nivel 1..21 @param {string} modo chave de MODOS @returns {Regua} */
export const regua = (nivel, modo) => {
  const p = Math.min(1, (nivel - 1) / 11),
    e = (a, b) => a + (b - a) * p,
    m = modo === 'passeio' ? 0 : modo === 'fuga' ? 1 : 2;
  return {
    perfeito: e(0.06, 0.045) * [1.25, 1.1, 0.95][m],
    bom: e(0.135, 0.1) * [1.25, 1.12, 1][m],
    calmo: e(2.2, 1) * [1.5, 1.2, 0.95][m],
    cheio: e(1.4, 0.5) * [1.5, 1.22, 0.92][m],
    trafego: e(0.28, 0.55) * [1, 0.88, 0.95][m],
    policia: m > 0,
    dreno: e(0.25, 0.9) * [0, 0.6, 0.9][m],
    erro: e(0.85, 1.15) * [0, 0.46, 0.55][m],
    minimo: e(0.4, 0.19) * [1.35, 1.15, 0.96][m],
    rajada: e(0.21, 0.165) * [1.15, 1.06, 0.96][m],
    curvas: [4, Math.round(e(4, 6)), 8][m],
    folego: e(0.5, 0.3) * [1.2, 1.12, 0.92][m],
    alivio: m < 2
  };
};
