// Funciona sem internet depois da primeira visita: busca na rede primeiro e guarda uma cópia;
// sem rede, usa a cópia. A versão muda a cada publicação e as cópias antigas são apagadas.
const VERSAO = 'dev';
const CACHE = `torque-${VERSAO}`;

// Guardado já na primeira visita, para o app abrir sem internet (tests/site.test.mjs confere a lista).
const ARQUIVOS = [
  './', './manifest.webmanifest', './icon.svg', './css/fontes.css?v=dev', './css/app.css?v=dev',
  './js/app.js?v=dev', './js/areas.js?v=dev', './js/banco.js?v=dev', './js/boletim.js?v=dev', './js/engine.js?v=dev',
  './js/figuras.js?v=dev', './js/figuras-extra.js?v=dev', './js/geradores.js?v=dev', './js/geradores-extra.js?v=dev',
  './js/oficina.js?v=dev', './js/storage.js?v=dev', './js/tela-oficina.js?v=dev', './js/tela-resumo.js?v=dev', './js/ui.js?v=dev',
  './data/cartoes.js?v=dev', './data/oficina.js?v=dev', './data/pratica.js?v=dev', './data/resumos.js?v=dev',
  './data/q-fund.js?v=dev', './data/q-metro.js?v=dev', './data/q-calc.js?v=dev', './data/q-motor.js?v=dev', './data/q-inj.js?v=dev',
  './data/q-elet.js?v=dev', './data/q-carga.js?v=dev', './data/q-ilum.js?v=dev', './data/q-conf.js?v=dev', './data/q-redes.js?v=dev',
  './data/q-freios.js?v=dev', './data/q-susp.js?v=dev', './data/q-trans.js?v=dev', './data/q-hib.js?v=dev', './data/q-ssma.js?v=dev',
  './data/q-gestao.js?v=dev', './data/q-insp.js?v=dev',
  './fonts/atkinson-hyperlegible-latin-400-normal.woff2', './fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  './fonts/saira-condensed-latin-600-normal.woff2', './fonts/saira-condensed-latin-700-normal.woff2',
  './fonts/jetbrains-mono-latin-500-normal.woff2', './fonts/jetbrains-mono-latin-700-normal.woff2',
];

self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // "reload": pega do servidor, não da cópia que o navegador já tinha.
    await Promise.allSettled(ARQUIVOS.map((u) => cache.add(new Request(u, { cache: 'reload' }))));
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    // Só apaga cópias antigas deste app: no mesmo endereço (github.io) há outros apps.
    for (const chave of await caches.keys()) if (chave.startsWith('torque-') && chave !== CACHE) await caches.delete(chave);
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
