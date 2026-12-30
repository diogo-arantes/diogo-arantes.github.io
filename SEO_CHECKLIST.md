# Checklist de SEO após publicar

| Etapa | Onde | Verificar |
| --- | --- | --- |
| GitHub Pages | Settings → Pages e Actions | Branch `main`, pasta `/(root)`, último deploy concluído |
| Metadados | Exibir código-fonte | Título, descrição, canonical, Open Graph e favicon corretos |
| Rastreamento | `/robots.txt` | `Allow: /` e sitemap |
| Mapa do site | `/sitemap.xml` | 33 URLs: início, privacidade em três idiomas, 27 páginas de projetos e os caminhos já existentes do curso/jogo |
| Busca Google | Search Console | Propriedade verificada; sitemap enviado; Inspeção de URL / solicitar indexação |
| GA4 | Relatórios em tempo real | Aceitar Analytics e confirmar evento `page_view` |
| Privacidade | Banner e `/privacidade/` | Recusa não carrega a tag; escolha pode ser alterada |
| Compartilhamento | WhatsApp, redes sociais | A imagem OG aparece corretamente (pode haver cache da plataforma) |
| Mobile | Celular real | Menu, cards, botões, imagem, modal e texto sem corte horizontal |
| Acessibilidade | Teclado, contraste, leitores de tela | Navegação por Tab, textos alternativos e foco visível |

**Importante:** resultados enriquecidos, sitelinks, Google AI Overviews e posição na busca não podem ser exigidos por código.


## V6: idiomas e entrevistas

- [ ] Confirmar indexação de `https://hotflame.com.br/en/` e `https://hotflame.com.br/es/` no Google Search Console.
- [ ] Conferir as entrevistas em português, inglês e espanhol para RobustLaw, Trevo, Petroplus/STP e Ritmo de Fuga.
- [ ] Enviar o `sitemap.xml` atualizado (38 URLs incluindo curso, jogo e páginas de privacidade) ao Google e ao Bing.
- [ ] Testar `/en/projects/petroplus/` e `/es/proyectos/ritmo-de-fuga/` no mobile.
- [ ] Confirmar que as publicações GitHub Pages estão concluídas antes de solicitar indexação.
