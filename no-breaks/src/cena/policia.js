/*
 * POLICIA — as viaturas atrás do carro: distância e cerco de uma a três. Quando pegam o carro, quem as move é prisao.js.
 * Garante: posição e aviso saem só do que `Partida` diz; enquanto a corrida vale, toda viatura fica atrás da câmera, à vista só no retrovisor.
 * Nunca: decide se ela acertou alguém.
 */
/** Metros atrás do carro quando a vantagem chega a zero: ela só passa da câmera depois de pegar o carro. */ const PERTO = 14;

export const Policia = class {
  /** @param {any[]} viaturas malhas com `az` e `vm` (giroflex) @param {(x:number,y:number,z:number,r:number,g:number,b:number,w:number,h?:number)=>void} luz */
  constructor(viaturas, luz) {
    this.viaturas = viaturas;
    this.luz = luz;
    this.reiniciar();
  }
  reiniciar() {
    this.x = this.viaturas.map(() => 0);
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
      az = preso ? 1 : p.distancia / 100,
      livre = p.acabou && p.fugiu ? Math.min(60, (t - p.t) * 22) : 0, // escapou: elas ficam para trás
      /** a terceira viatura para atrás do carro preso */ atras = 9.5;
    this.viaturas.forEach((g, i) => {
      const l = [-1, 1, 0][i];
      g.visible = !some && (i < p.cerco || (preso && i < 2));
      if (!g.visible) {
        g.pz = undefined;
        return;
      }
      const naCena = preso && i < 2;
      if (!naCena) this.x[i] = suave(this.x[i], x * (0.4 + az * 0.3) + l * (2.7 - az * 1.1) + Math.sin(t * 1.3 + i * 2) * 0.4, 2.6);
      g.pz = suave(g.pz ?? 70, preso ? atras : PERTO + p.distancia * 0.62 + i * 6 + livre, preso ? 3 : 2.2);
      if (!naCena) {
        g.position.set(Math.max(-5.6, Math.min(5.6, this.x[i])), 0, g.pz);
        g.rotation.set(0, preso ? 0.3 : 0, 0);
      }
      const ps = Math.floor(t * 7 + i) % 2,
        px = g.position.x,
        pz = g.position.z,
        [sn, cs] = [Math.sin(g.rotation.y), Math.cos(g.rotation.y)];
      g.az.visible = calmo || !!ps;
      g.vm.visible = calmo || !ps;
      if (g.az.visible) this.luz(px - 0.3 * cs + 0.4 * sn, 1.55, pz + 0.4 * cs + 0.3 * sn, 0.5, 1.4, 6, 4.2, 2.6);
      if (g.vm.visible) this.luz(px + 0.3 * cs + 0.4 * sn, 1.55, pz + 0.4 * cs - 0.3 * sn, 6, 0.5, 0.5, 4.2, 2.6);
      for (const s of [-1, 1]) this.luz(px + s * 0.62 * cs - 2.4 * sn, 0.62, pz - s * 0.62 * sn - 2.4 * cs, 3, 2.7, 2, 1.8);
    });
  }
};
