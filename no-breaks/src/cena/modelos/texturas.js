/*
 * TEXTURAS — asfalto, folhas, ruído, placas e letreiros desenhados em canvas.
 * Garante: tudo é gerado por código, sem imagem externa.
 * Nunca: depende da fase.
 */
import { sorteio } from '../../nucleo/sorteio.js';
import { tela } from './cenario.js';
const T = /** @type {any} */ (globalThis).THREE;

/** Recorte sem borda escura: pinta de `base` o que é transparente. */
const recorte = (c, base) => {
  const g = c.getContext('2d'),
    d = g.getImageData(0, 0, c.width, c.height),
    k = new T.Color(base),
    o = new Uint8Array(d.data.length);
  for (let i = 0; i < o.length; i += 4) {
    const a = d.data[i + 3],
      f = a / 255;
    o[i] = d.data[i] * f + k.r * 255 * (1 - f);
    o[i + 1] = d.data[i + 1] * f + k.g * 255 * (1 - f);
    o[i + 2] = d.data[i + 2] * f + k.b * 255 * (1 - f);
    o[i + 3] = a;
  }
  const t = new T.DataTexture(o, c.width, c.height, T.RGBAFormat);
  t.encoding = T.sRGBEncoding;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
const folha = (g, x, y, a, l, w, c) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(l * 0.5, -w, l, 0);
  g.quadraticCurveTo(l * 0.5, w, 0, 0);
  g.fill();
  g.restore();
};
export const texturas = () => {
  const R = sorteio(42),
    cz = v => `rgb(${v | 0},${v | 0},${(v * 0.92) | 0})`;
  const [a, ga] = tela(512, 256);
  for (let i = 0; i < 74; i++) {
    const x = 8 + i * 6.7,
      l = 118 * Math.sin(Math.min(1, (i + 6) / 40) * 1.57) * (1 - 0.55 * (i / 74) ** 3);
    for (const s of [-1, 1]) folha(ga, x, 128, s * (1.15 - i * 0.006), l + R() * 8, 5.5, cz(165 + R() * 90));
  }
  ga.fillStyle = cz(235);
  ga.fillRect(0, 125, 505, 6);
  const [b, gb] = tela(256, 256);
  for (let i = 0; i < 190; i++) {
    const an = R() * 6.283,
      r = Math.sqrt(R()) * 92;
    folha(
      gb,
      128 + Math.cos(an) * r,
      128 + Math.sin(an) * r,
      R() * 6.283,
      26 + R() * 14,
      8 + R() * 3,
      cz(110 + (i / 190) * 130 + R() * 20)
    );
  }
  const [c, gc] = tela(256, 128);
  for (let i = 0; i < 130; i++) {
    const u = R() * 2 - 1,
      x = 128 + u * 62,
      h = (124 - Math.abs(u) * 62) * (0.55 + R() * 0.45),
      d = u * 58 + (R() - 0.5) * 22,
      l = 2.6 + R() * 2.4;
    gc.fillStyle = cz(95 + (i / 130) * 120 + R() * 40);
    gc.beginPath();
    gc.moveTo(x - l / 2, 0);
    gc.quadraticCurveTo(x - l / 2, h * 0.6, x + d, h);
    gc.quadraticCurveTo(x + l / 2, h * 0.6, x + l / 2, 0);
    gc.fill();
  }
  // folha larga de bananeira: nervura no meio, veios inclinados e rasgos que o vento abre
  const [lg, gl] = tela(512, 192);
  for (let i = 0; i < 64; i++) {
    const u = (i + 0.5) / 64,
      l = 92 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.03) ** 0.72) ** 0.55;
    for (const s of [-1, 1]) {
      if (R() < 0.07) continue; // rasgo
      const x = 6 + i * 7.8,
        incl = 16 + u * 14,
        corte = R() < 0.18 ? 0.8 + R() * 0.12 : 1;
      gl.fillStyle = cz(150 + 62 * Math.abs(Math.sin(i * 0.9)) + R() * 34);
      gl.beginPath();
      gl.moveTo(x, 96);
      gl.lineTo(x + 8.6, 96);
      gl.lineTo(x + 8.4 + incl, 96 + s * l * corte);
      gl.lineTo(x + incl, 96 + s * l * corte * 0.99);
      gl.fill();
    }
  }
  gl.fillStyle = cz(250);
  gl.beginPath();
  gl.moveTo(0, 91);
  gl.lineTo(508, 95);
  gl.lineTo(508, 97);
  gl.lineTo(0, 101);
  gl.fill();
  // ruído ladrilhável: r nuvem larga, g grão fino, b veios (rachaduras), a nuvem média
  const N = 256,
    d = new Uint8Array(N * N * 4),
    malha = (n, s) => {
      const r = sorteio(s),
        v = Float32Array.from({ length: n * n }, r);
      return (x, y) => {
        const X = x * n,
          Y = y * n,
          i = Math.floor(X),
          j = Math.floor(Y),
          u = X - i,
          w = Y - j,
          f = u * u * (3 - 2 * u),
          g = w * w * (3 - 2 * w),
          q = (p, k) => v[(k % n) * n + (p % n)];
        return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g;
      };
    };
  const L = [4, 8, 16, 32, 64].map((n, i) => malha(n, n + i)),
    L2 = [8, 16, 32, 64, 128].map((n, i) => malha(n, n * 3 + i)),
    V = [5, 11, 23].map((n, i) => malha(n, n * 7 + i)),
    rr = sorteio(77);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i / N,
        y = j / N,
        k = (j * N + i) * 4,
        f = m => m.reduce((s, g, o) => s + g(x, y) / 2 ** (o + 1), 0) / 0.97;
      d[k] = f(L) * 255;
      d[k + 1] = rr() * 255;
      const ve = Math.min(...V.map((g, o) => Math.abs(g(x, y) - 0.5) * (1.5 + o * 0.6)));
      d[k + 2] = 255 * (1 - Math.min(1, ve * 14));
      d[k + 3] = f(L2) * 255;
    }
  const ru = new T.DataTexture(d, N, N, T.RGBAFormat);
  ru.wrapS = ru.wrapT = T.RepeatWrapping;
  ru.generateMipmaps = true;
  ru.minFilter = T.LinearMipmapLinearFilter;
  ru.magFilter = T.LinearFilter;
  ru.anisotropy = 8;
  ru.needsUpdate = true;
  const [e, ge] = tela(128, 128),
    gr = ge.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(0.55, 'rgba(0,0,0,.72)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ge.fillStyle = gr;
  ge.fillRect(0, 0, 128, 128);
  const [o, go] = tela(256, 256);
  go.fillStyle = '#000';
  go.filter = 'blur(3px)';
  for (let i = 0; i < 26; i++) {
    const an = R() * 6.283,
      q = R() ** 0.7 * 82;
    go.beginPath();
    go.ellipse(128 + Math.cos(an) * q, 128 + Math.sin(an) * q, 14 + R() * 34, 12 + R() * 26, R() * 3, 0, 7);
    go.fill();
  }
  return {
    fronde: recorte(a, '#b0b0a2'),
    folhas: recorte(b, '#a0a094'),
    capim: recorte(c, '#b8b8a9'),
    larga: recorte(lg, '#a6a698'),
    ruido: ru,
    sombra: new T.CanvasTexture(e),
    mancha: new T.CanvasTexture(o)
  };
};
/**
 * O que se vê de uma roda depressa demais para contar os raios: em cima, o disco; embaixo, uma faixa para a banda do pneu.
 * As manchas são irregulares de propósito: é por elas que o olho percebe o giro. @param {string} aro cor do aro @param {number|string} raios
 */
