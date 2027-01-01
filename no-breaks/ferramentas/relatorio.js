/*
 * RELATORIO — junta o estado das 20 atividades e a saída dos testes em RELATORIO.md e RELATORIO.html.
 * Garante: resultados de teste vêm de testes/resultados/, não são digitados aqui; indicadores são contados da tabela.
 * Nunca: marca como homologado o que tem pendência, nem mostra meta de produto como resultado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  resultado = f => {
    try {
      return fs.readFileSync(path.join(RAIZ, 'testes/resultados', f), 'utf8').trim();
    } catch {
      return '';
    }
  };
const H = 'Homologada nos testes',
  P = 'Implementada, com pendência',
  R = 'Retirada a pedido';
/** id, atividade, prioridade, estado, evidência, pendência */
const ATIVIDADES = [
  [
    'RF-01',
    'Simplificar a tela inicial',
    'P0',
    H,
    'De 49 botões visíveis para 9. Pista, carro, música e dificuldade ficaram na tela "Configurações", com a cena parada em cima.',
    '`primeira-fuga`, `toque`'
  ],
  ['RF-02', 'Entrada imediata', 'P0', H, 'JOGAR AGORA leva à corrida em um toque, sem nenhuma escolha.', '`primeira-fuga`'],
  [
    'RF-03',
    'Tutorial na primeira partida',
    'P0',
    H,
    'Uma dica por vez, no momento do gesto; no celular a área do toque acende; some depois de três acertos.',
    '`primeira-fuga`, `toque`'
  ],
  [
    'RF-04',
    'HUD enxuto',
    'P0',
    H,
    'De 12 para 5 itens fixos no computador. Nitro, voo, meta e rádio só aparecem quando servem. O painel completo continua em Ajustes.',
    '`primeira-fuga`, `toque`'
  ],
  [
    'RF-05',
    'Modo Fuga Perfeita',
    'P0',
    H,
    'De 72 a 90 s nas doze músicas do jogo. Semente, versão, dificuldade e música formam a configuração.',
    '`fuga-perfeita.js`: 900 pistas geradas duas vezes, sempre iguais'
  ],
  [
    'RF-06',
    'Intensidade ligada à música',
    'P0',
    H,
    'A curva sai das seções e dos ataques. Sem seções confiáveis, sobe com o tempo.',
    '`regras-novas.js`, `fuga-perfeita.js`'
  ],
  [
    'RF-07',
    'Resposta a acertos, combos e erros',
    'P0',
    H,
    'Anel duplo, anel simples, X e borda vermelha: formas diferentes para perfeito, bom, erro e batida. Combos e cinco perfeitos seguidos pagam bônus.',
    '`regras-novas.js`, folha de cenas'
  ],
  [
    'RF-08',
    'Momentos de cinema',
    'P0',
    H,
    'Salto do refrão, voo, chefe derrubado, salto final e um fim diferente em cada região. A câmera volta 0,7 s antes da próxima seta.',
    '`regras-novas.js` mede essa folga quadro a quadro'
  ],
  [
    'RF-09',
    'Polícia',
    'P0',
    H,
    'De uma a três viaturas, sempre atrás do carro e vistas pelo retrovisor. Ao pegar o carro, duas fecham a frente dele, e os policiais tiram o motorista. No Passeio não há polícia.',
    '`regras-novas.js`, `fuga-perfeita.js`'
  ],
  [
    'RF-10',
    'Dificuldade e balanceamento',
    'P0',
    H,
    'A polícia recua depois de três falhas (menos no Implacável). Trânsito que formava beco é retirado. No máximo três clarões por segundo.',
    '`vencivel.js`, `fuga-perfeita.js`, `regras-novas.js`'
  ],
  ['RF-11', 'Objetivos curtos', 'P1', H, '21 metas em oito escadas, com prêmio fixo, mais bater o próprio recorde.', '`regras-novas.js`'],
  [
    'RF-12',
    'Progressão e personalização',
    'P1',
    H,
    '16 níveis de piloto com prêmio conhecido antes, só de aparência ou fichas. A caixa surpresa mostra as chances.',
    '`regras-novas.js` confere as chances em 40 mil aberturas'
  ],
  [
    'RF-13',
    'Resultado e revanche',
    'P0',
    H,
    'Pontos, acerto médio, distância até a polícia, recorde e próxima meta. TENTAR DE NOVO recomeça a mesma pista na hora.',
    '`primeira-fuga`'
  ],
  ['RF-14', 'Replay', 'P1', R, 'Saiu na versão 14.', '—'],
  [
    'RF-15',
    'Clipe vertical',
    'P1',
    R,
    'Saiu na versão 14. No lugar, a mensagem de WhatsApp com link e, no celular, com a imagem da corrida.',
    '`novidades`',
    'Falta mandar por um WhatsApp de verdade.'
  ],
  [
    'RF-16',
    'Desafio por link',
    'P1',
    H,
    'Link curto do site do jogo, por cópia ou WhatsApp. Compara os pontos a cada 5 s e avisa quando a pista não é idêntica.',
    '`primeira-fuga`; `regras-novas.js` recusa 5 mil códigos adulterados'
  ],
  [
    'RF-17',
    'Recordes e ranking',
    'P1',
    P,
    'Cinco melhores marcas por configuração, no aparelho.',
    '`regras-novas.js`',
    'Ranking público não existe: exige servidor, e esta versão funciona sem um.'
  ],
  [
    'RF-18',
    'Métricas',
    'P1',
    H,
    'Funil de primeira corrida, revanche, volta no dia seguinte e compartilhamento. Só grava com permissão, só no aparelho, e dá para ver e apagar.',
    '`regras-novas.js`, `primeira-fuga`'
  ],
  [
    'RF-19',
    'Refatorar e otimizar',
    'P1',
    P,
    'Dez áreas separadas (ver LEIA-ME). Cada música é um arquivo à parte, carregado só quando vai tocar. O jogo instala como aplicativo e abre sem internet.',
    '`base`; eslint sem avisos; medições abaixo',
    'Fluidez não medida em celular nem em placa de vídeo real; o botão Testar este aparelho, em Ajustes, mede.'
  ],
  [
    'RF-20',
    'Testes e homologação',
    'P0',
    P,
    'Testes do núcleo e de tela, novos e antigos.',
    'resultados abaixo',
    'Faltam aparelhos reais, conferência de ouvido e jogadores.'
  ]
];
/** Quantas atividades tinham teste passando ao fim de cada rodada desta implementação. */
const EVOLUCAO = [
  ['Início', 0],
  ['Núcleo de pista', 4],
  ['Primeira corrida ao vivo', 11],
  ['Regras novas', 16],
  ['Toque, música e atraso', 17],
  ['Regressão completa', 20]
];
const MEDICOES = [
  ['Botões visíveis na tela inicial', '49', '9'],
  ['Itens fixos no painel da corrida (computador)', '12', '5'],
  ['Escolhas antes da primeira corrida', 'pista, carro, música e dificuldade à vista', 'nenhuma'],
  ['Tentar de novo até a contagem', '19 ms (tecla R)', '65 ms (clique, com o teste no meio)'],
  ['Código por quadro, sem placa de vídeo', '0,07 ms', '0,09 ms'],
  ['Baixado antes da primeira tela', '9,6 MB', '1,6 MB, mais 1,7 MB por música tocada'],
  ['Trânsito que formava beco (108 pistas)', '73 obstáculos', '0'],
  ['MP3 enviada: batidas no lugar certo (30 músicas com gabarito)', '85%', '100%'],
  ['MP3 enviada: "1" do compasso no lugar certo', '71%', '100%'],
  ['MP3 enviada: refrões achados / inventados', '21 de 29 / 42', '95% / 2'],
  ['MP3 enviada: viradas rápidas achadas', '10%', '45%']
];
const METAS = [
  ['Iniciam a primeira partida', '> 80%'],
  ['Concluem a primeira partida', '> 60%'],
  ['Jogam uma segunda vez', '> 45%'],
  ['Voltam no dia seguinte', '> 30%'],
  ['Compartilham ou desafiam', '> 5%']
];
const LIMITES = [
  'Nada foi testado em celular, computador com placa de vídeo ou fone sem fio de verdade. Os testes rodam em navegador sem placa de vídeo, com toques e teclas gerados por programa.',
  'Nenhum jogador participou. As metas de produto são hipóteses.',
  'Sem servidor não há ranking público nem soma das métricas de vários aparelhos. Cada pessoa vê só as suas.',
  'O YouTube foi testado com player e catálogo simulados; a prévia analisada era música de verdade. O catálogo do Deezer respondeu a cinco buscas reais fora do jogo.',
  'A instalação foi testada no Chromium, sem internet. Falta instalar em um Android e em um iPhone.',
  'As onze músicas prontas foram conferidas por medição, não de ouvido.',
  'O gabarito das 30 músicas foi composto por programa, com vários estilos e andamento humano. Em gravações reais, com mixagem mais cheia, o acerto pode ser menor.',
  'Os recordes antigos continuam valendo, mas agora combos pagam bônus, então ficou um pouco mais fácil passá-los.',
  'O brief cita um HTML original que não veio anexado. A base foi a versão do jogo publicada no mesmo dia.'
];
const testes = [...resultado('nucleo.txt').split('\n'), ...resultado('resumo.txt').split('\n')].filter(l => /^(ok|FALHA)/.test(l)),
  passou = testes.filter(l => l.startsWith('ok')).length,
  feitas = ATIVIDADES.filter(a => a[3] === H).length,
  comPend = ATIVIDADES.filter(a => a[3] === P).length,
  saiu = ATIVIDADES.length - feitas - comPend,
  latencia = resultado('latencia.txt')
    .split('\n')
    .map(l => /atraso +(\d+) ms -> \{'ajuste_ms': -?(\d+)[^}]*?'aos_30s': '(\d+%)', 'fim': '(\d+%)'/.exec(l))
    .filter(Boolean)
    .map(m => m.slice(1));
