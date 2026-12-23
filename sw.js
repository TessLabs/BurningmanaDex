// Service worker do Dex: a app abre sem internet. Os dados (cartas, preços) precisam de rede.
const CACHE = 'dex-shell-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // APIs de cartas, preços, IA e Supabase: sempre à rede
  if (/scryfall|tcgdex|lorcast|lorcana-api|supabase\.co|anthropic|googleapis\.com\/v1|generativelanguage|moxgate/.test(url.host + url.pathname)) return;
  const sameOrigin = url.origin === location.origin;
  const isPage = req.mode === 'navigate' || (sameOrigin && /index\.html$|\/$/.test(url.pathname));
  if (isPage) {
    // rede primeiro (para receberes as atualizações); sem rede usa a cópia guardada
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // scripts, fontes, imagens: cópia guardada e atualiza em segundo plano
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
