/*
 * TEMPO (teste) — chuva e noite: onde podem acontecer, quanto duram e que não mexem na pista.
 */
import { RF } from './rf.js';
import { chuvaEm, luzEm, molhadoEm, podeChover, sortearChuva } from '../src/cena/tempo.js';
let ruins = 0;
const conferir = (ok, frase) => {
  if (!ok) ruins++;
  console.log(ok ? 'ok  ' : 'ERRO', frase);
};
const r = RF.sorteio(3),
  fase = id => RF.FASES.find(f => f.id === id);
for (const f of RF.FASES) {
  const v = Array.from({ length: 2000 }, () => sortearChuva(f, 88, r)),
    c = v.filter(Boolean),
    dura = c.map(q => q.ate - q.de);
  if (f.regiao === 'deserto' || f.regiao === 'neve' || f.clima === 'chuva')
    conferir(!c.length && !podeChover(f), `${f.id}: sem pancada sorteada`);
  else
    conferir(
      c.length > 850 && c.length < 1150 && Math.min(...dura) >= 27 && Math.max(...dura) <= 33 && c.every(q => q.de >= 9 && q.ate <= 79),
      `${f.id}: chove em ${((c.length / v.length) * 100).toFixed(0)}% das corridas, de ${Math.min(...dura).toFixed(0)} a ${Math.max(...dura).toFixed(0)} s`
    );
  const noite = f.regiao === 'serra' || f.regiao === 'centro' || f.id === 'neve2';
  conferir(noite === luzEm(f, 60, 150) >= 2.99, `${f.id}: em 1 min, céu em ${luzEm(f, 60, 150).toFixed(2)}${noite ? ' (noite)' : ''}`);
  if (noite && f.regiao !== 'neve')
    conferir(luzEm(f, 0, 150) < 1 && luzEm(f, 30, 150) < 2 && luzEm(f, 140, 150) === 3, `${f.id}: começa no pôr do sol e segue noite`);
}
{
  const f = fase('litoral1'),
    c = { de: 20, ate: 50 };
  conferir(!chuvaEm(f, c, 19) && chuvaEm(f, c, 35) === 1 && !chuvaEm(f, c, 50), 'a chuva começa e para na hora');
  conferir(molhadoEm(f, c, 52) > 0.5 && !molhadoEm(f, c, 70), 'o asfalto seca depois da chuva');
  conferir(chuvaEm(fase('centro2'), null, 5) === 1, 'no Temporal chove a pista inteira');
  conferir(sortearChuva(f, 40, () => 0) === null, 'música curta demais não chove');
}
console.log('problemas:', ruins);
