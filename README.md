# Portfólio Diogo Arantes — versão 6 (entrevistas + SEO internacional + mobile)

Site estático (HTML/CSS/JavaScript) preparado para **GitHub Pages** no domínio principal `https://hotflame.com.br/`. Não há build, banco de dados ou servidor de aplicação.

## O que está pronto

- Identidade: favicon `favicon.ico`, PNG 48/96 px, ícones 192/512 px e Apple Touch Icon. Logotipo `d.` em fundo escuro, com detalhe dourado.
- Prévia para compartilhamento: `assets/og-portfolio.jpg` (1200×630), mais nove imagens próprias de projetos.
- SEO técnico: títulos e descrições únicos, canonical, Open Graph, Twitter Cards, `robots.txt`, `sitemap.xml` e metadados `robots` permitindo prévias amplas.
- Dados estruturados JSON-LD: `Person`, `WebSite`, `ProfilePage`, `ItemList`, `WebPage`, `CreativeWork` e `BreadcrumbList` em contextos adequados. Não foram inventadas notas, avaliações, prêmios, vagas nem depoimentos.
- **27 páginas indexáveis de projetos em três idiomas**: 9 projetos × PT, EN e ES, com `hreflang` recíproco. A seção principal continua com 10 projetos e mantém os botões de modal.
- Links HTML reais nos títulos dos projetos e em “Página do projeto”, para pessoas e buscadores. `HotFlame` agora aponta para `/curso/` em vez da raiz do portfólio.
- GA4 `G-QP1S7WVGEH`, iniciado somente depois da escolha **Permitir análise**, além de eventos de contato e acesso a sites de projetos. Página `/privacidade/` e controle para mudar a preferência de cookies.
- Layout mobile refinado, botões maiores, cards com imagem primeiro em celulares, navegação corrigida e ausência de rolagem lateral entre 320 e 1440 px.
- Efeito da onda de pontos pequenos em Canvas2D local no início e no contato, sem Three.js/Vanta externos, mais leve no celular e respeitando preferência por movimento reduzido.
- Arquivos de apoio `404.html`, `site.webmanifest`, `.nojekyll` e `llms.txt` (experimental e **sem garantia de uso pelo Google**).

## Como publicar sem apagar o jogo ou o curso

> IMPORTANTE: O ZIP contém a raiz do portfólio, mas **não** substitui as pastas já existentes `ritmo-de-fuga/` e `curso/` do repositório GitHub. Mantenha essas duas pastas e quaisquer outros projetos publicados no repositório.

Na pasta local do repositório `diogo-arantes/diogo-arantes.github.io`, copie **os arquivos e as pastas do ZIP para a raiz**, preservando a estrutura `projetos/`, `en/`, `es/`, `assets/` etc. Não extraia dentro de uma subpasta `portfolio-diogo/`.

```bash
git status --short
git add .
git commit -m "SEO, favicon, GA4 e mobile do portfolio"
git push origin main
```

Verifique o **Actions → pages build and deployment** e confira se a última execução terminou com sucesso. A implantação anterior deste repositório teve execuções canceladas ou na fila; o ZIP não pode resolver um build do Pages que ainda não ocorreu.

Após publicar, teste:
- https://hotflame.com.br/
- https://hotflame.com.br/favicon.ico
- https://hotflame.com.br/robots.txt
- https://hotflame.com.br/sitemap.xml
- https://hotflame.com.br/projetos/robustlaw/
- https://hotflame.com.br/en/projects/trevo/
- https://hotflame.com.br/privacidade/

## O que depende de configuração fora do código

