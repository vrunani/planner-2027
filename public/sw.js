/* Offline shell for the planner. Firebase data is cached by Firestore itself, not here. */
const VERSION = 'planner-__BUILD__'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/vision-board.jpg', '/icons/icon-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('planner-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const keep = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone()
    caches.open(VERSION).then((c) => c.put(req, copy))
  }
  return res
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Opening a page: use the network, fall back to the saved app shell when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => keep('/index.html', res)).catch(() => caches.match('/index.html').then((r) => r || caches.match('/'))),
    )
    return
  }

  // Built files have a hash in their name and never change: serve from the cache first.
  const built = url.origin === self.location.origin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
  if (built || fonts) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(req, res))))
  }
  // Everything else (Firebase, photos) goes straight to the network.
})
