# Bloco 1 de 1 — Parte 1 de 1

# Ritmo de Fuga: relatório de implementação

16 de 20 atividades homologadas nos testes, 4 implementadas com pendência declarada. 23 de 23 testes passaram. Aprovação técnica não prova retenção nem viralidade.

## Atividades

| ID | Atividade | Prioridade | Estado | O que há | Evidência | Pendência |
| --- | --- | --- | --- | --- | --- | --- |
| RF-01 | Simplificar a tela inicial | P0 | Homologada nos testes | De 49 botões visíveis para 9. Pista, carro, música e dificuldade ficaram na tela "Mudar". | `primeira-fuga`, `toque` | — |
| RF-02 | Entrada imediata | P0 | Homologada nos testes | JOGAR AGORA leva à corrida em um toque, sem nenhuma escolha. | `primeira-fuga` | — |
| RF-03 | Tutorial na primeira partida | P0 | Homologada nos testes | Uma dica por vez, no momento do gesto; no celular a área do toque acende; some depois de três acertos. | `primeira-fuga`, `toque` | — |
| RF-04 | HUD enxuto | P0 | Homologada nos testes | De 12 para 5 itens fixos no computador. Nitro, voo, meta e rádio só aparecem quando servem. O painel completo continua em Ajustes. | `primeira-fuga`, `toque` | — |
| RF-05 | Modo Fuga Perfeita | P0 | Homologada nos testes | De 73 a 76 s nas seis músicas do jogo. Semente, versão, dificuldade e música formam a configuração. | `fuga-perfeita.js`: 450 pistas geradas duas vezes, sempre iguais | — |
| RF-06 | Intensidade ligada à música | P0 | Homologada nos testes | A curva sai das seções e dos ataques. Sem seções confiáveis, sobe com o tempo. | `regras-novas.js`, `fuga-perfeita.js` | — |
| RF-07 | Resposta a acertos, combos e erros | P0 | Homologada nos testes | Anel duplo, anel simples, X e borda vermelha: formas diferentes para perfeito, bom, erro e batida. Combos e cinco perfeitos seguidos pagam bônus. | `regras-novas.js`, folha de cenas | — |
| RF-08 | Momentos de cinema | P0 | Homologada nos testes | Salto do refrão, voo, chefe derrubado, salto final e volta em torno do carro. A câmera volta 0,7 s antes da próxima seta. | `regras-novas.js` mede essa folga quadro a quadro | — |
| RF-09 | Polícia | P0 | Homologada nos testes | Cerco de uma a três viaturas conforme a música. Investidas anunciadas com 1 s ou mais, nunca pela faixa das setas. | `regras-novas.js`, `fuga-perfeita.js` | — |
| RF-10 | Dificuldade e balanceamento | P0 | Homologada nos testes | A polícia recua depois de três falhas (menos no Implacável). Trânsito que formava beco é retirado. No máximo três clarões por segundo. | `vencivel.js`, `fuga-perfeita.js`, `regras-novas.js` | — |
| RF-11 | Objetivos curtos | P1 | Homologada nos testes | 21 metas em oito escadas, com prêmio fixo, mais bater o próprio recorde. | `regras-novas.js` | — |
| RF-12 | Progressão e personalização | P1 | Homologada nos testes | 16 níveis de piloto com prêmio conhecido antes, só de aparência ou fichas. A caixa surpresa mostra as chances. | `regras-novas.js` confere as chances em 40 mil aberturas | — |
| RF-13 | Resultado e revanche | P0 | Homologada nos testes | Pontos, precisão, combo, melhores momentos, recorde e próxima meta. TENTAR DE NOVO recomeça a mesma pista na hora. | `primeira-fuga` | — |
| RF-14 | Replay | P1 | Homologada nos testes | 12 segundos, do melhor trecho ou de cada momento da lista. Refeito pelas regras, com os gestos gravados. | `primeira-fuga`: a corrida refeita dá os mesmos pontos | — |
| RF-15 | Clipe vertical | P1 | Implementada, com pendência | Vídeo 720×1280 com placar e convite. Música da pessoa só entra se ela autorizar. A imagem do resultado é a alternativa. | `fim-e-video`, `musica-propria` | Falta gravar e compartilhar em celulares reais. |
| RF-16 | Desafio por link | P1 | Homologada nos testes | Link quando o jogo está hospedado; mensagem com código dentro do Claude. Compara os pontos a cada 5 s e avisa quando a pista não é idêntica. | `primeira-fuga`; `regras-novas.js` recusa 5 mil códigos adulterados | — |
| RF-17 | Recordes e ranking | P1 | Implementada, com pendência | Cinco melhores marcas por configuração, no aparelho. A conferência de resultado por repetição está pronta e testada. | `regras-novas.js` | Ranking público não existe: exige servidor, e esta versão funciona sem um. |
| RF-18 | Métricas | P1 | Homologada nos testes | Funil de primeira corrida, revanche, volta no dia seguinte e compartilhamento. Só grava com permissão, só no aparelho, e dá para ver e apagar. | `regras-novas.js`, `primeira-fuga` | — |
| RF-19 | Refatorar e otimizar | P1 | Implementada, com pendência | Nove áreas separadas (ver LEIA-ME). Menos escrita na página por quadro; músicas abertas só quando vão tocar. | eslint sem avisos; medições abaixo | Fluidez não medida em celular nem em placa de vídeo real. |
| RF-20 | Testes e homologação | P0 | Implementada, com pendência | Testes do núcleo e de tela, novos e antigos. | resultados abaixo | Faltam aparelhos reais, conferência de ouvido e jogadores. |

