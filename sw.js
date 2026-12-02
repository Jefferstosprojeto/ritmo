// Ao mudar qualquer arquivo, troque a versão para os celulares atualizarem.
const VERSION = 'ritmo-v7';
const FILES = ['./', 'index.html', 'manual.html', 'js/manual.js', 'css/style.css', 'js/app.js', 'js/engine.js', 'js/store.js', 'js/audio.js', 'js/templates.js', 'manifest.webmanifest', 'sounds/silencio.wav', 'sounds/teste.wav', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'sounds/fx/acorde.wav', 'sounds/fx/apito-duplo.wav', 'sounds/fx/apito-longo.wav', 'sounds/fx/apito.wav', 'sounds/fx/bipe-duplo.wav', 'sounds/fx/bipe-longo.wav', 'sounds/fx/bipe-triplo.wav', 'sounds/fx/bipe.wav', 'sounds/fx/buzina.wav', 'sounds/fx/campainha.wav', 'sounds/fx/conta.wav', 'sounds/fx/descida.wav', 'sounds/fx/digital.wav', 'sounds/fx/fim.wav', 'sounds/fx/gongo.wav', 'sounds/fx/gota.wav', 'sounds/fx/madeira.wav', 'sounds/fx/ringue.wav', 'sounds/fx/sininho.wav', 'sounds/fx/sino-grave.wav', 'sounds/fx/sino.wav', 'sounds/fx/sirene.wav', 'sounds/fx/subida.wav', 'sounds/fx/tigela.wav', 'sounds/fx/tique.wav'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ritmo-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const range = e.request.headers.get('range');
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => {
    if (!r) return fetch(e.request);
    return range ? partial(r, range) : r;
  }));
});
// o Safari pede áudio por partes (Range): responder 206, senão o som não toca no app instalado
async function partial(r, range) {
  const buf = await r.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? Number(m[1]) : 0, end = m[2] ? Number(m[2]) : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': r.headers.get('Content-Type') || 'audio/wav', 'Content-Range': `bytes ${start}-${end}/${size}`,
    'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
