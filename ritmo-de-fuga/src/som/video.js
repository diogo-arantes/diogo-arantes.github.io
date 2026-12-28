/*
 * VIDEO — toca um vídeo do YouTube no player oficial e informa em que segundo ele está.
 * Garante: só o player embutido do YouTube reproduz; `tempo()` nunca anda com o vídeo parado, em anúncio ou carregando.
 * Nunca: baixa ou lê o áudio (quem ouve a música, com permissão, é captura.js); move o player no documento (isso o recarregaria); conhece regras do jogo.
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
    this.vol = 80;
  }
  /** Carrega só a API, para saber cedo se o YouTube funciona nesta página. Rejeita com a frase para a pessoa. */
  async preparar() {
    await carregar();
  }
  /** Vai para o segundo `t` e toca. @param {number} t */
  ir(t) {
    this.p?.seekTo?.(t, true);
    this.p?.playVideo?.();
  }
  /** Prepara o vídeo sem tocar. @param {string} id @returns {Promise<void>} */
  async abrir(id) {
    const YT = await carregar();
    if (this.p && this.id === id) return;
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
  /** Toca a partir de `desde`; abre o player se preciso. @param {string} id @param {number} desde */
  tocar(id, desde) {
    this.quer = true;
    this.estado = -1;
    this.lido = -1;
    this.abrir(id)
      .then(() => {
        if (!this.quer) return;
        this.p.seekTo(desde, true);
        this.p.playVideo();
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
  get acabou() {
    return this.estado === 0;
  }
  get duracao() {
    return this.p?.getDuration?.() || 0;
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
