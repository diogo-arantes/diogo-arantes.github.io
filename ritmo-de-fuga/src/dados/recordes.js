/*
 * RECORDES — as cinco melhores corridas de cada configuração, só deste aparelho.
 * Garante: a lista sai em ordem e com no máximo cinco; só se comparam corridas de mesma chave.
 * Nunca: inventa adversários, junta configurações diferentes ou diz que é um ranking público.
 *
 * @typedef {{pontos:number, nota:string, precisao:number, combo:number, quando:number}} Marca  nota '' = foi pego.
 */
const CABEM = 5;
const MAX_CHAVES = 80;

/** Junta a corrida ao quadro. @param {Record<string, Marca[]>} quadro @param {string} chave @param {Marca} m @returns {number} posição (1 a 5), ou 0 se não entrou */
export const anotarMarca = (quadro, chave, m) => {
  const v = [...(quadro[chave] || []), m].sort((a, b) => b.pontos - a.pontos || a.quando - b.quando).slice(0, CABEM);
  delete quadro[chave];
  quadro[chave] = v; // a mais recente vai para o fim: a poda tira as configurações mais esquecidas
  for (const k of Object.keys(quadro)) if (Object.keys(quadro).length > MAX_CHAVES) delete quadro[k];
  return v.indexOf(m) + 1;
};
/** @param {Record<string, Marca[]>} quadro @param {string} chave */
export const melhorDe = (quadro, chave) => quadro[chave]?.[0]?.pontos || 0;
/** Notas guardadas antes de virarem musicais. */ const ANTIGAS = { S: 'Si', A: 'Lá', B: 'Sol', C: 'Mi', D: 'Dó' };
/** @param {string} n nota de uma `Marca` */
export const nomeDaNota = n => ANTIGAS[n] || n;
