# Ritmo de Fuga

Jogo de ritmo e perseguição em 3D para navegador, em português. Uma página só, sem servidor.

**Para jogar:** abra `ritmo-de-fuga.html` no navegador. Não precisa instalar nada nem estar na internet (só o YouTube precisa).
**Para hospedar:** suba esse mesmo arquivo com o nome `index.html`. Hospedado, o jogo também gera links de desafio.

O relatório desta versão está em `RELATORIO.html`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | instala as ferramentas (uma vez) |
| `npm run montar` | gera `entrega/index.html` (autossuficiente, para hospedar) e `publicar/index.html` (fontes e three.js da rede) |
| `npm run testar` | testes do núcleo, no Node: pistas, música, polícia, metas, desafio, recordes (1 min) |
| `npm run telas` | testes de tela, em navegador de verdade (30 min; precisa de `pip install playwright pillow numpy`, `playwright install chromium` e ffmpeg) |
| `npm run relatorio` | refaz `RELATORIO.md` e `RELATORIO.html` com o resultado dos testes |
| `npm run conferir` | procura nome não declarado ou sem uso |
| `npm run formatar` | formata o código |
| `npm run musicas` | produz de novo os MP3 (Python com numpy, scipy, numba e ffmpeg) |

## Onde está cada coisa

| Área | Arquivos |
|---|---|
| 1. Laço do jogo | `app/laco.js`, `app/partida.js`, `app/corrida.js` |
| 2. Sincronia musical | `musica/` (compor, ouvir, trechos, marcada, prontas, corte), `som/` (som, video, captura), `app/detectar.js`, `jogo/intensidade.js` |
| 3. Pistas e obstáculos | `jogo/pista.js`, `jogo/validador.js`, `jogo/fuga-perfeita.js`, `jogo/fases.js` |
| 4. Física e controles | `jogo/partida.js`, `app/entrada.js` |
| 5. Pontos e progressão | `jogo/partida.js`, `jogo/objetivos.js`, `jogo/carteira.js`, `jogo/colecao.js` |
| 6. Imagem e efeitos | `cena/` (mundo, tempo, policia, camera, modelos), `app/efeitos.js` |
| 7. Telas, menus e painel | `app/casa.js`, `menu.js`, `painel.js`, `tutorial.js`, `fim.js`, `caixa.js`, `quadro.js`, `garagem.js`, `ajustes.js`, `estilo/` |
| 8. Replay e compartilhamento | `jogo/fita.js`, `compartilhar/` (replay, clipe, cartao, desafio, arquivo), `app/mandar.js` |
| 9. Dados e métricas | `app/estado.js`, `dados/` (recordes, metricas) |

Tudo em `src/`. As músicas ficam em `musicas/`, a montagem em `ferramentas/` e os testes em `testes/` (os de tela em `testes/navegador/`).

## Música do YouTube

- O player do YouTube só funciona com o jogo hospedado (http ou https), não em arquivo aberto do disco nem dentro do Claude.
- Ao abrir um link, `app/detectar.js` toca 15 s do vídeo (11 no miolo e dois pedaços de 2 s), com o player transparente e só a barra na tela, ouve pela aba (Chrome e Edge de computador) ou pelo microfone (celular e outros navegadores) e acha a batida com `musica/trechos.js`. Precisa de permissão da pessoa; sem ela, vale marcar à mão. Pela aba, a música fica muda enquanto é ouvida; pelo microfone isso é impossível, porque ele ouve o alto-falante.
- O áudio fica só na memória durante a detecção. Guarda-se apenas a grade.
- **Ocultar o vídeo:** as regras do YouTube pedem player visível, com 200 × 200 px ou mais. O botão existe na corrida; em site público, ele pode levar o YouTube a bloquear o player. Para tirar, apague `#verVideo` da página e `alternarVideo` de `app/youtube.js`.

## Noite e chuva

- **Noite:** cidade (`centro`) e campo (`serra`) começam no pôr do sol e escurecem em 60 s: `ANOITECE`, em `jogo/fases.js`. As cores de cada hora estão em `MOMENTOS`, em `cena/regioes.js`. Postes, janelas e faróis acendem pela luz do céu (`luzNoite`, em `cena/shaders.js`).
- **Chuva:** `cena/tempo.js` sorteia, a cada largada, se chove (`CHANCE`, 50%), quando e por quanto tempo (`DURA`, 27 a 33 s). Deserto nunca tem; o Temporal chove inteiro. Fica guardada na `Corrida`, para o replay repetir a mesma.
- As duas são só cenário: não mudam pista, pontos nem desafio.

## Caminho dos dados

`Musica → gerarPista → Pista → Partida → avisos → app (som, cena, painel)`

- **`Musica`** (`src/musica/compor.js`) é a única descrição do ritmo: batidas, golpes, viradas, `repiques` e refrões (`quedas`).
- **`Partida`** (`src/jogo/partida.js`) é a única fonte de pontos, colisões, chefe e itens. Depende só do tempo recebido.
- **`Som.tempo()`** é o único relógio da corrida.
- **`G`** (`src/app/estado.js`) é o único dado salvo; **`jogo`**, no mesmo arquivo, é o único estado compartilhado entre telas.
- **`Corrida`** (`src/app/corrida.js`) junta tudo o que uma partida precisa. Tentar de novo é usar o mesmo objeto.
- **`Config`** (`src/jogo/fuga-perfeita.js`) descreve uma Fuga Perfeita: versão, música, semente, dificuldade e setas. A mesma Config dá sempre a mesma pista.
- O replay (`src/compartilhar/replay.js`) refaz a corrida pelas mesmas regras, com os gestos gravados. `conferir`, em `src/jogo/fita.js`, usa a mesma ideia para validar um resultado: é a peça pronta para um ranking com servidor.
- Mudou a geração da pista? Aumente `VERSAO` em `src/jogo/pista.js`, para desafios antigos não se dizerem idênticos.

## Como mudar

| Quero | Mexo em |
|---|---|
| novo carro | `jogo/catalogo.js` (vantagem) e `cena/modelos/carros.js` (forma) |
| nova pintura | `jogo/catalogo.js` |
| nova buzina, placa ou rastro | `jogo/colecao.js` |
| onde caem as setas | `jogo/pista.js`, passo 1 |
| dificuldade | `regua` em `jogo/fases.js`; na Fuga Perfeita, também `NIVEL`, `DRENO` e o `ARCO` de `jogo/intensidade.js` |
| metas e prêmios | `jogo/objetivos.js` e `jogo/carteira.js` |
| polícia | cerco: `jogo/intensidade.js`; investidas: passo 12 de `jogo/pista.js`; imagem: `cena/policia.js` |
| chefe | vida e momento: passo 11 de `jogo/pista.js`; dano: `#ferir` em `jogo/partida.js`; forma: `cena/modelos/veiculos.js` |
| nova música | função em `musicas/faixas.py`, uma linha em `PRONTAS` (`musica/prontas.js`) e o corte em `musica/corte.js` |

Cada arquivo começa dizendo o que garante e o que nunca faz.
