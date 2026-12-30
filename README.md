# Portfólio — Diogo Privato Arantes

Revisão 4 de 30/12/2026. Site estático, responsivo e sem etapa de build.

## Como executar

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000/` no navegador. O ZIP da revisao 4 ja tem `index.html` na raiz: publique os arquivos diretamente na raiz do site, mantendo `assets/`, `styles.css`, `scripts.js` e `translations.js` na mesma estrutura.

## Principais alterações desta revisão

- Ordem dos dez projetos: **RobustLaw, Trevo, Ritmo de Fuga, Meu Quintal, HotFlame, Hórus, Phoenix, Scraping inteligente, Crypto e Laboratório de ideias**. Petroplus segue documentada na seção da trajetória profissional.
- Cartões com imagem em uma linha e demais projetos em duas colunas; todos visíveis, sem filtros.
- Botões externos em nova aba para RobustLaw, Trevo, Ritmo de Fuga, Meu Quintal e HotFlame. Botões `Ver detalhes` abrem os modais na própria página.
- Texto sobre testes, qualidade e resolução de problemas, descrição dos dashboards e interesses pessoais revisados. Laboratório de ideias inclui vídeos no texto e nas tags.
- Revisao 4: removidas todas as bolinhas grandes de CSS e as respectivas animacoes. Apenas a abertura e 08 / CONTATO utilizam ondas de pontos pequenos por JavaScript. O contato e um pouco mais evidente. Sem HALO, sem pontos em AGORA/IA ou outras secoes.
- A animacao preferencial usa Vanta DOTS; se o CDN falhar, um Canvas2D leve desenha a onda em JavaScript. Nenhuma textura fixa de bolinhas. Instancias sao liberadas fora da area visivel e o movimento reduzido e respeitado.
- Cartões se elevam ao passar o mouse. O botão `X` dos modais foi redesenhado para o tema escuro.
- Traduções da seção inteira em português, inglês e espanhol; opções de idioma, WhatsApp e cópia de e-mail preservados.

## Links configurados

- WhatsApp: `https://wa.me/5511986408282`
- RobustLaw: `http://robustlaw.com.br/`
- Trevo: `https://trevo.eco.br/`
- Ritmo de Fuga: `https://hotflame.com.br/ritmo-de-fuga/`
- HotFlame, curso de programação: `https://hotflame.com.br/`
- **Meu Quintal: `https://meuquintalsabonetes.com.br/` (PROVISÓRIO / NÃO VERIFICADO).** Não foi localizado no histórico um URL fornecido pelo proprietário para essa loja. O endereço anteriormente sugerido `meuquintal.com.br` pertence a uma empresa de eventos, portanto **não foi utilizado**. Antes de publicar, substitua o endereço provisório em `index.html` (botão do cartão) e em `scripts.js` (`projectLinks.quintal`).

## Testes

Com Playwright Python e Chromium instalados:

```bash
python3 test_site.py
python3 test_efeitos_v4.py
```

Os testes incluem a execução offline, sem depender de fontes externas, nas larguras 1440, 820, 390 e 350 pixels. Validam: dez cartões na ordem solicitada, links e abertura em nova aba, cinco imagens, idiomas, modal e botão de fechar, cópia do e-mail, comportamento do hover, verificacao das duas ondas de pontos, fallback de Canvas2D, ausencia de bolinhas CSS e de erros JavaScript ou overflow horizontal.

## Antes de publicar

Confira o URL real do Meu Quintal e verifique se os dados visíveis nas imagens dos sistemas são fictícios ou autorizados para publicação pública. As imagens do ZIP mantêm os dados presentes nas capturas fornecidas e **não foram anonimizadas**.
