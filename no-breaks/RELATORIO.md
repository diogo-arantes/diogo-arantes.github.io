# Bloco 1 de 1 — Parte 1 de 1

# Ritmo de Fuga: relatório de implementação

15 de 20 atividades homologadas nos testes, 3 implementadas com pendência declarada, 2 retiradas a pedido. 28 de 28 testes passaram. Aprovação técnica não prova retenção nem viralidade.

## Atividades

| ID | Atividade | Prioridade | Estado | O que há | Evidência | Pendência |
| --- | --- | --- | --- | --- | --- | --- |
| RF-01 | Simplificar a tela inicial | P0 | Homologada nos testes | De 49 botões visíveis para 9. Pista, carro, música e dificuldade ficaram na tela "Configurações", com a cena parada em cima. | `primeira-fuga`, `toque` | — |
| RF-02 | Entrada imediata | P0 | Homologada nos testes | JOGAR AGORA leva à corrida em um toque, sem nenhuma escolha. | `primeira-fuga` | — |
| RF-03 | Tutorial na primeira partida | P0 | Homologada nos testes | Uma dica por vez, no momento do gesto; no celular a área do toque acende; some depois de três acertos. | `primeira-fuga`, `toque` | — |
| RF-04 | HUD enxuto | P0 | Homologada nos testes | De 12 para 5 itens fixos no computador. Nitro, voo, meta e rádio só aparecem quando servem. O painel completo continua em Ajustes. | `primeira-fuga`, `toque` | — |
| RF-05 | Modo Fuga Perfeita | P0 | Homologada nos testes | De 72 a 90 s nas doze músicas do jogo. Semente, versão, dificuldade e música formam a configuração. | `fuga-perfeita.js`: 900 pistas geradas duas vezes, sempre iguais | — |
| RF-06 | Intensidade ligada à música | P0 | Homologada nos testes | A curva sai das seções e dos ataques. Sem seções confiáveis, sobe com o tempo. | `regras-novas.js`, `fuga-perfeita.js` | — |
| RF-07 | Resposta a acertos, combos e erros | P0 | Homologada nos testes | Anel duplo, anel simples, X e borda vermelha: formas diferentes para perfeito, bom, erro e batida. Combos e cinco perfeitos seguidos pagam bônus. | `regras-novas.js`, folha de cenas | — |
| RF-08 | Momentos de cinema | P0 | Homologada nos testes | Salto do refrão, voo, chefe derrubado, salto final e um fim diferente em cada região. A câmera volta 0,7 s antes da próxima seta. | `regras-novas.js` mede essa folga quadro a quadro | — |
| RF-09 | Polícia | P0 | Homologada nos testes | De uma a três viaturas, sempre atrás do carro e vistas pelo retrovisor. Ao pegar o carro, duas fecham a frente dele, e os policiais tiram o motorista. No Passeio não há polícia. | `regras-novas.js`, `fuga-perfeita.js` | — |
| RF-10 | Dificuldade e balanceamento | P0 | Homologada nos testes | A polícia recua depois de três falhas (menos no Implacável). Trânsito que formava beco é retirado. No máximo três clarões por segundo. | `vencivel.js`, `fuga-perfeita.js`, `regras-novas.js` | — |
| RF-11 | Objetivos curtos | P1 | Homologada nos testes | 21 metas em oito escadas, com prêmio fixo, mais bater o próprio recorde. | `regras-novas.js` | — |
| RF-12 | Progressão e personalização | P1 | Homologada nos testes | 16 níveis de piloto com prêmio conhecido antes, só de aparência ou fichas. A caixa surpresa mostra as chances. | `regras-novas.js` confere as chances em 40 mil aberturas | — |
| RF-13 | Resultado e revanche | P0 | Homologada nos testes | Pontos, acerto médio, distância até a polícia, recorde e próxima meta. TENTAR DE NOVO recomeça a mesma pista na hora. | `primeira-fuga` | — |
| RF-14 | Replay | P1 | Retirada a pedido | Saiu na versão 14. | — | — |
| RF-15 | Clipe vertical | P1 | Retirada a pedido | Saiu na versão 14. No lugar, a mensagem de WhatsApp com link e, no celular, com a imagem da corrida. | `novidades` | Falta mandar por um WhatsApp de verdade. |
| RF-16 | Desafio por link | P1 | Homologada nos testes | Link curto do site do jogo, por cópia ou WhatsApp. Compara os pontos a cada 5 s e avisa quando a pista não é idêntica. | `primeira-fuga`; `regras-novas.js` recusa 5 mil códigos adulterados | — |
| RF-17 | Recordes e ranking | P1 | Implementada, com pendência | Cinco melhores marcas por configuração, no aparelho. | `regras-novas.js` | Ranking público não existe: exige servidor, e esta versão funciona sem um. |
| RF-18 | Métricas | P1 | Homologada nos testes | Funil de primeira corrida, revanche, volta no dia seguinte e compartilhamento. Só grava com permissão, só no aparelho, e dá para ver e apagar. | `regras-novas.js`, `primeira-fuga` | — |
| RF-19 | Refatorar e otimizar | P1 | Implementada, com pendência | Dez áreas separadas (ver LEIA-ME). Cada música é um arquivo à parte, carregado só quando vai tocar. O jogo instala como aplicativo e abre sem internet. | `base`; eslint sem avisos; medições abaixo | Fluidez não medida em celular nem em placa de vídeo real; o botão Testar este aparelho, em Ajustes, mede. |
| RF-20 | Testes e homologação | P0 | Implementada, com pendência | Testes do núcleo e de tela, novos e antigos. | resultados abaixo | Faltam aparelhos reais, conferência de ouvido e jogadores. |

