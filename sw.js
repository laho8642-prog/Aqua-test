/* Aqua Life 3D – Service Worker: ONLINE-FIRST, cache chỉ để dự phòng offline */
const VERSION = 'aqualife-v31-4-0';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './three.min.js',
  './aqua-v31-roster-cam.js?v=31.1',
  './aqua-v31-hud.js?v=31.2.2',
  './aqua-v31-feel.js?v=31.3',
  './aqua-v31-ult.js?v=31.3.3',
  './aqua-v31-roster-pack.js?v=31.4.0'
];
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.concat(CDN).map((url) => cache.add(url).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('aqualife-') && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(request, { signal: controller.signal });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match('./index.html'));
    if (cached) return cached;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.includes('/api/')) return; /* API luôn đi thẳng ra mạng */
  if (request.url === CDN) { event.respondWith(cacheFirst(request)); return; }
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) { event.respondWith(networkFirst(request)); return; }
  if (/\.(js|svg|webmanifest|png|jpg)$/.test(url.pathname)) event.respondWith(cacheFirst(request));
});
