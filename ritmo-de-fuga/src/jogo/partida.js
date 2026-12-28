/*
 * REGRAS — uma partida: julga manobras, colisões, raspões, missões, combo, nitro e distância da polícia. Define também os carros.
 * Garante: é a única fonte de verdade de pontos e estado; depende só do tempo recebido (testável sem tela nem som).
 * Nunca: desenha, toca som ou lê relógio próprio. Avisa o resto do jogo só por `avisar`.
 *
 * @typedef {'perfeito'|'bom'|'cedo'|'erro'} Juizo
 * @typedef {{id:string, nome:string, estilo:string, dom:string, cor:string, inicio:number, nitro:number, casca:number, raspao:number, fichas:number, febre:number, febreSeg:number, carga:number, voos:number}} Carro
 *   inicio = vantagem inicial; nitro, raspao e fichas multiplicam o ganho; casca = batidas perdoadas; febre multiplica o combo exigido; carga = nitro na largada; voos = turbos guardados na largada.
 * @typedef {{tipo:'juizo', juizo:Juizo, evento:Evento, desvio:number} | {tipo:'sequencia', n:number} | {tipo:'toque', desvio:number} | {tipo:'batida'|'oleo'|'furo'|'atropelo'|'raspao', obstaculo:Obstaculo} | {tipo:'casca'}
 *   | {tipo:'moeda', i:number} | {tipo:'fita', n:number} | {tipo:'turbo'} | {tipo:'voo'|'queda'|'febre'} | {tipo:'febreFim', quebrou:boolean} | {tipo:'marco', n:number, bonus:number} | {tipo:'radar', bonus:number} | {tipo:'derrapou', completa:boolean} | {tipo:'nitroPronto'|'nitro'|'pulo'|'baixo'} | {tipo:'fim', fugiu:boolean}} Aviso
 *   | {tipo:'item', item:string} | {tipo:'decolou'|'pousou'} | {tipo:'atravessou', obstaculo:Obstaculo} | {tipo:'estrela', n:number} (também são Avisos)
 *   | {tipo:'chefeChegou'|'chefeCaiu'|'chefeFugiu', chefe:Chefe} | {tipo:'dano', n:number} | {tipo:'buzinou', noTempo:boolean}
 *   | {tipo:'cinco', n:number, bonus:number} | {tipo:'cerco', n:1|2|3, antes:number} | {tipo:'investida'|'fechou'|'escapou', investida:Investida} | {tipo:'alivio', liga:boolean}
 *   cinco = mais cinco perfeitos seguidos; cerco = mudou o número de viaturas; fechou = a viatura acertou o carro; alivio = a polícia recua depois de uma série de falhas, até quatro acertos seguidos.
 *   voo = turbo da tecla X: o carro passa por cima de tudo, as curvas do trecho não contam, e ele pousa na faixa certa num respiro da pista.
 *   'toque' informa o desvio de qualquer toque perto de uma manobra, mesmo fora da janela: serve só para calibrar a sincronia.
 */
import { ITENS } from './catalogo.js';
import { intensidadeEm } from './intensidade.js';
import { sorteio } from '../nucleo/sorteio.js';
import { xFaixa } from './pista.js';

