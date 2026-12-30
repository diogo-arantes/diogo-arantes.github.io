# Ritmo de Fuga

Jogo de ritmo e perseguição em 3D para navegador, em português. Uma página e um arquivo por música, sem servidor.

**Para jogar:** abra `index.html` no navegador, com a pasta `faixas` ao lado. Não precisa instalar nada nem estar na internet (só o YouTube precisa).
**Para hospedar:** suba esta pasta inteira como `ritmo-de-fuga`. O site usa `index.html`, `faixas/`, `icones/`, `manifesto.webmanifest`, `servico.js` e `ritmo-de-fuga.jpg` (a imagem que o WhatsApp mostra no link); o resto é o código. Sem `faixas/`, só toca o tema de cada pista.
**Endereço:** `https://hotflame.com.br/ritmo-de-fuga`. Se mudar, troque `SITE` em `src/compartilhar/desafio.js` e em `ferramentas/montar.js`.

O relatório desta versão está em `RELATORIO.html`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | instala as ferramentas (uma vez) |
| `npm run montar` | gera `index.html`, `faixas/`, `manifesto.webmanifest` e `servico.js` (para hospedar) e `publicar/` (versão do chat: fontes e three.js da rede) |
| `npm run testar` | testes do núcleo, no Node: pistas, música, polícia, metas, desafio, recordes (3 min; precisa também de Python com numpy e scipy, e ffmpeg) |
| `npm run telas` | testes de tela, em navegador de verdade (1 h; precisa de `pip install playwright pillow numpy`, `playwright install chromium` e ffmpeg) |
| `npm run relatorio` | refaz `RELATORIO.md` e `RELATORIO.html` com o resultado dos testes |
| `npm run conferir` | procura nome não declarado ou sem uso |
| `npm run formatar` | formata o código |
| `npm run musicas` | produz de novo os MP3 (Python com numpy, scipy, numba e ffmpeg) |

## Onde está cada coisa

| Área | Arquivos |
|---|---|
| 1. Laço do jogo | `app/laco.js`, `app/partida.js`, `app/corrida.js` |
| 2. Sincronia musical | `musica/` (compor, ouvir, fft, espectro, compasso, forma, marcada, prontas, corte), `som/` (som, video, previa), `app/youtube.js`, `jogo/intensidade.js` |
| 3. Pistas e obstáculos | `jogo/pista.js`, `jogo/tracado.js`, `jogo/validador.js`, `jogo/fuga-perfeita.js`, `jogo/fases.js` |
| 4. Física e controles | `jogo/partida.js`, `app/entrada.js` |
| 5. Pontos e progressão | `jogo/partida.js`, `jogo/objetivos.js`, `jogo/carteira.js`, `jogo/colecao.js` |
| 6. Imagem e efeitos | `cena/` (mundo, tempo, policia, prisao, camera, final, regiao-neve, regiao-futuro, regiao-mata, modelos), `app/efeitos.js` |
| 7. Telas, menus e painel | `app/casa.js`, `menu.js`, `amostra.js`, `painel.js`, `tutorial.js`, `fim.js`, `caixa.js`, `quadro.js`, `garagem.js`, `ajustes.js`, `voltar.js`, `estilo/` |
| 8. Compartilhamento | `compartilhar/` (marcos, cartao, desafio, arquivo), `app/mandar.js` |
| 9. Dados e métricas | `app/estado.js`, `dados/` (recordes, metricas) |
| 10. Aplicativo e aparelho | `app/instalar.js`, `servico.js`, `app/diagnostico.js`, `ferramentas/icones.py` |

Tudo em `src/`. As músicas ficam em `musicas/`, a montagem em `ferramentas/` e os testes em `testes/` (os de tela em `testes/navegador/`).

## Música do YouTube

- O player do YouTube só funciona com o jogo hospedado (http ou https), não em arquivo aberto do disco nem dentro do Claude.
- **Ritmo em silêncio:** ao abrir um link, `som/previa.js` procura a música pelo título no catálogo público do Deezer, baixa os 30 s de prévia oficial e acha o andamento com `musica/ouvir.js`. Não pede microfone nem tela e nada toca. A prévia fica só na memória.
- **Largada:** nenhum navegador deixa a página ouvir o player do YouTube, então falta saber em que instante do vídeo cai a batida. Logo depois do link, a pessoa toca 8 vezes no ritmo; se o catálogo não tiver a música, ou se o vídeo for outra versão dela, são 15 (`TOQUES`, em `app/youtube.js`). Os toques nunca são recusados nem pedidos de novo: `marcaDosToques`, em `musica/marcada.js`, tira deles a melhor grade possível.
- **Reserva:** o YouTube não deixa guardar o vídeo no aparelho. Ao escolher o vídeo, e de novo ao fim de cada corrida, o jogo faz o player baixar 25 s à frente (`RESERVA`, em `som/video.js`) e o deixa parado no começo. Se ainda faltar na largada, aparece a contagem de 5 s (`CONTAGEM`, em `som/som.js`). Vale enquanto a página fica aberta; se a rede cair no meio, para uma vez, junta 12 s e volta com contagem. Paradas de até 160 ms não congelam o jogo.
- **O vídeo nunca aparece.** As regras do YouTube pedem player visível, com 200 × 200 px ou mais; em site público, escondê-lo pode levar o YouTube a bloquear o player.

## Aplicativo

- `servico.js` (feito de `src/servico.js`) guarda a página e as músicas já ouvidas. Com internet, a página é sempre a mais nova; instalado, ele baixa todas as músicas. Só funciona em https.
- O endereço de cada faixa leva um selo que muda quando alguma música muda (`rf-faixas`, na página).

