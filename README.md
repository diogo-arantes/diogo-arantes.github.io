# Portfólio pessoal — Diogo Privato Arantes

Página estática criada a partir da estrutura da antiga página do curso, com conteúdo completamente novo, navegação leve e layout responsivo.

## Arquivos

- `index.html` — conteúdo, estrutura, cards e detalhes de projetos.
- `styles.css` — identidade visual, responsividade e animações CSS.
- `scripts.js` — menu, filtros de projetos, modais, accordion, exemplos de código, animações de entrada, Vanta DOTS/HALO.

## Visualizar

Coloque os três arquivos na mesma pasta e abra com um servidor HTTP. Por exemplo:

```bash
python3 -m http.server 8000
```

Acesse `http://localhost:8000/`.

## Publicar

Salve uma cópia da página antiga e envie **os três arquivos juntos** para a raiz estática do novo site, mantendo os nomes e os caminhos relativos. A publicação pode usar Nginx, S3 + CloudFront ou outra hospedagem estática, sem build e sem Python/venv.

O HTML carrega fontes do Google e, para os fundos animados, Three.js + Vanta via CDN. Caso faltem conexões ou o visitante prefira movimento reduzido, os fundos ficam estáticos e o restante continua funcional. O efeito HALO é desativado em telas pequenas para reduzir consumo de recursos.

Os exemplos de código no final são ilustrativos e locais, sem leitura de arquivos privados ou dependências do site antigo.

## Conteúdo

Dados e textos foram baseados no currículo fornecido e no histórico de projetos descrito pelo usuário. O Trevo aparece de modo resumido, sem atribuir funcionalidades não confirmadas. Projetos em evolução não são apresentados como concluídos.

## Contato

Alterar o e-mail e o número de WhatsApp nos respectivos links `mailto:` e `wa.me` do `index.html` quando necessário.
