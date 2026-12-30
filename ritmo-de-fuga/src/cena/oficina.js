/*
 * OFICINA — o contrato das ferramentas que `Mundo` empresta a cada região para montar o cenário.
 * Garante: só tipos.
 * Nunca: contém código que roda.
 *
 * @typedef {(r:()=>number, g:number)=>number[]} Poe  recebe um sorteio próprio e o número da cópia; devolve [x, y, giroY, escala, escalaY, escalaZ].
 * @typedef {{liso?:1, desl?:number, alcance?:number, voa?:1, gira?:1, tunel?:[number,number], longe?:1, comprido?:number, seme?:number, luz?:(x:number, S:number)=>number[]}} Extra
 *   liso = sem sorteio de posição ao longo da pista; desl e alcance em metros; comprido = metros que a peça avança além da posição; voa = plana em círculos; tunel = só existe dentro dos túneis, com estas folgas nas pontas; longe = fica atrás dos morros, então não some perto deles; luz = [x, y, S, r, g, b, tamanho].
 * @typedef {{
 *   camada:(pecas:any[][], passo:number, poe:Poe, extra?:Extra)=>void,
 *   solido:any, liso:any, janelas:any,
 *   sombra:(largura:number, comprimento:number)=>any[],
 *   letra:(textura:any, brilho?:number)=>any,
 *   gente:(passo:number, poe:Poe, braco?:number)=>void,
 *   quadra:(g:number, cheios:number, ciclo:number, d?:number)=>boolean,
 *   livre:(S:number)=>boolean,
 *   some:number[], lado:(g:number)=>number, dens:number, batS:number
 * }} Oficina  camada = peças que se repetem a cada `passo` metros; livre = nenhum salto de refrão passa por esse ponto; batS = metros por batida.
 */
export {};