## Evolução acumulada

Atividades com teste passando ao fim de cada rodada da versão 13.

| Rodada | Atividades |
| --- | --- |
| Início | 0 |
| Núcleo de pista | 4 |
| Primeira corrida ao vivo | 11 |
| Regras novas | 16 |
| Toque, música e atraso | 17 |
| Regressão completa | 20 |

## Medições

| Medida | Antes | Agora |
| --- | --- | --- |
| Botões visíveis na tela inicial | 49 | 9 |
| Itens fixos no painel da corrida (computador) | 12 | 5 |
| Escolhas antes da primeira corrida | pista, carro, música e dificuldade à vista | nenhuma |
| Tentar de novo até a contagem | 19 ms (tecla R) | 65 ms (clique, com o teste no meio) |
| Código por quadro, sem placa de vídeo | 0,07 ms | 0,09 ms |
| Baixado antes da primeira tela | 9,6 MB | 1,6 MB, mais 1,7 MB por música tocada |
| Trânsito que formava beco (108 pistas) | 73 obstáculos | 0 |
| MP3 enviada: batidas no lugar certo (30 músicas com gabarito) | 85% | 100% |
| MP3 enviada: "1" do compasso no lugar certo | 71% | 100% |
| MP3 enviada: refrões achados / inventados | 21 de 29 / 42 | 95% / 2 |
| MP3 enviada: viradas rápidas achadas | 10% | 45% |

### Sincronia com som atrasado

A mão simulada acerta o som, com variação de 20 ms, e o som chega atrasado.

| Atraso do aparelho | Ajuste que o jogo achou | Precisão aos 30 s | Precisão no fim |
| --- | --- | --- | --- |
| 0 ms | 0 ms | 100% | 100% |
| 90 ms | 92 ms | 94% | 98% |
| 180 ms | 181 ms | 70% | 90% |

## Testes

