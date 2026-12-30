/* GA4 with explicit analytics choice. No third-party Analytics request before opt-in. */
(() => {
  'use strict';
  const GA_ID = window.PORTFOLIO_GA4_ID || 'G-QP1S7WVGEH';
  const STORAGE_KEY = 'diogo-portfolio-analytics-choice-v1';
  let analyticsStarted = false;
  const labels = {
    pt: {title:'Sobre os dados de navegação', body:'Posso usar o Google Analytics para entender o uso do site. Ele só será ativado se você permitir.',details:'Saiba mais', deny:'Agora não', allow:'Permitir análise'},
    en: {title:'A note about analytics', body:'I can use Google Analytics to understand how people use the site. It only starts if you allow it.',details:'Learn more',deny:'Not now',allow:'Allow analytics'},
    es: {title:'Sobre los datos de navegación',body:'Puedo usar Google Analytics para entender cómo se utiliza el sitio. Solo se activa si lo permites.',details:'Más información',deny:'Ahora no',allow:'Permitir análisis'}
  };
  const $ = selector => document.querySelector(selector);
  function lang() {
    const s = document.documentElement.lang.toLowerCase();
    return s.startsWith('en') ? 'en' : s.startsWith('es') ? 'es' : 'pt';
  }
  function translate() {
    const t=labels[lang()],banner=$('#privacy-prompt');
    if (!banner) return;
    banner.setAttribute('aria-label',t.title);
    const privacyUrl=lang()==='en'?'/en/privacy/':lang()==='es'?'/es/privacidad/':'/privacidade/';
    banner.querySelector('[data-privacy="details"]')?.setAttribute('href',privacyUrl);
    document.querySelectorAll('.footer-privacy').forEach(a=>a.setAttribute('href',privacyUrl));
    for (const [key, value] of Object.entries(t)) {
      const node = banner.querySelector('[data-privacy="'+key+'"]');
      if (!node) continue;
      if (key==='body') {
        // Preserve the clickable disclosure link: do not replace it with innerHTML.
        const link = node.querySelector('a');
        node.replaceChildren(document.createTextNode(value + ' '));
        if (link) { link.textContent=t.details; node.append(link); }
      } else node.textContent = value;
    }
  }
  function choice() { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } }
  function store(value) { try { localStorage.setItem(STORAGE_KEY,value); } catch { /* transient preference */ } }
  function startAnalytics() {
    if (analyticsStarted) return;
    analyticsStarted=true;
    if (typeof window.gtag !== 'function') {
      window.dataLayer=window.dataLayer||[];
      window.gtag=function(){window.dataLayer.push(arguments)};
    }
    window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',GA_ID,{send_page_view:true});
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(GA_ID);
    document.head.append(script);
  }
  function trackInteractions() {
    document.addEventListener('click', event => {
      if (!analyticsStarted || typeof window.gtag!=='function') return;
      const anchor=event.target.closest('a[href]');
      if (!anchor) return;
      const url=anchor.getAttribute('href')||'';
      if (url.startsWith('https://wa.me/')) window.gtag('event','select_contact',{contact_method:'whatsapp'});
      else if (anchor.classList.contains('project-visit') || anchor.classList.contains('project-out')) window.gtag('event','visit_project',{project_name:anchor.closest('.project-card')?.querySelector('h3')?.textContent?.trim()||document.title});
    },{passive:true});
  }
  function init() {
    const banner=$('#privacy-prompt'),approve=$('#privacy-accept'),decline=$('#privacy-decline'),settings=$('#privacy-settings');
    if (!banner) return;
    const current=choice();
    if (current==='allow') startAnalytics();
    if (current!== 'allow' && current!=='deny') banner.hidden=false;
    translate();
    new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    approve?.addEventListener('click',()=>{store('allow');startAnalytics();banner.hidden=true;});
    decline?.addEventListener('click',()=>{store('deny');banner.hidden=true;});
    settings?.addEventListener('click',()=>{translate();banner.hidden=false;approve?.focus();});
    trackInteractions();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
