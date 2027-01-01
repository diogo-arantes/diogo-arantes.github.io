/*
 * DIAGNOSTICO — testa o aparelho na cena mais pesada e mostra fluidez, som e carregamento numa lista que cabe num print.
 * Garante: mede o jogo de verdade, com a imagem que a pessoa usa; nada é enviado.
 * Nunca: muda a imagem sem a pessoa apertar o botão.
 */
import { $, G, faseDe, jogo, mundo, niveis, noMenu, salvar } from './estado.js';
import { ligarSom } from './audio.js';
import { vitrine } from './menu.js';

/** Segundos medidos, depois de um de aquecimento. */ const DURA = 8;
const ORDEM = ['alta', 'media', 'leve'];
const NOME = { alta: 'Alta', auto: 'Automática', media: 'Média', leve: 'Leve' };
let vez = 0;
/** ms da abertura da página até o jogo responder */ let abriu = 0;

const placa = () => {
  const gl = mundo.r.getContext(),
    e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 80);
};
const navegador = () => {
  const u = navigator.userAgent,
    n = /Edg\//.test(u)
      ? 'Edge'
      : /SamsungBrowser/.test(u)
        ? 'Samsung'
        : /Firefox|FxiOS/.test(u)
          ? 'Firefox'
          : /Chrome|CriOS/.test(u)
            ? 'Chrome'
            : 'Safari',
    s = /Android [\d.]+/.exec(u)?.[0] || (/iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Linux');
  return `${n}, ${s}`;
};
/** Mede o tempo entre quadros. @param {(parte:number)=>void} aoAndar @param {()=>boolean} valendo @returns {Promise<number[]>} */
const medir = (aoAndar, valendo) =>
  new Promise(ok => {
    const v = [];
    let ant = 0,
      ini = 0;
    const passo = t => {
      if (!valendo()) return ok([]);
      ini = ini || t;
      if (ant && t - ini > 1000) v.push(t - ant);
      ant = t;
      aoAndar(Math.min(1, (t - ini) / 1000 / (DURA + 1)));
      t - ini > (DURA + 1) * 1000 ? ok(v) : requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });

async function testar() {
  if (!noMenu()) return;
  const esta = ++vez,
    valendo = () => vez === esta && $('diagnostico').open;
  $('painel').close();
  $('diagnostico').showModal();
  $('diaLista').replaceChildren();
  $('diaUsar').hidden = $('diaCopiar').hidden = true;
  $('diaDica').textContent = '';
  $('diaTxt').textContent = 'Medindo por 9 segundos. Deixe a tela parada.';
  const som = ligarSom(),
    antes = performance.now();
  vitrine(faseDe('futuro2'));
  const montou = performance.now() - antes,
    q = await medir(v => {
      $('diaBarra').style.transform = `scaleX(${v.toFixed(3)})`;
    }, valendo);
  if (!q.length) return;
  const o = [...q].sort((a, b) => a - b),
    media = 1000 / (q.reduce((a, b) => a + b, 0) / q.length),
    pior = 1000 / o[Math.floor(o.length * 0.99)],
    presos = q.filter(x => x > 50).length,
    c = som.ctx,
    atraso = Math.round(((c.outputLatency || 0) + (c.baseLatency || 0)) * 1000),
    bom = media >= 50 && pior >= 24,
    /** @type {[string,string][]} */ linhas = [
      ['Fluidez', `${media.toFixed(0)} quadros por segundo`],
      ['Pior momento', `${pior.toFixed(0)} quadros por segundo`],
      ['Travadas', `${presos} em ${DURA} s`],
      ['Imagem', `${NOME[G.qualidade]}, ${mundo.rt.width} × ${mundo.rt.height}`],
      ['Montar a pista', `${Math.round(montou)} ms`],
      ['Abrir o jogo', `${(abriu / 1000).toFixed(1)} s`],
      [
        'Atraso do som',
        atraso ? `${atraso} ms, ajuste em ${Math.round(G.ajuste)} ms` : `não informado, ajuste em ${Math.round(G.ajuste)} ms`
      ],
      ['Placa de vídeo', placa()],
      ['Tela', `${innerWidth} × ${innerHeight}, densidade ${(devicePixelRatio || 1).toFixed(1)}`],
      ['Navegador', navegador()],
      ['Versão', /** @type {any} */ (document.querySelector('meta[name="rf-versao"]'))?.content || 'de teste']
    ];
  $('diaTxt').textContent = bom
    ? 'Este aparelho roda bem.'
    : media >= 30
      ? 'Dá para jogar, mas não está liso.'
      : 'Está pesado para este aparelho.';
  $('diaLista').replaceChildren(
    ...linhas.flatMap(([a, b]) => {
      const t = document.createElement('dt'),
        d = document.createElement('dd');
      t.textContent = a;
      d.textContent = b;
      return [t, d];
    })
  );
  const agora = G.qualidade === 'auto' ? ORDEM[2 - mundo.nivel] : G.qualidade,
    menor = ORDEM[ORDEM.indexOf(agora) + 1];
  if (!bom && menor) {
    $('diaDica').textContent = `Com a imagem ${NOME[menor]} deve ficar mais liso.`;
    $('diaUsar').textContent = `Usar imagem ${NOME[menor]}`;
    $('diaUsar').hidden = false;
    $('diaUsar').onclick = () => {
      G.qualidade = menor;
      mundo.qualidade(niveis[menor]);
      salvar();
      testar();
    };
  } else $('diaDica').textContent = 'Mande um print desta tela se algo estiver estranho.';
  $('diaCopiar').hidden = false;
  $('diaCopiar').onclick = async () => {
    try {
      await navigator.clipboard.writeText(linhas.map(l => l.join(': ')).join('\n'));
      $('diaDica').textContent = 'Copiado.';
    } catch {
      $('diaDica').textContent = 'Não consegui copiar. Tire um print.';
    }
  };
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  abriu = performance.now();
  $('diagnosticar').onclick = testar;
  $('diaFechar').onclick = () => $('diagnostico').close();
  $('diagnostico').addEventListener('close', () => {
    vez++;
    if (jogo.estado === 'menu') vitrine();
  });
}
