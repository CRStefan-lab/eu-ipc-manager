// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// CPIAAM Service Worker — v__VERSION__
// Prefixul cache-urilor il pune build.js din fisierul editiei: cache-urile sunt per origine, iar activate()
// sterge cache-urile vechi dupa prefix — cu acelasi prefix, doua editii pe acelasi domeniu si le-ar sterge reciproc.
// 0.30: bibliotecile sunt in index.html (src/lib), deci nu mai exista un cache separat pentru CDN. Numele cache-ului are
// acum forma <prefix>-app-v<versiune>, iar activate() sterge TOT ce incepe cu <prefix>- in afara de el: si copiile vechi
// ale aplicatiei (<prefix>-v<versiune>), si cache-ul CDN de pana la 0.29 (<prefix>-cdn-v1), care altfel ar ramane pe disc.
// Prefixul editiei ramane acelasi (cu „-” dupa el, „ipcm-” nu acopera „cpiaam-”), deci editiile nu-si sterg cache-urile.
const CACHE_NAME = '__CACHE_PREFIX__-app-v__VERSION__';

// Install — pre-cache app (fara CDN de la 0.30)
self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      // v14.0: cache:'no-cache' = browserul intreaba serverul (ETag) in loc sa serveasca copia din cache-ul HTTP.
      // GitHub Pages trimite max-age=600, deci fara asta, 10 minute dupa un upload, pre-cache-ul putea primi
      // versiunea VECHE si aplicatia rula 13.98 dupa ce rulase deja 13.99 (27.09.2026).
      caches.open(CACHE_NAME).then(cache => cache.addAll(['./index.html', './manifest.json', './favicon.ico', './icon-192.png'].map(u => new Request(u, { cache: 'no-cache' }))))
    ]).then(() => self.skipWaiting())
  );
});

// Activate — sterge toate cache-urile editiei in afara de cel curent (inclusiv cache-ul CDN de pana la 0.30)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('__CACHE_PREFIX__-') && k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — different strategies per resource type
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // v12.71: version.json → bypass SW (direct network). Manual update-check uses ?t=Date.now()
  // → cache miss → SW fallback to null cache → respondWith(null) → fetch throws "failed".
  // Letting browser handle directly avoids this whole class of issues.
  if (url.pathname.endsWith('/version.json')) return;

  // App files (index.html, manifest) → Stale-While-Revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      // v14.0: navigarea cere '/cpiaam-management/', iar pre-cache-ul tine '/cpiaam-management/index.html' —
      // chei diferite. Imediat dupa activarea unui SW nou (cache-ul vechi sters) prima navigare nu gasea nimic
      // si mergea la retea, adica la cache-ul HTTP (copia veche) sau, offline, la eroare. Acum cade pe
      // index.html-ul pre-cache-uit (adus cu no-cache la instalare, deci versiunea noua).
      caches.match(event.request).then(c => c || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)).then(cached => {
        // Clone cached BEFORE returning it — the original stream gets consumed by the page
        const cachedCompare = cached ? cached.clone() : null;
        const fetchPromise = fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(resp => {   // v14.0 revalidare, nu copia din cache-ul HTTP
          if (resp.ok) {
            // Two independent clones: one for cache.put, one for text() comparison
            const putClone = resp.clone();
            const compareClone = resp.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, putClone));
            // Notify page if index.html was updated
            if (event.request.url.includes('index.html') && cachedCompare) {
              cachedCompare.text().then(oldText => {
                compareClone.text().then(newText => {
                  if (oldText !== newText) {
                    self.clients.matchAll().then(clients => {
                      clients.forEach(c => c.postMessage({ type: 'UPDATE_AVAILABLE' }));
                    });
                  }
                });
              });
            }
          }
          return resp;
        }).catch(() => cached); // offline fallback
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Everything else — network first, no cache
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
