// Funciona sem internet depois da primeira visita: busca na rede primeiro e guarda uma cópia;
// sem rede, usa a cópia. A versão muda a cada publicação e as cópias antigas são apagadas.
const VERSAO = 'dev';
const CACHE = `torque-${VERSAO}`;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const chave of await caches.keys()) if (chave !== CACHE) await caches.delete(chave);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok) ev.waitUntil(cache.put(req, res.clone()));
      return res;
    } catch {
      const salvo = await cache.match(req);
      if (salvo) return salvo;
      if (req.mode === 'navigate') return (await cache.match('./')) || (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
