/*
 * TEXTOS — frases do rádio, missões, novidades e dicas.
 * Garante: só dados, em português.
 * Nunca: decide quando aparecem.
 */

export const TEXTO_MISSAO = {
  semBatida: () => 'Não bata em nada',
  combo: m => `Chegue a ${m} de combo`,
  raspao: m => `Passe raspando por ${m} carros`,
  fichas: m => `Pegue ${m}% das fichas`,
  fitas: m => `Ache as ${m} fitas cassete`,
  nitro: m => `Use o nitro ${m} vezes`
};
export const NOVIDADE = {
  obra: 'obras na pista',
  baixo: 'carretas atravessadas',
  oleo: 'óleo na pista',
  fechada: 'motoristas que fecham você',
  contramao: 'viaturas na contramão',
  espinhos: 'helicóptero com espinhos'
};
export const CLIMA = { neblina: 'neblina', poeira: 'tempestade de poeira', chuva: 'chuva forte', nevasca: 'nevasca' };
export const RADIO = {
  comum: [
    'Central, suspeito passou do radar a mais de cem.',
    'Todas as unidades: ele dirige no ritmo do rádio.',
    'Perdemos contato visual. Alguém viu esse carro?',
    'Unidade 12, feche a saída do posto.',
    'Ele acabou de saltar a barreira. Repito, saltou.'
  ],
  litoral: ['Suspeito na orla, sentido norte.', 'Cuidado com os banhistas, unidade 7.'],
  serra: ['Subindo a serra. Reforço no mirante.', 'Atenção: capivaras no acostamento.'],
  deserto: ['Reta longa, ele vai abrir vantagem.', 'Unidades na contramão autorizadas.'],
  centro: ['Ele entrou na marginal. Fechem os acessos.', 'Se cruzar a fronteira, acabou para nós.'],
  neve: ['Pista congelada, unidade 4. Vá com calma.', 'Ele deixou rastro na neve. Sigam.'],
  serradomar: ['Ele sumiu na bruma. Fechem a saída do túnel.', 'Pista molhada perto da cachoeira, unidade 9.'],
  futuro: ['Drones no ar. Alvo na linha alta.', 'Protocolo 2099: fechem o portal.'],
  sua: ['Que música é essa no rádio dele?']
};
export const DICAS = {
  lado: ['←|→', 'Vire para o lado da seta quando as hastes fecharem', 'Toque no lado da seta quando as hastes fecharem'],
  segura: ['←|→', 'Linha larga: vire e segure até ela acabar', 'Linha larga: toque no lado e segure até acabar'],
  pulo: ['↑', 'Barreira! Salte quando as hastes fecharem', 'Barreira! Toque no meio da tela'],
  baixo: ['↓', 'Carreta atravessada: abaixe no tempo', 'Carreta! Toque no meio, na parte de baixo'],
  nitro: ['Shift', 'Nitro cheio: solte para abrir distância', 'Nitro cheio: toque no botão'],
  voo: ['X', 'Turbo guardado: voe por cima de tudo', 'Turbo guardado: toque em Voar'],
  ceu: ['←|→', 'No ar é livre: pegue as estrelas', 'No ar é livre: toque dos lados e pegue as estrelas']
};
