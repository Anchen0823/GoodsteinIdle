// Scope storage to the project path. Other Pages sites may share this host.
const root = new URL(self.registration.scope)
const prefix = 'goodstein-idle:' + root.pathname + ':'
const key = prefix + '__RELEASE__'
const files = [/*__ASSETS__*/]
const assets = new Set(files.map(f => new URL(f, root).href))
const entry = new URL('index.html', root).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(key)
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const old of await caches.keys()) {
      if (old.startsWith(prefix) && old !== key) await caches.delete(old)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== root.origin) return
  if (request.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html')) {
    // Use new HTML immediately online. Old cached HTML and its matching
    // hashed bundles remain together if a release cannot finish installing.
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) return response
      } catch { /* offline */ }
      const cache = await caches.open(key)
      return (await cache.match(entry, { ignoreVary: true })) || Response.error()
    })())
  } else if (assets.has(url.href)) {
    // All URLs in this list are public, same-origin static files. A module
    // request can have a different Origin header than its install-time GET.
    event.respondWith((async () => {
      const cache = await caches.open(key)
      return (await cache.match(url.href, { ignoreVary: true })) || fetch(request)
    })())
  }
})