const TITULO = 'Bloco 1 de 1 — Parte 1 de 1';
const limpar = l => l.replace(/^(ok|FALHA) +/, '');

const linha = v => `| ${v.join(' | ')} |`,
  tabela = (cab, linhas) => [linha(cab), linha(cab.map(() => '---')), ...linhas.map(linha)].join('\n');
fs.writeFileSync(
  path.join(RAIZ, 'RELATORIO.md'),
  `# ${TITULO}

# Ritmo de Fuga: relatório de implementação

${feitas} de 20 atividades homologadas nos testes, ${comPend} implementadas com pendência declarada, ${saiu} retiradas a pedido. ${passou} de ${testes.length} testes passaram. Aprovação técnica não prova retenção nem viralidade.

## Atividades

${tabela(
  ['ID', 'Atividade', 'Prioridade', 'Estado', 'O que há', 'Evidência', 'Pendência'],
  ATIVIDADES.map(a => [...a, '—'].slice(0, 7))
)}

## Evolução acumulada

Atividades com teste passando ao fim de cada rodada da versão 13.

${tabela(['Rodada', 'Atividades'], EVOLUCAO)}

## Medições

${tabela(['Medida', 'Antes', 'Agora'], MEDICOES)}

### Sincronia com som atrasado

A mão simulada acerta o som, com variação de 20 ms, e o som chega atrasado.

${tabela(
  ['Atraso do aparelho', 'Ajuste que o jogo achou', 'Precisão aos 30 s', 'Precisão no fim'],
  latencia.map(([a, b, c, d]) => [a + ' ms', b + ' ms', c, d])
)}

## Testes

${testes.map(l => `- ${l.startsWith('ok') ? 'Passou' : 'FALHOU'}: ${limpar(l)}`).join('\n')}

## Metas para testes com jogadores

São hipóteses do brief. Nenhuma foi medida.

${tabela(['Métrica', 'Meta'], METAS)}

## Limitações e pendências

${LIMITES.map(l => `- ${l}`).join('\n')}
`
);

