/*
 * QUADRO — a tela de recordes: as cinco melhores corridas de cada configuração, metas e níveis.
 * Garante: só mostra corridas feitas neste aparelho, e diz isso.
 * Nunca: mostra nomes ou pontos de outras pessoas.
 */
import { $, G, num } from './estado.js';
import { nomeDaNota } from '../dados/recordes.js';
import { FASES, MODOS } from '../jogo/fases.js';
import { ESCADAS } from '../jogo/objetivos.js';
import { PRONTAS } from '../musica/prontas.js';
import { ULTIMO, nivelDe, premioDo, tituloDo } from '../jogo/carteira.js';

/** Nome legível de uma chave de recorde. @param {string} k */
export function nomeDaChave(k) {
  const [resto, modo] = [k.slice(0, k.lastIndexOf('/')), k.slice(k.lastIndexOf('/') + 1)],
    [base, setas] = resto.split('×'),
    fuga = /^fp\d+:([^:#]+)(?::([^#]*))?(?:#(\d+))?$/.exec(base),
    musica = id => PRONTAS.find(p => p.id === id)?.nome || 'Asfalto Quente';
  let nome;
  if (fuga)
    nome = `Fuga Perfeita · ${fuga[1] === 'sua' ? fuga[2] || 'sua música' : musica(fuga[1])}${fuga[3] ? ` · pista nº ${fuga[3]}` : ''}`;
  else {
    const [id, ...m] = base.split(':'),
      f = FASES.find(x => x.id === id);
    nome = `${f ? f.nome : id}${m.length ? ` · ${m[0] === 'p' ? musica(m[1]) : m.join(':')}` : ''}`;
  }
  return `${nome} · ${MODOS[modo] || modo}${setas ? (setas === '2' ? ' · mais setas' : ' · menos setas') : ''}`;
}
const item = (tag, texto, classe = '') => {
  const e = document.createElement(tag);
  e.textContent = texto;
  if (classe) e.className = classe;
  return e;
};
function desenhar() {
  const chaves = Object.keys(G.quadro).reverse();
  $('qLista').replaceChildren(
    ...(chaves.length
      ? chaves.map(k => {
          const d = document.createElement('details'),
            s = item('summary', nomeDaChave(k)),
            o = document.createElement('ol');
          s.append(item('b', num(G.quadro[k][0].pontos), 'num'));
          for (const m of G.quadro[k]) {
            const li = item('li', '');
            li.append(
              item('b', num(m.pontos), 'num'),
              item(
                'span',
                [
                  m.nota ? `nota ${nomeDaNota(m.nota)}` : 'foi pego',
                  m.precisao ? `${m.precisao}%, combo ${m.combo}` : '',
                  m.quando ? new Date(m.quando).toLocaleDateString('pt-BR') : ''
                ]
                  .filter(Boolean)
                  .join(' · ')
              )
            );
            o.append(li);
          }
          d.append(s, o);
          return d;
        })
      : [item('p', 'Nenhuma corrida ainda. A primeira que você terminar aparece aqui.')])
  );
  $('qMetas').replaceChildren(
    ...ESCADAS.flat().map(o => item('li', `${o.texto} · ${o.fichas} fichas`, G.metas.includes(o.id) ? 'sim' : ''))
  );
  const n = nivelDe(G.xp);
  $('qNivel').textContent = `Você é ${tituloDo(n)}, nível ${n} de ${ULTIMO}.`;
  $('qNiveis').replaceChildren(
    ...Array.from({ length: ULTIMO - 1 }, (_, i) => item('li', `Nível ${i + 2}: ${premioDo(i + 2)?.nome}`, i + 2 <= n ? 'sim' : ''))
  );
}

/** Liga os elementos da página a este módulo. */
export function iniciar() {
  $('verQuadro').onclick = () => {
    desenhar();
    $('quadro').showModal();
  };
  $('qFechar').onclick = () => $('quadro').close();
}