## Como o jogo lê uma MP3

Só o navegador trabalha, sem servidor e sem pedir toques. Leva uns segundos.

1. `espectro.js` mede, 100 vezes por segundo, os ataques em três faixas (grave, meio, agudo), o timbre e as notas.
2. `compasso.js` acha o andamento, segue a batida do começo ao fim e decide onde cai o "1" pelo baixo, pelas trocas de acorde e pela caixa.
3. `forma.js` divide a música em partes, marca o refrão (`quedas`) e as viradas rápidas (`repiques`).
4. `ouvir.js` junta tudo numa `Musica`: cada seta cai sobre um ataque que está no áudio.

`node testes/ouvido.js` mede o motor contra 30 músicas com gabarito exato. Mexeu nele? Aumente `GRADE`, em `app/musicas.js`, para as músicas já guardadas serem lidas de novo.

## Música que responde

- O jogo sempre abre com som. `app/abertura.js` carrega a música e espera o toque para entrar, porque o navegador só libera som depois de um toque.
- Acertos dão um sopro de brilho na música (`abrir`); só batidas a abafam (`abafar`): `som/som.js`. O andamento e o volume dela nunca mudam, porque é por ela que a mão se guia.
- O carro só derrapa quando a seta é segurada por mais de 0,2 s (`der`, em `cena/mundo.js`); toque atrasado não vira segunda troca de faixa (`ATRASO`, em `jogo/partida.js`).
- Se a música acabar antes da chegada, ela para e a estrada corre 30% mais rápido: `ARRANCADA`, em `som/som.js`.

## Estrada

- `jogo/tracado.js` desenha curvas, ladeiras e túneis nos compassos da música; `REGIAO` diz quanto de cada uma tem em cada região. Deserto não tem túnel.
- É só o chão: setas, obstáculos e tempo não mudam. Nos saltos a estrada é reta, e no alto de uma ladeira ainda se vê a seta a mais de um segundo.

## Noite e chuva

- **Noite:** cidade (`centro`) e campo (`serra`) começam no pôr do sol e escurecem em 60 s: `ANOITECE`, em `jogo/fases.js`. As cores de cada hora estão em `MOMENTOS`, em `cena/regioes.js`. Postes, janelas e faróis acendem pela luz do céu (`luzNoite`, em `cena/shaders.js`).
- **Chuva:** `cena/tempo.js` sorteia, a cada largada, se chove (`CHANCE`, 50%), quando e por quanto tempo (`DURA`, 27 a 33 s). Deserto e neve nunca têm; o Temporal chove inteiro.
- As duas são só cenário: não mudam pista, pontos nem desafio.

## Caminho dos dados

`Musica → gerarPista → Pista → Partida → avisos → app (som, cena, painel)`

- **`Musica`** (`src/musica/compor.js`) é a única descrição do ritmo: batidas, golpes, viradas, `repiques` e refrões (`quedas`).
- **`Partida`** (`src/jogo/partida.js`) é a única fonte de pontos, colisões, chefe e itens. Depende só do tempo recebido.
- **`Som.tempo()`** é o único relógio da corrida.
- **`G`** (`src/app/estado.js`) é o único dado salvo; **`jogo`**, no mesmo arquivo, é o único estado compartilhado entre telas.
- **`Corrida`** (`src/app/corrida.js`) junta tudo o que uma partida precisa. Tentar de novo é usar o mesmo objeto.
- **`Config`** (`src/jogo/fuga-perfeita.js`) descreve uma Fuga Perfeita: versão, música, semente, dificuldade e setas. A mesma Config dá sempre a mesma pista.
- **Passeio** nunca tem polícia, nem chefe. Nos outros modos a polícia fica sempre atrás do carro; a sirene cresce com a proximidade (`perigo`, em `som/som.js`).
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
| cena da prisão | `cena/prisao.js`; as pessoas, `cena/modelos/boneco.js` |
| nitro e voo | `NITRO` e `NO_CEU`, em `jogo/partida.js` |
| curvas, ladeiras e túneis | `REGIAO`, em `jogo/tracado.js` |
| polícia | quanto cada erro aproxima: `regua` em `jogo/fases.js` e `DRENO` em `jogo/fuga-perfeita.js`; quantas viaturas: `jogo/intensidade.js`; imagem: `cena/policia.js` |
| música das telas de menu | `app/tema.js` (volume) e `LACO`, em `musica/corte.js` (trecho); o áudio é `musicas/abertura.mp3` |
| música da primeira corrida | `PRIMEIRA`, em `app/musicas.js` |
| pôr uma gravação de fora no jogo | `node ferramentas/ouvir-faixa.js`, que mede a batida e grava a grade |
| velocidade da estrada | `cena/velocidade.js` |
| fim de cinema de cada região | `cena/final.js` |
| altura da área de pulo | `PULO_ATE`, em `app/entrada.js`, e `#zonas` em `estilo/corrida.css` |
| buzinas | som: `buzina` em `som/som.js`; lista: `jogo/colecao.js` |
| imagem do link | `ritmo-de-fuga.jpg`, 1200 × 630 |
| chefe | vida e momento: passo 11 de `jogo/pista.js`; dano: `#ferir` em `jogo/partida.js`; forma: `cena/modelos/veiculos.js` |
| nova música | função em `musicas/lado_b.py`, com a seção Chegada de 3 a 9 s antes do fim, uma linha em `PRONTAS` (`musica/prontas.js`) e, se passar de 90 s, o corte em `musica/corte.js` |

Cada arquivo começa dizendo o que garante e o que nunca faz.
