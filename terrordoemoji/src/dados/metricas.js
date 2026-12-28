/*
 * METRICAS — contagens do funil: abriu, começou, terminou, jogou de novo, voltou outro dia, compartilhou.
 * Garante: sem consentimento nada é gravado; com ele, só números inteiros e a data de cada dia jogado ficam neste aparelho, e a pessoa pode ver, copiar e apagar.
 * Nunca: envia nada, identifica alguém ou guarda o que foi digitado, a música ou o endereço da página.
 *
 * @typedef {'abriu'|'comecou'|'terminou'|'fugiu'|'revanche'|'desafioCriado'|'desafioAberto'|'clipe'|'imagem'|'replay'|'tutorial'} Passo
 * @typedef {{passos:Partial<Record<Passo, number>>, dias:string[], primeiraEm:number}} Contagens  primeiraEm = segundos entre abrir a página e a primeira corrida, na primeira visita.
 */

/** @returns {Contagens} */ export const zeradas = () => ({ passos: {}, dias: [], primeiraEm: 0 });

export const Metricas = class {
  /** @param {{ler:()=>Contagens|null, gravar:(c:Contagens|null)=>void, permitido:()=>boolean, agora:()=>number}} meio */
  constructor(meio) {
    this.meio = meio;
    this.inicio = meio.agora();
    this.c = (meio.permitido() && meio.ler()) || zeradas();
    this.contar('abriu');
  }
  /** Conta na memória; só grava se houver permissão. @param {Passo} p */
  contar(p) {
    const c = this.c,
      hoje = new Date(this.meio.agora()).toISOString().slice(0, 10);
    c.passos[p] = (c.passos[p] || 0) + 1;
    if (p === 'comecou' && !c.primeiraEm) c.primeiraEm = Math.max(1, Math.round((this.meio.agora() - this.inicio) / 1000));
    if (p === 'comecou' && !c.dias.includes(hoje)) c.dias = [...c.dias, hoje].slice(-60);
    if (this.meio.permitido()) this.meio.gravar(c);
  }
  /** A pessoa mudou de ideia: guarda o que há ou apaga tudo. @param {boolean} sim */
  permitir(sim) {
    if (!sim) this.c = zeradas();
    this.meio.gravar(sim ? this.c : null);
  }
  /** O funil deste aparelho, em respostas de sim ou não e contagens. */
  resumo() {
    const p = this.c.passos,
      d = this.c.dias.map(x => Date.parse(x) / 864e5);
    return {
      comecou: !!p.comecou,
      terminou: !!p.terminou,
      segunda: (p.comecou || 0) > 1,
      diaSeguinte: d.some(x => d.includes(x + 1)),
      compartilhou: !!(p.desafioCriado || p.clipe || p.imagem),
      corridas: p.comecou || 0,
      revanches: p.revanche || 0,
      dias: d.length,
      primeiraEm: this.c.primeiraEm
    };
  }
};
