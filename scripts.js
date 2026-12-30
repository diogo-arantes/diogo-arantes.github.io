/* Portfólio Diogo Arantes | página estática sem build
   Idiomas locais, navegação responsiva, projetos, modal, cópia de e-mail
   e partículas DOTS reutilizadas do site original. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const translations = window.PORTFOLIO_I18N || { en: {}, es: {} };
  const original = {};
  let currentLanguage = 'pt';
  let activeModalButton = null;
  let closeModal = () => {};
  const vantaInstances = new Map();
  let vantaObserver = null;

  // Conteúdo extra usado pelos modais. O restante vem do próprio cartão, já traduzido.
  const projectExtras = {
    pt: {
      petroplus: ['O trabalho', 'Além das telas, cuidei das integrações, da estrutura de dados e da evolução dos sistemas durante 13 anos.', 'O que mais gostei', 'Desenvolver dashboards que ajudavam a acompanhar a operação e encontrar soluções práticas para a equipe comercial.'],
      survey: ['A plataforma', 'Questionários configuráveis, caminhos de resposta condicionais e análise visual dos resultados.', 'O cuidado', 'Organizar informações para que diferentes equipes pudessem consultar dados com clareza.'],
      crypto: ['A plataforma', 'Integração com dados de mercado, indicadores técnicos, testes de estratégias e rotinas automatizadas.', 'O interesse', 'Experimentar combinações de dados, regras e visualizações em um mercado que muda o tempo todo.'],
      scraping: ['O trabalho', 'Captura, limpeza e organização de informações de diferentes fontes, com atenção às mudanças dos sites.', 'IA aplicada', 'Experimentos para classificar informações e reduzir o trabalho manual de revisão.'],
      phoenix: ['Processamento documental', 'Leitura de PDFs e imagens com extração estruturada, OCR e inteligência artificial.', 'Revisão', 'Busca de dados contraditórios e conferência humana, em especial em documentação imobiliária.'],
      horus: ['O sistema', 'Visões de dívidas e créditos, consulta de processos, partes e movimentações, painéis editáveis e dashboards.', 'Integração', 'Organização de informações vindas de fontes processuais, incluindo dados de tribunais e do Escavador.'],
      quintal: ['A loja', 'Site, experiência de compra, pedidos, administração e painéis de vendas para uma marca de sabonetes artesanais.', 'Além do digital', 'Participação nos produtos físicos, escolha de materiais, moldes, embalagens e identidade visual.'],
      ritmo: ['O jogo', 'O próprio áudio gera a pista, e o jogador precisa acompanhar a batida com curvas, saltos e derrapagens.', 'O que construí', '18 fases em 6 regiões, 15 carros, 12 músicas originais, calibração de áudio, PWA offline e testes automatizados. Concebi e conduzi o projeto com apoio do Claude.'],
      hotflame: ['O conteúdo', 'Ensino de lógica, algoritmos e Python por meio de exemplos, exercícios e desafios práticos.', 'A proposta', 'Ajudar iniciantes a sair da teoria e começar a escrever e entender seus próprios programas.'],
      trevo: ['De onde veio', 'O Meu Quintal precisava de uma loja para uma única marca. Essa experiência inspirou a criação de um SaaS para diferentes lojistas.', 'A plataforma', 'Catálogo, estoques, kits, pedidos, pagamentos, expedição, CRM, relatórios e recursos de operação comercial. Em desenvolvimento.'],
      robustlaw: ['O produto', 'Sistema para processos, documentos, movimentações, tarefas, agenda, prazos e financeiro, com um copiloto operacional.', 'IA e qualidade', 'Leitura documental, extração de dados, apoio contextual e validação orientada a evidências, com testes e revisões. Em desenvolvimento.'],
      lab: ['O que faço', 'Experimentos com agentes, RAG, voz, vídeos, automações, web, jogos e outros tipos de interface.', 'Fora do computador', 'Também exploro projetos de máquinas, circuitos, materiais e protótipos físicos.']
    },
    en: {
      petroplus: ['The work', 'Beyond the interfaces, I handled integrations, data structures, and ongoing system development for 13 years.', 'What I enjoyed most', 'Building dashboards that made operations easier to follow and practical solutions for the sales team.'],
      survey: ['The platform', 'Configurable questionnaires, conditional answer paths, and visual analysis of results.', 'The focus', 'Organizing information so different teams could consult it clearly.'],
      crypto: ['The platform', 'Market data integrations, technical indicators, strategy testing, and automated routines.', 'What interested me', 'Experimenting with data, rules, and visualizations in a constantly changing market.'],
      scraping: ['The work', 'Collecting, cleaning, and organizing information from different sources, accounting for changes in websites.', 'Applied AI', 'Experiments to classify information and reduce manual review.'],
      phoenix: ['Document processing', 'Reading PDFs and images with structured extraction, OCR, and artificial intelligence.', 'Review', 'Finding contradictory data and supporting human checks, especially in real-estate documentation.'],
      horus: ['The system', 'Debt and credit views, court case queries, parties and updates, editable panels, and dashboards.', 'Integration', 'Organizing information from legal sources, including courts and Escavador data.'],
      quintal: ['The store', 'Website, shopping experience, orders, administration, and sales dashboards for a handmade soap brand.', 'Beyond digital', 'Product development, materials, molds, packaging, and visual identity.'],
      ritmo: ['The game', 'The music itself generates the track, and players need to follow the beat with turns, jumps, and drifts.', 'What I built', '18 stages across 6 regions, 15 cars, 12 original songs, audio calibration, offline PWA, and automated tests. I conceived and led the project with Claude’s support.'],
      hotflame: ['The content', 'Teaching logic, algorithms, and Python through examples, exercises, and practical challenges.', 'The idea', 'Helping beginners move beyond theory and start writing and understanding their own programs.'],
      trevo: ['Where it came from', 'Meu Quintal needed a store for a single brand. That experience inspired a SaaS platform for many merchants.', 'The platform', 'Catalogs, inventory, kits, orders, payments, shipping, CRM, reports, and day-to-day commerce tools. In development.'],
      robustlaw: ['The product', 'A system for cases, documents, court updates, tasks, calendars, deadlines, and finance, with an operational copilot.', 'AI & quality', 'Document reading, data extraction, contextual assistance, and evidence-based validation, with tests and reviews. In development.'],
      lab: ['What I explore', 'Experiments with agents, RAG, voice, video, automation, web technology, games, and other interfaces.', 'Beyond the computer', 'I also explore machines, circuits, materials, and physical prototypes.']
    },
    es: {
      petroplus: ['El trabajo', 'Además de las interfaces, me ocupé de integraciones, estructura de datos y evolución de los sistemas durante 13 años.', 'Lo que más me gustó', 'Crear dashboards para acompañar la operación y soluciones prácticas para el equipo comercial.'],
      survey: ['La plataforma', 'Cuestionarios configurables, respuestas condicionales y análisis visual de resultados.', 'El enfoque', 'Organizar información para que diferentes equipos pudieran consultarla con claridad.'],
      crypto: ['La plataforma', 'Integración con datos de mercado, indicadores técnicos, pruebas de estrategias y rutinas automatizadas.', 'Lo que me interesó', 'Experimentar con datos, reglas y visualizaciones en un mercado que cambia todo el tiempo.'],
      scraping: ['El trabajo', 'Recopilar, limpiar y organizar información de distintas fuentes, teniendo en cuenta los cambios de los sitios web.', 'IA aplicada', 'Experimentos para clasificar información y reducir la revisión manual.'],
      phoenix: ['Procesamiento documental', 'Lectura de PDF e imágenes con extracción estructurada, OCR e inteligencia artificial.', 'Revisión', 'Búsqueda de datos contradictorios y verificación humana, especialmente en documentación inmobiliaria.'],
      horus: ['El sistema', 'Vistas de deudas y créditos, consultas de procesos, partes y movimientos, paneles editables y dashboards.', 'Integración', 'Organización de información jurídica procedente de tribunales y fuentes como Escavador.'],
      quintal: ['La tienda', 'Sitio web, experiencia de compra, pedidos, administración y paneles de ventas para una marca de jabones artesanales.', 'Más allá de lo digital', 'Desarrollo de productos, materiales, moldes, embalajes e identidad visual.'],
      ritmo: ['El juego', 'La propia música genera la pista y el jugador sigue el ritmo con giros, saltos y derrapes.', 'Lo que construí', '18 fases en 6 regiones, 15 coches, 12 canciones originales, calibración de audio, PWA sin conexión y pruebas automatizadas. Concebí y dirigí el proyecto con apoyo de Claude.'],
      hotflame: ['El contenido', 'Enseñanza de lógica, algoritmos y Python con ejemplos, ejercicios y desafíos prácticos.', 'La propuesta', 'Ayudar a principiantes a pasar de la teoría a escribir y comprender sus propios programas.'],
      trevo: ['De dónde surgió', 'Meu Quintal necesitaba una tienda para una marca. Esa experiencia inspiró una plataforma SaaS para muchos comerciantes.', 'La plataforma', 'Catálogo, inventario, kits, pedidos, pagos, envíos, CRM, informes y herramientas comerciales. En desarrollo.'],
      robustlaw: ['El producto', 'Un sistema para procesos, documentos, movimientos, tareas, agenda, plazos y finanzas, con un copiloto operativo.', 'IA y calidad', 'Lectura documental, extracción de datos, ayuda contextual y validación basada en evidencias, con pruebas y revisiones. En desarrollo.'],
      lab: ['Lo que exploro', 'Experimentos con agentes, RAG, voz, vídeos, automatización, web, juegos y otras interfaces.', 'Fuera del ordenador', 'También exploro máquinas, circuitos, materiales y prototipos físicos.']
    }
  };
  const projectLinks = {
    ritmo: 'https://hotflame.com.br/ritmo-de-fuga/',
    trevo: 'https://trevo.eco.br/',
    robustlaw: 'http://robustlaw.com.br/',
    hotflame: 'https://hotflame.com.br/',
    // Endereço provisório para o Meu Quintal: confirmar antes de publicar.
    quintal: 'https://meuquintalsabonetes.com.br/'
  };

  const localizedUI = {
    pt: { languageButton: 'Language', menuOpen: 'Abrir menu', menuClose: 'Fechar menu', languageAria: 'Selecionar idioma', closeModal: 'Fechar detalhes do projeto', copied: 'E-mail copiado!', copyError: 'Não foi possível copiar. Selecione o e-mail acima.', details: 'Sobre o projeto', visit: 'Acessar site', technologies: 'Tecnologias' },
    en: { languageButton: 'Idioma', menuOpen: 'Open menu', menuClose: 'Close menu', languageAria: 'Choose language', closeModal: 'Close project details', copied: 'Email copied!', copyError: 'Could not copy. Please select the email above.', details: 'About the project', visit: 'Visit website', technologies: 'Technologies' },
    es: { languageButton: 'Language', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', languageAria: 'Elegir idioma', closeModal: 'Cerrar detalles del proyecto', copied: '¡Correo copiado!', copyError: 'No se pudo copiar. Selecciona el correo arriba.', details: 'Sobre el proyecto', visit: 'Visitar sitio', technologies: 'Tecnologías' }
  };

  function applyLanguage(lang) {
    if (!['pt', 'en', 'es'].includes(lang)) lang = 'pt';
    currentLanguage = lang;
    const dictionary = translations[lang] || {};
    $$('[data-i18n]').forEach(node => {
      const key = node.dataset.i18n;
      if (!(key in original)) original[key] = node.textContent;
      node.textContent = lang === 'pt' ? original[key] : (dictionary[key] || original[key]);
    });
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.title = lang === 'en' ? 'Diogo Arantes — Engineering, Software & AI' : lang === 'es' ? 'Diogo Arantes — Ingeniería, Software e IA' : 'Diogo Arantes — Engenharia, software e IA';
    const languageButton = $('#language-trigger');
    if (languageButton) languageButton.setAttribute('aria-label', localizedUI[lang].languageAria);
    const triggerLabel = $('.language-trigger-label');
    if (triggerLabel) triggerLabel.textContent = localizedUI[lang].languageButton;
    const close = $('.fechar-conteudo');
    if (close) close.setAttribute('aria-label', localizedUI[lang].closeModal);
    const menu = $('#menu-toggle');
    if (menu) menu.setAttribute('aria-label', localizedUI[lang][menu.getAttribute('aria-expanded') === 'true' ? 'menuClose' : 'menuOpen']);
    $$('[data-lang]').forEach(button => {
      const selected = button.dataset.lang === lang;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const feedback = $('#copy-feedback');
    if (feedback) feedback.textContent = '';
    const meta = $('meta[name="description"]');
    if (meta) meta.content = lang === 'en' ? 'Diogo Arantes: more than 30 years building software, digital products, data systems and AI.' : lang === 'es' ? 'Diogo Arantes: más de 30 años desarrollando software, productos digitales, sistemas de datos e IA.' : 'Diogo Privato Arantes. Mais de 30 anos desenvolvendo software, produtos digitais, dados e inteligência artificial.';
  }

  function initLanguages() {
    const wrapper = $('#language-selector');
    const trigger = $('#language-trigger');
    const popup = $('#language-menu');
    if (!wrapper || !trigger || !popup) return;
    function close(returnFocus = false) {
      popup.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus) trigger.focus();
    }
    trigger.addEventListener('click', () => {
      const shouldOpen = popup.hidden;
      popup.hidden = !shouldOpen;
      trigger.setAttribute('aria-expanded', String(shouldOpen));
      if (shouldOpen) $('[data-lang="' + currentLanguage + '"]', popup)?.focus();
    });
    $$('[data-lang]', popup).forEach(button => button.addEventListener('click', () => {
      applyLanguage(button.dataset.lang);
      try { localStorage.setItem('portfolio-diogo-language', currentLanguage); } catch { /* a escolha continua válida durante a visita */ }
      close(true);
      closeModal();
    }));
    document.addEventListener('click', event => { if (!wrapper.contains(event.target)) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !popup.hidden) { event.preventDefault(); close(true); } });
    let stored = 'pt';
    try { stored = localStorage.getItem('portfolio-diogo-language') || 'pt'; } catch { /* armazenamento pode estar bloqueado */ }
    applyLanguage(stored);
  }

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
    }, { threshold: .045, rootMargin: '0px 0px -22px 0px' });
    nodes.forEach(node => observer.observe(node));
  }

  function initNavigation() {
    const nav = $('.site-nav');
    const progress = $('#scroll-progress');
    const menu = $('#menu-toggle');
    const links = $('#nav-links');
    let scheduled = false;
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const available = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      nav?.classList.toggle('is-sticky', y > 35);
      if (progress) progress.style.width = Math.min(100, (y / available) * 100) + '%';
      scheduled = false;
    };
    window.addEventListener('scroll', () => {
      if (!scheduled) { scheduled = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    if (!menu || !links) return;
    const closeMenu = () => {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', localizedUI[currentLanguage].menuOpen);
      links.classList.remove('is-open');
    };
    menu.addEventListener('click', () => {
      const opening = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(opening));
      menu.setAttribute('aria-label', localizedUI[currentLanguage][opening ? 'menuClose' : 'menuOpen']);
      links.classList.toggle('is-open', opening);
    });
    $$('a', links).forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
    document.addEventListener('click', event => { if (!links.contains(event.target) && !menu.contains(event.target)) closeMenu(); });
  }

  function addText(parent, tag, content, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = content;
    parent.appendChild(node);
    return node;
  }

  function initProjectModal() {
    const overlay = $('#conteudo-container');
    const dialog = $('.conteudo-completo', overlay || document);
    const output = $('#conteudo-dinamico');
    const closeButton = $('.fechar-conteudo', overlay || document);
    if (!overlay || !dialog || !output || !closeButton) return;
    const open = (projectId, trigger) => {
      const card = trigger.closest('.project-card');
      if (!card) return;
      const title = $('h3', card)?.textContent || projectId;
      const tagline = $('.project-tagline', card)?.textContent || '';
      const intro = $('p[data-i18n$="Text"]', card)?.textContent || '';
      const tags = $$('.project-tags span', card).map(item => item.textContent);
      const blocks = projectExtras[currentLanguage]?.[projectId] || projectExtras.pt[projectId] || [];
      activeModalButton = trigger;
      output.replaceChildren();
      addText(output, 'span', localizedUI[currentLanguage].details, 'modal-kicker');
      const heading = addText(output, 'h2', title);
      heading.id = 'modal-project-title';
      addText(output, 'p', tagline, 'modal-subtitle');
      addText(output, 'p', intro, 'modal-lead');
      const grid = document.createElement('div'); grid.className = 'modal-grid';
      for (let i = 0; i + 1 < blocks.length; i += 2) {
        const box = document.createElement('div');
        addText(box, 'h3', blocks[i]);
        addText(box, 'p', blocks[i + 1]);
        grid.appendChild(box);
      }
      output.appendChild(grid);
      addText(output, 'h3', localizedUI[currentLanguage].technologies, 'modal-technology-label');
      const chips = document.createElement('div'); chips.className = 'modal-chips';
      tags.forEach(tag => addText(chips, 'span', tag));
      output.appendChild(chips);
      if (projectLinks[projectId]) {
        const link = addText(output, 'a', localizedUI[currentLanguage].visit, 'modal-site-link');
        link.href = projectLinks[projectId];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      overlay.classList.add('ativo');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-aberto');
      closeButton.focus();
    };
    closeModal = () => {
      if (!overlay.classList.contains('ativo')) return;
      overlay.classList.remove('ativo');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-aberto');
      output.replaceChildren();
      if (activeModalButton?.isConnected) activeModalButton.focus();
      activeModalButton = null;
    };
    $$('.open-project[data-project]').forEach(button => {
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => open(button.dataset.project, button));
    });
    closeButton.addEventListener('click', closeModal);
    $$('[data-close-modal]', overlay).forEach(element => element.addEventListener('click', closeModal));
    document.addEventListener('keydown', event => {
      if (!overlay.classList.contains('ativo')) return;
      if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }
      if (event.key !== 'Tab') return;
      const active = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog).filter(el => el.getClientRects().length);
      if (!active.length) { event.preventDefault(); dialog.focus(); return; }
      const first = active[0]; const last = active[active.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
  }

  async function copyEmail(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;opacity:0;left:-9999px;top:0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('clipboard unavailable');
  }

  function initCopyEmail() {
    const button = $('#copy-email');
    const feedback = $('#copy-feedback');
    if (!button || !feedback) return;
    let resetTimer = null;
    button.addEventListener('click', async () => {
      try {
        await copyEmail('diogo.arantes@gmail.com');
        feedback.textContent = localizedUI[currentLanguage].copied;
      } catch {
        feedback.textContent = localizedUI[currentLanguage].copyError;
      }
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => { feedback.textContent = ''; }, 3500);
    });
  }

  // No CSS particles: this small canvas wave is used only if the Vanta CDN fails.
  function createParticleWave(zone) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    zone.element.appendChild(canvas);
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) { canvas.remove(); return null; }

    let width = 0;
    let height = 0;
    let raf = null;
    let lastFrame = 0;
    const isContact = zone.id === 'vanta-contact';
    const resize = () => {
      const rect = zone.element.getBoundingClientRect();
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (observer) observer.observe(zone.element);
    else window.addEventListener('resize', resize, { passive: true });
    resize();

    const draw = time => {
      raf = window.requestAnimationFrame(draw);
      if (time - lastFrame < 32) return;
      lastFrame = time;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = isContact ? '#f5d49b' : '#f2c987';
      const rows = width < 600 ? 27 : 34;
      const horizon = isContact ? .38 : .49;
      for (let row = 0; row < rows; row++) {
        const depth = row / (rows - 1);
        const yBase = (horizon + (1 - horizon) * Math.pow(depth, 1.75)) * height;
        const step = (width < 600 ? 10 : 12) + depth * (width < 600 ? 11 : 16);
        const radius = .55 + .46 * depth;
        const alpha = (.13 + .53 * depth) * (isContact ? 1.10 : 1);
        ctx.globalAlpha = Math.min(.75, alpha);
        for (let x = -step; x <= width + step; x += step) {
          const phase = x * .010 + row * .22 - time * .00082;
          const wave = Math.sin(phase) * (8 + 17 * depth) +
            Math.cos(x * .005 + depth * 10 + time * .00056) * 7;
          const y = yBase + wave;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = window.requestAnimationFrame(draw);
    return { destroy() {
      if (raf !== null) window.cancelAnimationFrame(raf);
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', resize);
      canvas.remove();
    }};
  }

  function initVanta() {
    if (reduceMotion.matches) return;

    // Small moving dots only in the opening and contact, never CSS dots.
    // An IntersectionObserver frees WebGL when its section is not visible.
    const zones = [
      { id: 'vanta-dots', color: 0xf2c987, color2: 0xffdfab, size: 1.20, spacing: 20.5, speed: 1.55 },
      { id: 'vanta-contact', color: 0xf5d49b, color2: 0xe7b67d, size: 1.32, spacing: 22, speed: 1.30 }
    ].map(zone => ({ ...zone, element: document.getElementById(zone.id) }))
      .filter(zone => zone.element);

    function mount(zone) {
      if (vantaInstances.has(zone.element)) return;
      // Only one section is generally in view, including on small screens.
      try {
        const opts = {
          el: zone.element, THREE: window.THREE, mouseControls: true, touchControls: true,
          gyroControls: false, minHeight: 200, minWidth: 200, scale: 1, scaleMobile: 1,
          color: zone.color, color2: zone.color2, backgroundColor: 0x191b1b,
          backgroundAlpha: 0, showLines: false, size: zone.size, spacing: zone.spacing,
          speed: zone.speed
        };
        let effect = null;
        if (window.VANTA && window.THREE && typeof window.VANTA.DOTS === 'function') {
          try { effect = window.VANTA.DOTS(opts); }
          catch (error) { console.warn('Vanta DOTS unavailable; using the local JS wave.', error); }
        }
        if (!effect) effect = createParticleWave(zone);
        if (effect) vantaInstances.set(zone.element, effect);
      } catch (error) {
        console.warn('Particle wave unavailable; continuing without animation.', error);
      }
    }

    function unmount(zone) {
      const effect = vantaInstances.get(zone.element);
      if (!effect) return;
      try { effect.destroy(); } catch { /* não interfere no conteúdo */ }
      vantaInstances.delete(zone.element);
    }

    if (!('IntersectionObserver' in window)) {
      zones.forEach(mount);
      return;
    }
    const bySection = new Map(zones.map(zone => [zone.element.parentElement, zone]));
    vantaObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const zone = bySection.get(entry.target);
        if (!zone) return;
        if (entry.isIntersecting) mount(zone);
        else unmount(zone);
      });
    }, { rootMargin: '100px 0px 100px 0px', threshold: 0 });
    bySection.forEach((zone, section) => vantaObserver.observe(section));
  }

  function init() {
    document.documentElement.classList.add('js-ready');
    $('#current-year').textContent = String(new Date().getFullYear());
    initLanguages();
    initNavigation();
    initProjectModal();
    initCopyEmail();
    initReveal();
    if (document.readyState === 'complete') initVanta();
    else window.addEventListener('load', initVanta, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  window.addEventListener('pagehide', () => {
    vantaObserver?.disconnect();
    vantaInstances.forEach(effect => { try { effect.destroy(); } catch { /* optional */ } });
    vantaInstances.clear();
  });
})();
