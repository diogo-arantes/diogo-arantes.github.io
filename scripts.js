/*
  Portfólio pessoal — Diogo Arantes
  Preserva e moderniza as interações da página anterior:
  - Vanta DOTS e HALO (se as bibliotecas externas carregarem)
  - accordion, snippets de código, modal de leitura
  - navegação, filtros, reveal e acessibilidade
*/
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeModalButton = null;
  const vantaInstances = [];

  function initReveal() {
    const nodes = $$('[data-reveal]');
    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      nodes.forEach(node => node.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.075, rootMargin: '0px 0px -24px 0px' });
    nodes.forEach(node => observer.observe(node));
  }

  function initNavigation() {
    const nav = $('.site-nav');
    const progress = $('#scroll-progress');
    const menu = $('#menu-toggle');
    const links = $('#nav-links');
    let rafPending = false;

    function updateScroll() {
      const position = window.scrollY || document.documentElement.scrollTop;
      const maximum = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (nav) nav.classList.toggle('is-sticky', position > 45);
      if (progress) progress.style.width = `${Math.min(100, position / maximum * 100)}%`;
      rafPending = false;
    }

    window.addEventListener('scroll', () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(updateScroll);
    }, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    updateScroll();

    if (!menu || !links) return;
    function closeMenu() {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Abrir menu');
      links.classList.remove('is-open');
    }
    menu.addEventListener('click', () => {
      const opening = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(opening));
      menu.setAttribute('aria-label', opening ? 'Fechar menu' : 'Abrir menu');
      links.classList.toggle('is-open', opening);
    });
    $$('a', links).forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', event => {
      if (!links.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
  }

  function initProjects() {
    const buttons = $$('.filter-btn[data-filter]');
    const cards = $$('.project-card[data-category]');
    buttons.forEach(button => {
      button.addEventListener('click', () => {
        const filter = button.dataset.filter;
        buttons.forEach(item => {
          const selected = item === button;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
        cards.forEach(card => {
          const matches = filter === 'todos' || card.dataset.category.split(' ').includes(filter);
          card.classList.toggle('is-filtered', !matches);
        });
      });
    });
  }

  function initProjectModal() {
    const overlay = $('#conteudo-container');
    const dialog = $('.conteudo-completo', overlay || document);
    const output = $('#conteudo-dinamico');
    const closeButton = $('.fechar-conteudo', overlay || document);
    if (!overlay || !dialog || !output || !closeButton) return;

    function open(projectName, trigger) {
      const source = document.getElementById(`projeto-${projectName}`);
      if (!(source instanceof HTMLTemplateElement)) return;
      activeModalButton = trigger;
      output.replaceChildren(source.content.cloneNode(true));
      dialog.setAttribute('aria-labelledby', `modal-title-${projectName}`);
      overlay.classList.add('ativo');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-aberto');
      closeButton.focus();
    }
    function close() {
      if (!overlay.classList.contains('ativo')) return;
      overlay.classList.remove('ativo');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-aberto');
      output.replaceChildren();
      if (activeModalButton && activeModalButton.isConnected) activeModalButton.focus();
      activeModalButton = null;
    }

    $$('.open-project[data-project]').forEach(button => {
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => open(button.dataset.project, button));
    });
    closeButton.addEventListener('click', close);
    $$('[data-close-modal]', overlay).forEach(item => item.addEventListener('click', close));
    document.addEventListener('keydown', event => {
      if (!overlay.classList.contains('ativo')) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      const interactive = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter(node => node.getClientRects().length > 0);
      if (!interactive.length) { event.preventDefault(); dialog.focus(); return; }
      const first = interactive[0];
      const last = interactive[interactive.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    });
  }

  function initAccordion() {
    const sections = $$('.faq-item');
    const openAnswer = section => {
      const button = $('.faq-question', section);
      const answer = $('.faq-answer', section);
      if (!button || !answer) return;
      button.setAttribute('aria-expanded', 'true');
      answer.classList.add('is-open');
      answer.style.maxHeight = `${answer.scrollHeight + 16}px`;
    };
    const closeAnswer = section => {
      const button = $('.faq-question', section);
      const answer = $('.faq-answer', section);
      if (!button || !answer) return;
      button.setAttribute('aria-expanded', 'false');
      answer.classList.remove('is-open');
      answer.style.maxHeight = '0px';
    };

    sections.forEach((section, index) => {
      const button = $('.faq-question', section);
      const answer = $('.faq-answer', section);
      if (!button || !answer) return;
      const answerId = `resposta-${index + 1}`;
      answer.id = answerId;
      button.setAttribute('aria-controls', answerId);
      if (button.getAttribute('aria-expanded') === 'true') openAnswer(section);
      else closeAnswer(section);
      button.addEventListener('click', () => {
        const wasOpen = button.getAttribute('aria-expanded') === 'true';
        sections.forEach(closeAnswer);
        if (!wasOpen) openAnswer(section);
      });
    });
    window.addEventListener('resize', () => {
      sections.forEach(section => {
        const button = $('.faq-question', section);
        const answer = $('.faq-answer', section);
        if (button && answer && button.getAttribute('aria-expanded') === 'true') {
          answer.style.maxHeight = `${answer.scrollHeight + 16}px`;
        }
      });
    }, { passive: true });
  }

  // Exemplos conceituais. Não representam código privado dos projetos.
  const codeExamples = [
    {
      title: 'IA: decisões precisam de evidências',
      language: 'python',
      file: 'documentos.py',
      source: `def interpretar_documento(documento):
    texto = extrair_texto(documento)
    eventos = identificar_eventos(texto)

    eventos_validos = [
        evento for evento in eventos
        if evento.evidencia and evento.confiavel
    ]

    return {"eventos": eventos_validos,
            "revisao_humana": len(eventos_validos) < len(eventos)}`
    },
    {
      title: 'APIs: simplicidade também é arquitetura',
      language: 'javascript',
      file: 'api.js',
      source: `async function buscarResumo(id) {
  const resposta = await fetch(\`/api/processos/\${id}/resumo\`);
  if (!resposta.ok) {
    throw new Error('Não foi possível carregar o resumo');
  }
  return resposta.json();
}

// Interfaces claras começam com contratos claros.`
    },
    {
      title: 'Qualidade: melhorar sem regredir',
      language: 'python',
      file: 'qualidade.py',
      source: `def validar_candidata(baseline, candidata):
    assert candidata.casos == baseline.casos
    assert candidata.regressoes_criticas == 0

    if candidata.f1 < baseline.f1:
        return "investigar_regressao"

    return "apta_para_revisao"`
    }
  ];

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const buffer = document.createElement('textarea');
    buffer.value = text;
    buffer.setAttribute('readonly', '');
    buffer.style.cssText = 'position:fixed;opacity:0;left:-9999px;';
    document.body.appendChild(buffer);
    buffer.select();
    const result = document.execCommand('copy');
    buffer.remove();
    if (!result) throw new Error('Cópia não disponível');
  }

  function downloadCode(title, contents) {
    const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = title;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function initCodeSamples() {
    const container = $('#code-snippets');
    if (!container) return;
    codeExamples.forEach((example, index) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'code-box';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'snippet';
      toggle.setAttribute('aria-expanded', 'false');
      const terminalId = `exemplo-codigo-${index + 1}`;
      toggle.setAttribute('aria-controls', terminalId);
      toggle.innerHTML = `<span><span class="snippet-index">0${index + 1}</span><span class="snippet-title"></span></span><span class="snippet-chevron" aria-hidden="true">→</span>`;
      $('.snippet-title', toggle).textContent = example.title;

      const terminal = document.createElement('div');
      terminal.className = 'terminal';
      terminal.id = terminalId;
      const inner = document.createElement('div');
      inner.className = 'terminal-inner';
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.className = `language-${example.language}`;
      code.textContent = example.source;
      pre.appendChild(code);
      inner.appendChild(pre);

      const actions = document.createElement('div');
      actions.className = 'code-actions';
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'code-action copy-btn';
      copyButton.textContent = 'Copiar';
      copyButton.addEventListener('click', async () => {
        try {
          await copyText(example.source);
          copyButton.textContent = 'Copiado ✓';
        } catch {
          copyButton.textContent = 'Não foi possível copiar';
        }
        window.setTimeout(() => { copyButton.textContent = 'Copiar'; }, 2000);
      });
      const downloadButton = document.createElement('button');
      downloadButton.type = 'button';
      downloadButton.className = 'code-action download-btn';
      downloadButton.textContent = 'Baixar exemplo';
      downloadButton.addEventListener('click', () => downloadCode(example.file, example.source));
      actions.append(copyButton, downloadButton);
      inner.appendChild(actions);
      terminal.appendChild(inner);
      wrapper.append(toggle, terminal);
      container.appendChild(wrapper);

      if (window.Prism && typeof window.Prism.highlightElement === 'function') {
        try { window.Prism.highlightElement(code); } catch { /* degradação suave */ }
      }

      toggle.addEventListener('click', () => {
        const opening = toggle.getAttribute('aria-expanded') !== 'true';
        $$('.code-box', container).forEach(box => {
          const button = $('.snippet', box);
          const panel = $('.terminal', box);
          button.setAttribute('aria-expanded', 'false');
          panel.classList.remove('open');
          panel.style.maxHeight = '0px';
        });
        if (!opening) return;
        toggle.setAttribute('aria-expanded', 'true');
        terminal.classList.add('open');
        terminal.style.maxHeight = `${terminal.scrollHeight + 12}px`;
      });
    });
  }

  function initVanta() {
    // Os fundos de CSS continuam bonitos mesmo sem Three.js/Vanta ou com movimento reduzido.
    if (reduceMotion.matches || !window.VANTA || !window.THREE) return;
    const hero = $('#vanta-dots');
    const projects = $('#vanta-halo');
    try {
      if (hero && typeof window.VANTA.DOTS === 'function') {
        vantaInstances.push(window.VANTA.DOTS({
          el: hero,
          THREE: window.THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1,
          scaleMobile: 1,
          color: 0x3c9b77,
          color2: 0x91bf97,
          backgroundColor: 0xf5faf6,
          backgroundAlpha: 0,
          showLines: false,
          size: 2.0,
          spacing: 23.0
        }));
      }
      // Dois efeitos WebGL simultâneos podem pesar em celulares de entrada.
      if (projects && window.innerWidth >= 700 && typeof window.VANTA.HALO === 'function') {
        vantaInstances.push(window.VANTA.HALO({
          el: projects,
          THREE: window.THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          baseColor: 0x4e9477,
          backgroundColor: 0x112629,
          size: 1.10,
          amplitudeFactor: 1.20,
          xOffset: 0.35,
          yOffset: -0.15
        }));
      }
    } catch (error) {
      // Bibliotecas opcionais nunca devem impedir o restante da página.
      console.warn('Animação de fundo indisponível; usando visual estático.', error);
    }
  }

  function init() {
    document.documentElement.classList.add('js-ready');
    const year = $('#current-year');
    if (year) year.textContent = String(new Date().getFullYear());
    initNavigation();
    initProjects();
    initProjectModal();
    initAccordion();
    initCodeSamples();
    initReveal();
    // Scripts externos têm defer; se falharem, os efeitos simplesmente não são exibidos.
    if (document.readyState === 'complete') initVanta();
    else window.addEventListener('load', initVanta, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();

  window.addEventListener('pagehide', () => {
    vantaInstances.forEach(effect => { try { effect.destroy(); } catch { /* noop */ } });
  });
})();
