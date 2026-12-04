/* 4AD offline copy. Keeps the app on the device so it opens with no internet.
   Online: the app is fetched fresh (so a new upload shows straight away) and the copy is updated.
   Offline, or a very slow connection: the saved copy opens. Your game itself lives in the browser's storage, not here. */
const CACHE = '4ad-offline-1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
async function page(req){
  const c = await caches.open(CACHE);
  try {
    const res = await timeout(fetch(req, {cache: 'no-cache'}), 5000);
    if (res && res.ok) c.put('./index.html', res.clone());
    return res;
  } catch (e) {
    return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
  }
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(page(r)); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res && res.ok) caches.open(CACHE).then(c => c.put(r, res.clone()));
    return res;
  })));
});
