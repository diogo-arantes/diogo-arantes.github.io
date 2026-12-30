/*
 * FFT — transformada rápida com janela de Hann, a base de tudo o que lê som.
 * Garante: funciona igual em qualquer aparelho, sem alocar memória a cada chamada.
 * Nunca: interpreta o que mediu.
 */

/** FFT real de N potência de 2; devolve função que escreve magnitudes (N/2) em `saida`. */
export const criarFFT = N => {
  const cos = new Float32Array(N / 2),
    sen = new Float32Array(N / 2),
    jan = new Float32Array(N),
    rev = new Uint32Array(N),
    re = new Float32Array(N),
    im = new Float32Array(N),
    bits = Math.log2(N);
  for (let i = 0; i < N; i++) {
    let x = 0;
    for (let b = 0; b < bits; b++) x |= ((i >> b) & 1) << (bits - 1 - b);
    rev[i] = x;
    jan[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    if (i < N / 2) {
      cos[i] = Math.cos((2 * Math.PI * i) / N);
      sen[i] = -Math.sin((2 * Math.PI * i) / N);
    }
  }
  return (x, ini, saida) => {
    for (let i = 0; i < N; i++) {
      const j = rev[i];
      re[i] = (x[ini + j] || 0) * jan[j];
      im[i] = 0;
    }
    for (let t = 2; t <= N; t *= 2)
      for (let h = t / 2, p = N / t, i = 0; i < N; i += t)
        for (let j = 0; j < h; j++) {
          const a = i + j,
            b = a + h,
            c = cos[j * p],
            s = sen[j * p],
            xr = re[b] * c - im[b] * s,
            xi = re[b] * s + im[b] * c;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
    for (let i = 0; i < N / 2; i++) saida[i] = Math.hypot(re[i], im[i]);
  };
};
