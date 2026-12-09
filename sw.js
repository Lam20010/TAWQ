/* TAWQ service worker: only shows report notifications and opens the app when one is tapped */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data && e.notification.data.id;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { c.focus(); c.postMessage({ open: id }); return; }
    return self.clients.openWindow('./#app');
  }));
});