const esc = s =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/`([^`]+)`/g, '<code>$1</code>'),
  tab = (cab, linhas, classe = '') =>
    `<div class="rola"><table class="${classe}"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${/^<span/.test(c) ? c : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/** Degraus: a contagem só muda quando uma rodada termina. */
const grafico = () => {
  const W = 760,
    HH = 250,
    e = 34,
    b = 46,
    x = i => e + (i * (W - e - 76)) / (EVOLUCAO.length - 1),
    y = v => 26 + (HH - 26 - b) * (1 - v / 20),
    d = EVOLUCAO.map(([, v], i) => (i ? `H${x(i).toFixed(1)}V${y(v).toFixed(1)}` : `M${x(0)} ${y(v)}`)).join('');
  return `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Atividades com teste passando: de 0 a 20 em cinco rodadas">${[0, 5, 10, 15, 20].map(v => `<line x1="${e}" x2="${W - 76}" y1="${y(v)}" y2="${y(v)}" class="gr"/><text x="${e - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<path d="${d}" class="ln"/>${EVOLUCAO.map(([n, v], i) => `<g><title>${n}: ${v} de 20</title><circle cx="${x(i)}" cy="${y(v)}" r="14" fill="transparent"/><circle cx="${x(i)}" cy="${y(v)}" r="5" class="pt"/><text x="${x(i)}" y="${y(v) - 11}" text-anchor="middle" class="vl">${v}</text><text x="${x(i)}" y="${HH - b + 20 + (i % 2) * 16}" text-anchor="${i === 0 ? 'start' : 'middle'}">${n}</text></g>`).join('')}</svg>`;
};
fs.writeFileSync(
  path.join(RAIZ, 'RELATORIO.html'),
  `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ritmo de Fuga: relatório</title>
<style>
:root{color-scheme:light dark;--f:#fff;--t:#191919;--s:#666;--l:#e4e4e4;--az:#257de0;--ok:#0a7a1c;--av:#9a5a00}
@media(prefers-color-scheme:dark){:root{--f:#191919;--t:#efefef;--s:#9c9c9c;--l:#383838;--az:#338ced;--ok:#4cc95d;--av:#f0b04a}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:16px/1.5 system-ui,sans-serif}main{max-width:1060px;margin:auto;padding:32px 20px 64px}
h1{font-size:32px;line-height:1.15;margin:4px 0 12px}h2{font-size:22px;margin:44px 0 12px}h3{font-size:17px;margin:26px 0 8px}.sel{color:var(--s);font-weight:600;margin:0}p{max-width:70ch}
.kpi{display:flex;flex-wrap:wrap;gap:20px 48px;margin:24px 0}.kpi b{display:block;font-size:44px;line-height:1.1;font-variant-numeric:tabular-nums}.kpi span{color:var(--s)}
.rola{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;vertical-align:top;padding:9px 14px 9px 0;border-bottom:1px solid var(--l)}th{color:var(--s);font-weight:600;white-space:nowrap}
.grande{min-width:940px}.grande td:first-child{white-space:nowrap;font-weight:600}.ok{color:var(--ok);font-weight:600}.av{color:var(--av);font-weight:600}code{font-size:.92em}
svg{width:100%;max-width:760px;height:auto;display:block}svg text{fill:var(--s);font:12px system-ui,sans-serif}svg .vl{fill:var(--t);font-weight:600;font-size:14px}.gr{stroke:var(--l)}.ln{fill:none;stroke:var(--az);stroke-width:2}.pt{fill:var(--az);stroke:var(--f);stroke-width:2}li{margin:5px 0;max-width:80ch}
</style></head><body><main>
<p class="sel">${TITULO}</p><h1>Ritmo de Fuga: relatório de implementação</h1>
<p>As 20 atividades foram implementadas; ${saiu} saíram depois, a pedido. ${comPend} têm uma pendência que não dá para resolver aqui: aparelhos reais, jogadores ou servidor.</p>
<div class="kpi"><div><b>${feitas}</b><span>homologadas nos testes</span></div><div><b>${comPend}</b><span>com pendência declarada</span></div><div><b>${passou}/${testes.length}</b><span>testes passaram</span></div></div>
<h2>Evolução acumulada</h2><p>Atividades com teste passando ao fim de cada rodada da versão 13. Começou em zero.</p>${grafico()}
<h2>Atividades</h2>${tab(
    ['ID', 'Atividade', 'Prioridade', 'Estado', 'O que há', 'Evidência', 'Pendência'],
    ATIVIDADES.map(([a, b, c, s, q, ev, pe]) => [
      a,
      b,
      c,
      `<span class="${s === H ? 'ok' : 'av'}">${s === H ? '✓' : s === P ? '!' : '–'} ${s}</span>`,
      q,
      ev,
      pe || '—'
    ]),
    'grande'
  )}
<h2>Medições</h2>${tab(['Medida', 'Antes', 'Agora'], MEDICOES)}
<h3>Sincronia com som atrasado</h3><p>A mão simulada acerta o som, com variação de 20 ms, e o som chega atrasado.</p>${tab(
    ['Atraso do aparelho', 'Ajuste que o jogo achou', 'Precisão aos 30 s', 'Precisão no fim'],
    latencia.map(([a, b, c, d]) => [a + ' ms', b + ' ms', c, d])
  )}
<h2>Testes</h2>${tab(
    ['Resultado', 'Teste'],
    testes.map(l => [l.startsWith('ok') ? '<span class="ok">✓ Passou</span>' : '<span class="av">! Falhou</span>', limpar(l)])
  )}
<h2>Metas para testes com jogadores</h2><p>São hipóteses do brief. Nenhuma foi medida.</p>${tab(['Métrica', 'Meta'], METAS)}
<h2>Limitações e pendências</h2><ul>${LIMITES.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
</main></body></html>
`
);
console.log(`RELATORIO.md e RELATORIO.html: ${feitas} homologadas, ${comPend} com pendência, ${passou}/${testes.length} testes`);
