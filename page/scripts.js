/* Portfólio Diogo Arantes | página estática sem build.
   Garante: navegação responsiva, menu de idiomas, cópia de e-mail e onda de pontos.
   Nunca faz: traduzir a página ou alterar title, lang, canonical ou links. Cada idioma é um HTML próprio
   (/, /en/, /es/), que é a única fonte do texto; aqui só ficam os textos gerados por script (menu e aviso de cópia). */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pageLanguage = document.documentElement.lang.slice(0, 2).toLowerCase();
  const currentLanguage = ['pt', 'en', 'es'].includes(pageLanguage) ? pageLanguage : 'pt';
  const vantaInstances = new Map();
  let vantaObserver = null;

  const localizedUI = {
    pt: { menuOpen: 'Abrir menu', menuClose: 'Fechar menu', copied: 'E-mail copiado!', copyError: 'Não foi possível copiar. Selecione o e-mail acima.' },
    en: { menuOpen: 'Open menu', menuClose: 'Close menu', copied: 'Email copied!', copyError: 'Could not copy. Please select the email above.' },
    es: { menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', copied: '¡Correo copiado!', copyError: 'No se pudo copiar. Selecciona el correo arriba.' }
  };

  // Só abre e fecha o menu: a troca de idioma é um link comum para a outra página.
  function initLanguageMenu() {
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
      if (shouldOpen) $('[aria-current="page"]', popup)?.focus();
    });
    document.addEventListener('click', event => { if (!wrapper.contains(event.target)) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !popup.hidden) { event.preventDefault(); close(true); } });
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

  // Onda de pontos em Canvas2D, sem dependência externa.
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
      if (time - lastFrame < (width < 600 ? 42 : 33)) return;
      lastFrame = time;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = isContact ? '#f5d49b' : '#f2c987';
      const rows = width < 600 ? 23 : 34;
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

  function initVanta() { // Local Canvas2D wave: no WebGL or external CDN needed.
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
      const effect = createParticleWave(zone);
      if (effect) vantaInstances.set(zone.element, effect);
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
    initLanguageMenu();
    initNavigation();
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
