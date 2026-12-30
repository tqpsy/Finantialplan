// Cache dei file dell'app per l'uso offline. Cambiare VERSIONE a ogni rilascio.
const VERSIONE = 'patrimonio-11';
const FILE = ['./', 'index.html', 'style.css', 'js/model.js', 'js/calc.js', 'js/app.js', 'js/sim.js', 'js/ui.js', 'js/sim-ui.js', 'fonts/manrope.woff2', 'fonts/fraunces.woff2', 'fonts/source-sans-3.woff2', 'fonts/space-grotesk.woff2', 'fonts/jetbrains-mono.woff2', 'fonts/outfit.woff2', 'fonts/caveat.woff2', 'fonts/nunito.woff2', 'fonts/archivo.woff2', 'fonts/eb-garamond.woff2', 'fonts/courier-prime.woff2', 'fonts/courier-prime-bold.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((chiavi) =>
  Promise.all(chiavi.filter((k) => k !== VERSIONE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
