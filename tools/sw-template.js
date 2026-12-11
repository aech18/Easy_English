/* EasyEnglish — service worker (generado en el build por tools/offlinePlugin.ts). */
/* eslint-disable no-restricted-globals */

const VERSION = '__SW_VERSION__';
const PRECACHE_URLS = __PRECACHE_URLS__;
const AUDIO_CACHE = '__AUDIO_CACHE__';
const SHELL_CACHE = `ee-shell-${VERSION}`;
const RUNTIME_CACHE = 'ee-runtime';
const APP_SHELL_URL = new URL('index.html', self.registration.scope).href;

// ---------- Instalación: guarda la app completa (sin audio) ----------
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // `cache: 'reload'` evita guardar copias viejas del caché HTTP.
      await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
    })()
  );
  // No se activa solo: la app pregunta antes de cambiar de versión.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              (key.startsWith('ee-shell-') && key !== SHELL_CACHE) ||
              (key.startsWith('ee-audio-') && key !== AUDIO_CACHE)
          )
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ---------- Utilidades ----------
function audioCacheKey(url) {
  // El audio se guarda sin query (?v=…): la versión vive en el nombre del caché.
  return new Request(url.origin + url.pathname);
}

/** Respuesta 206 a partir del archivo completo (Safari exige rangos para <audio>). */
async function toRangeResponse(request, response) {
  const range = request.headers.get('range');
  if (!range) return response;
  const buffer = await response.arrayBuffer();
  const size = buffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(range);
  let start = 0;
  let end = size - 1;
  if (match) {
    if (match[1] === '' && match[2] !== '') {
      start = Math.max(0, size - Number(match[2]));
    } else {
      start = Number(match[1] || 0);
      if (match[2] !== '') end = Math.min(Number(match[2]), size - 1);
    }
  }
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(buffer.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function handleAudio(request, url) {
  const cache = await caches.open(AUDIO_CACHE);
  const key = audioCacheKey(url);
  let response = await cache.match(key, { ignoreVary: true });
  if (!response) {
    try {
      // Pedimos el archivo completo (sin Range) para poder guardarlo.
      const network = await fetch(url.href, { credentials: 'same-origin' });
      if (!network.ok) return network;
      await cache.put(key, network.clone());
      response = network;
    } catch {
      // Sin conexión y sin copia: la app recurre a la voz del sistema.
      return new Response(null, { status: 504, statusText: 'Offline' });
    }
  }
  return toRangeResponse(request, response);
}

async function handleNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(APP_SHELL_URL, { ignoreVary: true });
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch {
    return new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function handleAsset(request) {
  // ignoreVary: algunos servidores envían `Vary: Origin` y los scripts de módulo llevan Origin.
  const shellHit = await caches.match(request, { cacheName: SHELL_CACHE, ignoreVary: true });
  if (shellHit) return shellHit;
  const runtime = await caches.open(RUNTIME_CACHE);
  const runtimeHit = await runtime.match(request, { ignoreVary: true });
  if (runtimeHit) return runtimeHit;
  const response = await fetch(request);
  // Fuentes de otros alfabetos u otros recursos con hash: se guardan al usarse.
  if (response.ok && /\/assets\//.test(new URL(request.url).pathname)) {
    await runtime.put(request, response.clone());
  }
  return response;
}

// ---------- Enrutado ----------
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }
  if (url.pathname.startsWith(new URL('audio/', self.registration.scope).pathname) && url.pathname.endsWith('.mp3')) {
    event.respondWith(handleAudio(request, url));
    return;
  }
  event.respondWith(handleAsset(request));
});
