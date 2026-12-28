/*
 * CAPTURA — ouve o que está tocando, com permissão da pessoa: o som desta aba ou o microfone.
 * Garante: só ouve durante a detecção da batida e solta o som no fim; nada é gravado em disco nem sai do aparelho.
 * Nunca: mexe no player, pede permissão sozinha (precisa vir de um clique) ou guarda o áudio.
 *
 * @typedef {'aba'|'microfone'|''} Modo  '' = este navegador não deixa ouvir de jeito nenhum.
 * @typedef {{em:number, audio:{sampleRate:number, length:number, numberOfChannels:number, getChannelData:(c:number)=>Float32Array}}} Trecho  em = segundo da música em que a primeira amostra soou.
 */

/** Segundos entre o som sair e a amostra chegar aqui. A sincronia automática da corrida acerta o que sobrar. */
const ATRASO = { aba: 0.02, microfone: 0.06 };
const PROCESSADOR = `registerProcessor('escuta', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; this.t = 0; }
  process(e) {
    const c = e[0], n = c[0]?.length || 128;
    if (!this.n) this.t = currentTime;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (const x of c) s += x[i] / c.length;
      this.b[this.n++] = s;
      if (this.n === 2048) { this.port.postMessage({ t: this.t, x: this.b.slice() }); this.n = 0; this.t = currentTime + (i + 1) / sampleRate; }
    }
    return true;
  }
})`;

/** Só o Chrome e o Edge de computador entregam o som da própria aba. @returns {Modo} */
export const modoDeOuvir = () => {
  const m = navigator.mediaDevices,
    pode = /** @type {any} */ (m?.getSupportedConstraints?.() || {});
  if (!m || typeof AudioWorkletNode === 'undefined') return '';
  if (m.getDisplayMedia && pode.suppressLocalAudioPlayback && !matchMedia('(pointer:coarse)').matches) return 'aba';
  return m.getUserMedia ? 'microfone' : '';
};
/** Abre o pedido de permissão. No modo aba, ela fica em silêncio enquanto é ouvida; chame direto de um clique. @param {Modo} modo @returns {Promise<MediaStream>} rejeita se a pessoa negar ou não marcar o som da aba */
export const pedirSom = async modo => {
  const cru = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  if (modo === 'microfone') return navigator.mediaDevices.getUserMedia({ audio: cru });
  const s = await navigator.mediaDevices.getDisplayMedia(
    /** @type {any} */ ({
      video: { width: 320, height: 180, frameRate: 1 },
      audio: { ...cru, suppressLocalAudioPlayback: true },
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
      systemAudio: 'include'
    })
  );
  if (s.getAudioTracks().length) return s;
  soltar(s);
  throw new Error('sem som');
};
/** @param {MediaStream|null} s */
export const soltar = s => s?.getTracks().forEach(t => t.stop());

export const Captura = class {
  /** @param {AudioContext} ctx @param {MediaStream} stream @param {Modo} modo */
  constructor(ctx, stream, modo) {
    this.ctx = ctx;
    this.stream = stream;
    this.atraso = ATRASO[modo] || 0;
    /** @type {{t:number, x:Float32Array}[]} */ this.blocos = [];
    this.ligada = false;
  }
  async abrir() {
    const url = URL.createObjectURL(new Blob([PROCESSADOR], { type: 'text/javascript' }));
    try {
      await this.ctx.audioWorklet.addModule(url);
    } catch (e) {
      if (!/registered/i.test(String(e))) throw e; // segunda detecção na mesma visita
    } finally {
      URL.revokeObjectURL(url);
    }
    this.fonte = this.ctx.createMediaStreamSource(this.stream);
    this.no = new AudioWorkletNode(this.ctx, 'escuta');
    this.mudo = this.ctx.createGain();
    this.mudo.gain.value = 0; // o grafo só anda ligado a uma saída
    this.no.port.onmessage = e => this.ligada && this.blocos.push(e.data);
    this.fonte.connect(this.no).connect(this.mudo).connect(this.ctx.destination);
  }
  fechar() {
    this.ligada = false;
    this.blocos = [];
    this.fonte?.disconnect();
    this.no?.disconnect();
    this.mudo?.disconnect();
    soltar(this.stream);
  }
  /**
   * Ouve `seg` segundos seguidos da música. Se ela travar no meio, começa de novo.
   * @param {number} seg @param {()=>number|null} relogio segundo da música agora, ou null com ela parada
   * @param {(feito:number)=>boolean} seguir recebe de 0 a 1; false abandona @returns {Promise<Trecho|null>}
   */
  ouvir(seg, relogio, seguir) {
    return new Promise(ok => {
      /** @type {number[]} */ let dif = [];
      let inicio = 0;
      const limpar = () => {
          dif = [];
          this.blocos = [];
          this.ligada = false;
        },
        fim = r => {
          clearInterval(k);
          limpar();
          ok(r);
        },
        k = setInterval(() => {
          const v = relogio(),
            c = this.ctx.currentTime;
          if (!seguir(dif.length ? Math.min(1, (c - inicio) / seg) : 0)) return fim(null);
          if (v === null) return limpar();
          if (!dif.length) {
            inicio = c;
            this.ligada = true;
          }
          dif.push(v - c);
          if (c - inicio > seg + 0.25) fim(this.#juntar(dif, seg));
        }, 30);
    });
  }
  /** @param {number[]} dif @param {number} seg @returns {Trecho} */
  #juntar(dif, seg) {
    const fs = this.ctx.sampleRate,
      t0 = this.blocos[0]?.t || 0,
      n = Math.round(seg * fs),
      x = new Float32Array(n);
    for (const b of this.blocos) {
      const o = Math.round((b.t - t0) * fs);
      if (o < n) x.set(b.x.subarray(0, Math.min(b.x.length, n - o)), o);
    }
    let topo = 0;
    for (const v of x) topo = Math.max(topo, Math.abs(v));
    if (topo > 1e-4) for (let i = 0; i < n; i++) x[i] *= 0.9 / topo;
    else x.fill(0);
    const v = [...dif].sort((a, b) => a - b).slice(dif.length >> 2, dif.length - (dif.length >> 2)),
      media = v.reduce((s, y) => s + y, 0) / v.length;
    return { em: t0 + media - this.atraso, audio: { sampleRate: fs, length: n, numberOfChannels: 1, getChannelData: () => x } };
  }
};
