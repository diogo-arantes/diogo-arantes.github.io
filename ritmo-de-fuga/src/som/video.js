/*
 * VIDEO — toca um vídeo do YouTube no player oficial e informa em que segundo ele está.
 * Garante: só o player embutido do YouTube reproduz; `tempo()` nunca anda com o vídeo parado, em anúncio ou carregando.
 * O YouTube não deixa guardar o vídeo; o que dá é fazê-lo baixar um trecho à frente antes de tocar (`aquecer`, `guardar`).
 * Nunca: baixa ou lê o áudio (o ritmo vem de som/previa.js e dos toques); move o player no documento (isso o recarregaria); conhece regras do jogo.
 */

const ERROS = {
  2: 'Esse link não parece ser de um vídeo.',
  5: 'O player do YouTube falhou neste navegador.',
  100: 'Esse vídeo não existe mais ou é privado.',
  101: 'O dono desse vídeo não permite tocar fora do YouTube. Tente outra versão da música.',
  150: 'O dono desse vídeo não permite tocar fora do YouTube. Tente outra versão da música.',
  153: 'O YouTube só toca em páginas hospedadas na internet, não em arquivo aberto direto do aparelho.'
};
const BLOQUEADO = 'Nesta página o player do YouTube é bloqueado. O link funciona na versão do jogo hospedada no seu site.';
/** @type {Promise<any>|null} */ let api = null;
/** Carrega a API oficial uma vez; rejeita com um texto pronto para mostrar. */
const carregar = () =>
  (api =
    api ||
    new Promise((ok, erro) => {
      const w = /** @type {any} */ (window),
        falha = () => {
          api = null;
          erro(new Error(BLOQUEADO));
        },
        limite = setTimeout(falha, 9000);
      if (location.protocol === 'file:') {
        clearTimeout(limite);
        api = null;
        erro(new Error(ERROS[153]));
        return;
      }
      w.onYouTubeIframeAPIReady = () => {
        clearTimeout(limite);
        ok(w.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => {
        clearTimeout(limite);
        falha();
      };
      document.head.append(s);
    }));
/** Id de 11 caracteres a partir de qualquer formato de link, ou null. @param {string} link @returns {string|null} */
export const idDoVideo = link =>
  link
    .trim()
    .match(
      /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/
    )?.[1] || (/^[\w-]{11}$/.test(link.trim()) ? link.trim() : null);
/** @typedef {{tipo:'carregando', parte:number, n?:number}|{tipo:'play'}|{tipo:'voltando', n:number}} Aviso  carregando = parte 0 a 1 da reserva e n = segundos da contagem; play = a pessoa precisa apertar o play; voltando = contagem. */
/** Segundos de vídeo baixados antes da largada. */ const RESERVA = 25;
const dormir = ms => new Promise(r => setTimeout(r, ms));
export const Video = class {
  /** @param {HTMLElement} caixa elemento fixo que recebe o player @param {(texto:string)=>void} aoFalhar */
  constructor(caixa, aoFalhar) {
    this.caixa = caixa;
    this.aoFalhar = aoFalhar;
    this.id = '';
    /** @type {any} */ this.p = null;
    this.estado = -1;
    this.lido = -1;
    this.em = 0;
    this.quer = false;
    /** ponto em que o vídeo está pronto e parado, ou -1 */ this.quente = -1;
    /** segundos que estavam baixados quando ele ficou pronto */ this.guardado = 0;
    /** pedido de `aquecer` em andamento @type {any} */ this.fogo = null;
    this.vol = 80;
  }
  /** Carrega só a API, para saber cedo se o YouTube funciona nesta página. Rejeita com a frase para a pessoa. */
  async preparar() {
    await carregar();
  }
  /** Vai para o segundo `t` e toca. @param {number} t */
  ir(t) {
    this.quente = -1;
    this.p?.seekTo?.(t, true);
    this.p?.playVideo?.();
  }
  /** Prepara o vídeo sem tocar. @param {string} id @returns {Promise<void>} */
  async abrir(id) {
    const YT = await carregar();
    if (this.p && this.id === id) return;
    this.quente = -1;
    this.id = id;
    this.estado = -1;
    this.lido = -1;
    if (this.p) {
      this.p.cueVideoById(id);
      return;
    }
    const alvo = document.createElement('div');
    this.caixa.replaceChildren(alvo);
    await new Promise((ok, erro) => {
      let pronto = false;
      const p = new YT.Player(alvo, {
        width: '100%',
        height: '100%',
        videoId: id,
        playerVars: { playsinline: 1, rel: 0, disablekb: 1, fs: 0, origin: location.origin },
        events: {
          onReady: () => {
            pronto = true;
            this.p = p;
            p.setVolume(this.vol);
            ok(undefined);
          },
          onStateChange: e => {
            this.estado = e.data;
          },
          onError: e => {
            const s = ERROS[e.data] || 'O YouTube não conseguiu tocar esse vídeo.';
            if (!pronto) {
              this.p = p;
              erro(new Error(s));
            } else this.aoFalhar(s);
            this.id = '';
          }
        }
      });
    });
  }
  /** Segundos já baixados à frente do ponto atual; infinito quando o player não informa. */
  get reserva() {
    const f = this.p?.getVideoLoadedFraction?.();
    return f === undefined || !this.duracao ? Infinity : Math.max(0, f * this.duracao - (this.p.getCurrentTime() || 0));
  }
  /** Parado, espera o player baixar `meta` segundos à frente. Desiste em `limite` ms ou se a reserva parar de crescer.
   *  @param {number} meta @param {number} limite @param {(parte:number)=>void} aoAndar @param {()=>boolean} valendo */
  async guardar(meta, limite, aoAndar, valendo) {
    const inicio = performance.now(),
      alvo = Math.max(0.5, Math.min(meta, this.duracao - (this.p.getCurrentTime() || 0) - 2));
    let maior = -1,
      cresceu = inicio;
    while (valendo()) {
      const r = this.reserva,
        ag = performance.now();
      aoAndar(Math.min(1, r / alvo));
      if (r > maior + 0.2) {
        maior = r;
        cresceu = ag;
      }
      if (r >= alvo || ag - inicio > limite || ag - cresceu > (r > 3 ? 1500 : 4500)) return;
      await dormir(80);
    }
  }
  /** Deixa o vídeo pronto e parado em `desde`, com um trecho já baixado. Pronto, continua pronto: chamar de novo volta na hora;
   *  chamado enquanto outro pedido igual está em andamento, assume o lugar dele em vez de recomeçar.
   *  @param {string} id @param {number} desde @param {(a:Aviso)=>void} aoAndar @param {()=>boolean} valendo */
  aquecer(id, desde, aoAndar, valendo) {
    if (this.pronto(id, desde)) return Promise.resolve();
    if (this.fogo?.id === id && this.fogo.desde === desde) {
      Object.assign(this.fogo, { aoAndar, valendo });
      return this.fogo.feito;
    }
    const f = (this.fogo = { id, desde, aoAndar, valendo, feito: /** @type {Promise<void>} */ (Promise.resolve()) });
    f.feito = this.#esquentar(f).finally(() => {
      if (this.fogo === f) this.fogo = null;
    });
    return f.feito;
  }
  /** O vídeo já está parado em `desde` com a reserva feita? Confere no player, que pode ter jogado o trecho fora nesse meio-tempo. @param {string} id @param {number} desde */
  pronto(id, desde) {
    return !!this.p && this.id === id && this.quente === desde && this.reserva >= this.guardado * 0.6;
  }
  /** Toca mudo até andar (passa por anúncio), para e junta a reserva. */
  async #esquentar(f) {
    const valendo = () => this.fogo === f && f.valendo();
    f.aoAndar({ tipo: 'carregando', parte: 0 });
    await this.abrir(f.id);
    if (!valendo()) return;
    try {
      this.p.mute?.();
      this.ir(f.desde);
      let parado = performance.now(),
        antes = -1;
      while (valendo()) {
        const t = this.p.getCurrentTime() || 0;
        if (t !== antes && antes >= 0 && t > f.desde + 0.05 && t < f.desde + 5) break; // andou de verdade: nem anúncio, nem aviso velho
        antes = t;
        if (this.estado === 3) parado = performance.now();
        f.aoAndar(performance.now() - parado > 3500 ? { tipo: 'play' } : { tipo: 'carregando', parte: 0 });
        await dormir(50);
      }
      // quem tomou o lugar deste pedido (outro igual, ou a música tocando) agora manda no player
      if ((!this.fogo || this.fogo === f) && !this.quer) this.p.pauseVideo();
      if (!valendo()) return;
      await this.guardar(RESERVA, 9000, parte => f.aoAndar({ tipo: 'carregando', parte }), valendo);
      if (!valendo()) return;
      this.guardado = this.reserva;
      this.p.seekTo(f.desde, true);
      this.quente = f.desde;
    } finally {
      if (!this.fogo || this.fogo === f) this.p.unMute?.();
    }
  }
  /** Toca a partir de `desde`; abre o player se preciso. @param {string} id @param {number} desde */
  tocar(id, desde) {
    this.quer = true;
    this.fogo = null;
    this.estado = -1;
    this.lido = -1;
    this.abrir(id)
      .then(() => {
        if (!this.quer) return;
        if (this.quente !== desde) this.p.seekTo(desde, true); // já no lugar, outro pulo jogaria a reserva fora
        this.quente = -1;
        this.p.unMute?.();
        this.p.playVideo();
        // se ele já andava, mudo, não avisa de novo que está tocando
        if (this.p.getPlayerState?.() === 1) this.estado = 1;
      })
      .catch(e => this.aoFalhar(e.message));
  }
  pausar() {
    this.p?.pauseVideo?.();
  }
  continuar() {
    this.p?.playVideo?.();
  }
  parar() {
    this.quer = false;
    this.p?.pauseVideo?.();
  }
  /** @param {number} v 0 a 100 */ volume(v) {
    this.vol = v;
    this.p?.setVolume?.(v);
  }
  /** true enquanto a imagem e o som andam. */ get andando() {
    return this.estado === 1;
  }
  /** true enquanto espera a rede. */ get baixando() {
    return this.estado === 3;
  }
  get acabou() {
    return this.estado === 0;
  }
  get duracao() {
    return this.p?.getDuration?.() || 0;
  }
  get temTitulo() {
    return !!this.p?.getVideoData?.()?.title;
  }
  get canal() {
    return this.p?.getVideoData?.()?.author || '';
  }
  get titulo() {
    return this.p?.getVideoData?.()?.title || 'Vídeo do YouTube';
  }
  /** Segundo do vídeo no instante `ag` do relógio da página: interpola entre os avisos do player. @param {number} [ag] */
  tempo(ag = performance.now()) {
    const c = this.p?.getCurrentTime?.() || 0;
    if (c !== this.lido) {
      this.lido = c;
      this.em = performance.now();
    }
    return c + (this.andando ? Math.min(1.2, (ag - this.em) / 1000) : 0);
  }
};
