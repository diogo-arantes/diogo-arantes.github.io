/*
 * LIMITE — segura estímulos repetidos: no máximo `n` por janela, com intervalo mínimo entre eles.
 * Garante: nunca passa de três clarões por segundo, o limite de segurança visual usado em acessibilidade.
 * Nunca: lê relógio: quem chama diz a hora.
 */
export const Limite = class {
  /** @param {number} n @param {number} janela segundos @param {number} minimo segundos entre um e outro */
  constructor(n, janela, minimo) {
    this.n = n;
    this.janela = janela;
    this.minimo = minimo;
    /** @type {number[]} */ this.ultimos = [];
  }
  /** @param {number} agora segundos @returns {boolean} pode acontecer agora? */
  passa(agora) {
    this.ultimos = this.ultimos.filter(t => agora - t < this.janela);
    const u = this.ultimos[this.ultimos.length - 1];
    if (this.ultimos.length >= this.n || (u !== undefined && agora - u < this.minimo)) return false;
    this.ultimos.push(agora);
    return true;
  }
};
