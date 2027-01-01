/* Consentimento e GA4 de todas as páginas.
   Garante: nenhum script do Google carrega antes de "Permitir"; revogar apaga os cookies _ga e recarrega.
   Nunca faz: usar Google Tag Manager, enviar dados pessoais ou traduzir textos (eles estão no HTML de cada idioma). */
(() => {
  'use strict';
  const GA_ID = window.PORTFOLIO_GA4_ID || 'G-DK2B78D9TL';
  const STORAGE_KEY = 'diogo-portfolio-analytics-choice-v1';
  let analyticsStarted = false;
  const $ = selector => document.querySelector(selector);
  function choice() { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } }
  function store(value) { try { localStorage.setItem(STORAGE_KEY,value); } catch { /* transient preference */ } }
  // Apaga os cookies do Google Analytics (_ga e _ga_*) em todos os domínios possíveis desta página.
  function clearAnalyticsCookies() {
    const names=document.cookie.split(';').map(c=>c.split('=')[0].trim()).filter(n=>/^_ga(_|$)/.test(n));
    const parts=location.hostname.split('.');
    const domains=['',...parts.map((_,i)=>'; domain=.'+parts.slice(i).join('.'))];
    for (const name of names) for (const domain of domains) document.cookie=name+'=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'+domain;
  }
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
    const gaScript=document.createElement('script');
    gaScript.async=true;
    gaScript.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(GA_ID);
    document.head.append(gaScript);
  }
  // Eventos: select_contact (whatsapp | email | email_copy) e visit_project. Um clique gera no máximo um evento.
  function trackInteractions() {
    document.addEventListener('click', event => {
      if (!analyticsStarted) return;
      if (event.target.closest('#copy-email')) { window.gtag('event','select_contact',{contact_method:'email_copy'}); return; }
      const anchor=event.target.closest('a[href]');
      if (!anchor) return;
      const url=anchor.getAttribute('href');
      if (url.startsWith('https://wa.me/')) window.gtag('event','select_contact',{contact_method:'whatsapp'});
      else if (url.startsWith('mailto:')) window.gtag('event','select_contact',{contact_method:'email'});
      else if (anchor.matches('.project-visit,.project-out')) window.gtag('event','visit_project',{project_name:(anchor.closest('.project-card')?.querySelector('h3')||document.querySelector('h1')).textContent.trim()});
    },{passive:true});
  }
  function init() {
    const banner=$('#privacy-prompt'),approve=$('#privacy-accept'),decline=$('#privacy-decline'),settings=$('#privacy-settings');
    if (!banner) return;
    const current=choice();
    if (current==='allow') startAnalytics(); else clearAnalyticsCookies();
    if (current!== 'allow' && current!=='deny') banner.hidden=false;
    approve?.addEventListener('click',()=>{store('allow');startAnalytics();banner.hidden=true;});
    decline?.addEventListener('click',()=>{
      store('deny');
      banner.hidden=true;
      if (analyticsStarted) {
        // Stop measurement on consent revocation: a reload ensures neither
        // Google script is loaded on the new page view.
        window.gtag?.('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window['ga-disable-'+GA_ID]=true;
        clearAnalyticsCookies();
        window.location.reload();
      }
    });
    settings?.addEventListener('click',()=>{banner.hidden=false;approve?.focus();});
    trackInteractions();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
