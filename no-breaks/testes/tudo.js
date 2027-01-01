/*
 * TUDO — roda os testes do núcleo e resume.
 * Garante: sai com erro se alguma pista não puder ser vencida, se um voo pousar errado ou se uma música pronta sair do ritmo.
 * Os testes de tela ficam em testes/navegador (Python + Playwright) e abrem publicar/index.html.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const casos = [
  ['vencivel.js', /pistas com problema: 0\b/, 'todas as pistas têm saída'],
  ['musicas-prontas.js', /problemas: 0\b/, 'setas em cima dos ataques nas músicas prontas'],
  ['voo-e-itens.js', /pouso fora da faixa 0 batidas 0/, 'voo pousa na faixa certa'],
  ['quantidade-de-setas.js', /setas 2 fugas 63\/63/, 'menos e mais setas continuam vencíveis'],
  ['fuga-perfeita.js', /problemas: 0\b/, 'Fuga Perfeita: 900 pistas iguais a cada geração, sem beco e sem batida nas setas'],
  ['regras-novas.js', /problemas: 0\b/, 'polícia, Passeio, alívio, câmera, metas, recordes, métricas, desafio e WhatsApp'],
  ['ouvido.js', /problemas: 0\b/, 'batida, "1" do compasso, refrão e ataques lidos do áudio, contra o gabarito de 30 músicas'],
  ['tempo.js', /problemas: 0\b/, 'chuva de 30 s fora do deserto e da neve; cidade e campo anoitecem em um minuto'],
  ['direcao.js', /problemas: 0\b/, 'um toque atrasado não vira duas trocas de faixa'],
  ['chefes-e-caixa.js', /passeio +perfeito +chefes (\d+) derrubados \1 /, 'chefes derrubáveis e caixa sem repetição']
];
let falhas = 0;
const linhas = [];
for (const [arq, certo, nome] of casos) {
  const r = spawnSync('node', [new URL(arq, import.meta.url).pathname], { encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
  const ok = r.status === 0 && certo.test(r.stdout);
  if (!ok) falhas++;
  linhas.push(`${ok ? 'ok   ' : 'FALHA'} ${nome}`);
  console.log(linhas[linhas.length - 1] + (ok ? '' : '\n' + (r.stderr || r.stdout).slice(-600)));
}
const pasta = new URL('resultados/', import.meta.url);
fs.mkdirSync(pasta, { recursive: true });
fs.writeFileSync(new URL('nucleo.txt', pasta), linhas.join('\n') + '\n');
process.exit(falhas ? 1 : 0);
