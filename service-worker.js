const CACHE_NAME = "streaming-filmes-v1";
const urlsToCache = [
  '/',
  '/index.html',
  '/login.html',
  '/perfil.html',
  '/style.css',
  '/script.js',
  '/functions.js',
  '/perfil-logic.js'
];

self.addEventListener("install", event => {
  console.log("Service Worker instalado");

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  ); 
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
  });
