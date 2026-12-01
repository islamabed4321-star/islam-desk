const CACHE = 'pdf-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
// Only PDFs are cached (stale-while-revalidate). Pages, names.json and guest manifests always go to the network.
self.addEventListener('fetch', (e) => {
    const r = e.request;
    const u = new URL(r.url);
    if (r.method !== 'GET' || u.origin !== location.origin || !/\/pdf\/f\d+\.pdf$/.test(u.pathname) || r.headers.has('range')) return;
    e.respondWith(caches.open(CACHE).then(async (c) => {
        const hit = await c.match(u.pathname);
        const net = fetch(r).then((res) => {
            if (res.status === 200) c.put(u.pathname, res.clone());
            else if (res.status === 404 || res.status === 410) c.delete(u.pathname);
            return res;
        }).catch(() => null);
        if (hit) { e.waitUntil(net); return hit; }
        return (await net) || Response.error();
    }));
});
