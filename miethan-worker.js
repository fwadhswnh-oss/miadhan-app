const store = 'miethan-local-books-v1';
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(
      fetch(request).catch(async () => (await (await caches.open(store)).match('/')) || Response.error())
    );
    return;
  }
  if (!/^\/(assets\/|_expo\/static\/|miethan-|manifest\.webmanifest|favicon\.ico)/.test(url.pathname)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(store);
      const hit = await cache.match(request.url);
      if (!hit) {
        const result = await fetch(request);
        if (result.status === 200) {
          try {
            await cache.put(request.url, result.clone());
          } catch {}
        }
        return result;
      }
      const range = request.headers.get('Range');
      const m = range && /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!m) return hit;
      const blob = await hit.blob();
      const start = Number(m[1]);
      const end = m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1;
      if (start > end)
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${blob.size}` } });
      return new Response(blob.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': blob.type || 'audio/mpeg',
          'Content-Length': String(end - start + 1),
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${blob.size}`,
        },
      });
    })()
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((list) => (list.length ? list[0].focus() : self.clients.openWindow('/')))
  );
});
