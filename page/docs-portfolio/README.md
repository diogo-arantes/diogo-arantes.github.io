# Portfólio Diogo Arantes — v6.3

O site fica em `page/`. O workflow publica o conteúdo dessa pasta na raiz de `https://hotflame.com.br/`, junto com `curso/` e `ritmo-de-fuga/`. Esta pasta (`page/docs-portfolio/`) é interna. Como está dentro de `page/`, **só fica fora do site se o workflow a excluir** (veja abaixo).

## Atualizar o repositório
Na raiz do repositório, com o ZIP extraído em outra pasta:
```bash
ls page                                  # se houver algo seu que não esteja no ZIP (ex.: google*.html), guarde antes
git rm -r -q page && rm -rf page
cp -a /caminho/do/zip/page .
git add page .github
git commit -m "Portfolio v6.3"
git push origin main
```
No workflow, logo depois de `cp -a page/. _site/`, acrescente:
```yaml
          rm -rf _site/docs-portfolio
```
Sem essa linha, estes documentos ficam públicos em `https://hotflame.com.br/docs-portfolio/`.

## Regras que o código segue
- **Cada idioma é uma página HTML própria**, e o HTML é a única fonte do texto. O JavaScript não traduz nada.
- **Entrevistas:** o texto publicado tem de ser igual ao `ENTREVISTAS_FIDELIDADE.md`. Mude os dois juntos; o teste compara.
- **GA4** (`G-DK2B78D9TL`) só carrega após o consentimento, por `privacy.js`. O Google Tag Manager foi removido.
- **Eventos:** `select_contact` (`whatsapp`, `email`, `email_copy`) e `visit_project` (`project_name`).
- **Imagens de projeto** têm versões de 640, 960 e 1280 px. Ao trocar uma captura, gere as quatro.

## Testar
```bash
pip install beautifulsoup4 playwright && playwright install chromium
python3 page/docs-portfolio/test_site.py
```

## Depois de publicar
- Abrir `/`, `/en/`, `/es/`, `/curso/`, `/ritmo-de-fuga/` e uma entrevista em cada idioma.
- GA4: aceitar o aviso e conferir uma visita em Tempo real.
- Search Console: reenviar `sitemap.xml`.
