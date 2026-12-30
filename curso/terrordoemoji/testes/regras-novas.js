/*
 * REGRAS NOVAS (teste) — polícia, alívio, marcos, metas, níveis, caixa, câmera, clarões, recordes, métricas, desafio e fita.
 */
import { RF } from './rf.js';
import { Limite } from '../src/nucleo/limite.js';
import { LEITURA, pesoDoCinema } from '../src/cena/camera.js';
let ruins = 0,
  feitos = 0;
const certo = (nome, ok, extra = '') => {
  feitos++;
  if (!ok) ruins++;
  if (!ok) console.log('ERRO', nome, extra);
};
const cfg = RF.configDe({ musica: 'tema', modo: 'fuga' }),
  c = RF.montarFuga(cfg, RF.temaDaFuga()),
  neutro = RF.carroNeutro(RF.CARROS[2]);
/** Corre com gravação de gestos, como o app. @returns {{P:any, fita:any[], avisos:any[]}} */
const correr = (corrida, desvio, falha, cada, voa = true) => {
  const avisos = [],
    fita = [],
    P = new RF.Partida(corrida.musica, corrida.pista, corrida.regua, corrida.fase, neutro, a => avisos.push({ ...a, em: P.t })),
    proxy = {
      get pista() {
        return P.pista;
      },
      get nitro() {
        return P.nitro;
      },
      get voos() {
        return P.voos;
      },
      apertar: (a, t) => (fita.push(['apertar', t, a]), P.apertar(a, t)),
      soltar: (a, t) => (fita.push(['soltar', t, a]), P.soltar(a, t))
    },
    b = RF.piloto(proxy, desvio, falha, voa);
  for (let t = -2; !P.acabou; t += 1 / 61) {
    const e = RF.exato(t);
    b(e);
    cada?.(P, e);
    fita.push(['atualizar', e]);
    P.atualizar(e);
  }
  return { P, fita, avisos };
};
// fita e conferência
for (const [d, f] of [
  [0, 0],
  [0.05, 0.05],
  [0.1, 0.25]
]) {
  const r = correr(c, d, f),
    ida = JSON.parse(JSON.stringify(r.fita)),
    dito = { pontos: r.P.pontos, fugiu: r.P.fugiu };
  certo('fita refeita dá os mesmos pontos', RF.conferir(c, neutro, ida, dito).ok);
  certo('pontos inventados são recusados', !RF.conferir(c, neutro, ida, { ...dito, pontos: dito.pontos + 1 }).ok);
  certo('fita de outra pista é recusada', !RF.conferir(RF.montarFuga({ ...cfg, semente: 7 }, RF.temaDaFuga()), neutro, ida, dito).ok);
  certo('fita cortada é recusada', !RF.conferir(c, neutro, ida.slice(0, ida.length >> 1), dito).ok);
  const torta = ida.map(g => [...g]);
  torta[90][1] = NaN;
  certo('instante inválido é recusado', !RF.conferir(c, neutro, torta, dito).ok);
}
// polícia: quem fica parado numa faixa pode ser fechado; quem segue as setas nunca é
{
  let anunciadas = 0,
    curtas = 0;
  for (let s = 0; s < 60; s++) {
    const p = RF.montarFuga({ ...cfg, semente: s, modo: ['passeio', 'fuga', 'implacavel'][s % 3] }, RF.temaDaFuga()).pista;
    for (const v of p.investidas) {
      anunciadas++;
      if (v.t - v.aviso < 1) curtas++;
      certo(
        'investida longe de obstáculo na mesma faixa',
        !p.obstaculos.some(o => (o.faixa === v.faixa || o.faixa < 0) && Math.abs(o.t - v.t) < 0.7)
      );
    }
  }
  certo('toda investida é anunciada com 1 s ou mais', !curtas && anunciadas > 50, `${curtas} de ${anunciadas}`);
  const r = correr(
    c,
    0,
    0,
    (P, t) => {
      for (const v of c.pista.investidas) if (!P.emVoo && t >= v.t && t < v.t + 0.017) P.faixa = v.faixa; // como se tivesse errado a última seta
    },
    false
  );
  certo(
    'quem está na faixa vermelha é fechado',
    r.avisos.some(a => a.tipo === 'fechou')
  );
}
// alívio: liga na terceira falha, desliga com quatro acertos, não existe no Implacável
{
  const r = correr(c, 0, 0.75),
    liga = r.avisos.filter(a => a.tipo === 'alivio' && a.liga).length,
    duro = correr(RF.montarFuga({ ...cfg, modo: 'implacavel' }, RF.temaDaFuga()), 0, 0.75);
  certo('alívio aparece para quem falha', liga > 0);
  certo('alívio não aparece no Implacável', !duro.avisos.some(a => a.tipo === 'alivio'));
  certo('alívio não aparece para quem acerta', !correr(c, 0, 0).avisos.some(a => a.tipo === 'alivio'));
}
// cinema: a câmera nunca está fora do lugar com uma seta a menos de LEITURA segundos
{
  let pior = 9,
    vezes = 0;
  for (const modo of ['passeio', 'fuga', 'implacavel']) {
    const k = RF.montarFuga({ ...cfg, modo }, RF.temaDaFuga());
    let m = null;
    const P = new RF.Partida(k.musica, k.pista, k.regua, k.fase, neutro, a => {
        if (a.tipo === 'voo') m = { tipo: 'salto', t: P.t, dura: 1 };
        if (a.tipo === 'chefeCaiu') m = { tipo: 'chefe', t: P.t, dura: 1.2 };
        if (a.tipo === 'decolou') m = { tipo: 'voo', t: P.t, dura: 1.1 };
      }),
      b = RF.piloto(P, 0, 0, true);
    for (let t = -2; !P.acabou; t += 1 / 120) {
      b(t);
      P.atualizar(t);
      const prox = P.proximaSeta(t);
      if (pesoDoCinema(m, t, prox) > 0.01) {
        vezes++;
        pior = Math.min(pior, prox - t);
      }
    }
  }
  certo('câmera de cinema respeita a leitura', vezes > 30 && pior >= LEITURA - 0.001, `${pior.toFixed(3)} s em ${vezes} quadros`);
}
// clarões: nunca mais de três por segundo
{
  const l = new Limite(3, 1, 0.34),
    v = [];
  for (let t = 0; t < 20; t += 0.01) if (l.passa(t)) v.push(t);
  certo('no máximo três clarões por segundo', v.every((t, i) => v.filter(x => x >= t && x < t + 1).length <= 3) && v.length > 30);
}
// metas, níveis e caixa
{
  const r = correr(c, 0, 0),
    s = { pontos: r.P.pontos, recorde: 0, acabou: true, fugiu: true, P: r.P },
    v = RF.cumpridos([], s),
    ids = RF.ESCADAS.flat().map(o => o.id);
  certo('ids de metas não se repetem', new Set(ids).size === ids.length);
  certo(
    'meta cumprida não paga de novo',
    !RF.cumpridos(
      v.map(o => o.id),
      s
    ).length
  );
  certo(
    'bater recorde só com marca anterior',
    !v.some(o => o.id === 'recorde') && RF.cumpridos([], { ...s, recorde: 10 }).some(o => o.id === 'recorde')
  );
  certo('três metas abertas para quem começa', RF.abertos([]).length >= 3);
  const dono = { colecao: ['placa:cereja'], fichas: 0 },
    g = RF.subir(dono, 1, RF.ULTIMO);
  certo('todo nível entrega algo', g.length === RF.ULTIMO - 1 && dono.fichas >= 200);
  certo(
    'tudo o que a caixa dá fora pinturas também vem num nível',
    [...RF.PLACAS.map(x => ['placa', x]), ...RF.RASTROS.map(x => ['rastro', x]), ...RF.BUZINAS.map(x => ['buzina', x])].every(
      ([t, x]) => !x.caixa || RF.nivelQueDa(t, x.id) > 1
    )
  );
  certo(
    'nível nunca desce',
    Array.from({ length: 200 }, (_, i) => RF.nivelDe(i * 60)).every((n, i, a) => !i || n >= a[i - 1])
  );
  const sorte = RF.sorteio(3),
    vazia = { pinturas: [], colecao: [] },
    n = { 1: 0, 2: 0, 3: 0 };
  for (let i = 0; i < 40000; i++) n[RF.abrirCaixa(vazia, { chefes: 1, estrelas: 0 }, sorte).raridade]++;
  const ch = RF.chances({ chefes: 1, estrelas: 0 });
  certo(
    'chances mostradas são as reais',
    Math.abs(n[3] / 400 - ch.lendaria) < 1 && Math.abs(n[2] / 400 - ch.rara) < 1.2,
    JSON.stringify([n, ch])
  );
}
// recordes
{
  const q = {};
  for (const p of [5, 9, 7, 1, 3, 8]) RF.anotarMarca(q, 'a', { pontos: p, nota: 'A', precisao: 1, combo: 1, quando: p });
  certo('cinco melhores, em ordem', q.a.map(m => m.pontos).join() === '9,8,7,5,3');
  certo('fora do quadro devolve 0', RF.anotarMarca(q, 'a', { pontos: 2, nota: '', precisao: 0, combo: 0, quando: 1 }) === 0);
  for (let i = 0; i < 200; i++) RF.anotarMarca(q, 'k' + i, { pontos: 1, nota: '', precisao: 0, combo: 0, quando: 1 });
  certo('quadro não cresce sem fim', Object.keys(q).length <= 200);
}
// métricas: sem permissão nada é gravado
{
  let salvo = null,
    pode = false,
    hora = Date.parse('2026-03-01T12:00:00Z');
  const meio = { ler: () => salvo, gravar: x => (salvo = x && JSON.parse(JSON.stringify(x))), permitido: () => pode, agora: () => hora },
    m = new RF.Metricas(meio);
  m.contar('comecou');
  certo('sem permissão não grava', salvo === null);
  pode = true;
  m.permitir(true);
  certo('com permissão grava', salvo.passos.comecou === 1);
  hora += 864e5;
  const n = new RF.Metricas(meio);
  n.contar('comecou');
  const r = n.resumo();
  certo('conta segunda corrida e volta no dia seguinte', r.segunda && r.diaSeguinte && !r.compartilhou);
  certo('só guarda contagens e datas', Object.keys(salvo).sort().join() === 'dias,passos,primeiraEm');
  n.permitir(false);
  certo('recusar apaga', salvo === null);
}
// desafio: ida e volta, e entradas maliciosas
{
  const d = {
      config: { ...cfg, semente: 4321, musica: 'giro' },
      impressao: 4000000000,
      igual: true,
      pontos: 123456,
      precisao: 91,
      combo: 77,
      fugiu: true,
      nome: 'Zé da Ação',
      marcos: [10, 500, 501, 9000]
    },
    s = RF.escrever(d);
  certo('desafio volta igual', JSON.stringify(RF.ler(s)) === JSON.stringify(d), JSON.stringify(RF.ler(s)));
  certo('acha o código no meio da mensagem', !!RF.ler(`olha: https://x.y/#${s}\nvem!`));
  certo('código cabe num link', s.length < 500, s.length);
  certo('código cortado é recusado', RF.ler(s.slice(0, -1)) === null || RF.ler(s.slice(0, -4)) === null);
  let passou = 0;
  const r = RF.sorteio(11),
    letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.';
  for (let i = 0; i < 5000; i++) {
    const v = [...s];
    for (let k = 0; k < 3; k++) v[4 + Math.floor(r() * (v.length - 4))] = letras[Math.floor(r() * letras.length)];
    const q = v.join('');
    if (q !== s && RF.ler(q)) passou++;
  }
  certo('código adulterado é recusado', passou === 0, passou);
  const refazer = f => {
    const corpo = JSON.parse(Buffer.from(s.split('.')[1], 'base64url').toString());
    f(corpo);
    const b = Buffer.from(JSON.stringify(corpo)).toString('base64url');
    let h = 2166136261;
    for (const x of b) h = Math.imul(h ^ x.charCodeAt(0), 16777619);
    return RF.ler(`RF1.${b}.${(h >>> 0).toString(36)}`);
  };
  certo('soma certa e conteúdo são aceitos', !!refazer(() => {}));
  for (const [nome, f] of Object.entries({
    'música de fora': v => (v[1] = 'https://mau.exemplo/x.mp3'),
    'música sua': v => (v[1] = 'sua'),
    'modo herdado': v => (v[3] = 'constructor'),
    'semente negativa': v => (v[2] = -1),
    'pontos infinitos': v => (v[7] = 1e30),
    'pontos em texto': v => (v[7] = '9'),
    'marcos demais': v => (v[12] = Array(21).fill(1)),
    'marco negativo': v => (v[12] = [-5]),
    'nome em objeto': v => (v[11] = { a: 1 }),
    'campo a mais': v => v.push(1)
  }))
    certo('recusa ' + nome, refazer(f) === null);
  certo('nome perde marcação', refazer(v => (v[11] = '<img src=x onerror=alert(1)>')).nome.match(/[<>=()]/) === null);
  certo(
    'sem endereço quando emoldurada ou do disco',
    RF.enderecoDe(s, { protocol: 'https:', origin: 'https://a', pathname: '/' }, true) === null &&
      RF.enderecoDe(s, { protocol: 'file:', origin: '', pathname: '' }, false) === null
  );
  certo(
    'endereço usa o fragmento, não a consulta',
    RF.enderecoDe(s, { protocol: 'https:', origin: 'https://a.b', pathname: '/j/' }, false) === `https://a.b/j/#${s}`
  );
}
// intensidade: sem seções confiáveis, sobe com o tempo
{
  const m = RF.marcada('v', { inicio: 0.5, batida: 0.5, bpm: 120 }, 80, 'x'),
    i = RF.curvaDeIntensidade(m);
  certo(
    'vídeo não finge refrão',
    i.confianca === 0 && RF.intensidadeEm(i, 5) < RF.intensidadeEm(i, 30) && RF.intensidadeEm(i, 30) < RF.intensidadeEm(i, 60)
  );
  certo('cerco cresce e nunca pula de 1 a 3 no começo', i.cercos[0].n === 1 && i.cercos.some(q => q.n === 3));
  const g = RF.curvaDeIntensidade(c.musica);
  certo('refrão aperta mais que a abertura', RF.intensidadeEm(g, c.musica.quedas[1] + 4) > RF.intensidadeEm(g, 5) + 0.3);
}
// corte da música da pessoa
{
  const longa = RF.compor('centro3', RF.FASES[11].receita),
    k = RF.cortarDaPessoa(longa);
  certo('corte da pessoa entre 60 e 90 s', k.duracao >= RF.CURTA && k.duracao <= RF.LONGA, k.duracao);
  certo('grade do corte fica dentro dele', k.compassos.every(q => q.t >= 0 && q.t < k.duracao) && k.secoes[0].t === 0);
  certo('corte da pessoa gera pista sem beco', !RF.becos(RF.montarFuga({ ...cfg, musica: 'sua' }, k).pista.obstaculos).length);
}
console.log(`${feitos} conferências, problemas: ${ruins}`);
process.exit(ruins ? 1 : 0);
