/*
 * SERVICO — o ajudante que guarda o jogo no aparelho e o abre sem internet. Roda fora da página; montar.js troca os marcadores.
 * Garante: com internet, a página é sempre a mais nova; música só é baixada uma vez; versão antiga é apagada quando a nova entra.
 * Nunca: guarda nada que não seja deste site.
 */
const CASA = 'ritmo-de-fuga-16.0.0-f7e68c6c';
const SOM = 'ritmo-de-fuga-faixas';
const LEVES = ["./", "manifesto.webmanifest", "icones/192.png", "icones/512.png"];
const FAIXAS = ["faixas/abertura.js?v=79e2ea00", "faixas/baile.js?v=79e2ea00", "faixas/farol.js?v=79e2ea00", "faixas/freio.js?v=79e2ea00", "faixas/fumaca.js?v=79e2ea00", "faixas/fume.js?v=79e2ea00", "faixas/giro.js?v=79e2ea00", "faixas/motor_aberto.js?v=79e2ea00", "faixas/no_brakes.js?v=79e2ea00", "faixas/poeira.js?v=79e2ea00", "faixas/retrovisor.js?v=79e2ea00", "faixas/ultima.js?v=79e2ea00"];
/** Milissegundos à espera da página nova antes de abrir a guardada. */ const PACIENCIA = 3500;

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CASA)
      .then(c => c.addAll(LEVES))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('ritmo-de-fuga-') && k !== CASA && k !== SOM) await caches.delete(k);
      const c = await caches.open(SOM),
        certas = FAIXAS.map(f => new URL(f, self.registration.scope).href);
      for (const r of await c.keys()) if (!certas.includes(r.url)) await c.delete(r);
      await self.clients.claim();
    })()
  );
});
// instalado no aparelho: aí sim vale baixar todas as músicas
self.addEventListener('message', e => {
  if (e.data === 'guardar-tudo')
    e.waitUntil(caches.open(SOM).then(c => Promise.allSettled(FAIXAS.map(async f => (await c.match(f)) || c.add(f)))));
});
/** Rede primeiro, com prazo; sem ela, a cópia guardada. */
const pagina = async req => {
  const c = await caches.open(CASA),
    rede = fetch(req).then(r => {
      if (r.ok) c.put('./', r.clone());
      return r;
    }),
    guardada = await c.match('./');
  if (!guardada) return rede;
  return Promise.race([rede.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), PACIENCIA))]).then(r => r.clone());
};
/** Cópia guardada primeiro: o endereço muda quando o arquivo muda. */
const fixo = async (req, nome) => {
  const c = await caches.open(nome),
    g = await c.match(req);
  if (g) return g;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') e.respondWith(pagina(e.request));
  else if (u.pathname.includes('/faixas/')) e.respondWith(fixo(e.request, SOM));
  else e.respondWith(fixo(e.request, CASA));
});