- Passou: todas as pistas têm saída
- Passou: setas em cima dos ataques nas músicas prontas
- Passou: voo pousa na faixa certa
- Passou: menos e mais setas continuam vencíveis
- Passou: Fuga Perfeita: 900 pistas iguais a cada geração, sem beco e sem batida nas setas
- Passou: polícia, Passeio, alívio, câmera, metas, recordes, métricas, desafio e WhatsApp
- Passou: batida, "1" do compasso, refrão e ataques lidos do áudio, contra o gabarito de 30 músicas
- Passou: chuva de 30 s fora do deserto e da neve; cidade e campo anoitecem em um minuto
- Passou: um toque atrasado não vira duas trocas de faixa
- Passou: chefes derrubáveis e caixa sem repetição
- Passou: primeira-fuga    um toque até a corrida, fim, revanche, desafio, métricas (529 s)
- Passou: toque            celular só com toque, nada fora da tela (214 s)
- Passou: amostra          nas Configurações, a música clicada toca na hora, com o som ligado (52 s)
- Passou: musica-propria   música da pessoa na Fuga Perfeita e no desafio (135 s)
- Passou: latencia         sincronia alcança atraso de 0, 90 e 180 ms (309 s)
- Passou: corrida          campanha: salto do refrão, vibração, captura e recomeço (140 s)
- Passou: mudo-setas-voo   som, quantidade de setas, voo e pausa (159 s)
- Passou: carros-menu      troca dos 15 carros (39 s)
- Passou: personalizar     placa, buzina, rastro e vibração (283 s)
- Passou: estante          subir, guardar, trocar e remover músicas (96 s)
- Passou: youtube          YouTube: ritmo achado pelo título em silêncio, sem permissões; toques logo depois do link, 15 no máximo e nunca recusados (126 s)
- Passou: youtube-reserva  YouTube com rede ruim: reserva antes da largada, soluço ignorado, uma parada só na queda (85 s)
- Passou: voltar           botão voltar do telefone em cada tela (73 s)
- Passou: base             músicas separadas, falta de uma faixa, teste do aparelho, sem internet, arrancada final e gestos na música (167 s)
- Passou: velocidade       velocidade da estrada sem solavanco, nas três escolhas (38 s)
- Passou: migracao         dados salvos por versões antigas (41 s)
- Passou: abertura         abre sempre com som: carrega a música e o toque para entrar o liga; mudo, sem a faixa e com YouTube (174 s)
- Passou: novidades        pausa, Passeio sem polícia, última escolha, link, WhatsApp e imagem (334 s)

## Metas para testes com jogadores

São hipóteses do brief. Nenhuma foi medida.

| Métrica | Meta |
| --- | --- |
| Iniciam a primeira partida | > 80% |
| Concluem a primeira partida | > 60% |
| Jogam uma segunda vez | > 45% |
| Voltam no dia seguinte | > 30% |
| Compartilham ou desafiam | > 5% |

## Limitações e pendências

- Nada foi testado em celular, computador com placa de vídeo ou fone sem fio de verdade. Os testes rodam em navegador sem placa de vídeo, com toques e teclas gerados por programa.
- Nenhum jogador participou. As metas de produto são hipóteses.
- Sem servidor não há ranking público nem soma das métricas de vários aparelhos. Cada pessoa vê só as suas.
- O YouTube foi testado com player e catálogo simulados; a prévia analisada era música de verdade. O catálogo do Deezer respondeu a cinco buscas reais fora do jogo.
- A instalação foi testada no Chromium, sem internet. Falta instalar em um Android e em um iPhone.
- As onze músicas prontas foram conferidas por medição, não de ouvido.
- O gabarito das 30 músicas foi composto por programa, com vários estilos e andamento humano. Em gravações reais, com mixagem mais cheia, o acerto pode ser menor.
- Os recordes antigos continuam valendo, mas agora combos pagam bônus, então ficou um pouco mais fácil passá-los.
- O brief cita um HTML original que não veio anexado. A base foi a versão do jogo publicada no mesmo dia.