export const borraoDaRoda = (aro, raios) => {
  const N = 256,
    [c, g] = tela(N, N + 36),
    R = sorteio(19),
    cheio = typeof raios === 'string',
    m = N / 2;
  g.save();
  g.beginPath();
  g.arc(m, m, m, 0, 7);
  g.clip();
  // perto do cubo os raios se juntam; perto do aro sobra vão, e se vê o escuro de trás
  const cobre = g.createRadialGradient(m, m, m * 0.12, m, m, m),
    k = new T.Color(aro),
    tinta = (f, al) => `rgba(${[k.r, k.g, k.b].map(v => Math.round(Math.min(1, v * f) * 255)).join()},${al})`;
  if (cheio) {
    cobre.addColorStop(0, tinta(1, 1));
    cobre.addColorStop(1, tinta(0.92, 0.96));
  } else {
    cobre.addColorStop(0, tinta(0.95, 0.95));
    cobre.addColorStop(0.35, tinta(0.8, 0.62));
    cobre.addColorStop(0.82, tinta(0.7, 0.34));
    cobre.addColorStop(0.9, tinta(1.05, 0.95));
    cobre.addColorStop(1, tinta(0.8, 0.9));
  }
  g.fillStyle = cobre;
  g.fillRect(0, 0, N, N);
  // rastros dos raios: setores que começam nítidos e somem para trás, desiguais entre si
  const n = cheio ? 6 : Number(raios) > 8 ? 7 : Number(raios);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      f = 0.45 + 0.55 * R();
    for (let j = 0; j < 14; j++) {
      g.fillStyle = cheio ? `rgba(0,0,0,${(0.05 * f * (14 - j)) / 14})` : tinta(1.25, (0.17 * f * (14 - j)) / 14);
      g.beginPath();
      g.moveTo(m, m);
      g.arc(m, m, m * 0.86, a + j * 0.06, a + (j + 1) * 0.06 + 0.02);
      g.fill();
    }
  }
  // o céu refletido: um brilho largo de um lado só
  g.fillStyle = 'rgba(255,255,255,.16)';
  g.beginPath();
  g.moveTo(m, m);
  g.arc(m, m, m * 0.94, 0.4, 1.5);
  g.fill();
  g.fillStyle = aro;
  g.beginPath();
  g.arc(m, m, m * 0.2, 0, 7);
  g.fill();
  g.restore();
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${R() < 0.6 ? '190,190,200' : '0,0,0'},${0.05 + R() * 0.2})`;
    g.fillRect(R() * N, N + 2, 6 + R() * 46, 34);
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
};
/** Sinal de trânsito: 'limite' ou 'curva'. */
export const sinal = tipo => {
  const [c, g] = tela(256, 256);
  g.translate(128, 128);
  if (tipo === 'limite') {
    g.fillStyle = '#d11f26';
    g.beginPath();
    g.arc(0, 0, 122, 0, 7);
    g.fill();
    g.fillStyle = '#f6f3ea';
    g.beginPath();
    g.arc(0, 0, 96, 0, 7);
    g.fill();
    g.fillStyle = '#16161a';
    g.font = '800 128px "Barlow Condensed", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('80', 0, 8);
  } else {
    g.rotate(Math.PI / 4);
    g.fillStyle = '#16161a';
    g.fillRect(-86, -86, 172, 172);
    g.fillStyle = '#f4b81c';
    g.fillRect(-79, -79, 158, 158);
    g.rotate(-Math.PI / 4);
    g.strokeStyle = '#16161a';
    g.lineWidth = 19;
    g.beginPath();
    g.moveTo(-22, 62);
    g.quadraticCurveTo(-24, -8, 22, -26);
    g.stroke();
    g.fillStyle = '#16161a';
    g.beginPath();
    g.moveTo(58, -42);
    g.lineTo(12, -58);
    g.lineTo(26, 4);
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  return t;
};
/** Placa com texto; devolve {textura, pinta(texto)}. */
export const letreiro = (w, h, cor1, fundo, fonte = '800') => {
  const [c, g] = tela(1024, Math.round((1024 * h) / w)),
    t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  const pinta = (s, sub = '') => {
    const H = c.height;
    g.fillStyle = fundo;
    g.fillRect(0, 0, 1024, H);
    g.strokeStyle = cor1;
    g.lineWidth = H * 0.03;
    g.beginPath();
    /** @type {any} */ (g).roundRect?.(H * 0.06, H * 0.06, 1024 - H * 0.12, H * 0.88, H * 0.08);
    g.stroke();
    g.fillStyle = cor1;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let f = H * (sub ? 0.46 : 0.64);
    do {
      g.font = `${fonte} ${f}px "Barlow Condensed", sans-serif`;
      f -= 4;
    } while (g.measureText(s).width > 1024 - H * 0.4);
    g.fillText(s, 512, H * (sub ? 0.4 : 0.54));
    if (sub) {
      g.font = `600 ${H * 0.2}px Barlow, sans-serif`;
      g.fillText(sub, 512, H * 0.76);
    }
    t.needsUpdate = true;
  };
  return { textura: t, pinta };
};