1. **Google Search Console:** adicionar uma propriedade de domínio `hotflame.com.br`; fazer a verificação por TXT no provedor que controla o DNS; enviar `https://hotflame.com.br/sitemap.xml` e pedir a indexação da página principal e das páginas de projeto mais importantes. Não foi inventado um código `google-site-verification`.
2. **GA4:** abrir [Relatórios → Tempo real](https://analytics.google.com/), aceitar a análise no banner de cookies no próprio navegador e confirmar a coleta. Quem recusa não dispara o GA4; isto é intencional.
3. **DNS:** manter `hotflame.com.br` como domínio principal. Se `diogoarantes.com.br` redirecionar para ele, a canonical já aponta para o domínio principal e evita conteúdo duplicado. A limitação HTTPS do redirecionamento básico do Registro.br é externa ao site.
4. **Bing Webmaster Tools:** opcionalmente importar o site a partir do Search Console e enviar o mesmo sitemap.
5. **Rico em dados estruturados:** testar em https://search.google.com/test/rich-results e https://validator.schema.org/ . O markup ajuda na interpretação sem prometer um resultado visual especial.
6. **PageSpeed Insights:** rodar em dispositivos móveis depois do deploy, pois resultados reais dependem de rede, hospedagem e renderização.

### Sobre sitelinks e resultados com IA do Google

Sitelinks, snippets e menções na Busca com IA são **decididos automaticamente pelo Google**. Um sitemap, JSON-LD e uma estrutura com URLs próprias aumentam a clareza e a facilidade de descoberta, mas **não garantem** indexação, destaque nem citações em respostas de IA. O conteúdo deve permanecer verdadeiro, específico e atualizado.

## Manutenção

- Para atualizar projetos, edite `index.html`, as páginas correspondentes em `projetos/`, `en/projects/`, `es/proyectos/` e `sitemap.xml` quando houver novas URLs.
- Para atualizar a data de modificação do sitemap, use a data da **mudança real da página**; não atualize todas as datas por rotina.
- Quando alterar imagem de marca, mantenha `/favicon.ico` e `/assets/og-portfolio.jpg` nos mesmos endereços se possível.
- As traduções do portfólio principal permanecem em `translations.js`. As páginas de projeto são HTML estático de verdade, com URL própria por idioma.
- O ID de GA4 é público por natureza, mas não inclua credenciais, tokens ou segredos nos arquivos.
- O link do Meu Quintal permanece `https://meuquintalsabonetes.com.br/` como na versão anterior: conferir o domínio e o funcionamento antes de publicar.

## Testes

`test_seo_mobile.py` verifica metadata, sitemap, JSON-LD, JavaScript, modal, idiomas, consentimento e largura do layout em diferentes resoluções via Chromium e Playwright. Os testes não garantem que o Google indexe as páginas.


## Versão 6 — entrevistas em três idiomas

- Foram adicionadas entrevistas editoriais, apenas texto e sempre visíveis, com 8 perguntas e respostas em cada uma das páginas de RobustLaw, Trevo e Ritmo de Fuga, em português, inglês e espanhol.
- Foi criada uma página própria para a experiência na Petroplus/STP, também com 8 perguntas e respostas nos três idiomas, acessível pela seção **Percurso** do portfólio. A Petroplus não foi transformada em um cartão adicional na grade de projetos.
- Cada entrevista mantém o relato em primeira pessoa. Resultados não medidos não receberam percentuais inventados. RobustLaw permanece em testes e homologação; Trevo, em desenvolvimento e testes; Ritmo de Fuga, lançado em dezembro de 2026. Para a Petroplus, o número público corrigido é de **aproximadamente 150 vendedores**.
- As entrevistas com apoio de IA não mencionam fornecedores específicos. Não foram criadas imagens, diagramas, blocos de código, FAQs artificiais nem marcações `FAQPage` para forçar resultados enriquecidos.
- Revisados `sitemap.xml`, `hreflang`, descrições SEO e navegação interna; mantidos GA4 e controle de consentimento.
- O pacote é **incremental de v5 para v6** e não inclui as pastas do jogo `/ritmo-de-fuga/` ou do curso `/curso/`. Preserve ambas no repositório ao publicar.

### Páginas iniciais internacionais

- Novas entradas indexáveis `/en/` e `/es/`, com conteúdo HTML traduzido já no servidor (não dependem de renderização JS para apresentar o texto).
- `hreflang` recíproco nas três páginas iniciais e no sitemap, com `canonical` individual.
- Links de projetos e de carreira direcionados às respectivas entrevistas no idioma selecionado.
- Páginas de projeto EN/ES agora retornam para a página inicial do mesmo idioma.
- O seletor de idiomas continua alterando a página interativamente; cada idioma possui sua URL própria para indexação.


## Ajuste Google Tag Manager (v6.1)

O contêiner `GTM-NH8T827Z` foi integrado sem alterar o GA4 direto `G-QP1S7WVGEH`. Ambos carregam somente depois do consentimento. **Não configure o mesmo GA4 novamente dentro do GTM.** Consulte `TAGS_GTM_GA4.md`.
