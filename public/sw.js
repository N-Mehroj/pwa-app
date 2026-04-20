const CACHE_NAME = 'notify-bridge-shell-v1'
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.ico']

const createNotificationOptions = (payload = {}) => ({
  body: payload.body ?? 'Bu test notification service worker orqali yuborildi.',
  icon: payload.icon ?? '/icons/icon-192.svg',
  badge: payload.badge ?? '/favicon.ico',
  tag: payload.tag ?? 'notify-bridge-test',
  data: {
    url: payload.url ?? '/',
  },
})

const showAppNotification = async (payload = {}) => {
  const title = payload.title ?? 'Notify Bridge'
  await self.registration.showNotification(title, createNotificationOptions(payload))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return
  }

  const requestUrl = new URL(event.request.url)

  if (requestUrl.origin !== self.location.origin) {
    return
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const networkResponse = fetch(event.request)
        .then((response) => {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone))
          return response
        })
        .catch(() => cachedResponse)

      return cachedResponse ?? networkResponse
    }),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'SHOW_NOTIFICATION') {
    return
  }

  event.waitUntil(showAppNotification(event.data.payload))
})

self.addEventListener('push', (event) => {
  const fallbackPayload = {
    title: 'Notify Bridge',
    body: 'Server push notification keldi.',
  }

  let payload = fallbackPayload

  if (event.data) {
    try {
      payload = event.data.json()
    } catch {
      payload = {
        ...fallbackPayload,
        body: event.data.text(),
      }
    }
  }

  event.waitUntil(showAppNotification(payload))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const targetUrl = event.notification.data?.url ?? '/'
      const existingClient = clients.find((client) => client.url.includes(targetUrl))

      if (existingClient) {
        return existingClient.focus()
      }

      return self.clients.openWindow(targetUrl)
    }),
  )
})