## Evolução acumulada

Atividades com teste passando ao fim de cada rodada desta implementação.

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
| Arquivo único | 9,6 MB | 9,6 MB |
| Trânsito que formava beco (108 pistas) | 73 obstáculos | 0 |

### Sincronia com som atrasado

A mão simulada acerta o som, com variação de 20 ms, e o som chega atrasado.

| Atraso do aparelho | Ajuste que o jogo achou | Precisão aos 30 s | Precisão no fim |
| --- | --- | --- | --- |
| 0 ms | 0 ms | 100% | 100% |
| 90 ms | 93 ms | 94% | 98% |
| 180 ms | 181 ms | 75% | 91% |

## Testes

- Passou: todas as pistas têm saída
- Passou: setas em cima dos ataques nas músicas prontas
- Passou: voo pousa na faixa certa
- Passou: menos e mais setas continuam vencíveis
- Passou: Fuga Perfeita: 450 pistas iguais a cada geração, sem beco e sem batida nas setas
- Passou: polícia, alívio, câmera, metas, recordes, métricas, desafio e conferência
- Passou: batida achada ouvindo só pedaços de cinco músicas, com som limpo e de microfone
- Passou: chuva de 30 s fora do deserto; cidade e campo anoitecem em um minuto
- Passou: chefes derrubáveis e caixa sem repetição
- Passou: primeira-fuga    um toque até a corrida, fim, replay, revanche, desafio, métricas (342 s)
- Passou: toque            celular só com toque, nada fora da tela (160 s)
- Passou: musica-propria   música da pessoa na Fuga Perfeita, no vídeo e no desafio (108 s)
- Passou: latencia         sincronia alcança atraso de 0, 90 e 180 ms (269 s)
- Passou: corrida          campanha: salto do refrão, vibração, captura e recomeço (105 s)
- Passou: mudo-setas-voo   som, quantidade de setas, voo e pausa (107 s)
- Passou: carros-menu      troca dos 15 carros (23 s)
- Passou: personalizar     placa, buzina, rastro e vibração (190 s)
- Passou: estante          subir, guardar, trocar e remover músicas (68 s)
- Passou: youtube          vídeo do YouTube (player simulado) (155 s)
- Passou: youtube-som      batida do vídeo detectada sozinha, pela aba e pelo microfone; mostrar e ocultar (136 s)
- Passou: video-telas      painel com o vídeo à vista e oculto, em três tamanhos (267 s)
- Passou: migracao         dados salvos por versões antigas (14 s)
- Passou: fim-e-video      vídeo 9:16 com som, caixa e volta ao menu (166 s)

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
- O YouTube foi testado com um player simulado, tocando música de verdade. Replay e vídeo dessas corridas saem sem a música.
- As cinco músicas prontas foram conferidas por medição, não de ouvido.
- Os recordes antigos continuam valendo, mas agora combos pagam bônus, então ficou um pouco mais fácil passá-los.
- O brief cita um HTML original que não veio anexado. A base foi a versão do jogo publicada no mesmo dia.
