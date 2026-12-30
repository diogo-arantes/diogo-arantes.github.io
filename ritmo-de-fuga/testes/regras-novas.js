/*
 * REGRAS NOVAS (teste) — polícia, alívio, marcos, metas, níveis, caixa, câmera, clarões, recordes, métricas, desafio e WhatsApp.
 */
import { RF } from './rf.js';
import { Limite } from '../src/nucleo/limite.js';
import { LEITURA, pesoDoCinema } from '../src/cena/camera.js';
import { ESCOLHAS, LARGADA, proxima } from '../src/cena/velocidade.js';
import { V } from '../src/jogo/pista.js';
import { consulta, mesmaFaixa } from '../src/som/previa.js';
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
/** Corre a pista inteira com o piloto automático. @returns {{P:any, avisos:any[]}} */
const correr = (corrida, desvio, falha) => {
  const avisos = [],
    P = new RF.Partida(corrida.musica, corrida.pista, corrida.regua, corrida.fase, neutro, a => avisos.push({ ...a, em: P.t })),
    b = RF.piloto(P, desvio, falha, true);
  for (let t = -2; !P.acabou; t += 1 / 61) {
    b(t);
    P.atualizar(t);
  }
  return { P, avisos };
};
// polícia: no Passeio ninguém persegue; nos outros modos, poucos erros não bastam para ela encostar
{
  const passeio = RF.montarFuga({ ...cfg, modo: 'passeio' }, RF.temaDaFuga()),
    r = correr(passeio, 0.1, 0.9);
  certo('Passeio não tem captura nem viatura', r.P.fugiu && r.P.distancia === 100 && !r.P.cerco);
  certo('Passeio não fala de polícia', !r.avisos.some(a => ['cerco', 'alivio', 'chefeChegou'].includes(a.tipo)));
  for (const [modo, minimo] of [
    ['fuga', 40],
    ['implacavel', 8]
  ]) {
    const P = new RF.Partida(c.musica, c.pista, RF.montarFuga({ ...cfg, modo }, RF.temaDaFuga()).regua, c.fase, neutro, () => {}),
      ate = c.pista.eventos[7].t + 0.5; // oito setas perdidas seguidas, logo no começo
    for (let t = -2; t < ate; t += 1 / 61) P.atualizar(t);
    certo(`${modo}: oito erros seguidos ainda deixam a polícia longe`, P.distancia > minimo, P.distancia.toFixed(0));
  }
  certo('errar tudo no Fuga ainda acaba em captura', !correr(c, 0, 1).P.fugiu);
  const cen = RF.montarFuga({ ...cfg, cenario: 'deserto1' }, RF.temaDaFuga());
  certo(
    'trocar a paisagem não muda as setas',
    cen.fase.regiao === 'deserto' && JSON.stringify(cen.pista.eventos) === JSON.stringify(c.pista.eventos)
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
      config: { ...cfg, musica: 'giro', cenario: 'serra3' },
      impressao: 4000000000,
      igual: true,
      pontos: 123456,
      precisao: 91,
      combo: 77,
      fugiu: true,
      nome: 'Zé da .Ação',
      marcos: [10, 500, 501, 9000, 9000, 12000, 20000, 31000, 45000, 60000, 72000, 85000, 99000, 110000]
    },
    s = RF.escrever(d),
    v = RF.ler(s);
  certo('desafio volta igual', JSON.stringify({ ...v, marcos: 0 }) === JSON.stringify({ ...d, marcos: 0 }), JSON.stringify(v));
  certo('marcos voltam com erro de até 0,1%', v.marcos.length === 14 && v.marcos.every((x, i) => Math.abs(x - d.marcos[i]) <= 60));
  certo('acha o código no meio da mensagem', !!RF.ler(`Fiz 10 pontos.\n${RF.enderecoDe(s)}\nConsegue me passar?`));
  certo('código curto', s.length < 110, s.length);
  certo('sem apelido e sem marcos também vale', RF.ler(RF.escrever({ ...d, nome: '', marcos: [] }))?.nome === '');
  certo('pontuação zero vale', RF.ler(RF.escrever({ ...d, pontos: 0, marcos: [0, 0] }))?.pontos === 0);
  certo(
    'código cortado é recusado',
    [1, 2, 3, 5, 9, 20].every(n => RF.ler(s.slice(0, -n)) === null)
  );
  let passou = 0;
  const r = RF.sorteio(11),
    letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.%';
  for (let i = 0; i < 5000; i++) {
    const v = [...s];
    for (let k = 0; k < 3; k++) v[4 + Math.floor(r() * (v.length - 4))] = letras[Math.floor(r() * letras.length)];
    const q = v.join('');
    if (q !== s && RF.ler(q)) passou++;
  }
  certo('código adulterado é recusado', passou === 0, passou);
  const somar = b => {
    let h = 2166136261;
    for (const x of b) h = Math.imul(h ^ x.charCodeAt(0), 16777619);
    return (h >>> 0).toString(36);
  };
  const forjar = (corpo, nome = '') => RF.ler(`RF2.${corpo}.${somar(corpo + nome)}${nome ? '.' + nome : ''}`);
  certo('forjado com valores bons é aceito', !!forjar('d191111.1-a-1-1.0011'));
  for (const [nome, corpo] of Object.entries({
    'música de fora da lista': 'dz91111.1-a-1-1.0011',
    'paisagem de fora da lista': 'd1z1111.1-a-1-1.0011',
    'modo de fora da lista': 'd199111.1-a-1-1.0011',
    'pontos demais': 'd191111.1-zzzzzzzz-1-1.0011',
    'precisão acima de 100': 'd191111.1-a-zz-1.0011',
    'marcos fora de ordem': 'd191111.1-zzz-1-1.zz11',
    'marcos demais': `d191111.1-a-1-1.${'00'.repeat(21)}`
  }))
    certo('recusa ' + nome, forjar(corpo) === null);
  certo('nome perde marcação', forjar('d191111.1-a-1-1.0011', '%3Cimg%20src%3Dx%3E').nome.match(/[<>=()]/) === null);
  certo('nome mal codificado é recusado', forjar('d191111.1-a-1-1.0011', '%E0%A4%A') === null);
  // códigos longos, já mandados antes, continuam abrindo
  const antigo = f => {
    const v = [13, 'giro', 4321, 'fuga', 1, 4000000000, 1, 123456, 91, 77, 1, 'Zé', [10, 490]];
    f(v);
    const b = Buffer.from(JSON.stringify(v)).toString('base64url');
    return RF.ler(`RF1.${b}.${somar(b)}`);
  };
  certo('código antigo abre', antigo(() => {})?.pontos === 123456);
  for (const [nome, f] of Object.entries({
    'música de fora': v => (v[1] = 'https://mau.exemplo/x.mp3'),
    'modo herdado': v => (v[3] = 'constructor'),
    'pontos infinitos': v => (v[7] = 1e30),
    'marco negativo': v => (v[12] = [-5]),
    'nome em objeto': v => (v[11] = { a: 1 }),
    'campo a mais': v => v.push(1)
  }))
    certo('antigo recusa ' + nome, antigo(f) === null);
  certo('link aponta para o site do jogo', RF.enderecoDe(s) === `https://hotflame.com.br/ritmo-de-fuga#${s}`);
}
// telefone e conversa do WhatsApp
{
  for (const [de, para] of [
    ['(11) 91234-5678', '5511912345678'],
    ['011 91234-5678', '5511912345678'],
    ['+55 11 91234-5678', '5511912345678'],
    ['5511912345678', '5511912345678'],
    ['11 3234-5678', '551132345678'],
    ['+351 912 345 678', '351912345678'],
    ['91234-5678', ''],
    ['abc', '']
  ])
    certo(`telefone ${de}`, RF.limparTelefone(de) === para, RF.limparTelefone(de));
  const u = new URL(RF.zapDaWeb('5511912345678', 'Fiz 10 (Passeio, 59%).\nhttps://a.b/#RF2.x\nOi?'));
  certo('texto do WhatsApp chega inteiro', u.pathname === '/5511912345678' && u.searchParams.get('text').endsWith('#RF2.x\nOi?'));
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
// música do YouTube: achar a faixa pelo título e pôr o andamento no lugar com oito toques
{
  certo('tira enfeite do título', consulta('Banda Azul - Noite Alta (Official Video) [HD]', 'BandaAzulVEVO') === 'Banda Azul - Noite Alta');
  certo('sem artista no título, usa o canal', consulta('Noite Alta (Clipe Oficial)', 'Banda Azul - Topic') === 'Banda Azul Noite Alta');
  const faixa = (title, artista, duration) => ({ title, artist: { name: artista }, duration }),
    lista = [
      faixa('Noite Alta', 'Outra Gente', 200),
      faixa('Noite Alta (Ao Vivo)', 'Banda Azul', 230),
      faixa('Noite Alta', 'Banda Azul', 201)
    ];
  certo('acha a faixa do artista certo', mesmaFaixa(lista, 'Banda Azul - Noite Alta', 'BandaAzulVEVO', 200) === lista[2]);
  certo('versão ao vivo não vira a de estúdio', mesmaFaixa([lista[2]], 'Banda Azul - Noite Alta ao vivo', 'x', 230) === null);
  certo('artista errado não serve', mesmaFaixa([lista[0]], 'Banda Azul - Noite Alta', 'Banda Azul', 200) === null);
  const marca = { inicio: 0, batida: 0.4, bpm: 150 },
    r = RF.sorteio(5),
    dedos = (passo, treme, n = 8) => Array.from({ length: n }, (_, i) => 12.3 + i * passo + (r() - 0.5) * 2 * treme);
  for (const passo of [0.4, 0.2, 0.8]) {
    const e = RF.encaixar(dedos(passo, 0.03), marca);
    certo(`oito toques a cada ${passo} s acham a largada`, e && e.batida === 0.4 && Math.abs(e.inicio - 12.3) < 0.03, e?.inicio);
  }
  certo('outro andamento é recusado', RF.encaixar(dedos(0.5, 0.01), marca) === null);
  certo('toques tortos são recusados', RF.encaixar(dedos(0.4, 0.19), marca) === null);
  certo('versão 4% mais rápida é recusada', RF.encaixar(dedos(0.384, 0.015), marca) === null);
  // no limite de quinze toques sempre sai uma grade, e a pessoa não é chamada de novo
  const erro = (m, passo) => {
    const d = (m.inicio - 12.3) / passo;
    return Math.abs(d - Math.round(d)) * passo;
  };
  let pior = 0;
  for (let i = 0; i < 200; i++) pior = Math.max(pior, erro(RF.marcaDosToques(dedos(0.4, 0.07, 15), marca), 0.4));
  certo('quinze toques trêmulos: a fase ainda sai certa', pior < 0.05, pior);
  const m2 = RF.marcaDosToques(dedos(0.384, 0.02, 15), marca);
  certo('outra versão: vale o andamento da pessoa', Math.abs(m2.batida / 0.384 - 1) < 0.006, m2.bpm);
  const m3 = RF.marcaDosToques(dedos(60 / 117, 0.03, 15), null);
  certo('quinze toques acham o andamento de uma desconhecida', Math.abs(m3.bpm - 117) < 0.8, m3.bpm);
  const falho = dedos(0.5, 0.02, 15).map((t, i) => t + (i === 6 ? 0.19 : 0) + (i > 9 ? 0.5 : 0));
  const m4 = RF.marcaDosToques(falho, null);
  certo('um toque errado e um esquecido não estragam', Math.abs(m4.batida - 0.5) < 0.006 && erro(m4, 0.5) < 0.03, m4.batida);
  const parou = [...dedos(0.5, 0.02, 5), ...dedos(0.5, 0.02, 10).map(t => t + 9.27)],
    m5 = RF.marcaDosToques(parou, null);
  certo('quem para no meio e volta ainda sai com a grade certa', Math.abs(m5.batida - 0.5) < 0.01, m5.batida);
  for (const ruim of [[1], [1, 1.2], Array.from({ length: 15 }, () => 5 + r() * 9).sort((a, b) => a - b)]) {
    const m = RF.marcaDosToques(ruim, null);
    certo(
      'toques sem nexo ainda dão uma grade usável',
      m.batida > 0.15 && Number.isFinite(m.inicio) && RF.marcada('x', m, 90, 'v').compassos.length > 4
    );
  }
}
// traçado: curvas, ladeiras e túneis em todas as regiões
{
  const quantos = {};
  let tranco = 0,
    igual = true,
    curvaMax = 0;
  for (const F of RF.FASES) {
    const m = RF.compor(F.id, F.receita),
      a = RF.gerarPista(m, F, 'fuga'),
      b = RF.gerarPista(m, F, 'fuga');
    quantos[F.regiao] = (quantos[F.regiao] || 0) + a.tuneis.length;
    igual &&= a.curva.every((v, i) => v === b.curva[i]) && String(a.tuneis) === String(b.tuneis);
    for (let i = 1; i < a.curva.length; i++) {
      tranco = Math.max(tranco, Math.abs(a.curva[i] - a.curva[i - 1]));
      curvaMax = Math.max(curvaMax, Math.abs(a.curva[i]));
    }
  }
  certo(
    'deserto sem túnel, e todas as outras regiões com pelo menos um',
    Object.entries(quantos).every(([r, n]) => (r === 'deserto' ? !n : n > 0)),
    JSON.stringify(quantos)
  );
  certo('a mesma música dá sempre a mesma estrada', igual);
  certo('curvas sem tranco', tranco < 0.0004 && curvaMax > 0.002, `${tranco.toFixed(5)} ${curvaMax.toFixed(4)}`);
}
// estrada: as setas chegam num passo parecido, mesmo ligando e desligando o nitro no refrão
for (const [nome, fator] of Object.entries(ESCOLHAS)) {
  const dt = 1 / 60;
  let k = LARGADA * fator,
    e = 0,
    min = 1e9,
    max = 0,
    topo = 0;
  for (let t = 0; t < 60; t += dt) {
    const nitro = (t > 22 && t < 25) || (t > 40 && t < 43),
      antes = k;
    e += ((nitro ? 1.35 : Math.min(1, t / 20)) - e) * (1 - Math.exp(-(nitro ? 4 : 1.6) * dt));
    k = proxima(k, fator, t > 25 && t < 45 ? 0.95 : 0.6, e, dt);
    const chega = V * (k - (1.1 * (k - antes)) / dt); // metros por segundo de uma seta a 1,1 s de distância
    if (t < 2) continue; // as setas ainda não começaram
    min = Math.min(min, chega);
    max = Math.max(max, chega);
    topo = Math.max(topo, k);
  }
  certo(`velocidade ${nome} sem solavanco`, max / min < 1.85, `${min.toFixed(0)} a ${max.toFixed(0)}`);
  if (nome === 'normal') certo('topo perto do da versão 14', topo * 124 > 195 && topo * 124 < 210, topo * 124);
}
console.log(`${feitos} conferências, problemas: ${ruins}`);
process.exit(ruins ? 1 : 0);
