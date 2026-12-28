/*
 * PISTA — define a campanha e transforma uma Musica em estrada: manobras, obstáculos, fichas, fitas, curvas e subidas.
 * Garante: existe sempre um caminho sem batida; todo "1" de compasso tem curva e as demais caem sobre ataques audíveis; todo repique que cabe na mão vira sequência, com cada curva em cima de um toque; o desenho se repete dentro da frase e fecha em sequência rápida; mesma entrada => mesma pista.
 * Nunca: lê teclado, pontua ou desenha.
 *
 * @typedef {'esq'|'dir'|'pulo'|'baixo'} Acao
 * @typedef {'obra'|'baixo'|'oleo'|'fechada'|'contramao'|'espinhos'} Perigo  liberados aos poucos na campanha.
 * @typedef {{tipo:'semBatida'|'combo'|'raspao'|'fichas'|'fitas'|'nitro', meta:number}} Missao
 * @typedef {{id:string, nome:string, regiao:string, nivel:number, receita:Receita, perigos:Perigo[], luz:[number,number,number?], clima:''|'neblina'|'poeira'|'chuva', falha:boolean, missao:Missao, precisao:number}} Fase
 *   luz: do começo ao fim, 0 = hora dourada, 1 = sol no horizonte, 2 = crepúsculo, 3 = noite; o terceiro número são os segundos em que o fim chega (sem ele, no fim da música). falha: a linha-guia pisca.
 * @typedef {{perfeito:number, bom:number, calmo:number, cheio:number, trafego:number, dreno:number, erro:number, minimo:number, rajada:number, curvas:number, folego:number, alivio:boolean}} Regua  janelas em segundos; vãos em pulsos da música; minimo = menor vão em segundos; rajada = menor vão dentro de uma sequência rápida; curvas = tamanho máximo dela; folego = descanso antes e depois; alivio = a polícia recua depois de uma série de falhas.
 * @typedef {{t:number, acao:Acao, de:number, para:number, segura:number, bloco:boolean, queda:boolean, forte:boolean, rajada:number, fim:boolean}} Evento  faixas 0..2; segura = segundos de derrapagem (0 = toque); queda = o grande salto no instante em que a música cai; forte = o "1" do compasso; rajada = número da sequência rápida a que pertence (0 = nenhuma); fim = última curva dela.
 * @typedef {'hatch'|'seda'|'van'|'caminhao'|'onibus'|'moto'|'obra'|'oleo'|'espinhos'|'contramao'|'barreira'|'carreta'} TipoObstaculo
 * @typedef {{t:number, faixa:number, tipo:TipoObstaculo, vem:number}} Obstaculo  faixa -1 ocupa a pista toda; vem = faixa de onde o carro fecha (igual a faixa se não muda).
 * @typedef {{t:number, x:number, y:number}} Moeda
 * @typedef {{t:number, faixa:number}} Fita
 * @typedef {{t:number, faixa:number}} Turbo
 * @typedef {{t:number, faixa:number, tipo:string}} Item  tipo = chave de RF.ITENS; sempre sobre a linha, longe de manobras.
 * @typedef {{t:number, ate:number, tipo:'gaviao'|'arraia', vida:number}} Chefe  aparece quando o refrão começa e foge em `ate`; vida = dano para cair (perfeito tira 2, bom tira 1).
 * @typedef {{t:number, aviso:number, faixa:number}} Investida  uma viatura avança por `faixa` e emparelha em `t`; é anunciada desde `aviso` e nunca vem pela faixa da linha.
 * @typedef {{semente?:number, arco?:number[][]}} Opcoes  semente muda o desenho sem mudar a música; arco = [fração, aperto 0..1], que segura trânsito, perigos e sequências no começo.
 * @typedef {{versao:number, intensidade:Intensidade, investidas:Investida[], eventos:Evento[], itens:Item[], chefes:Chefe[], turbos:Turbo[], radares:number[], quedas:number[], tunel:[number,number]|null, obstaculos:Obstaculo[], moedas:Moeda[], fitas:Fita[], tabela:Float32Array, curva:Float32Array, relevo:Float32Array, amostras:number}} Pista
 * tunel: intervalo em segundos, sempre num trecho calmo da música; radares: instantes em que a foto dispara.
 * tabela: RGBA por amostra = [x da linha, número da batida, derrapagem 0|1, energia].
 */
import { regua } from './fases.js';
import { sorteio } from '../nucleo/sorteio.js';
import { curvaDeIntensidade, intensidadeEm, noArco } from './intensidade.js';
import { semBecos } from './validador.js';

