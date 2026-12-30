/*
 * POLICIA — as viaturas atrás do carro: distância, cerco de uma a três e investidas pela lateral.
 * Garante: posição e aviso saem só do que `Partida` diz; numa investida, a faixa fica acesa desde o anúncio até a viatura emparelhar.
 * Nunca: decide se ela acertou alguém.
 */
import { xFaixa } from '../jogo/pista.js';

const RECUO = 0.9; // segundos para a viatura da investida voltar para trás

export const Policia = class {
  /** @param {any[]} viaturas malhas com `az` e `vm` (giroflex) @param {(x:number,y:number,z:number,r:number,g:number,b:number,w:number,h?:number)=>void} luz */
  constructor(viaturas, luz) {
    this.viaturas = viaturas;
    this.luz = luz;
    this.reiniciar();
  }
  reiniciar() {
    this.x = this.viaturas.map(() => 0);
    this.i = 0;
    for (const g of this.viaturas) {
      g.pz = undefined;
      g.visible = false;
    }
  }
  /**
   * @param {{t:number, dt:number, p:any, x:number, preso:boolean, some:boolean, calmo:boolean}} q  p = Partida; x = posição lateral do carro; some = menu e garagem
   */
  quadro({ t, dt, p, x, preso, some, calmo }) {
    const suave = (a, b, v) => a + (b - a) * (1 - Math.exp(-v * dt)),
      I = p.pista.investidas,
      az = preso ? 1 : p.distancia / 100,
      livre = p.acabou && p.fugiu ? Math.min(60, (t - p.t) * 22) : 0; // escapou: elas ficam para trás
    if (this.i && t < I[this.i - 1].aviso) this.i = 0; // a corrida recomeçou
    while (this.i < I.length && I[this.i].t + RECUO < t) this.i++;
    const v = !some && !p.acabou && this.i < I.length && t >= I[this.i].aviso ? I[this.i] : null;
    this.viaturas.forEach((g, i) => {
      const l = [-1, 1, 0][i],
        ataca = v && i === (v.faixa === 0 ? 0 : 1);
      g.visible = !some && (i < p.cerco || !!ataca || (preso && i < 2));
      if (!g.visible) {
        g.pz = undefined;
        return;
      }
      if (ataca) {
        // chega de trás e emparelha exatamente em v.t
        const k = Math.min(1, (t - v.aviso) / (v.t - v.aviso)),
          volta = Math.max(0, (t - v.t) / RECUO);
        this.x[i] = suave(this.x[i], xFaixa(v.faixa), 7);
        g.pz = volta ? 0.2 + volta * volta * 16 : 13 * (1 - k * k) + 0.2;
      } else {
        this.x[i] = suave(this.x[i], x * (0.4 + az * 0.3) + l * (2.7 - az * 1.1) + Math.sin(t * 1.3 + i * 2) * 0.4, 2.6);
        g.pz = suave(g.pz ?? 40, preso ? (i ? -1.6 : 2.4) : 5 + p.distancia * 0.52 + i * 5 + livre, preso ? 3 : 2.2);
      }
      g.position.set(Math.max(-5.6, Math.min(5.6, preso ? x + l * 2.6 : this.x[i])), 0, g.pz);
      g.rotation.y = preso ? l * -0.5 : 0;
      const ps = Math.floor(t * 7 + i) % 2,
        px = g.position.x;
      g.az.visible = calmo || !!ps;
      g.vm.visible = calmo || !ps;
      if (g.az.visible) this.luz(px - 0.3, 1.55, g.pz + 0.4, 0.5, 1.4, 6, 4.2, 2.6);
      if (g.vm.visible) this.luz(px + 0.3, 1.55, g.pz + 0.4, 6, 0.5, 0.5, 4.2, 2.6);
      for (const s of [-1, 1]) this.luz(px + s * 0.62, 0.62, g.pz - 2.4, 3, 2.7, 2, 1.8);
    });
    if (v && t < v.t + 0.1) {
      // a faixa perigosa acende de trás para a frente, e a luz firma quando a viatura está chegando
      const k = Math.min(1, (t - v.aviso) / (v.t - v.aviso)),
        b = 0.7 + k * 1.6;
      for (let q = 0; q < 7; q++) {
        const z = 5 - q * 3.2;
        if (q / 7 < k * 1.4) this.luz(xFaixa(v.faixa), 0.1, z, 2.2 * b, 0.12 * b, 0.16 * b, 2.6, 1.5);
      }
    }
  }
};
