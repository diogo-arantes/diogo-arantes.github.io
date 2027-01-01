/*
 * ARQUIVO — sabe se o aparelho manda imagem para outro app e copia texto.
 * Garante: funciona aberto do disco, hospedado e dentro do claude.ai.
 * Nunca: envia para servidor nenhum.
 */

/** @param {File} arq */
export const podeMandar = arq => !!navigator.canShare?.({ files: [arq] });
/** Copia o que está no campo; sem permissão, deixa selecionado. @param {HTMLTextAreaElement} campo @returns {Promise<boolean>} */
export async function copiar(campo) {
  try {
    await navigator.clipboard.writeText(campo.value);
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
