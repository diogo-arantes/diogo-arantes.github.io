/*
 * PRINCIPAL — ponto de entrada: importa os módulos e abre a tela inicial.
 * Garante: é o único que age ao carregar; os outros módulos só declaram e esperam `iniciar`.
 * Nunca: contém lógica.
 */
import { jogo } from './estado.js';
import { abrir } from './abertura.js';
import { iniciar as ajustes } from './ajustes.js';
import { iniciar as audio } from './audio.js';
import { iniciar as batida } from './batida.js';
import { iniciar as entrada } from './entrada.js';
import { iniciar as caixa } from './caixa.js';
import { iniciar as casa } from './casa.js';
import { iniciar as garagem } from './garagem.js';
import { iniciar as mandar } from './mandar.js';
import { iniciar as quadroDeRecordes } from './quadro.js';
import { iniciar as laco, quadro } from './laco.js';
import { iniciar as menu, irMenu, vitrine } from './menu.js';
import { carregarAbertura, iniciar as musicas } from './musicas.js';
import { iniciar as partida } from './partida.js';
import { iniciar as voltar } from './voltar.js';
import { iniciar as youtube } from './youtube.js';
import { iniciar as diagnostico } from './diagnostico.js';
import { iniciar as instalar } from './instalar.js';
import { vestir } from './personalizar.js';
import './testes.js';

for (const ligar of [
  audio,
  menu,
  casa,
  youtube,
  batida,
  garagem,
  partida,
  caixa,
  mandar,
  quadroDeRecordes,
  ajustes,
  entrada,
  laco,
  voltar,
  diagnostico,
  instalar
])
  ligar();
vestir();
irMenu();
musicas(); // depois do menu pronto: já mostra a música sorteada
document.fonts?.ready.then(() => jogo.estado === 'menu' && vitrine());
requestAnimationFrame(quadro);
abrir(carregarAbertura);
