/*
 * MONTAR — junta src/ em uma página só e põe cada música em um arquivo ao lado dela.
 * Garante: index.html, na raiz, é o jogo pronto para o site e não chama nada de fora; publicar/ é a versão do chat, com three.js e fontes da internet.
 * Nunca: altera o código-fonte.
 * As músicas são scripts em faixas/: assim abrem no site, no aplicativo instalado e também com a página aberta do disco.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

/** Onde o jogo fica no ar: a prévia do link no WhatsApp lê a imagem deste endereço. Igual a SITE, em src/compartilhar/desafio.js. */
const SITE = 'https://hotflame.com.br/ritmo-de-fuga';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f));
const VERSAO = JSON.parse(ler('package.json').toString()).version;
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
const estilo = ['base', 'abertura', 'menu', 'casa', 'configurar', 'youtube', 'corrida', 'janelas', 'caixa']
  .map(n => ler(`src/estilo/${n}.css`).toString())
  .join('\n');

const faixas = fs
  .readdirSync(path.join(RAIZ, 'musicas'))
  .filter(f => f.endsWith('.mp3'))
  .map(f => f.slice(0, -4));
const grades = `<script type="application/json" id="grades">${JSON.stringify(Object.fromEntries(faixas.filter(f => f !== 'abertura').map(f => [f, JSON.parse(ler(`musicas/${f}.json`).toString())])))}</script>`;
/** Muda quando alguma música muda: é o que faz o navegador buscar de novo. */
const SELO = createHash('sha1')
  .update(
    faixas
      .map(f =>
        createHash('sha1')
          .update(ler(`musicas/${f}.mp3`))
          .digest('hex')
      )
      .join()
  )
  .digest('hex')
  .slice(0, 8);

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

const PREVIA = `\n${[
  ['og:type', 'website'],
  ['og:title', 'Ritmo de Fuga'],
  ['og:description', 'Dirija no ritmo da música. Consegue passar a minha marca?'],
  ['og:url', `${SITE}/`],
  ['og:image', `${SITE}/ritmo-de-fuga.jpg`],
  ['og:image:type', 'image/jpeg'],
  ['og:image:width', '1200'],
  ['og:image:height', '630']
]
  .map(([p, c]) => `<meta property="${p}" content="${c}">`)
  .join('\n')}\n<meta name="twitter:card" content="summary_large_image">`;

/** @param {string} pasta @param {string} fontes @param {string} three @param {string} extra */
function gravar(pasta, fontes, three, extra = '') {
  const partes = {
    '<!--FONTES-->': `${fontes}\n<meta name="rf-versao" content="${VERSAO}">\n<meta name="rf-faixas" content="${SELO}">${extra}`,
    '<!--ESTILO-->': `<style>\n${estilo}</style>`,
    '<!--JOGO-->': `${three}\n${grades}\n<script>\n${codigo}</script>`
  };
  let html = ler('src/pagina.html').toString();
  for (const marca in partes) html = html.split(marca).join(partes[marca]);
  fs.mkdirSync(path.join(RAIZ, pasta), { recursive: true });
  fs.writeFileSync(path.join(RAIZ, pasta, 'index.html'), html);
  const destino = path.join(RAIZ, pasta, 'faixas');
  fs.mkdirSync(destino, { recursive: true });
  for (const f of faixas)
    fs.writeFileSync(path.join(destino, `${f}.js`), `RF_FAIXAS[${JSON.stringify(f)}]=${JSON.stringify(b64(`musicas/${f}.mp3`))};\n`);
  console.log(`${path.join(pasta, 'index.html')}  ${(html.length / 1048576).toFixed(1)} MB`);
}

gravar('publicar', fontesDaRede, '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>');
gravar(
  '.',
  fontesLocais,
  `<script>${ler('node_modules/three/build/three.min.js')}</script>`,
  `${PREVIA}\n<meta name="theme-color" content="#33142b">\n<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(icone).toString('base64')}">
<link rel="manifest" href="manifesto.webmanifest">
<link rel="apple-touch-icon" href="icones/180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Ritmo de Fuga">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
);

// ---------- aplicativo ----------
const LEVES = ['./', 'manifesto.webmanifest', 'icones/192.png', 'icones/512.png'];
const MANIFESTO = {
  name: 'Ritmo de Fuga',
  short_name: 'Ritmo de Fuga',
  description: 'Dirija no ritmo da música.',
  lang: 'pt-BR',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  display_override: ['fullscreen', 'standalone'],
  background_color: '#33142b',
  theme_color: '#33142b',
  categories: ['games', 'music'],
  icons: [
    { src: 'icones/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icones/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icones/512-cheio.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
};
fs.writeFileSync(path.join(RAIZ, 'manifesto.webmanifest'), JSON.stringify(MANIFESTO, null, 2) + '\n');
fs.writeFileSync(
  path.join(RAIZ, 'servico.js'),
  ler('src/servico.js')
    .toString()
    .replace('__SELO__', `${VERSAO}-${createHash('sha1').update(codigo).update(estilo).digest('hex').slice(0, 8)}`)
    .replace("'__LEVES__'", LEVES.map(x => JSON.stringify(x)).join(', '))
    .replace("'__FAIXAS__'", faixas.map(f => JSON.stringify(`faixas/${f}.js?v=${SELO}`)).join(', '))
);
