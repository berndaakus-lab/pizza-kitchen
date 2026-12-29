// Push notification handler injected into the service worker by next-pwa

self.addEventListener('push', event => {
  const data = event.data?.json() ?? {}
  event.waitUntil(
    self.registration.showNotification(data.title ?? 'New York Shawarma', {
      body:  data.body  ?? '',
      icon:  '/icon-192.png',
      badge: '/badge-96.png',
      tag:   data.tag  ?? 'nys-notification',
      data:  { url: data.url ?? '/' },
    })
  )
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const existing = list.find(c => c.url === url)
      if (existing) return existing.focus()
      return clients.openWindow(url)
    })
  )
})
