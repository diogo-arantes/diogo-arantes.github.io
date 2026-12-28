/*
 * ARQUIVO — entrega um arquivo feito no jogo: baixar, compartilhar pelo aparelho ou copiar texto.
 * Garante: funciona aberto do disco, hospedado e dentro do claude.ai, onde a página precisa de permissão para baixar.
 * Nunca: envia para servidor nenhum.
 */

/** @param {File} arq @returns {Promise<string>} vazio se deu certo, ou a frase para a pessoa */
export async function baixar(arq) {
  const claude = /** @type {any} */ (globalThis).claude;
  if (claude?.use) {
    try {
      const downloads = await claude.use('downloads');
      if (!downloads) return 'Nesta página não dá para baixar. Na versão que você tem em arquivo, dá.';
      await downloads.save({ filename: arq.name, data: arq });
      return '';
    } catch {
      return 'O arquivo não foi baixado.';
    }
  }
  const a = document.createElement('a'),
    url = URL.createObjectURL(arq);
  a.href = url;
  a.download = arq.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return '';
}
/** @param {File} arq */
export const podeMandar = arq => !!navigator.canShare?.({ files: [arq] });
/** Copia texto; sem permissão, deixa selecionado no campo. @param {string} texto @param {HTMLTextAreaElement} campo @returns {Promise<boolean>} */
export async function copiar(texto, campo) {
  campo.value = texto;
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    campo.focus();
    campo.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}
