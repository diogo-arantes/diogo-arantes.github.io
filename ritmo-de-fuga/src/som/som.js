/*
 * SOM — sintetiza as notas de uma Musica (ou toca o áudio importado) e os efeitos; é o relógio oficial da partida, inclusive quando quem toca é um RF.Video.
 * Garante: `tempo()` devolve segundos da música já compensando a latência; pausar congela música e relógio juntos.
 * Nunca: altera a Musica nem conhece pontuação.
 */
import { sorteio } from '../nucleo/sorteio.js';

const hz = m => 440 * 2 ** ((m - 69) / 12);
/** Segundos da contagem enquanto baixa; some quando o vídeo já está pronto da partida anterior. */ const CONTAGEM = 5;
/** Segundos baixados antes de voltar, se a rede falhar no meio. */ const RESERVA_MEIO = 12;
/** Quanto a estrada acelera se a música acabar antes da chegada. */ const ARRANCADA = 1.3;
/** Parada do player, em ms, que o relógio atravessa sem congelar o jogo. */ const SOLUCO = 160;
/** Segundo em que a música se cala de vez: depois dele só resta silêncio até `duracao`. @param {Musica} m */
const calaEm = m => {
  if (m.cala !== undefined) return m.cala;
  if (!m.audio) return (m.cala = m.notas.reduce((f, n) => Math.max(f, n.t + n.dur + 0.4), 0) || m.duracao);
  const a = m.audio.getChannelData(0),
    fs = m.audio.sampleRate,
    w = Math.round(fs / 10),
    forca = i => {
      let s = 0;
      for (let k = i; k < i + w && k < a.length; k += 4) s += a[k] * a[k];
      return Math.sqrt((s * 4) / w);
    };
  let pico = 0;
  for (let i = 0; i < a.length; i += w * 7) pico = Math.max(pico, forca(i));
  let i = a.length - w;
  while (i > 0 && forca(i) < pico * 0.035) i -= w;
  return (m.cala = Math.min(m.duracao, (i + w) / fs));
};
export const Som = class {
  /** @param {BaseAudioContext} [ctx] permite renderizar offline nos testes */
  constructor(ctx) {
    /** @type {any} */ this.ctx =
      ctx || new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)({ latencyHint: 'interactive' });
    const c = this.ctx;
    /** tema do menu @type {{s:AudioBufferSourceNode, g:GainNode, desde:number}|null} */ this.laco = null;
    this.saida = c.createGain();
    this.saida.gain.value = 0.8;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    this.analisador = c.createAnalyser();
    this.analisador.fftSize = 256;
    this.analisador.smoothingTimeConstant = 0.72;
    const teto = c.createWaveShaper(),
      curva = new Float32Array(1025); // limitador suave: nada passa de 0,97
    for (let i = 0; i < 1025; i++) {
      const x = i / 512 - 1;
      curva[i] = 0.97 * Math.tanh(x * 1.25);
    }
    teto.curve = curva;
    const pos = c.createGain();
    pos.gain.value = 0.62;
    this.saida.connect(comp);
    comp.connect(pos);
    pos.connect(teto);
    teto.connect(this.analisador);
    /** volume escolhido pela pessoa: fica depois de tudo, para o vídeo gravado não depender dele */
    this.volume = c.createGain();
    this.analisador.connect(this.volume);
    this.volume.connect(c.destination);
    this.efeitos = c.createGain();
    this.efeitos.gain.value = 0.55;
    this.efeitos.connect(this.saida);
    /** canal das buzinas */ this.rua = c.createGain();
    this.rua.gain.value = 1.25;
    this.rua.connect(this.saida);
    /** onda de uma lâmina de buzina */ this.lamina = c.createPeriodicWave(
      new Float32Array(16),
      new Float32Array([0, 0.5, 0.82, 1, 0.92, 0.8, 0.72, 0.6, 0.5, 0.42, 0.34, 0.27, 0.2, 0.15, 0.1, 0.06])
    );
    this.espectro = new Uint8Array(128);
    const n = c.sampleRate,
      r = sorteio(5);
    this.ruido = c.createBuffer(1, n * 2, n);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    this.sala = c.createBuffer(2, n * 1.8, n);
    for (let k = 0; k < 2; k++) {
      const s = this.sala.getChannelData(k);
      for (let i = 0; i < s.length; i++) s[i] = (r() * 2 - 1) * (1 - i / s.length) ** 3.2;
    }
    const volta = c.createConvolver(),
      ruaMolhada = c.createGain();
    volta.buffer = this.sala;
    ruaMolhada.gain.value = 0.1;
    this.rua.connect(volta).connect(ruaMolhada).connect(this.saida);
    this.ajuste = 0;
    this.t0 = 0;
    this.ultimo = 0;
    this.visto = performance.now();
    this.tocando = false;
    this.i = 0;
    this.relogio = 0;
    /** @type {Musica|null} */ this.musica = null;
    /** @type {any} RF.Video, dado pelo APP */ this.filme = null;
    this.fita = false;
    /** o que dizer enquanto o vídeo não anda @type {import('./video.js').Aviso|null} */ this.aviso = null;
    /** identifica a corrida atual para as esperas do vídeo */ this.vez = null;
    /** true enquanto a reserva é formada, na largada ou no meio */ this.enchendo = false;
    /** o vídeo já andou nesta corrida */ this.rodou = false;
    /** quando o vídeo parou de andar, 0 se anda */ this.travou = 0;
    /** paradas no meio da corrida com bastante reserva: quem não deu conta foi o aparelho, não a rede */ this.pesado = 0;
    const s = c.createOscillator(),
      lfo = c.createOscillator(),
      prof = c.createGain(); // sirene contínua, volume 0
    s.type = 'sawtooth';
    s.frequency.value = 900;
    lfo.type = 'triangle';
    lfo.frequency.value = 0.9;
    prof.gain.value = 420;
    this.sirene = c.createGain();
    this.sirene.gain.value = 0;
    lfo.connect(prof);
    prof.connect(s.frequency);
    /** longe a sirene chega abafada; perto, com todo o brilho */ this.muro = c.createBiquadFilter();
    this.muro.type = 'lowpass';
    this.muro.frequency.value = 500;
    s.connect(this.sirene);
    this.sirene.connect(this.muro).connect(this.efeitos);
    s.start();
    lfo.start();
    // chuva contínua, volume 0
    const agua = c.createBufferSource(),
      filtro = c.createBiquadFilter();
    agua.buffer = this.ruido;
    agua.loop = true;
    filtro.type = 'bandpass';
    filtro.frequency.value = 2400;
    filtro.Q.value = 0.35;
    this.agua = c.createGain();
    this.agua.gain.value = 0;
    agua.connect(filtro).connect(this.agua).connect(this.efeitos);
    agua.start();
  }
  #canal(v, destino) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    g.connect(destino);
    return g;
  }

  /** Começa a música após `espera` segundos. @param {Musica} musica @param {number} espera @param {number} [desde] segundo inicial @param {number} [volume] ganho desta música, com entrada suave quando menor que 1 */
  tocar(musica, espera, desde = 0, volume = 1) {
    this.parar(0);
    const c = this.ctx;
    this.musica = musica;
    this.i = desde > 0 ? musica.notas.findIndex(n => n.t >= desde) : 0;
    if (this.i < 0) this.i = musica.notas.length;
    this.t0 = c.currentTime + espera - desde;
    this.tocando = true;
    this.ultimo = desde - espera;
    this.guia = null;
    /** a música acabou e o carro arranca até a chegada */ this.arrancada = false;
    this.cala = musica.video ? Infinity : calaEm(musica);
    this.visto = performance.now();
    this.mesa = c.createGain();
    if (volume < 1) {
      this.mesa.gain.setValueAtTime(0, c.currentTime + espera);
      this.mesa.gain.linearRampToValueAtTime(volume, c.currentTime + espera + 0.6);
    }
    this.filtro = c.createBiquadFilter();
    this.filtro.type = 'lowpass';
    this.filtro.frequency.value = 19000;
    // cadeia final: abafador, passa-altas (tensão antes da queda) e reforço de graves e brilho (febre)
    this.alta = c.createBiquadFilter();
    this.alta.type = 'highpass';
    this.alta.frequency.value = 10;
    this.alta.Q.value = 0.6;
    this.corpo = c.createBiquadFilter();
    this.corpo.type = 'lowshelf';
    this.corpo.frequency.value = 110;
    this.brilho = c.createBiquadFilter();
    this.brilho.type = 'highshelf';
    this.brilho.frequency.value = 5200;
    this.mesa.connect(this.filtro);
    this.filtro.connect(this.alta);
    this.alta.connect(this.corpo);
    this.corpo.connect(this.brilho);
    this.brilho.connect(this.saida);
    const eco = c.createDelay(1),
      volta = c.createGain(),
      rev = c.createConvolver();
    rev.buffer = this.sala;
    eco.delayTime.value = (60 / musica.bpm) * 0.75;
    volta.gain.value = 0.34;
    eco.connect(volta);
    volta.connect(eco);
    const vEco = this.#canal(0.3, this.mesa),
      vRev = this.#canal(0.2, this.mesa);
    eco.connect(vEco);
    rev.connect(vRev);
    this.bomba = this.#canal(1, this.mesa); // abaixa a harmonia a cada bumbo
    const ch = {
      bateria: this.#canal(0.95, this.mesa),
      baixo: this.#canal(0.23, this.bomba),
      cama: this.#canal(0.5, this.bomba),
      arpejo: this.#canal(0.75, this.bomba),
      sino: this.#canal(0.75, this.mesa),
      melodia: this.#canal(0.42, this.mesa)
    };
    ch.arpejo.connect(eco);
    ch.sino.connect(eco);
    ch.melodia.connect(eco);
    ch.cama.connect(rev);
    ch.sino.connect(rev);
    ch.melodia.connect(rev);
    this.ch = ch;
    if (musica.audio) {
      const s = c.createBufferSource();
      s.buffer = musica.audio;
      s.connect(this.mesa);
      s.start(c.currentTime + espera, desde);
      this.fonte = s;
    }
    if (musica.video) {
      this.fita = true;
      this.desde = desde;
      this.#preparar(musica.video, espera);
    }
    clearInterval(this.relogio);
    if (typeof window !== 'undefined' && !c.startRendering) this.relogio = setInterval(() => this.agendar(0.35), 60);
    this.agendar(0.35);
  }
  /** Junta a reserva do vídeo e só então começa a contagem da largada. @param {string} id @param {number} espera */
  async #preparar(id, espera) {
    const vez = (this.vez = {}),
      valendo = () => this.vez === vez;
    this.enchendo = true;
    this.rodou = false;
    this.travou = 0;
    const fim = performance.now() + (this.filme.pronto(id, this.desde) ? 0 : CONTAGEM * 1000);
    /** @type {import('./video.js').Aviso} */ let ultimo = { tipo: 'carregando', parte: 0 };
    const contar = () => {
      const n = Math.max(0, Math.ceil((fim - performance.now()) / 1000));
      this.aviso = ultimo.tipo === 'carregando' ? { ...ultimo, n } : ultimo;
      return n;
    };
    try {
      await this.filme.aquecer(
        id,
        this.desde,
        a => {
          if (!valendo()) return;
          ultimo = a;
          contar();
        },
        valendo
      );
      // baixou antes da hora: a contagem vai até o fim, com a reserva crescendo
      while (valendo() && contar()) await new Promise(r => setTimeout(r, 60));
    } catch (e) {
      if (valendo()) this.filme.aoFalhar(e.message);
      return;
    }
    if (!valendo()) return;
    this.enchendo = false;
    this.aviso = null;
    if (!this.parado) this.#largar(espera * 1000);
  }
  /** @param {number} falta ms até a música começar */
  #largar(falta) {
    this.partida = performance.now() + falta;
    this.lance = setTimeout(() => this.filme.tocar(this.musica?.video, this.desde), falta);
  }
  /** A rede não acompanhou: para de vez, junta reserva e volta com contagem, em vez de engasgar várias vezes. */
  async #socorrer() {
    const vez = this.vez,
      valendo = () => this.vez === vez;
    if (this.filme.reserva > 4) this.pesado++;
    this.enchendo = true;
    this.filme.pausar();
    await this.filme.guardar(RESERVA_MEIO, 12000, parte => valendo() && (this.aviso = { tipo: 'carregando', parte }), valendo);
    for (let n = 3; n && valendo() && !this.parado; n--) {
      this.aviso = { tipo: 'voltando', n };
      await new Promise(r => setTimeout(r, 480));
    }
    if (!valendo()) return;
    this.enchendo = false;
    this.aviso = null;
    this.travou = 0;
    if (!this.parado) this.filme.continuar();
  }
  /** Agenda as notas dos próximos `frente` segundos. @param {number} frente */
  agendar(frente) {
    if (!this.musica || !this.tocando) return;
    if (this.guia)
      for (const g = this.guia; ;) {
        const i = g.b.findIndex(t => t > g.ate + 0.001),
          q = i < 0 ? 0 : g.b[i] + this.t0;
        if (i < 0 || q > this.ctx.currentTime + 0.14) break;
        g.ate = g.b[i];
        if (q >= this.ctx.currentTime)
          this.#osc('square', i % 4 ? 1050 : 1580, q, q + 0.06, this.#env(q, 0.5, 0.001, 0.014, 0.035, this.efeitos));
      }
    const ns = this.musica.notas,
      lim = this.ctx.currentTime + frente;
    for (; this.i < ns.length && ns[this.i].t + this.t0 < lim; this.i++) {
      const n = ns[this.i];
      this.#nota(n, Math.max(this.ctx.currentTime, n.t + this.t0));
    }
  }
  /** Clica junto de cada batida, para conferir a grade de ouvido. @param {number[]|null} batidas */
  guiar(batidas) {
    this.guia = batidas && { b: batidas, ate: this.ctx.currentTime - this.t0 + 0.02 };
  }
  /** O tema das telas de menu está tocando? */
  get noLaco() {
    return !!this.laco;
  }
  /** Repete um trecho sem emenda, por fora da cadeia da corrida; se já estiver tocando, continua. @param {AudioBuffer} audio @param {number} de @param {number} dura @param {number} volume */
  ligarLaco(audio, de, dura, volume) {
    if (this.laco) return;
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = audio;
    s.loop = true;
    s.loopStart = de;
    s.loopEnd = de + dura;
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(volume, c.currentTime + 0.12);
    s.connect(g).connect(this.saida);
    s.start(c.currentTime, de);
    this.laco = { s, g, desde: c.currentTime };
  }
  /** @param {number} some segundos de saída */
  pararLaco(some) {
    if (!this.laco) return;
    const { s, g } = this.laco,
      t = this.ctx.currentTime;
    this.laco = null;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0, t, some / 4);
    s.stop(t + some + 0.1);
  }
  /** Segundos desde que o laço começou. */
  tempoDoLaco() {
    return this.laco ? Math.max(0, this.ctx.currentTime - this.laco.desde - (this.ctx.outputLatency || 0)) : 0;
  }
  /** Segundos da música que o jogador está ouvindo agora (suavizado entre blocos de áudio). */
  tempo() {
    if (this.arrancada) return this.#arrancar();
    if (this.fita) return this.#tempoVideo();
    const c = this.ctx,
      ag = performance.now(),
      dt = (ag - this.visto) / 1000;
    this.visto = ag;
    if (c.state !== 'running') return this.ultimo;
    const prev = this.ultimo + dt,
      erro = this.#bruto(ag) - prev;
    this.ultimo = Math.abs(erro) > 0.08 ? prev + erro : Math.max(this.ultimo, prev + erro * 0.08);
    if (this.tocando && this.ultimo > this.cala && this.ultimo < this.musica.duracao - 0.4) this.#calar();
    return this.ultimo;
  }
  /** A música terminou e ainda há estrada: silencia o que sobrou e solta o relógio, mais rápido. */
  #calar() {
    this.arrancada = true;
    if (this.fita) this.filme.parar();
    else this.mesa?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }
  #arrancar() {
    const ag = performance.now(),
      dt = (ag - this.visto) / 1000;
    this.visto = ag;
    if (this.parado || this.ctx.state !== 'running') return this.ultimo;
    return (this.ultimo = Math.min(this.musica.duracao, this.ultimo + dt * ARRANCADA));
  }
  /** Relógio de vídeo: conta até a largada, espera o player andar e o segue sem saltos. */
  #tempoVideo() {
    const v = this.filme,
      ag = performance.now(),
      dt = (ag - this.visto) / 1000;
    this.visto = ag;
    if (this.parado || this.enchendo) return this.ultimo;
    if (ag < this.partida) return (this.ultimo = this.desde - (this.partida - ag) / 1000);
    if (v.acabou) {
      this.#calar();
      return this.ultimo;
    }
    if (!v.andando) {
      this.travou = this.travou || ag;
      const ha = ag - this.travou;
      if (this.rodou && ha < SOLUCO) return (this.ultimo += dt);
      if (this.rodou && ha > 450 && v.baixando) this.#socorrer();
      else if (ha > (v.baixando ? 2500 : 900)) this.aviso = { tipo: 'play' };
      return this.ultimo;
    }
    this.travou = 0;
    this.aviso = null;
    this.rodou = true;
    const prev = this.ultimo + dt,
      erro = v.tempo(ag) - this.ajuste - prev;
    return (this.ultimo = Math.abs(erro) > 0.25 ? prev + erro : Math.max(this.ultimo, prev + erro * 0.06));
  }
  /** Instante da música que saía do alto-falante quando o relógio da página marcava `ag`. */
  #bruto(ag) {
    const c = this.ctx,
      o = c.getOutputTimestamp?.();
    let s = c.currentTime - (c.outputLatency || c.baseLatency || 0);
    if (o && o.performanceTime > 0) {
      const v = o.contextTime + (ag - o.performanceTime) / 1000,
        atraso = c.currentTime - v;
      if (atraso > -0.03 && atraso < 0.6) s = v;
    }
    return s - this.t0 - this.ajuste - 0.006; // 6 ms de antecipação do compressor
  }
  /** Tempo da música no momento exato de um evento de entrada. @param {number} carimbo event.timeStamp */
  tempoDe(carimbo) {
    const t = this.tempo(),
      atras = (performance.now() - carimbo) / 1000;
    return atras > 0 && atras < 0.2 ? t - atras : t;
  }
  /** Cliques de calibração. @param {number} n @param {number} seg intervalo @returns {number} instante do primeiro clique, em tempo() */
  cliques(n, seg) {
    this.t0 = this.ctx.currentTime + 0.6;
    this.ultimo = -0.6;
    this.visto = performance.now();
    for (let i = 0; i < n; i++) {
      const t = this.t0 + i * seg;
      this.#osc('square', i % 4 ? 880 : 1320, t, t + 0.06, this.#env(t, 0.35, 0.001, 0.012, 0.03, this.efeitos));
    }
    return 0;
  }
  pausar() {
    if (this.fita) {
      this.parado = true;
      clearTimeout(this.lance);
      if (!this.enchendo) this.filme.pausar(); // enchendo, quem manda no player é a reserva
    }
    return this.ctx.suspend();
  }
  continuar() {
    this.visto = performance.now();
    if (this.fita) {
      this.parado = false;
      this.travou = 0;
      if (this.enchendo || this.arrancada) return this.ctx.resume();
      if (this.ultimo < this.desde) this.#largar((this.desde - this.ultimo) * 1000);
      else this.filme.continuar();
    }
    return this.ctx.resume();
  }
  /** @param {number} some segundos de fade */
  parar(some) {
    this.tocando = this.arrancada = false;
    clearInterval(this.relogio);
    if (this.fita) {
      this.fita = false;
      this.parado = false;
      this.enchendo = false;
      this.vez = this.aviso = null;
      clearTimeout(this.lance);
      this.filme.parar();
    }
    this.sirene.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    this.chuva(0);
    const m = this.mesa,
      f = this.fonte;
    if (!m) return;
    this.mesa = null;
    this.fonte = null;
    const t = this.ctx.currentTime;
    m.gain.cancelScheduledValues(t);
    m.gain.setValueAtTime(m.gain.value, t);
    m.gain.linearRampToValueAtTime(0, t + some + 0.02);
    if (some) this.filtro.frequency.setTargetAtTime(200, t, some / 3);
    setTimeout(
      () => {
        m.disconnect();
        f?.stop();
      },
      some * 1000 + 80
    );
  }
  /** Cada acerto dá um sopro de brilho na música. Não mexe no andamento nem no volume dela: é por ela que a mão se guia. @param {boolean} perfeito */
  abrir(perfeito) {
    if (!this.mesa || this.arrancada) return;
    const t = this.ctx.currentTime,
      b = this.brilho.gain,
      base = this.febril ? 3.5 : 0;
    b.cancelScheduledValues(t);
    b.setTargetAtTime(base + (perfeito ? 4 : 2), t, 0.008);
    b.setTargetAtTime(base, t + 0.05, 0.09);
  }
  /** Abafa a música por um instante depois de uma batida. */
  abafar() {
    if (!this.mesa || this.arrancada) return;
    const f = this.filtro.frequency,
      t = this.ctx.currentTime;
    f.cancelScheduledValues(t);
    f.setValueAtTime(420, t);
    f.exponentialRampToValueAtTime(19000, t + 0.9);
  }
  /** Tira os graves aos poucos até a queda e devolve tudo, com impacto, no instante exato. @param {number} queda segundos da música @param {number} dur duração da tensão */
  tensao(queda, dur) {
    if (!this.mesa || !this.musica) return;
    const c = this.ctx,
      q = this.t0 + queda,
      a = Math.max(c.currentTime, q - dur),
      f = this.alta.frequency;
    if (q <= c.currentTime + 0.05) return;
    f.cancelScheduledValues(a);
    f.setValueAtTime(20, a);
    f.exponentialRampToValueAtTime(420, q - 0.03);
    f.setValueAtTime(10, q - 0.02);
    const r = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    r.buffer = this.ruido;
    r.loop = true;
    b.type = 'bandpass';
    b.Q.value = 2.2;
    b.frequency.setValueAtTime(500, a);
    b.frequency.exponentialRampToValueAtTime(9000, q);
    g.gain.setValueAtTime(0.0008, a);
    g.gain.exponentialRampToValueAtTime(0.16, q - 0.03);
    g.gain.linearRampToValueAtTime(0, q);
    r.connect(b);
    b.connect(g);
    g.connect(this.mesa);
    r.start(a);
    r.stop(q + 0.02);
    const raiz = 24 + this.musica.escala.raiz,
      h = hz(raiz < 28 ? raiz + 12 : raiz),
      o = this.#osc('sine', h * 3, q, q + 1.5, this.#env(q, 0.95, 0.002, 0.12, 1.2, this.mesa));
    o.frequency.exponentialRampToValueAtTime(h, q + 0.11);
    this.#chiado(q, 1.9, 0.5, 'highpass', 3600, 0.4, this.mesa);
    this.#chiado(q, 0.3, 0.5, 'lowpass', 900, 0.5, this.mesa);
  }
  /** Liga ou desliga o reforço da febre. @param {boolean} v */
  febre(v) {
    this.febril = v;
    if (!this.mesa) return;
    const t = this.ctx.currentTime;
    this.corpo.gain.setTargetAtTime(v ? 4 : 0, t, 0.12);
    this.brilho.gain.setTargetAtTime(v ? 3.5 : 0, t, 0.12);
  }
  /** Altura MIDI do degrau `d` da pentatônica no tom da música: sobe três oitavas e depois passeia no topo. Abaixo de zero vale o primeiro: num quadro lento, o combo pode já ter zerado quando o acerto soa. */
  #degrau(d) {
    const i = Math.max(0, d || 0);
    const e = this.musica?.escala || { raiz: 0, menor: false },
      P = e.menor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9],
      n = i < 14 ? i : [10, 12, 14, 13, 11, 12][(i - 14) % 6];
    return 60 + (e.raiz > 6 ? e.raiz - 12 : e.raiz) + 12 * Math.floor(n / 5) + P[n % 5];
  }
  /** Nota do acerto: um degrau acima a cada combo. @param {number} combo @param {boolean} perfeito @param {boolean} febre */
  acerto(combo, perfeito, febre) {
    const t = this.ctx.currentTime,
      d = this.efeitos,
      f = hz(this.#degrau(combo - 1)),
      v = perfeito ? 0.3 : 0.19; // corpo de marimba com brilho de sino
    this.#osc('sine', f, t, t + 0.5, this.#env(t, v, 0.002, 0.02, 0.34, d));
    this.#osc('triangle', f * 2, t, t + 0.3, this.#env(t, v * 0.42, 0.001, 0.01, 0.2, d));
    this.#osc('sine', f * 4.02, t, t + 0.14, this.#env(t, v * 0.22, 0.001, 0.004, 0.09, d));
    if (perfeito) {
      this.#osc('sine', f * 1.5, t + 0.045, t + 0.5, this.#env(t + 0.045, v * 0.4, 0.002, 0.02, 0.3, d));
      this.#chiado(t, 0.03, 0.1, 'highpass', 7500, 0.6, d);
    }
    if (febre) this.#osc('sine', f * 2, t + 0.09, t + 0.6, this.#env(t + 0.09, v * 0.5, 0.002, 0.03, 0.4, d));
  }
  /** Queda do combo: a escada desaba, tanto mais longa quanto maior o combo perdido. @param {number} combo */
  tombo(combo) {
    const t = this.ctx.currentTime,
      n = Math.min(9, 2 + Math.floor(combo / 6)),
      a = Math.min(14, combo);
    for (let i = 0; i < n; i++) {
      const q = t + i * 0.05,
        f = hz(this.#degrau(Math.max(0, a - i * 2)) - 12) * (1 - i * 0.012);
      this.#osc('triangle', f, q, q + 0.2, this.#env(q, 0.17, 0.002, 0.02, 0.12, this.efeitos)).frequency.exponentialRampToValueAtTime(
        f * 0.8,
        q + 0.16
      );
    }
  }
  /** Os sons da prisão, nos tempos de cena/prisao.js: duas freadas, a sirene perto e as portas. */
  prender() {
    const t = this.ctx.currentTime,
      d = this.efeitos,
      s = this.sirene.gain;
    s.cancelScheduledValues(t);
    this.muro.frequency.setTargetAtTime(5600, t, 0.1);
    s.setTargetAtTime(0.3, t, 0.2);
    s.setTargetAtTime(0.05, t + 2.1, 0.4);
    s.setTargetAtTime(0, t + 6, 0.6);
    for (const [em, f] of [
      [0.1, 1150],
      [0.85, 1500],
      [0.98, 1320]
    ]) {
      // pneu cantando: faixa estreita que desce, com um apito trêmulo por dentro
      this.#chiado(t + em, 0.75, 0.42, 'bandpass', f, 7, d).frequency.linearRampToValueAtTime(f * 0.72, t + em + 0.7);
      this.#osc(
        'sawtooth',
        f * 0.62,
        t + em,
        t + em + 0.75,
        this.#env(t + em, 0.045, 0.04, 0.3, 0.35, d)
      ).frequency.linearRampToValueAtTime(f * 0.5, t + em + 0.7);
    }
    for (const em of [1.97, 2.08, 3.6]) {
      this.#chiado(t + em, 0.07, 0.5, 'lowpass', 900, 1, d);
      this.#chiado(t + em + 0.02, 0.05, 0.22, 'bandpass', 2600, 3, d);
    }
  }
  /** @param {number} v proximidade da polícia, 0 a 1 */
  perigo(v) {
    const t = this.ctx.currentTime;
    this.sirene.gain.setTargetAtTime(v ** 2.4 * 0.42, t, 0.25);
    this.muro.frequency.setTargetAtTime(420 + 5200 * v ** 2, t, 0.25);
  }
  /** Volume do barulho da chuva, baixo para não cobrir a música. @param {number} v 0 a 1 */
  chuva(v) {
    this.agua.gain.setTargetAtTime(v * 0.05, this.ctx.currentTime, 0.4);
  }
  /** Oito faixas do espectro, 0 a 1. @param {Float32Array} b */
  bandas(b) {
    this.analisador.getByteFrequencyData(this.espectro);
    for (let i = 0; i < 8; i++) {
      let s = 0;
      const a = Math.floor(2 ** (i * 0.8)),
        z = Math.floor(2 ** ((i + 1) * 0.8)) + 1;
      for (let k = a; k < z; k++) s += this.espectro[k];
      b[i] += (s / (z - a) / 255 - b[i]) * 0.4;
    }
  }

  /** Toca uma buzina: canal próprio, mais alto que os efeitos e com um pouco de rua em volta. @param {Buzina} b */
  buzina(b) {
    const t0 = this.ctx.currentTime + 0.005;
    for (const [em, m, dur] of b.notas) {
      const t = t0 + em,
        f = hz(m),
        v = 0.62 / Math.sqrt(b.notas.filter(n => n[0] === em).length);
      if (b.timbre === 'ar') this.#corneta(t, f, dur, v, 0.012, 0.07, 2700);
      else if (b.timbre === 'fina') this.#corneta(t, f, dur, v * 0.85, 0.006, 0.05, 3600);
      else if (b.timbre === 'grave') {
        // corneta de ar: o sopro chega antes, a nota sobe até firmar e demora a morrer
        this.#corneta(t, f, dur, v * 1.25, 0.055, 0.24, 1500);
        this.#corneta(t, f * 2, dur, v * 0.3, 0.07, 0.2, 2600);
        this.#chiado(t, dur + 0.12, v * 0.22, 'bandpass', 2300, 0.7, this.rua);
      } else if (b.timbre === 'sirene') this.#klaxon(t, f, dur, v);
      else if (b.timbre === 'boi') {
        const q = this.ctx.createBiquadFilter();
        q.type = 'bandpass';
        q.Q.value = 2;
        q.frequency.setValueAtTime(260, t);
        q.frequency.linearRampToValueAtTime(820, t + dur * 0.35);
        q.frequency.linearRampToValueAtTime(330, t + dur);
        q.connect(this.#env(t, 1.3, 0.09, dur * 0.7, 0.35, this.rua));
        for (const x of [-9, 0, 8])
          this.#osc('sawtooth', f * 1.12, t, t + dur + 0.4, q, x).frequency.linearRampToValueAtTime(f * 0.84, t + dur);
      } else if (b.timbre === 'nave') {
        const o = this.#osc('triangle', f, t, t + dur + 0.3, this.#env(t, 0.62, 0.02, dur * 0.7, 0.28, this.rua)),
          l = this.ctx.createOscillator(),
          a = this.ctx.createGain();
        l.frequency.value = 13;
        a.gain.value = f * 0.16;
        l.connect(a);
        a.connect(o.frequency);
        l.start(t);
        l.stop(t + dur + 0.3);
      } else {
        this.#osc(
          'sine',
          f * 1.5,
          t,
          t + dur + 0.14,
          this.#env(t, 0.65, 0.002, 0.025, 0.11, this.rua)
        ).frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.03);
        this.#chiado(t, 0.05, 0.5, 'bandpass', 2600, 0.8, this.rua);
      }
    }
  }
  /** Uma nota de buzina de lâmina: harmônicos fortes, duas lâminas quase afinadas e um pico de metal. */
  #corneta(t, f, dur, v, ataque, solta, metal) {
    const c = this.ctx,
      pico = c.createBiquadFilter(),
      topo = c.createBiquadFilter(),
      fim = t + dur + solta + 0.05;
    pico.type = 'peaking';
    pico.frequency.value = metal;
    pico.Q.value = 1.1;
    pico.gain.value = 9;
    topo.type = 'lowpass';
    topo.frequency.setValueAtTime(metal * 0.6, t);
    topo.frequency.exponentialRampToValueAtTime(metal * 2.6, t + ataque + 0.03);
    pico.connect(topo).connect(this.#env(t, v * 0.7, ataque, dur, solta, this.rua));
    for (const x of [-7, 6]) {
      const o = c.createOscillator();
      o.setPeriodicWave(this.lamina);
      o.frequency.setValueAtTime(f * 0.955, t);
      o.frequency.exponentialRampToValueAtTime(f, t + ataque + 0.025);
      o.frequency.setValueAtTime(f, t + dur);
      o.frequency.linearRampToValueAtTime(f * 0.97, fim);
      o.detune.value = x;
      o.connect(pico);
      o.start(t);
      o.stop(fim);
    }
  }
  /** Buzina de manivela: sobe, segura e desce, com o ronco dos dentes da engrenagem. */
  #klaxon(t, f, dur, v) {
    const ronco = this.ctx.createGain(),
      dentes = this.ctx.createOscillator(),
      prof = this.ctx.createGain(),
      fim = t + dur + 0.14;
    ronco.gain.value = 0.62;
    dentes.type = 'sawtooth';
    dentes.frequency.setValueAtTime(34, t);
    dentes.frequency.linearRampToValueAtTime(62, t + dur * 0.5);
    dentes.frequency.linearRampToValueAtTime(30, fim);
    prof.gain.value = 0.38;
    dentes.connect(prof).connect(ronco.gain);
    dentes.start(t);
    dentes.stop(fim);
    ronco.connect(this.#env(t, v * 1.25, 0.02, dur * 0.85, 0.12, this.rua));
    for (const x of [-10, 10]) {
      const o = this.ctx.createOscillator();
      o.setPeriodicWave(this.lamina);
      o.detune.value = x;
      o.frequency.setValueAtTime(f * 0.7, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.45, t + dur * 0.4);
      o.frequency.exponentialRampToValueAtTime(f * 0.8, fim);
      o.connect(ronco);
      o.start(t);
      o.stop(fim);
    }
  }

  // ---- vozes ----
  #env(t, v, ataque, dur, solta, dest) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + ataque);
    g.gain.setValueAtTime(v, t + Math.max(ataque, dur));
    g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(ataque, dur) + solta);
    g.connect(dest);
    return g;
  }
  #osc(tipo, f, t, fim, dest, desafina = 0) {
    const o = this.ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = desafina;
    o.connect(dest);
    o.start(t);
    o.stop(fim);
    return o;
  }
  #chiado(t, dur, v, tipo, f, q, dest) {
    const s = this.ctx.createBufferSource(),
      b = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain();
    s.buffer = this.ruido;
    b.type = tipo;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(b);
    b.connect(g);
    g.connect(dest);
    s.start(t, (t * 7.3) % 1);
    s.stop(t + dur + 0.02);
    return b;
  }
  #nota(n, t) {
    const ch = this.ch,
      f = hz(n.midi),
      v = n.vel,
      c = this.ctx;
    const filtro = (de, ate, em, q, dest) => {
      const b = c.createBiquadFilter();
      b.type = 'lowpass';
      b.Q.value = q;
      b.frequency.setValueAtTime(de, t);
      b.frequency.exponentialRampToValueAtTime(ate, t + em);
      b.connect(dest);
      return b;
    };
    switch (n.inst) {
      case 'bumbo': {
        const o = this.#osc('sine', 165, t, t + 0.36, this.#env(t, v, 0.002, 0.07, 0.24, ch.bateria));
        o.frequency.exponentialRampToValueAtTime(47, t + 0.09);
        this.#chiado(t, 0.018, 0.3, 'highpass', 2500, 0.5, ch.bateria);
        const g = this.bomba.gain;
        g.setValueAtTime(0.32, t);
        g.linearRampToValueAtTime(1, t + 0.24);
        break;
      }
      case 'palma':
        this.#chiado(t, 0.19, 0.62 * v, 'bandpass', 1700, 0.8, ch.bateria);
        this.#chiado(t + 0.012, 0.1, 0.3 * v, 'highpass', 4200, 0.5, ch.bateria);
        this.#osc('triangle', 196, t, t + 0.13, this.#env(t, 0.3 * v, 0.001, 0.01, 0.1, ch.bateria));
        break;
      case 'tambor': {
        const o = this.#osc('sine', f * 1.7, t, t + 0.32, this.#env(t, 0.62 * v, 0.002, 0.05, 0.2, ch.bateria));
        o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
        this.#osc('triangle', f * 2.4, t, t + 0.1, this.#env(t, 0.16 * v, 0.001, 0.01, 0.06, ch.bateria));
        this.#chiado(t, 0.05, 0.24 * v, 'bandpass', 1900, 0.7, ch.bateria);
        break;
      }
      case 'prato':
        this.#chiado(t, 0.045, 0.17 * v, 'highpass', 8600, 0.7, ch.bateria);
        break;
      case 'aberto':
        this.#chiado(t, 0.17, 0.19 * v, 'highpass', 7600, 0.7, ch.bateria);
        break;
      case 'ataque':
        this.#chiado(t, n.dur, 0.32, 'highpass', 4800, 0.4, ch.bateria);
        break;
      case 'subida': {
        const s = c.createBufferSource(),
          b = c.createBiquadFilter(),
          g = c.createGain();
        s.buffer = this.ruido;
        s.loop = true;
        b.type = 'bandpass';
        b.Q.value = 1.4;
        b.frequency.setValueAtTime(350, t);
        b.frequency.exponentialRampToValueAtTime(8000, t + n.dur);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.2, t + n.dur);
        g.gain.linearRampToValueAtTime(0, t + n.dur + 0.03);
        s.connect(b);
        b.connect(g);
        g.connect(this.mesa);
        s.start(t);
        s.stop(t + n.dur + 0.05);
        break;
      }
      case 'baixo': {
        const e = this.#env(t, 0.75 * v, 0.004, n.dur * 0.7, 0.07, ch.baixo),
          b = filtro(1500, 240, 0.2, 5, e),
          z = t + n.dur + 0.1;
        this.#osc('sawtooth', f, t, z, b);
        this.#osc('square', f, t, z, b, 7);
        this.#osc('sine', f, t, z, e);
        break;
      }
      case 'cama': {
        const e = this.#env(t, 0.3 * v, 0.07, n.dur, 0.25, ch.cama),
          b = filtro(900 + v * 900, 1500 + v * 1900, n.dur, 0.6, e),
          z = t + n.dur + 0.3;
        this.#osc('sawtooth', f, t, z, b, -9);
        this.#osc('sawtooth', f, t, z, b, 9);
        break;
      }
      case 'arpejo': {
        const e = this.#env(t, 0.5 * v, 0.003, 0.03, 0.16, ch.arpejo);
        this.#osc('square', f, t, t + 0.22, filtro(4200, 700, 0.14, 3, e));
        break;
      }
      case 'sino': {
        const e = this.#env(t, 0.42 * v, 0.004, n.dur * 0.4, 0.32, ch.sino);
        this.#osc('triangle', f, t, t + n.dur + 0.4, e);
        this.#osc('sine', f * 2, t, t + n.dur + 0.4, this.#env(t, 0.13 * v, 0.002, 0.02, 0.25, ch.sino));
        break;
      }
      case 'corda': {
        // guitarra de faroeste: ataque seco e vibrato
        const e = this.#env(t, 0.62 * v, 0.003, n.dur * 0.5, 0.3, ch.melodia),
          b = filtro(6500, 1100, 0.35, 2.2, e),
          z = t + n.dur + 0.35,
          vib = c.createOscillator(),
          g = c.createGain();
        vib.frequency.value = 5.6;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(11, t + 0.25);
        vib.connect(g);
        vib.start(t);
        vib.stop(z);
        for (const [w, d] of [
          ['sawtooth', 0],
          ['triangle', 4]
        ])
          g.connect(this.#osc(w, f, t, z, b, d).detune);
        break;
      }
      case 'melodia': {
        const e = this.#env(t, 0.42 * v, 0.008, n.dur * 0.85, 0.12, ch.melodia),
          b = filtro(5200, 2300, 0.3, 1.6, e),
          z = t + n.dur + 0.15;
        for (const [w, d] of [
          ['sawtooth', -8],
          ['sawtooth', 8],
          ['square', 0]
        ]) {
          const o = this.#osc(w, f * 0.97, t, z, b, d);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
        }
        break;
      }
    }
  }
  /** @param {'perfeito'|'bom'|'erro'|'batida'|'pulo'|'baixo'|'nitro'|'pronto'|'moeda'|'clique'|'atropelo'|'conta'|'raspao'|'fita'|'oleo'|'furo'|'chefe'|'dano'|'explosao'|'caixa'|'premio'|'radio'|'fogos'|'trovao'|'compra'|'turbo'|'radar'|'febre'|'febreFim'|'marco'|'decolar'|'pousar'|'item'|'estrela'|'fantasma'} nome @param {number} [x] intensidade ou degrau */
  efeito(nome, x = 0) {
    const t = this.ctx.currentTime,
      d = this.efeitos,
      toque = (tipo, f, v, dur, em = 0) => this.#osc(tipo, f, t + em, t + em + dur + 0.1, this.#env(t + em, v, 0.002, 0.01, dur, d));
    if (nome === 'perfeito') {
      toque('sine', 1568, 0.22, 0.12);
      toque('triangle', 2349, 0.12, 0.16);
      this.#chiado(t, 0.04, 0.16, 'highpass', 6000, 0.6, d);
    }
    if (nome === 'bom') {
      toque('sine', 1175, 0.16, 0.1);
    }
    if (nome === 'moeda') toque('sine', hz(this.#degrau(10 + (x % 5))), 0.04, 0.07);
    if (nome === 'erro') {
      toque('square', 110, 0.14, 0.16);
    }
    if (nome === 'batida' || nome === 'atropelo') {
      this.#chiado(t, 0.45, nome === 'batida' ? 0.9 : 0.5, 'lowpass', 1500, 0.6, d);
      this.#chiado(t + 0.03, 0.3, 0.3, 'bandpass', 3300, 3, d);
      toque('sine', 65, 0.8, 0.25);
    }
    if (nome === 'pulo') toque('triangle', 300, 0.16, 0.22).frequency.exponentialRampToValueAtTime(720, t + 0.2);
    if (nome === 'nitro') {
      const b = this.#chiado(t, 1.3, 0.55, 'bandpass', 400, 1.1, d);
      b.frequency.exponentialRampToValueAtTime(5200, t + 0.8);
      toque('sawtooth', 80, 0.3, 0.7).frequency.exponentialRampToValueAtTime(320, t + 0.6);
    }
    if (nome === 'pronto') [1047, 1319, 1568].forEach((f, i) => toque('triangle', f, 0.16, 0.14, i * 0.07));
    if (nome === 'clique') toque('triangle', 620 + x * 60, 0.12, 0.06);
    if (nome === 'baixo') {
      this.#chiado(t, 0.4, 0.4, 'bandpass', 5200, 2, d);
      toque('triangle', 520, 0.14, 0.2).frequency.exponentialRampToValueAtTime(160, t + 0.22);
    }
    if (nome === 'raspao') {
      const b = this.#chiado(t, 0.28, 0.5, 'bandpass', 2600, 1.6, d);
      b.frequency.exponentialRampToValueAtTime(500, t + 0.26);
    }
    if (nome === 'fita') [784, 988, 1175, 1568].forEach((f, i) => toque('triangle', f, 0.2, 0.2, i * 0.06));
    if (nome === 'oleo') {
      const b = this.#chiado(t, 0.8, 0.4, 'bandpass', 1500, 5, d);
      b.frequency.linearRampToValueAtTime(2300, t + 0.7);
    }
    if (nome === 'furo') {
      this.#chiado(t, 0.09, 0.9, 'lowpass', 900, 1, d);
      this.#chiado(t + 0.05, 0.7, 0.3, 'highpass', 3800, 1, d);
    }
    if (nome === 'chefe') {
      for (const [f, em] of [
        [98, 0],
        [92.5, 0.28],
        [73.4, 0.56]
      ]) {
        this.#osc('sawtooth', f, t + em, t + em + 0.5, this.#env(t + em, 0.3, 0.01, 0.2, 0.2, d));
        this.#osc('square', f * 1.007, t + em, t + em + 0.5, this.#env(t + em, 0.16, 0.01, 0.2, 0.2, d));
      }
    }
    if (nome === 'dano') {
      toque('sawtooth', 1400, 0.05, 0.07).frequency.exponentialRampToValueAtTime(300, t + 0.07);
      toque('sine', 130, 0.2, 0.08);
    }
    if (nome === 'explosao') {
      toque('sine', 90, 1, 0.9).frequency.exponentialRampToValueAtTime(28, t + 0.7);
      this.#chiado(t, 1.5, 0.9, 'lowpass', 1100, 0.6, d);
      this.#chiado(t + 0.05, 0.5, 0.4, 'highpass', 2600, 0.6, d);
    }
    if (nome === 'caixa') {
      for (let i = 0; i < 9; i++) this.#chiado(t + i * 0.09 - i * i * 0.0035, 0.03, 0.25 + i * 0.04, 'bandpass', 1500 + i * 160, 3, d);
    }
    if (nome === 'premio') {
      const g = [
        [0, 2, 4, 7],
        [0, 2, 4, 7, 9, 11],
        [0, 2, 4, 5, 7, 9, 11, 12, 14]
      ][x - 1] || [0, 4, 7];
      g.forEach((n, i) => {
        toque('triangle', hz(this.#degrau(n)), 0.2, 0.3, i * 0.065);
        toque('sine', hz(this.#degrau(n)) * 2, 0.09, 0.4, i * 0.065);
      });
      if (x > 1) this.#chiado(t + g.length * 0.065, 0.9, 0.2, 'highpass', 5000, 0.6, d);
    }
    if (nome === 'radio') {
      this.#chiado(t, 0.12, 0.22, 'bandpass', 2400, 2, d);
      toque('sine', 1240, 0.06, 0.05, 0.1);
    }
    if (nome === 'fogos') {
      toque('sine', 70, 0.4, 0.3);
      this.#chiado(t + 0.05, 0.6, 0.25, 'highpass', 3000, 0.6, d);
    }
    if (nome === 'trovao') this.#chiado(t, 2.2, 0.7, 'lowpass', 160 + Math.random() * 90, 0.8, d);
    if (nome === 'febre') {
      [0, 2, 4, 5, 7, 9, 10].forEach((g, i) => {
        const f = hz(this.#degrau(g));
        toque('sawtooth', f, 0.07, 0.5, i * 0.035);
        toque('sine', f * 2, 0.12, 0.6, i * 0.035);
      });
      const b = this.#chiado(t, 1.1, 0.4, 'bandpass', 600, 1, d);
      b.frequency.exponentialRampToValueAtTime(8000, t + 0.5);
    }
    if (nome === 'febreFim') {
      const b = this.#chiado(t, 0.7, 0.28, 'bandpass', 5000, 1, d);
      b.frequency.exponentialRampToValueAtTime(300, t + 0.6);
    }
    if (nome === 'marco') [0, 2, 4].forEach((g, i) => toque('triangle', hz(this.#degrau(g + Math.min(5, x))), 0.14, 0.2, i * 0.055));
    if (nome === 'turbo') {
      const b = this.#chiado(t, 0.6, 0.4, 'bandpass', 700, 1.2, d);
      b.frequency.exponentialRampToValueAtTime(4200, t + 0.35);
      toque('triangle', 392, 0.18, 0.25).frequency.exponentialRampToValueAtTime(1175, t + 0.18);
    }
    if (nome === 'radar') {
      this.#chiado(t, 0.035, 0.3, 'highpass', 5000, 1, d);
      this.#chiado(t + 0.07, 0.05, 0.2, 'highpass', 3500, 1, d);
    }
    if (nome === 'compra') [523, 659, 784, 1047].forEach((f, i) => toque('triangle', f, 0.2, 0.16, i * 0.07));
    if (nome === 'decolar') {
      const b = this.#chiado(t, 1.6, 0.5, 'bandpass', 260, 0.9, d);
      b.frequency.exponentialRampToValueAtTime(6400, t + 1.1);
      toque('sawtooth', 65, 0.26, 1).frequency.exponentialRampToValueAtTime(520, t + 0.8);
      [0, 2, 4, 7, 9].forEach((g, i) => toque('triangle', hz(this.#degrau(g)), 0.15, 0.3, 0.1 + i * 0.07));
    }
    if (nome === 'pousar') {
      toque('sine', 78, 0.7, 0.22);
      const b = this.#chiado(t, 0.5, 0.38, 'bandpass', 2200, 2, d);
      b.frequency.exponentialRampToValueAtTime(700, t + 0.4);
    }
    if (nome === 'item')
      [0, 4, 7, 11].forEach((g, i) => {
        toque('triangle', hz(this.#degrau(g)), 0.2, 0.22, i * 0.05);
        toque('sine', hz(this.#degrau(g)) * 2, 0.08, 0.3, i * 0.05);
      });
    if (nome === 'estrela') {
      const f = hz(this.#degrau(7 + (x % 12)));
      toque('sine', f, 0.13, 0.16);
      toque('triangle', f * 2, 0.05, 0.12);
    }
    if (nome === 'fantasma') [659, 622, 831, 784].forEach((f, i) => toque('sine', f, 0.13, 0.5, i * 0.06));
    if (nome === 'conta') toque('square', x ? 1320 : 880, 0.12, 0.09);
  }
};
