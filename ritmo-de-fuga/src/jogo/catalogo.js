/*
 * CATALOGO — carros, pinturas e itens da pista: só dados.
 * Garante: cada carro troca uma vantagem por um custo; nenhum é melhor em tudo.
 * Nunca: guarda o que a pessoa tem ou aplica efeitos.
 */

/** @type {Carro[]} cada um troca uma vantagem por um custo; nenhum é melhor em tudo */
export const CARROS = [
  { id: 'brisa', nome: 'Brisa', estilo: 'Cupê clássico', dom: 'Equilibrado em tudo. Bom para aprender a estrada.', cor: '#c8401f' },
  {
    id: 'faisca',
    nome: 'Faísca',
    estilo: 'Hatch turbinado',
    dom: 'Nitro carrega 40% mais rápido, mas larga perto da polícia.',
    cor: '#f0ae1c',
    nitro: 1.4,
    inicio: 57
  },
  {
    id: 'sucuarana',
    nome: 'Suçuarana',
    estilo: 'Muscle de capô longo',
    dom: 'Raspão vale o dobro e enche o nitro.',
    cor: '#d8641c',
    raspao: 2,
    inicio: 65,
    nitro: 0.9
  },
  { id: 'maresia', nome: 'Maresia', estilo: 'Conversível de praia', dom: 'Junta 50% mais fichas.', cor: '#2f9fa8', fichas: 1.5 },
  {
    id: 'trovao',
    nome: 'Trovão',
    estilo: 'Gran turismo',
    dom: 'A Febre dura 11 segundos em vez de 8.',
    cor: '#1d4a3a',
    febreSeg: 11,
    inicio: 63
  },
  {
    id: 'jagunco',
    nome: 'Jagunço',
    estilo: 'Picape de lida',
    dom: 'Blindada: a primeira batida não conta.',
    cor: '#7a4a2a',
    casca: 1,
    nitro: 0.85
  },
  {
    id: 'vagalume',
    nome: 'Vaga-lume',
    estilo: 'Elétrico',
    dom: 'Larga com o nitro pela metade.',
    cor: '#e6e9ee',
    carga: 50,
    nitro: 1.05,
    inicio: 65
  },
  {
    id: 'jatoba',
    nome: 'Jatobá',
    estilo: 'SUV de luxo',
    dom: 'Perdoa duas batidas, mas o nitro demora.',
    cor: '#20242c',
    casca: 2,
    nitro: 0.65
  },
  {
    id: 'carcara',
    nome: 'Carcará',
    estilo: 'Superesportivo',
    dom: 'Larga com 95 m de vantagem. A Febre pede mais combo.',
    cor: '#b01226',
    inicio: 95,
    febre: 1.25
  },
  {
    id: 'boitata',
    nome: 'Boitatá',
    estilo: 'Hipercarro',
    dom: 'Acende a Febre bem mais cedo, com a polícia na cola.',
    cor: '#3a1f8f',
    febre: 0.65,
    inicio: 51
  },
  {
    id: 'tatu',
    nome: 'Tatu',
    estilo: 'Compacto dos anos 50',
    dom: 'Pequeno e arisco: raspão vale 50% mais e o nitro carrega bem.',
    cor: '#a9d6b8',
    raspao: 1.5,
    nitro: 1.15,
    inicio: 61
  },
  {
    id: 'caravela',
    nome: 'Caravela',
    estilo: 'Rabo de peixe',
    dom: 'Desfila: 30% mais fichas e Febre de 9 segundos.',
    cor: '#e7a9b4',
    fichas: 1.3,
    febreSeg: 9,
    inicio: 63,
    nitro: 0.9
  },
  {
    id: 'cangaco',
    nome: 'Cangaço',
    estilo: 'Hot rod',
    dom: 'Motor à mostra: larga com nitro cheio, colado na polícia.',
    cor: '#7c1f16',
    carga: 100,
    inicio: 49
  },
  {
    id: 'coronel',
    nome: 'Coronel',
    estilo: 'Sedã dos anos 30',
    dom: 'Lataria grossa: perdoa uma batida e larga na frente.',
    cor: '#d3bd8c',
    casca: 1,
    inicio: 77,
    nitro: 0.75
  },
  {
    id: 'romeira',
    nome: 'Romeira',
    estilo: 'Caminhonete antiga',
    dom: 'Começa com 2 voos guardados em vez de 1.',
    cor: '#5f8f8a',
    voos: 2,
    inicio: 65,
    nitro: 0.9
  }
].map(c => ({ inicio: 70, nitro: 1, casca: 0, raspao: 1, fichas: 1, febre: 1, febreSeg: 8, carga: 0, voos: 1, ...c }));
/** Pinturas da garagem: valem para todos os carros. preco 0 = liberada. @type {{cor:string,nome:string,preco:number}[]} */
export const PINTURAS = [
  ['#c8401f', 'Urucum', 0],
  ['#e8e4da', 'Areia', 0],
  ['#20242c', 'Grafite', 0],
  ['#1f5f9e', 'Azul-marinho', 0],
  ['#1d5a3c', 'Mata', 0],
  ['#f0ae1c', 'Ipê', 250],
  ['#2f9fa8', 'Piscina', 250],
  ['#d8641c', 'Dendê', 250],
  ['#8c1230', 'Vinho', 400],
  ['#d8a08c', 'Ouro rosa', 600],
  ['#5a2ca0', 'Jabuticaba', 600],
  ['#8fd42a', 'Limão', 900],
  ['#efdcae', 'Creme', 0],
  ['#a4552f', 'Terracota', 0],
  ['#a9d6b8', 'Menta', 0],
  ['#8fc3e0', 'Céu de maio', 0],
  ['#e7a9b4', 'Rosa-chá', 250],
  ['#e01f3d', 'Cereja', 250],
  ['#0f4a52', 'Petróleo', 250],
  ['#b79be0', 'Lilás', 400],
  ['#b0622e', 'Cobre', 400],
  ['#b9bec6', 'Prata', 400],
  ['#d9c29a', 'Champanhe', 600],
  ['#ff2f8e', 'Rosa-choque', 900],
  ['#1f4dff', 'Azul elétrico', 900],
  ['#08080a', 'Asfalto', 1200],
  ['#d9a520', 'Ouro', 1500]
]
  .map(([cor, nome, preco]) => ({ cor, nome, preco }))
  .sort((a, b) => a.preco - b.preco);
/** Itens da pista: segundos de efeito (0 = guardado ou imediato). @type {Record<string,{nome:string, texto:string, cor:string, dura:number}>} */
export const ITENS = {
  voo: { nome: 'Turbo', texto: 'mais um voo guardado', cor: '#ff7a1e', dura: 0 },
  fantasma: { nome: 'Invisível', texto: 'atravesse tudo por 5 segundos', cor: '#b48cff', dura: 5 },
  ima: { nome: 'Ímã', texto: 'fichas em dobro', cor: '#ff3b4e', dura: 9 },
  escudo: { nome: 'Escudo', texto: 'segura uma batida', cor: '#3aa0ff', dura: 0 },
  dobro: { nome: 'Pontos ×2', texto: 'por 9 segundos', cor: '#ffc23a', dura: 9 }
};
