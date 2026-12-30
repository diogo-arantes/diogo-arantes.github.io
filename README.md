# Portfólio — Diogo Privato Arantes

Revisão 3 de 30/12/2026. Site estático, responsivo e sem etapa de build.

## Como executar

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000/` no navegador. Para publicar, envie **todos os arquivos** da pasta `portfolio-diogo/`, incluindo `assets/`, `styles.css`, `scripts.js` e `translations.js`.

## Principais alterações desta revisão

- Ordem dos dez projetos: **RobustLaw, Trevo, Ritmo de Fuga, Meu Quintal, HotFlame, Hórus, Phoenix, Scraping inteligente, Crypto e Laboratório de ideias**. Petroplus segue documentada na seção da trajetória profissional.
- Cartões com imagem em uma linha e demais projetos em duas colunas; todos visíveis, sem filtros.
- Botões externos em nova aba para RobustLaw, Trevo, Ritmo de Fuga, Meu Quintal e HotFlame. Botões `Ver detalhes` abrem os modais na própria página.
- Texto sobre testes, qualidade e resolução de problemas, descrição dos dashboards e interesses pessoais revisados. Laboratório de ideias inclui vídeos no texto e nas tags.
- Sem Vanta HALO. Vanta DOTS mais visível e mais rápido no início; permanece em outras seções em intensidade reduzida, com criação/destruição por visibilidade. Há partículas CSS como alternativa quando WebGL/CDN não estiverem disponíveis e respeito ao movimento reduzido do sistema.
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
python3 test_ajustes_v3.py
```

Os testes incluem a execução offline, sem depender de fontes externas, nas larguras 1440, 820, 390 e 350 pixels. Validam: dez cartões na ordem solicitada, links e abertura em nova aba, cinco imagens, idiomas, modal e botão de fechar, cópia do e-mail, comportamento do hover, animações DOTS com montagens/desmontagens controladas e ausência de erros JavaScript e de overflow horizontal.

## Antes de publicar

Confira o URL real do Meu Quintal e verifique se os dados visíveis nas imagens dos sistemas são fictícios ou autorizados para publicação pública. As imagens do ZIP mantêm os dados presentes nas capturas fornecidas e **não foram anonimizadas**.
