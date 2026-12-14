/*
 * Complément du service worker (importé par Workbox) :
 * toucher une notification de rappel ramène l'application au premier plan,
 * ou l'ouvre si elle était fermée.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus()
      }
      return self.clients.openWindow(self.registration.scope)
    }),
  )
})
