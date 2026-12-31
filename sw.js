/* Guarda la app para abrirla sin internet. Primero la red, luego la copia. */
const C = 'seis-cuerdas-52';
const F = ['./', 'index.html', 'estilos.css', 'motor.js', 'acordes.js', 'datos.js', 'sonido.js', 'dibujos.js', 'voz.js', 'voces.bin', 'hojas.js', 'spotify.js', 'app.js', 'grupo.js', 'cuenta.js', 'youtube.js', 'album.js', 'listas.js', 'diarias.js', 'hoja.js', 'lector.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('seis-cuerdas-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.search) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
