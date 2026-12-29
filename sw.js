// Cache dei file dell'app per l'uso offline. Cambiare VERSIONE a ogni rilascio.
const VERSIONE = 'patrimonio-2';
const FILE = ['./', 'index.html', 'style.css', 'js/model.js', 'js/calc.js', 'js/app.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((chiavi) =>
  Promise.all(chiavi.filter((k) => k !== VERSIONE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
