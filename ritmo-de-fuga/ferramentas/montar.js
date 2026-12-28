/*
 * MONTAR — junta src/ e musicas/ em uma página só.
 * Garante: publicar/index.html usa three.js e fontes da internet; entrega/index.html não chama nada de fora.
 * Nunca: altera o código-fonte.
 * As músicas vão depois do jogo, para a tela abrir antes de elas terminarem de chegar.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/** Página pública do jogo: vai na mensagem do desafio quando a própria página não tem endereço para compartilhar. */
const ENDERECO = 'https://claude.ai/artifact/A5Qw3ghKihoFM2UbbzhSDb';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f));
const b64 = f => ler(f).toString('base64');

const { outputFiles } = await build({
  entryPoints: [path.join(RAIZ, 'src/app/principal.js')],
  bundle: true,
  write: false,
  format: 'iife',
  charset: 'utf8',
  target: 'es2022'
});
const codigo = outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const estilo = ['base', 'menu', 'casa', 'corrida', 'janelas'].map(n => ler(`src/estilo/${n}.css`).toString()).join('\n');

const faixas = fs
  .readdirSync(path.join(RAIZ, 'musicas'))
  .filter(f => f.endsWith('.mp3'))
  .map(f => f.slice(0, -4));
const grades = `<script type="application/json" id="grades">${JSON.stringify(Object.fromEntries(faixas.map(f => [f, JSON.parse(ler(`musicas/${f}.json`).toString())])))}</script>`;
const audios = faixas.map(f => `<script type="text/plain" id="mp3-${f}">${b64(`musicas/${f}.mp3`)}</script>`).join('\n');

const FONTES = [
  ['Barlow Condensed', 'barlow-condensed', 600, 'normal'],
  ['Barlow Condensed', 'barlow-condensed', 800, 'normal'],
  ['Barlow Condensed', 'barlow-condensed', 700, 'italic'],
  ['Barlow Condensed', 'barlow-condensed', 800, 'italic'],
  ['Barlow', 'barlow', 500, 'normal'],
  ['Barlow', 'barlow', 600, 'normal']
];
const fontesLocais = `<style>${FONTES.map(([nome, dir, peso, tipo]) => `@font-face{font-family:'${nome}';font-style:${tipo};font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${dir}/files/${dir}-latin-${peso}-${tipo}.woff2`)}) format('woff2')}`).join('\n')}</style>`;
const fontesDaRede = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,800;1,700;1,800&family=Barlow:wght@500;600&display=swap">`;
const icone = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#33142b'/><circle cx='32' cy='26' r='13' fill='#ff9a4a'/><path d='M27 34h10l15 24H12z' fill='#2ff0dd'/><path d='M31 38h2l1 6h-4zm-2 10h6l1 8h-8z' fill='#33142b'/></svg>`;

/** @param {string} pasta @param {string} fontes @param {string} three @param {string} extra */
function gravar(pasta, fontes, three, extra = '') {
  const partes = {
    '<!--FONTES-->': fontes + extra,
    '<!--ESTILO-->': `<style>\n${estilo}</style>`,
    '<!--JOGO-->': `${three}\n${grades}\n<script>\n${codigo}</script>\n${audios}`
  };
  let html = ler('src/pagina.html').toString();
  for (const marca in partes) html = html.split(marca).join(partes[marca]);
  fs.mkdirSync(path.join(RAIZ, pasta), { recursive: true });
  fs.writeFileSync(path.join(RAIZ, pasta, 'index.html'), html);
  console.log(`${pasta}/index.html  ${(html.length / 1048576).toFixed(1)} MB`);
}

gravar(
  'publicar',
  fontesDaRede,
  '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>',
  `\n<meta name="rf-endereco" content="${ENDERECO}">`
);
gravar(
  'entrega',
  fontesLocais,
  `<script>${ler('node_modules/three/build/three.min.js')}</script>`,
  `\n<meta name="theme-color" content="#33142b">\n<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(icone).toString('base64')}">`
);