const PULO = 0.5;
const VOO = 0.85;
const REFRAO = 4;
const BAIXO = 0.55;
const NITRO = 5;
const NO_CEU = 5;
const ALTURA = 4;
const CARGAS = 3; // segundos; metros; voos guardados
const VALE = { perfeito: 100, bom: 60, cedo: 15, erro: 0 };
/** Quanto o cerco de 1, 2 ou 3 viaturas aproxima a polícia. */ const PRESSAO = [0, 0.7, 0.95, 1.1];
const PESO = { perfeito: 1, bom: 0.7, cedo: 0.25, erro: 0 };
export const Partida = class {
  /** @param {Musica} musica @param {Pista} pista @param {Regua} regua @param {Fase} fase @param {Carro} carro @param {(a:Aviso)=>void} avisar */
  constructor(musica, pista, regua, fase, carro, avisar) {
    this.musica = musica;
    this.pista = pista;
    this.D = regua;
    this.fase = fase;
    this.carro = carro;
    this.avisar = avisar;
    this.t = -9;
    this.faixa = 1;
    this.faixaAntes = 1;
    this.tTroca = -9;
    this.tPulo = -9;
    this.tBaixo = -9;
    this.tNitro = -9;
    this.tBatida = -9;
    this.tOleo = -9;
    this.tFuro = -9;
    this.peso = Math.max(0.5, Math.min(1, (1.3 * musica.duracao) / Math.max(1, pista.eventos.length))); // pista cheia de curvas cobra menos por curva perdida
    this.pontos = 0;
    this.sequencias = 0;
    this.rajada = { id: 0, n: 0, limpa: true };
    this.combo = 0;
    this.maiorCombo = 0;
    this.nitro = carro.carga;
    this.distancia = carro.inicio;
    this.casca = carro.casca;
    this.batidas = 0;
    this.raspoes = 0;
    this.nitros = 0;
    this.febres = 0;
    this.dPulo = PULO;
    this.fitas = new Set();
    this.conta = { perfeito: 0, bom: 0, cedo: 0, erro: 0 };
    this.desvios = [];
    /** combo que acende a febre: 40% das manobras da pista, entre 15 e 50 */ this.limiar = Math.max(
      10,
      Math.min(62, Math.round(Math.max(15, Math.min(50, pista.eventos.length * 0.4)) * carro.febre))
    );
    this.proxFebre = this.limiar;
    this.tFebre = -9;
    this.febreAte = -9;
    this.tQueda = -9;
    this.iQ = 0;
    /** @type {(Juizo|null)[]} */ this.juizos = pista.eventos.map(() => null);
    this.iE = 0;
    this.iO = 0;
    this.iM = 0;
    this.iF = 0;
    this.iT = 0;
    this.iR = 0;
    this.tTurbo = -9;
    this.pegas = new Set();
    this.atropelados = new Set();
    /** voo: instantes de decolagem e pouso, e as estrelas do céu */ this.voos = carro.voos;
    this.tVoo = -99;
    this.pouso = -99;
    this.faixaPouso = 1;
    this.usados = 0;
    /** @type {{t:number, faixa:number, pega:boolean}[]} */ this.ceu = [];
    this.iC = 0;
    this.estrelas = 0;
    this.semVer = 0;
    /** até quando vale cada item com duração */ this.ate = { fantasma: -9, ima: -9, dobro: -9 };
    this.iI = 0;
    this.itens = new Set();
    this.extras = 0;
    /** chefe em cena: {dados, vida que resta}; null fora do refrão */ this.chefe = null;
    this.iCh = 0;
    this.derrubados = 0;
    this.tBuzina = -9;
    /** viaturas em cena agora */ this.cerco = 1;
    this.iCe = 0;
    this.iAv = 0;
    this.iIn = 0;
    this.escapadas = 0;
    /** alívio: falhas recentes e acertos desde a última */ this.alivio = false;
    this.falhas = 0;
    this.acertosSeguidos = 0;
    this.perfeitosSeguidos = 0;
    this.maiorPerfeitos = 0;
    this.buzinasNoTempo = 0;
    /** @type {Evento|null} */ this.derrapando = null;
    this.acabou = false;
    this.fugiu = false;
  }
  get multiplicador() {
    return Math.min(8, 1 + Math.floor(this.combo / 8));
  }
  get emNitro() {
    return this.t - this.tNitro < NITRO;
  }
  get emFebre() {
    return this.t < this.febreAte;
  }
  /** a música acabou de cair: pontos em dobro */
  get noRefrao() {
    return this.t - this.tQueda < REFRAO;
  }
  /** soma dos bônus: nitro, febre e refrão valem +1 cada */
  get fator() {
    return (1 + +this.emNitro + +this.emFebre + +this.noRefrao) * (this.t < this.ate.dobro ? 2 : 1);
  }
  get emVoo() {
    return this.t < this.pouso;
  }
  get invisivel() {
    return this.t < this.ate.fantasma;
  }
  /** 0 no chão, 1 no alto */
  get subida() {
    if (!this.emVoo) return 0;
    const s = x => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    return Math.min(s((this.t - this.tVoo) / 0.65), s((this.pouso - this.t) / 0.6));
  }
  /** Instante da próxima seta ainda não julgada depois de t. @param {number} t */
  proximaSeta(t) {
    for (let i = this.iE; i < this.pista.eventos.length; i++)
      if (!this.juizos[i] && this.pista.eventos[i].t > t) return this.pista.eventos[i].t;
    return 1e9;
  }
  /** 0 a 1: quanto a música aperta agora */
  get intensidade() {
    return intensidadeEm(this.pista.intensidade, this.t);
  }
  get noAr() {
    return this.t - this.tPulo < this.dPulo;
  }
  get abaixado() {
    return this.t - this.tBaixo < BAIXO;
  }
  /** altura do carro em metros */
  get altura() {
    if (this.emVoo) return ALTURA * this.subida;
    const p = (this.t - this.tPulo) / this.dPulo;
    return p >= 0 && p < 1 ? 4 * (this.dPulo > PULO ? 3.7 : 2.1) * p * (1 - p) : 0;
  }
  /** 0 = normal, 1 = totalmente rebaixado */
  get rebaixo() {
    const p = (this.t - this.tBaixo) / BAIXO;
    return p >= 0 && p < 1 ? Math.min(1, p * 8, (1 - p) * 5) : 0;
  }
  /** Setas já julgadas. */
  get julgadas() {
    let n = 0;
    for (const k in this.conta) n += this.conta[k];
    return n;
  }
  /** Média de acerto até agora, de 0 a 1: perfeito vale tudo, bom vale parte, erro vale nada. */
  get precisao() {
    let s = 0,
      n = 0;
    for (const k in this.conta) {
      s += this.conta[k] * PESO[k];
      n += this.conta[k];
    }
    return n ? s / n : 1;
  }
  get nota() {
    const p = this.precisao;
    return p >= 0.95 ? 'S' : p >= 0.87 ? 'A' : p >= 0.76 ? 'B' : p >= 0.62 ? 'C' : 'D';
  }
  /** @returns {number} progresso da missão, na mesma unidade da meta */
  get progresso() {
    return {
      semBatida: this.batidas,
      combo: this.maiorCombo,
      raspao: this.raspoes,
      fichas: Math.floor((this.pegas.size / Math.max(1, this.iM - this.semVer)) * 100),
      fitas: this.fitas.size,
      nitro: this.nitros
    }[this.fase.missao.tipo];
  }
  get missaoOk() {
    const m = this.fase.missao;
    return m.tipo === 'semBatida' ? this.batidas === 0 : this.progresso >= m.meta;
  }

  #somar(v) {
    this.pontos += Math.round(v * this.multiplicador * this.fator);
  }
  #perto(d) {
    this.distancia = Math.max(0, Math.min(100, this.distancia + d));
  }
  #carregar(v) {
    const a = this.nitro;
    if (!this.emNitro) this.nitro = Math.min(100, a + v * this.carro.nitro * (this.cerco === 3 ? 1.25 : 1)); // no auge da música o nitro enche mais rápido
    if (a < 100 && this.nitro >= 100) this.avisar({ tipo: 'nitroPronto' });
  }
  #subirCombo() {
    this.combo++;
    this.maiorCombo = Math.max(this.maiorCombo, this.combo);
    if (this.combo === 10 || this.combo % 25 === 0) {
      const bonus = this.combo * 10;
      this.pontos += bonus;
      this.#carregar(8);
      this.avisar({ tipo: 'marco', n: this.combo, bonus });
    }
    if (this.combo >= this.proxFebre && !this.emFebre) {
      this.tFebre = this.t;
      this.febreAte = this.t + this.carro.febreSeg;
      this.febres++;
      this.#perto(5);
      this.avisar({ tipo: 'febre' });
    }
  }
  /** Cada acerto fere o chefe em cena. */
  #ferir(n) {
    const c = this.chefe;
    if (!c || c.vida <= 0) return;
    c.vida = Math.max(0, c.vida - n);
    this.avisar({ tipo: 'dano', n });
    if (c.vida) return;
    this.chefe = null;
    this.derrubados++;
    this.#somar(1500);
    this.extras += 40;
    this.voos = Math.min(CARGAS, this.voos + 1);
    this.#perto(15);
    this.avisar({ tipo: 'chefeCaiu', chefe: c.dados });
  }
  /** Buzina: livre; em cima da batida vale pontos, no máximo uma vez por segundo. @param {number} t */
  buzinar(t) {
    const b = this.musica.batidas.find(x => x > t - 0.2) ?? -9,
      noTempo = !this.acabou && t > 0 && Math.abs(b - t) < 0.075 && t - this.tBuzina > 1;
    if (noTempo) {
      this.tBuzina = t;
      this.buzinasNoTempo++;
      this.#somar(30);
    }
    this.avisar({ tipo: 'buzinou', noTempo });
  }
  /** Conta a série de falhas; na terceira a polícia recua, se a régua deixar. */
  #falhar() {
    this.perfeitosSeguidos = this.acertosSeguidos = 0;
    this.falhas++;
    if (this.falhas < 3 || this.alivio || !this.D.alivio) return;
    this.alivio = true;
    this.avisar({ tipo: 'alivio', liga: true });
  }
  #acertar(perfeito) {
    if (++this.acertosSeguidos >= 4) {
      this.falhas = 0;
      if (this.alivio) {
        this.alivio = false;
        this.avisar({ tipo: 'alivio', liga: false });
      }
    }
    this.perfeitosSeguidos = perfeito ? this.perfeitosSeguidos + 1 : 0;
    this.maiorPerfeitos = Math.max(this.maiorPerfeitos, this.perfeitosSeguidos);
    if (!perfeito || this.perfeitosSeguidos % 5) return;
    this.pontos += 150;
    this.avisar({ tipo: 'cinco', n: this.perfeitosSeguidos, bonus: 150 });
  }
  /** Perda de vantagem por falha; o alívio a corta quase pela metade. @param {number} v */
  #perder(v) {
    this.#perto(-v * this.D.erro * (this.alivio ? 0.55 : 1));
  }
  #quebrar() {
    this.combo = 0;
    this.proxFebre = this.limiar;
    if (this.emFebre) {
      this.febreAte = this.t;
      this.avisar({ tipo: 'febreFim', quebrou: true });
    }
  }
  #mudar(f, t) {
    if (f !== this.faixa) {
      this.faixaAntes = this.faixa;
      this.faixa = f;
      this.tTroca = t;
    }
  }
  #julgar(i, juizo, desvio) {
    this.juizos[i] = juizo;
    this.conta[juizo]++;
    const evento = this.pista.eventos[i];
    if (juizo === 'erro') {
      if (!this.emNitro && !this.invisivel) {
        this.#quebrar();
        this.#perder(7 * this.peso * (evento.rajada ? 0.6 : 1));
        this.#falhar();
      }
    } else {
      if (juizo !== 'cedo') {
        this.#subirCombo();
        this.#acertar(juizo === 'perfeito');
        this.desvios.push(desvio);
      } else {
        this.combo = Math.floor(this.combo / 2);
        this.proxFebre = Math.min(this.proxFebre, this.combo + this.limiar);
      }
      if (juizo === 'perfeito' && this.emFebre)
        this.febreAte = Math.min(this.t + this.carro.febreSeg, this.febreAte + (this.cerco === 3 ? 0.45 : 0.3));
      if (evento.queda && juizo !== 'cedo') {
        this.dPulo = VOO;
        this.avisar({ tipo: 'voo' });
      }
      this.#ferir(juizo === 'perfeito' ? 2 : juizo === 'bom' ? 1 : 0);
      this.#somar(VALE[juizo]);
      this.#perto(juizo === 'perfeito' ? 1.3 : juizo === 'bom' ? 0.2 : -1);
      this.#carregar(juizo === 'perfeito' ? 3.2 : juizo === 'bom' ? 1.4 : 0);
    }
    this.avisar({ tipo: 'juizo', juizo, evento, desvio });
    if (evento.rajada) {
      // sequência inteira no tempo vale bônus
      if (this.rajada.id !== evento.rajada) this.rajada = { id: evento.rajada, n: 0, limpa: true };
      const s = this.rajada;
      s.n++;
      s.limpa = s.limpa && (juizo === 'perfeito' || juizo === 'bom');
      if (evento.fim && s.limpa) {
        this.sequencias++;
        this.#somar(60 * s.n);
        this.#carregar(1.5 * s.n);
        this.avisar({ tipo: 'sequencia', n: s.n });
      }
    }
  }

  /** Escolhe o pouso perto de 5 s, no ponto com mais folga antes da próxima manobra, e espalha estrelas pelo caminho. */
  #decolar(t) {
    if (this.voos < 1 || this.emVoo || t < 0 || t > this.musica.duracao - NO_CEU - 2) return;
    const evs = this.pista.eventos;
    let melhor = t + NO_CEU,
      nota = -9;
    for (let q = t + NO_CEU - 0.6; q < t + NO_CEU + 1.4; q += 0.05) {
      const antes = evs.reduce((m, e) => (e.t <= q ? Math.max(m, e.t + e.segura) : m), -9),
        prox = evs.find(e => e.t > q)?.t ?? 1e9,
        v =
          Math.min(0.9, prox - q) +
          Math.min(0.12, Math.max(0, q - antes)) -
          (this.pista.obstaculos.some(o => o.t > q - 0.06 && o.t < q + 0.3 && evs.some(e => e.t <= q && o.t - e.t < 0.4)) ? 1 : 0) -
          Math.abs(q - t - NO_CEU) * 0.12;
      if (v > nota) {
        nota = v;
        melhor = q;
      }
    }
    this.voos--;
    this.usados++;
    this.tVoo = t;
    this.pouso = melhor;
    this.faixaPouso = this.#faixaDaLinha(melhor);
    this.derrapando = null;
    this.tPulo = this.tBaixo = -9;
    this.ceu = [];
    this.iC = 0;
    const r = sorteio(Math.round(t * 97));
    let f = this.faixa,
      troca = t + 1.5;
    for (let q = t + 0.95; q < melhor - 0.75; q += 0.15) {
      if (q > troca) {
        f = f === 1 ? (r() < 0.5 ? 0 : 2) : 1;
        troca = q + 0.75;
        q += 0.2;
      }
      this.ceu.push({ t: q, faixa: f, pega: false });
    }
    this.avisar({ tipo: 'decolou' });
  }
  #ganhar(item) {
    if (item === 'voo') this.voos = Math.min(CARGAS, this.voos + 1);
    else if (item === 'escudo') this.casca = Math.min(3, this.casca + 1);
    else this.ate[item] = Math.max(this.t, this.ate[item]) + ITENS[item].dura;
    this.#somar(100);
    this.avisar({ tipo: 'item', item });
  }

  /** @param {Acao|'nitro'|'voo'} acao @param {number} t segundos da música */
  apertar(acao, t) {
    if (this.acabou) return;
    if (acao === 'nitro') {
      if (this.nitro < 100 || this.emNitro) return;
      this.nitro = 0;
      this.tNitro = t;
      this.nitros++;
      this.#perto(14);
      this.avisar({ tipo: 'nitro' });
      return;
    }
    if (acao === 'voo') {
      this.#decolar(t);
      return;
    }
    if (this.emVoo && t < this.pouso - 0.15) {
      if ((acao === 'esq' || acao === 'dir') && t < this.pouso - 0.6)
        this.#mudar(Math.max(0, Math.min(2, this.faixa + (acao === 'dir' ? 1 : -1))), t);
      return;
    } // no céu, dirigir é livre
    const evs = this.pista.eventos;
    let melhor = -1,
      dm = this.D.bom,
      outro = -1,
      dn = this.D.bom,
      solto = 0.32; // em sequências rápidas duas janelas se cruzam: vale a curva do mesmo lado
    for (let i = Math.max(0, this.iE - 3); i < evs.length && evs[i].t < t + 0.35; i++) {
      const d = Math.abs(t - evs[i].t);
      if (evs[i].acao === acao && d < Math.abs(solto)) solto = t - evs[i].t;
      if (!this.juizos[i])
        if (evs[i].acao === acao) {
          if (d <= dm) {
            dm = d;
            melhor = i;
          }
        } else if (d <= dn && (d < 0.06 || !evs[i].rajada)) {
          dn = d;
          outro = i;
        }
    }
    if (melhor < 0) {
      melhor = outro;
      dm = dn;
    }
    if (Math.abs(solto) < 0.32) this.avisar({ tipo: 'toque', desvio: solto });
    const ev = melhor >= 0 ? evs[melhor] : null;
    this.derrapando = null;
    if (acao === 'pulo') {
      if (!this.noAr) {
        this.tPulo = t;
        this.dPulo = PULO;
        this.tBaixo = -9;
        this.avisar({ tipo: 'pulo' });
      }
    }
    if (acao === 'baixo') {
      if (!this.abaixado && !this.noAr) {
        this.tBaixo = t;
        this.avisar({ tipo: 'baixo' });
      }
    }
    if (ev && ev.acao === acao) {
      this.#julgar(melhor, dm <= this.D.perfeito ? 'perfeito' : 'bom', t - ev.t);
      this.#mudar(ev.para, t);
      if (ev.segura) this.derrapando = ev;
    } else if (acao === 'esq' || acao === 'dir') {
      this.#mudar(Math.max(0, Math.min(2, this.faixa + (acao === 'dir' ? 1 : -1))), t);
      if (ev && (ev.acao === 'esq' || ev.acao === 'dir')) this.#julgar(melhor, 'erro', 0); // virou para o lado errado
    }
  }
  /** @param {Acao} acao @param {number} t */
  soltar(acao, t) {
    const d = this.derrapando;
    if (!d || d.acao !== acao) return;
    this.derrapando = null;
    this.#fecharDerrapagem(t >= d.t + d.segura - 0.15);
  }
  #fecharDerrapagem(completa) {
    if (completa) {
      this.#somar(120);
      this.#perto(2);
      this.#carregar(4);
    }
    this.avisar({ tipo: 'derrapou', completa });
  }
  #faixaDaLinha(t) {
    let f = 1;
    for (const e of this.pista.eventos) {
      if (e.t > t) break;
      f = e.para;
    }
    return f;
  }

  /** Avança até t. Deve ser chamado com t crescente. @param {number} t */
  atualizar(t) {
    if (this.acabou || t <= this.t) return;
    const dt = Math.min(0.1, t - this.t),
      P = this.pista,
      evs = P.eventos,
      febril = this.emFebre,
      voava = this.emVoo;
    this.t = t;
    const voa = this.emVoo;
    if (voa) {
      this.#perto(2.4 * dt);
      if (t > this.pouso - 0.6) this.#mudar(this.#faixaDaLinha(this.pouso), t);
    } else if (voava) this.avisar({ tipo: 'pousou' });
    if (this.invisivel) this.#perto(1.6 * dt);
    for (; this.iC < this.ceu.length && this.ceu[this.iC].t <= t; this.iC++) {
      const e = this.ceu[this.iC];
      if (e.faixa !== this.faixa) continue;
      e.pega = true;
      this.estrelas++;
      this.extras += 2;
      this.#somar(25);
      this.#carregar(1);
      this.#ferir(1);
      this.avisar({ tipo: 'estrela', n: this.estrelas });
    }
    if (febril && !this.emFebre) {
      this.proxFebre = this.combo + this.limiar;
      this.avisar({ tipo: 'febreFim', quebrou: false });
    }
    for (; this.iQ < P.quedas.length && P.quedas[this.iQ] <= t; this.iQ++) {
      this.tQueda = P.quedas[this.iQ];
      this.avisar({ tipo: 'queda' });
    }
    for (; this.iCe < P.intensidade.cercos.length && P.intensidade.cercos[this.iCe].t <= t; this.iCe++) {
      const antes = this.cerco;
      this.cerco = P.intensidade.cercos[this.iCe].n;
      if (this.cerco !== antes) this.avisar({ tipo: 'cerco', n: this.cerco, antes });
    }
    for (; this.iAv < P.investidas.length && P.investidas[this.iAv].aviso <= t; this.iAv++)
      this.avisar({ tipo: 'investida', investida: P.investidas[this.iAv] });
    if (this.chefe && t >= this.chefe.dados.ate) {
      const c = this.chefe.dados;
      this.chefe = null;
      this.#perto(-10 * this.D.erro * Math.min(1, this.D.dreno * 3));
      this.avisar({ tipo: 'chefeFugiu', chefe: c });
    }
    for (; this.iCh < P.chefes.length && P.chefes[this.iCh].t <= t; this.iCh++) {
      this.chefe = { dados: P.chefes[this.iCh], vida: P.chefes[this.iCh].vida };
      this.avisar({ tipo: 'chefeChegou', chefe: P.chefes[this.iCh] });
    }
    if (evs.length && t > evs[0].t && t < evs[evs.length - 1].t && !this.emNitro && !voa && !this.invisivel)
      this.#perto(-this.D.dreno * PRESSAO[this.cerco] * (this.alivio ? 0.35 : 1) * dt);
    if (this.emNitro) this.#perto(1.2 * dt);
    if (this.derrapando) {
      this.#somar(90 * dt);
      if (t >= this.derrapando.t + this.derrapando.segura) {
        this.derrapando = null;
        this.#fecharDerrapagem(true);
      }
    }
    for (; this.iE < evs.length && t > evs[this.iE].t + this.D.bom; this.iE++) {
      if (this.juizos[this.iE]) continue;
      if (evs[this.iE].t < this.pouso && evs[this.iE].t > this.tVoo - this.D.bom) {
        this.juizos[this.iE] = 'bom';
        continue;
      } // sobrevoada: some da pista, sem contar na precisão
      const e = evs[this.iE],
        ok = e.acao === 'pulo' ? this.noAr : e.acao === 'baixo' ? this.abaixado : this.faixa === e.para;
      this.#julgar(this.iE, ok ? 'cedo' : 'erro', 0);
      if (!ok && e.para !== e.de && !e.bloco) this.#mudar(e.para, t); // sem obstáculo à frente: volta à linha sozinho
    }
    for (; this.iM < P.moedas.length && P.moedas[this.iM].t <= t; this.iM++) {
      const ima = t < this.ate.ima;
      if (voa && !ima) {
        this.semVer++;
        continue;
      }
      if (!ima && Math.abs(P.moedas[this.iM].x - xFaixa(this.faixa)) >= 1.9) continue;
      if (ima) this.extras++;
      this.pegas.add(this.iM);
      this.#somar(10);
      this.#carregar(0.45);
      this.avisar({ tipo: 'moeda', i: this.iM });
    }
    for (; this.iF < P.fitas.length && P.fitas[this.iF].t <= t; this.iF++)
      if (voa || P.fitas[this.iF].faixa === this.faixa) {
        this.fitas.add(this.iF);
        this.#somar(500);
        this.#carregar(12);
        this.avisar({ tipo: 'fita', n: this.fitas.size });
      }
    for (; this.iT < P.turbos.length && P.turbos[this.iT].t <= t; this.iT++)
      if (P.turbos[this.iT].faixa === this.faixa && !this.noAr && !voa) {
        this.tTurbo = t;
        this.#somar(120);
        this.#perto(4);
        this.#carregar(10);
        this.avisar({ tipo: 'turbo' });
      }
    for (; this.iI < P.itens.length && P.itens[this.iI].t <= t; this.iI++)
      if (!voa && P.itens[this.iI].faixa === this.faixa) {
        this.itens.add(this.iI);
        this.#ganhar(P.itens[this.iI].tipo);
      }
    for (; this.iR < P.radares.length && P.radares[this.iR] <= t; this.iR++) {
      const b = this.multiplicador >= 4 ? 100 * this.multiplicador : 0;
      this.pontos += b;
      this.avisar({ tipo: 'radar', bonus: b });
    }
    for (; this.iO < P.obstaculos.length && P.obstaculos[this.iO].t <= t; this.iO++) this.#encontrar(P.obstaculos[this.iO], this.iO, t);
    for (; this.iIn < P.investidas.length && P.investidas[this.iIn].t <= t; this.iIn++) this.#fechada(P.investidas[this.iIn], t);
    if (this.distancia <= 0) this.#terminar(false);
    else if (t >= this.musica.duracao - 0.05) this.#terminar(true);
  }
  /** A viatura emparelha: quem segue as setas nunca está na faixa dela. @param {Investida} v @param {number} t */
  #fechada(v, t) {
    if (this.emVoo || this.invisivel || t - this.tBatida < 0.6) return;
    if (v.faixa !== this.faixa || this.emNitro) {
      this.escapadas++;
      this.#somar(80);
      this.avisar({ tipo: 'escapou', investida: v });
      return;
    }
    this.tBatida = t;
    this.combo = Math.floor(this.combo / 2);
    this.#perder(6);
    this.#falhar();
    this.avisar({ tipo: 'fechou', investida: v });
  }
  #encontrar(o, i, t) {
    if (this.emVoo) return;
    const chao = o.tipo === 'oleo' || o.tipo === 'espinhos',
      salvo = o.tipo === 'barreira' ? this.noAr : o.tipo === 'carreta' ? this.abaixado : o.faixa !== this.faixa || (chao && this.noAr);
    if (salvo) {
      // sair da frente em cima da hora vale bônus
      if (o.faixa >= 0 && !chao && o.faixa === this.faixaAntes && t - this.tTroca < 0.4) {
        this.raspoes++;
        this.#somar(40 * this.carro.raspao);
        this.#carregar(1.5 * this.carro.raspao);
        this.avisar({ tipo: 'raspao', obstaculo: o });
      }
      return;
    }
    if (this.invisivel) {
      this.#somar(60);
      this.avisar({ tipo: 'atravessou', obstaculo: o });
      return;
    }
    if (this.emNitro) {
      this.atropelados.add(i);
      this.#somar(150);
      this.avisar({ tipo: 'atropelo', obstaculo: o });
      return;
    }
    if (t - this.tBatida < 0.6) return;
    this.derrapando = null;
    this.#mudar(this.#faixaDaLinha(t), t); // a pancada joga o carro para a linha
    if (this.casca > 0) {
      this.casca--;
      this.tBatida = t;
      this.atropelados.add(i);
      this.avisar({ tipo: 'casca' });
      return;
    }
    this.batidas++;
    this.#falhar();
    this.#quebrar();
    this.tBatida = t;
    if (o.tipo === 'oleo') {
      this.tOleo = t;
      this.#perder(6);
      this.avisar({ tipo: 'oleo', obstaculo: o });
      return;
    }
    if (o.tipo === 'espinhos') {
      this.tFuro = t;
      this.nitro *= 0.4;
      this.#perder(8);
      this.avisar({ tipo: 'furo', obstaculo: o });
      return;
    }
    this.atropelados.add(i);
    this.#perder(o.tipo === 'contramao' ? 13 : 9);
    this.avisar({ tipo: 'batida', obstaculo: o });
  }
  #terminar(fugiu) {
    this.acabou = true;
    this.fugiu = fugiu;
    if (fugiu) this.pontos += Math.round(this.distancia * 50);
    this.avisar({ tipo: 'fim', fugiu });
  }
};