/** Versão da geração: muda sempre que a mesma entrada passa a dar outra pista, para um desafio antigo não se dizer igual. */
export const VERSAO = 13;

export const LARGURA = 3.4; // metros por faixa
export const V = 46; // metros por segundo de música na velocidade base
export const PASSO = 0.05;
export const T0 = -8; // amostragem da tabela
export const ATRASO_BLOCO = 0.3;
export const ATRASO_BARREIRA = 0.22;
/** @param {number} f faixa 0..2 @returns {number} x em metros */
export const xFaixa = f => (f - 1) * LARGURA;
/** @param {Musica} musica @param {Fase} fase @param {string} modo @param {Opcoes} [opcoes] @returns {Pista} */
export const gerarPista = (musica, fase, modo, { semente = 0, arco } = {}) => {
  const D = regua(fase.nivel, modo),
    bt = musica.batidas,
    tem = p => fase.perigos.includes(p),
    /** quanto da dificuldade vale neste instante */ aperto = t => (arco ? noArco(arco, t / musica.duracao) : 1),
    temEm = (p, t) => tem(p) && aperto(t) > 0.45;
  const r = sorteio(
    [...(musica.id + fase.id + modo + (musica.densidade === 1 ? '' : musica.densidade) + (semente ? '#' + semente : ''))].reduce(
      (a, c) => (a * 31 + c.charCodeAt(0)) | 0,
      7
    )
  );
  const energia = t => {
    let e = musica.secoes[0].energia;
    for (const s of musica.secoes) if (s.t <= t + 0.01) e = s.energia;
    return e;
  };
  const seg = musica.pulso,
    inicio = Math.max(bt[Math.min(8, bt.length - 1)], 3) - 0.01,
    ultimaQueda = musica.quedas[musica.quedas.length - 1] || 0,
    /** com arco, a corrida se resolve no salto final: depois dele a estrada fica livre */ termina =
      !!arco && ultimaQueda > musica.duracao - 9,
    fim = termina ? Math.min(musica.duracao - 2.6, ultimaQueda + 0.01) : musica.duracao - 3,
    C = musica.compassos;

  // 1. curvas por compasso. O "1" sempre tem curva; o resto repete o desenho da frase; o fim da frase vira sequência rápida
  /** @typedef {{t:number, passo:number, comp:number, altura:number, dur:number, rajada:number, fim:boolean, salto:boolean}} Marco */
  /** "Mais setas" também encurta o menor vão. */ const minimo = musica.densidade > 1 ? Math.max(0.2, D.minimo / 1.6) : D.minimo;
  /** @type {Marco[]} */ let marcos = [];
  /** Peso métrico: desempata a favor dos tempos que o corpo espera. */ const METRICA = Array.from({ length: 16 }, (_, s) =>
    s % 8 === 0 ? 0.17 : s % 4 === 0 ? 0.15 : s % 2 === 0 ? 0.05 : -0.04 - 0.08 * Math.max(0, 1 - fase.nivel / 6)
  );
  const saltos = musica.quedas.filter(t => t >= inicio && t <= fim),
    perto = (t, a, b) => saltos.some(q => t > q - a && t < q + b && Math.abs(t - q) > 0.06),
    soa = (c, s) => c.golpes.find(g => g.passo === s);
  const marco = (k, s, rajada = 0) => {
    const c = C[k],
      g = soa(c, s);
    return {
      t: g ? g.t : c.t + (c.dur * s) / 16,
      passo: s,
      comp: k,
      altura: g ? g.altura : 60,
      dur: g ? g.dur : 0,
      rajada,
      fim: false,
      salto: false
    };
  };
  /** Desenho de uma frase: passos (0..15) que os compassos dela repetem. @param {number[]} grupo índices em C */
  const desenho = grupo => {
    const c0 = C[grupo[0]],
      en = energia(c0.t + 0.02),
      vao = Math.max(
        minimo,
        0.17,
        ((D.calmo + (D.cheio - D.calmo) * Math.min(1, en * 1.05)) * seg) / musica.densidade / (0.55 + 0.45 * aperto(c0.t))
      ),
      quantos = Math.max(1, Math.min(10, Math.round(c0.dur / vao))),
      menor = Math.max(minimo * 0.97, vao * 0.52);
    const nota = METRICA.map((m, s) => {
        const v = grupo.map(k => soa(C[k], s)?.forca || 0),
          med = v.reduce((x, y) => x + y, 0) / v.length;
        return med < 0.12 ? -1 : med + m;
      }),
      sel = [0];
    for (const s of [...nota.keys()].slice(1).sort((x, y) => nota[y] - nota[x])) {
      if (sel.length >= quantos || nota[s] < 0) break;
      if (
        sel.every(q => {
          const d = Math.abs(q - s);
          return (Math.min(d, 16 - d) * c0.dur) / 16 >= menor;
        })
      )
        sel.push(s);
    }
    return sel.sort((x, y) => x - y);
  };
  /** Sequência rápida que termina no "1" do compasso k+1: passos do compasso k, ou null. */
  const sequencia = k => {
    const c = C[k],
      u = [1, 2].find(u => (c.dur / 16) * u >= D.rajada);
    if (!u || aperto(c.t) < 0.3 || !C[k + 1] || C[k + 1].t > fim) return null;
    const en = energia(c.t + 0.02),
      virada = c.virada < 16,
      cabe = Math.min(D.curvas, virada ? 9 : en > 0.8 ? 5 : 4) - 1; // o "1" fecha a conta
    const s0 = Math.max(virada ? c.virada : 8, 16 - (musica.densidade < 1 ? Math.min(3, cabe) : cabe) * u),
      ps = [];
    for (let s = s0; s < 16; s += u) ps.push(s);
    const som = ps.filter(s => (soa(c, s)?.forca || 0) > (virada ? 0.1 : 0.2)).length;
    return ps.length > 1 && som >= ps.length * (virada ? 0.7 : 0.8) ? ps : null;
  };
  let grupo = [],
    nRaj = 0,
    ultimaRaj = -9;
  /** Repiques emendados contam como um só. @type {Repique[]} */ const rolos = [];
  for (const q of musica.repiques) {
    const u = rolos[rolos.length - 1];
    if (u && Math.abs(q.toques[0] - u.fim) < 0.02) rolos[rolos.length - 1] = { toques: [...u.toques, ...q.toques], fim: q.fim };
    else rolos.push(q);
  }
  /** Curvas de um repique: passo constante de 1, 2, 3 ou 4 toques, contado de trás para frente a partir do acento, para a mão chegar junto. @param {Repique} q @returns {number[]|null} */
  const curvasDoRepique = q => {
    const tq = q.toques,
      n = tq.length,
      dt = q.fim - tq[n - 1],
      salta = [1, 2, 3, 4].find(k => dt * k >= D.rajada * 0.8 && (k !== 3 || Math.abs(dt * 3 - C[0].dur / 8) < 0.02));
    if (!salta || q.fim > fim || aperto(q.fim) < 0.3) return null;
    const v = [];
    for (let t = q.fim - dt * salta; t >= inicio && v.length < D.curvas; t -= dt * salta) {
      const x = tq.find(y => Math.abs(y - t) < 0.03);
      if (!x) break;
      v.unshift(x);
    }
    return v.length > 1 ? v : null;
  };
  const repiques = rolos.map(q => ({ q, v: curvasDoRepique(q) })).filter(x => x.v && !perto(x.q.fim, 0, 0.5)),
    noRepique = c => repiques.some(x => x.q.fim > c.t + 0.05 && x.q.fim <= c.t + c.dur + 0.05);
  const fechar = () => {
    if (!grupo.length) return;
    const base = desenho(grupo);
    for (const k of grupo) {
      const c = C[k],
        ultimo = k === grupo[grupo.length - 1],
        fechaFrase = c.frase === 3 || c.virada < 16,
        en = energia(c.t + 0.02);
      let seq = null;
      if (
        !noRepique(c) &&
        (fechaFrase ||
          (en > 0.8 &&
            c.frase === 1 &&
            musica.densidade >= 1 &&
            ((fase.nivel > 3 && modo !== 'passeio') || musica.densidade > 1) &&
            k - ultimaRaj > 1))
      )
        seq = sequencia(k);
      if (seq && !fechaFrase && seq.some(s => (soa(c, s)?.forca || 0) < 0.3)) seq = null;
      const corta = seq ? seq[0] - Math.max(2, Math.ceil(D.folego / (c.dur / 16))) : 16;
      for (const s of base) if (s === 0 || (s <= corta && soa(c, s))) marcos.push(marco(k, s));
      if (seq) {
        nRaj++;
        ultimaRaj = k;
        for (const s of seq) marcos.push(marco(k, s, nRaj));
      } else if (
        ultimo &&
        fechaFrase &&
        !noRepique(c) &&
        !base.includes(12) &&
        soa(c, 12) &&
        c.dur / 4 >= minimo &&
        base.every(s => (Math.abs(s - 12) * c.dur) / 16 >= minimo)
      )
        marcos.push(marco(k, 12)); // sem sequência, ao menos um impulso no 4
    }
    grupo = [];
  };
  C.forEach((c, k) => {
    if (grupo.length && (c.frase === 0 || Math.abs(energia(c.t + 0.02) - energia(C[grupo[0]].t + 0.02)) > 0.12)) fechar();
    grupo.push(k);
  });
  fechar();
  for (const { q, v } of repiques) {
    // a sequência toma o lugar das curvas soltas do trecho e termina no acento
    const tq = /** @type {number[]} */ (v),
      onde = t => {
        const k = Math.max(
          0,
          C.findIndex((c, i) => t < (C[i + 1]?.t ?? 1e9) - 0.02)
        );
        return { k, s: Math.min(15, Math.round(((t - C[k].t) / C[k].dur) * 16)) };
      };
    nRaj++;
    marcos = marcos.filter(m => m.t < tq[0] - D.folego * 0.8 || m.t > q.fim + 0.02 || Math.abs(m.t - q.fim) <= 0.02);
    let u = marcos.find(m => Math.abs(m.t - q.fim) <= 0.02);
    if (!u) {
      const { k, s } = onde(q.fim);
      marcos.push((u = { ...marco(k, s), t: q.fim }));
    }
    if (u.rajada) continue;
    u.rajada = nRaj;
    u.fim = true;
    for (const t of tq) {
      const { k, s } = onde(t);
      marcos.push({ ...marco(k, s, nRaj), t });
    }
  }
  marcos = marcos.filter(m => m.t >= inicio && m.t <= fim && !perto(m.t, 0.46, 0.5)).sort((x, y) => x.t - y.t);
  {
    const vale = m => (m.passo === 0 ? 4 : 0) + (m.fim ? 3 : 0) + (m.rajada ? 2 : 0) + (soa(C[m.comp], m.passo)?.forca || 0),
      aperta = Math.max(0.15, D.rajada * 0.79); // nenhuma curva colada na outra: fica a mais importante
    for (let i = 1; i < marcos.length;)
      if (marcos[i].t - marcos[i - 1].t < aperta)
        (marcos.splice(vale(marcos[i]) > vale(marcos[i - 1]) ? i - 1 : i, 1), (i = Math.max(1, i - 1)));
      else i++;
  }
  marcos.forEach((m, i) => {
    const a = marcos[i - 1];
    if (a && a.rajada && m.rajada !== a.rajada) {
      if (a.fim) return;
      if (m.passo === 0) {
        m.rajada = a.rajada;
        m.fim = true;
      } else a.fim = true;
    }
  }); // o "1" encerra a sequência
  marcos = marcos.filter((m, i) => !(i && marcos[i - 1].fim && !m.rajada && m.passo !== 0 && m.t - marcos[i - 1].t < D.folego));
  for (const q of saltos) {
    let m = marcos.find(x => Math.abs(x.t - q) <= 0.06);
    if (!m) {
      m = { t: q, passo: 0, comp: -1, altura: 64, dur: seg, rajada: 0, fim: false, salto: false };
      marcos.push(m);
    }
    m.t = q;
    m.salto = true;
  }
  marcos.sort((x, y) => x.t - y.t); // na queda da música há sempre um salto
  {
    const n = {};
    for (const m of marcos) if (m.rajada) n[m.rajada] = (n[m.rajada] || 0) + 1;
    for (const m of marcos)
      if (m.rajada && n[m.rajada] < 3) {
        m.rajada = 0;
        m.fim = false;
      }
  }

  // 2. três respiros garantidos, um por terço da música, onde caberão as fitas: sobra só o "1" de um compasso sem sequência
  for (let k = 0; k < 3; k++) {
    const a = Math.max(7, (musica.duracao * k) / 3),
      b = (musica.duracao * (k + 1)) / 3 - 2;
    let m = -1,
      mv = -9;
    for (let i = 0; i + 1 < marcos.length; i++) {
      const x = marcos[i];
      if (x.t < a || x.t > b || x.passo || x.salto || (marcos[i + 1].rajada && marcos[i + 1].t < x.t + 1.55)) continue;
      let n = 0,
        mal = perto(x.t, 2.4, 0) ? 9 : 0;
      for (let j = i + 1; marcos[j] && marcos[j].t < x.t + 1.55; j++) {
        n++;
        if (marcos[j].rajada || !marcos[j].passo) mal += 3;
      }
      const v = -n * 0.3 - mal - energia(x.t);
      if (v > mv) {
        mv = v;
        m = i;
      }
    }
    if (m >= 0) {
      const x = marcos[m];
      marcos = marcos.filter(y => y.t <= x.t || y.t >= x.t + 1.55 || y.salto);
      x.calmo = true;
    }
  }

  // 3. derrapagens nas notas longas: só engolem curvas secundárias, nunca um "1", uma sequência ou um respiro
  const longas = new Map();
  for (let i = 0; i < marcos.length; i++) {
    const a = marcos[i];
    if (
      a.salto ||
      a.calmo ||
      (a.rajada && !a.fim) ||
      (i && longas.has(marcos[i - 1])) ||
      r() > (a.dur >= seg * 0.9 ? 0.34 : a.fim ? 0.3 : 0.09) ||
      perto(a.t, seg * 2.6, 0)
    )
      continue;
    let j = i + 1;
    while (marcos[j] && marcos[j].t < a.t + seg * 2.3 && marcos[j].passo && !marcos[j].rajada && !marcos[j].salto) j++;
    const livre = (marcos[j]?.t ?? 1e9) - a.t;
    if (livre < seg * 1.9 || livre < 0.75) continue;
    marcos.splice(i + 1, j - i - 1);
    longas.set(a, Math.min(seg * 1.5, livre - 0.3));
  }

  // 4. ação de cada curva: melodia subindo puxa para a direita, descendo para a esquerda; pulos e abaixadas ficam fora do "1"
  /** @type {Evento[]} */ const eventos = [];
  let faixa = 1,
    tEspecial = 0,
    alt = 64,
    salto = true,
    sentido = 1,
    degraus = 0;
  marcos.forEach((a, i) => {
    const antes = i ? a.t - marcos[i - 1].t : 9,
      depois = marcos[i + 1] ? marcos[i + 1].t - a.t : 9,
      folga = 0.43,
      forte = a.passo === 0 || a.fim;
    if (a.salto) {
      tEspecial = a.t;
      eventos.push({
        t: a.t,
        acao: 'pulo',
        de: faixa,
        para: faixa,
        segura: 0,
        bloco: true,
        queda: true,
        forte: true,
        rajada: a.rajada,
        fim: a.fim
      });
      return;
    }
    if (
      !longas.has(a) &&
      !a.rajada &&
      a.passo &&
      r() < (a.passo % 4 === 0 ? 0.6 : 0.2) &&
      antes >= folga &&
      depois >= folga &&
      a.t - tEspecial > seg * 5
    ) {
      const acao = temEm('baixo', a.t) && !salto ? 'baixo' : 'pulo';
      salto = !salto || r() < 0.3;
      tEspecial = a.t;
      eventos.push({ t: a.t, acao, de: faixa, para: faixa, segura: 0, bloco: true, queda: false, forte: false, rajada: 0, fim: false });
      return;
    }
    let dir = a.altura > alt + 0.5 ? 1 : a.altura < alt - 0.5 ? -1 : -sentido;
    alt = a.altura;
    if (a.rajada) {
      // zigue-zague; nas fases avançadas, uma em cada duas atravessa a pista em degraus
      const nova = !i || marcos[i - 1].rajada !== a.rajada;
      if (nova) degraus = 0;
      if (!nova) dir = a.rajada % 2 === 0 && fase.nivel > 2 && degraus === 1 ? sentido : -sentido;
      degraus = dir === sentido && !nova ? 0 : 1;
    }
    if (faixa === 0) dir = 1;
    if (faixa === 2) dir = -1;
    sentido = dir;
    eventos.push({
      t: a.t,
      acao: dir > 0 ? 'dir' : 'esq',
      de: faixa,
      para: faixa + dir,
      segura: longas.get(a) || 0,
      bloco: false,
      queda: false,
      forte,
      rajada: a.rajada,
      fim: a.fim
    });
    faixa += dir;
  });
  const faixaEm = t => {
    let f = 1;
    for (const e of eventos) {
      if (e.t > t) break;
      f = e.para;
    }
    return f;
  };
  const livre = (f, a, b) => faixaEm(a) !== f && eventos.every(e => e.t < a || e.t > b || e.para !== f);

  // 5. obstáculos: fecham a faixa que a manobra abandona e povoam as que a linha não usa
  /** @type {Obstaculo[]} */ let obstaculos = [];
  const CARROS = {
    litoral: ['hatch', 'seda', 'van', 'moto', 'hatch', 'onibus'],
    serra: ['hatch', 'seda', 'caminhao', 'van', 'moto', 'caminhao'],
    deserto: ['caminhao', 'seda', 'van', 'moto', 'caminhao'],
    centro: ['onibus', 'seda', 'hatch', 'moto', 'seda', 'van']
  }[fase.regiao];
  const sorteia = v => v[(r() * v.length) | 0],
    por = (t, f, tipo, vem = f) => obstaculos.push({ t, faixa: f, tipo, vem });
  const vago = (f, t, folga = 0.7) => obstaculos.every(o => Math.abs(o.t - t) > (o.faixa === f ? folga : o.faixa < 0 ? 0.5 : 0.12));
  for (const e of eventos) {
    if (e.acao === 'pulo' || e.acao === 'baixo') {
      por(e.t + ATRASO_BARREIRA, -1, e.acao === 'pulo' ? 'barreira' : 'carreta');
      continue;
    }
    const t = e.t + ATRASO_BLOCO;
    if (!livre(e.de, t - 0.05, t + 0.5)) continue;
    e.bloco = true;
    const x = r();
    if (temEm('contramao', t) && x < 0.16) por(t, e.de, 'contramao');
    else if (temEm('obra', t) && x < 0.34) por(t, e.de, 'obra');
    else if (temEm('espinhos', t) && x < 0.5) por(t, e.de, 'espinhos');
    else if (temEm('fechada', t) && x < 0.75) por(t, e.de, sorteia(['hatch', 'seda']), e.para);
    else por(t, e.de, sorteia(CARROS));
  }
  for (let i = 8; i < bt.length - 4; i++)
    for (let s = 0; s < 2; s++) {
      if (r() > D.trafego * (0.45 + energia(bt[i]) * 0.7) * aperto(bt[i])) continue;
      const t = bt[i] + seg * (0.25 + s * 0.5),
        f = (r() * 3) | 0;
      if (termina && t > fim - 0.3) continue;
      if (!livre(f, t - 0.45, t + 0.6) || !vago(f, t)) continue;
      const x = r();
      por(
        t,
        f,
        temEm('oleo', t) && x < 0.2
          ? 'oleo'
          : temEm('espinhos', t) && x < 0.32
            ? 'espinhos'
            : temEm('contramao', t) && x < 0.46
              ? 'contramao'
              : temEm('obra', t) && x < 0.56
                ? 'obra'
                : sorteia(CARROS)
      );
    }

  // 6. três fitas fora da linha, em respiros longos: ida e volta sempre possíveis
  /** @type {Fita[]} */ const fitas = [];
  const respiros = [];
  for (let i = 0; i + 1 < eventos.length; i++) {
    const v = eventos[i + 1].t - eventos[i].t - eventos[i].segura;
    if (v > 1.2 && eventos[i].t > 6) respiros.push({ t: eventos[i + 1].t - Math.min(v / 2, 0.75), v });
  }
  const daManobra = o => eventos.some(e => Math.abs(e.t + ATRASO_BLOCO - o.t) < 0.01);
  const tentar = p => {
    const c = faixaEm(p.t);
    for (const d of [0, 0.15, -0.15])
      for (const f of c === 1 ? [0, 2] : [1]) {
        const t = p.t + d,
          conflito = o => (o.faixa === f || o.vem === f) && Math.abs(o.t - t) < 0.8;
        if (obstaculos.some(o => conflito(o) && daManobra(o) && o.t > t - 0.5)) continue;
        for (let j = obstaculos.length - 1; j >= 0; j--) if (conflito(obstaculos[j]) && !daManobra(obstaculos[j])) obstaculos.splice(j, 1);
        fitas.push({ t, faixa: f });
        return true;
      }
    return false;
  };
  for (let k = 0; k < 3; k++)
    respiros
      .filter(p => p.t >= (musica.duracao * k) / 3 && p.t < (musica.duracao * (k + 1)) / 3)
      .sort((a, b) => b.v - a.v)
      .some(tentar);
  for (const p of respiros.sort((a, b) => b.v - a.v)) if (fitas.length < 3 && fitas.every(f => Math.abs(f.t - p.t) > 4)) tentar(p);
  fitas.sort((a, b) => a.t - b.t);
  obstaculos.sort((a, b) => a.t - b.t);
  obstaculos = semBecos(obstaculos, o => o.faixa < 0 || daManobra(o)); // quem errou uma seta também precisa ter saída

  // 7. tabela contínua para a estrada
  const amostras = Math.ceil((musica.duracao + 14 - T0) / PASSO);
  const tabela = new Float32Array(amostras * 4),
    curva = new Float32Array(amostras),
    relevo = new Float32Array(amostras);
  const iDe = t => Math.max(0, Math.min(amostras - 1, Math.round((t - T0) / PASSO)));
  let ie = 0,
    ib = 0,
    x = 0,
    alvo = 0;
  for (let i = 0; i < amostras; i++) {
    const t = T0 + i * PASSO;
    while (ie < eventos.length && eventos[ie].t <= t) alvo = xFaixa(eventos[ie++].para);
    x += Math.max(-1.5, Math.min(1.5, alvo - x));
    while (ib < bt.length - 2 && bt[ib + 1] <= t) ib++;
    tabela[i * 4] = x;
    tabela[i * 4 + 1] = ib + (t - bt[ib]) / (bt[ib + 1] - bt[ib]);
    tabela[i * 4 + 3] = energia(t);
  }
  for (const e of eventos) if (e.segura) for (let i = iDe(e.t + 0.08); i <= iDe(e.t + e.segura); i++) tabela[i * 4 + 2] = 1;
  const torto = { litoral: 0.8, serra: 1.35, deserto: 0.55, centro: 0.5 }[fase.regiao],
    ladeira = { litoral: 0.5, serra: 1.3, deserto: 0.9, centro: 0.35 }[fase.regiao];
  let c = 0,
    h = 0,
    cAlvo = 0,
    hAlvo = 0,
    bloco = -1;
  for (let i = 0; i < amostras; i++) {
    const b = Math.floor(tabela[i * 4 + 1] / 8),
      en = tabela[i * 4 + 3];
    if (b !== bloco) {
      bloco = b;
      cAlvo = (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.75) * (0.4 + en * 0.6) * 0.0014 * torto;
      hAlvo = (r() * 1.1 - 0.42) * 0.0006 * ladeira;
    }
    c += (cAlvo - c) * 0.03;
    h += (hAlvo - h) * 0.025;
    curva[i] = c;
    relevo[i] = h;
  }

  // 8. fichas sobre a linha, em colcheias
  /** @type {Moeda[]} */ const moedas = [];
  for (let i = 4; i < bt.length - 2; i++)
    for (let s = 0; s < 2; s++) {
      const t = bt[i] + ((bt[i + 1] - bt[i]) * s) / 2;
      if ((energia(t) < 0.45 && s) || eventos.some(e => Math.abs(e.t - t) < 0.13 || (e.acao === 'baixo' && t > e.t && t < e.t + 0.45)))
        continue;
      const p = eventos.find(e => e.acao === 'pulo' && t > e.t && t < e.t + 0.5);
      moedas.push({ t, x: tabela[iDe(t) * 4], y: p ? 1.9 : 0.7 });
    }
  // 9. túnel no primeiro respiro da música, turbos na entrada dos trechos fortes e radares espalhados
  const calmo = musica.secoes.findIndex(
    (s, i) => i && s.energia < 0.5 && (musica.secoes[i + 1]?.t ?? 0) - s.t > 4.5 && s.t < musica.duracao - 16
  );
  /** @type {[number,number]|null} */ const tunel =
    calmo > 0 ? [musica.secoes[calmo].t, Math.min(musica.secoes[calmo + 1].t, musica.secoes[calmo].t + 11)] : null;
  /** @type {Turbo[]} */ const turbos = [];
  const quieto = t => eventos.every(e => t < e.t - 0.24 || t > e.t + e.segura + 0.24);
  musica.secoes.forEach((s, i) => {
    if (!i || s.energia < 0.65) return;
    for (let t = s.t + 0.1; t < s.t + 5; t += 0.05)
      if (t > inicio && t < fim && quieto(t)) {
        turbos.push({ t, faixa: faixaEm(t) });
        break;
      }
  });
  const radares = [];
  for (let t = 17; t < musica.duracao - 6; t += 23) if (!tunel || t < tunel[0] - 3 || t > tunel[1] + 3) radares.push(t);
  // 10. itens a cada dez segundos, mais ou menos: sorteio próprio, para não mexer no resto da pista
  /** @type {Item[]} */ const itens = [];
  {
    const s = sorteio(eventos.length * 131 + Math.round(musica.duracao * 7) + fase.nivel);
    let saco = ['voo'];
    for (let alvoI = inicio + 5; alvoI < fim - 4; alvoI += 9 + s() * 2.5) {
      let bom = -1,
        folga = 0.26;
      for (let t = alvoI - 2; t < alvoI + 3; t += 0.05) {
        const f = Math.min(...eventos.map(e => (t < e.t ? e.t - t : t > e.t + e.segura ? t - e.t - e.segura : 0)), 0.8);
        if (
          f > folga + 0.02 &&
          t > inicio &&
          !fitas.some(x => Math.abs(x.t - t) < 0.7) &&
          !turbos.some(x => Math.abs(x.t - t) < 0.6) &&
          (!itens.length || t - itens[itens.length - 1].t > 5)
        ) {
          folga = f;
          bom = t;
        }
      }
      if (bom < 0) continue;
      if (!saco.length) {
        saco = ['voo', 'voo', 'fantasma', 'ima', 'escudo', 'dobro'];
        for (let i = 5; i > 0; i--) {
          const j = Math.floor(s() * (i + 1));
          [saco[i], saco[j]] = [saco[j], saco[i]];
        }
      }
      itens.push({ t: bom, faixa: faixaEm(bom), tipo: /** @type {string} */ (saco.pop()) });
    }
  }
  // 11. chefes: um por refrão, enquanto a música está no alto; a vida acompanha quantas curvas há para acertar
  /** @type {Chefe[]} */ const chefes = [];
  {
    const comeca = musica.quedas.length
      ? musica.quedas
      : musica.secoes.filter((s, i) => i && s.energia >= 0.85 && musica.secoes[i - 1].energia < s.energia).map(s => s.t);
    for (const q of comeca) {
      if (q < 12 || aperto(q) < 0.6 || chefes.length > 2 || (chefes.length && q < chefes[chefes.length - 1].ate + 8)) continue;
      const t = q + 0.35,
        alto = energia(q + 0.1);
      let ate = q;
      for (const c of C)
        if (c.t >= q - 0.1 && c.t < q + 17 && energia(c.t + 0.02) >= alto - 0.2) ate = c.t + c.dur;
        else if (c.t > q) break;
      ate = Math.min(ate, fim - 1) - 0.1;
      const n = eventos.filter(e => e.t > t && e.t < ate).length;
      if (n < 8 || ate - t < 7 || (tunel && t < tunel[1] && ate > tunel[0])) continue;
      chefes.push({
        t,
        ate,
        tipo: chefes.length % 2 ? 'arraia' : 'gaviao',
        vida: Math.round(n * 2 * { passeio: 0.5, fuga: 0.6, implacavel: 0.75 }[modo])
      });
    }
  }
  // 12. investidas da polícia: no "1" de um compasso, por uma faixa que a linha não usa e onde não há nada
  /** @type {Investida[]} */ const investidas = [];
  const intensidade = curvaDeIntensidade(musica);
  if (arco || (fase.nivel > 2 && modo !== 'passeio')) {
    const s = sorteio(eventos.length * 17 + fase.nivel * 5 + semente);
    let ultima = 0;
    for (const c of C) {
      const n = intensidadeEm(intensidade, c.t),
        t = c.t;
      if (t < 16 || t > fim - 2 || t - ultima < 15 - 8 * n || (tunel && t > tunel[0] - 1 && t < tunel[1] + 1)) continue;
      const serve = [0, 1, 2].filter(
        f => livre(f, t - 0.6, t + 0.5) && !obstaculos.some(o => (o.faixa === f || o.vem === f || o.faixa < 0) && Math.abs(o.t - t) < 0.75)
      );
      if (!serve.length) continue;
      investidas.push({ t, aviso: t - Math.max(1.1, (bt[1] - bt[0]) * 3), faixa: serve[Math.floor(s() * serve.length)] });
      ultima = t;
    }
  }
  return {
    versao: VERSAO,
    intensidade,
    investidas,
    eventos,
    itens,
    chefes,
    turbos,
    radares,
    quedas: eventos.filter(e => e.queda).map(e => e.t),
    tunel,
    obstaculos,
    moedas,
    fitas,
    tabela,
    curva,
    relevo,
    amostras
  };
};
/** Impressão digital da pista: dois aparelhos com o mesmo número têm exatamente as mesmas setas, obstáculos e itens. @param {Pista} p @returns {number} */
export const impressao = p => {
  let h = p.versao;
  const por = (...v) => {
    for (const x of v) h = (Math.imul(h, 31) + Math.round(x * 1000)) | 0;
  };
  for (const e of p.eventos) por(e.t, e.para, ['esq', 'dir', 'pulo', 'baixo'].indexOf(e.acao), e.segura);
  for (const o of p.obstaculos) por(o.t, o.faixa, o.tipo.length);
  for (const i of [...p.itens, ...p.investidas, ...p.turbos]) por(i.t, i.faixa);
  return h >>> 0;
};
