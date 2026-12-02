// Ao mudar qualquer arquivo, troque a versão para os celulares atualizarem.
const VERSION = 'ritmo-v6';
const FILES = ['./', 'index.html', 'manual.html', 'js/manual.js', 'css/style.css', 'js/app.js', 'js/engine.js', 'js/store.js', 'js/audio.js', 'js/templates.js', 'manifest.webmanifest', 'sounds/silencio.wav', 'sounds/teste.wav', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ritmo-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
