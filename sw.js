/* Munchy ohne Internet: Beim ersten Öffnen wandern alle Dateien ins Gerät, danach startet das Spiel von dort.
   Eine neue Fassung wird im Hintergrund geholt, überschreibt die alte und gilt ab dem nächsten Start. */
const VERSION = '51f6cc17e59e', NAME = 'munchy-neon-adventure-app', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const find = q => caches.open(NAME).then(c => c.match(q, { ignoreSearch: true }));
/* Alles oder nichts: Gespeichert wird erst, wenn jede Datei da ist und die Seite wirklich zu dieser Fassung gehört.
   Kurz nach einer Änderung liefert ein Server manchmal noch die alte Seite – dann klappt es beim nächsten Start. */
const whole = async r => { const t = await r.clone().text(); return t.includes(VERSION) && t.trimEnd().endsWith('</html>'); };
async function load() {
  const c = await caches.open(NAME), all = await Promise.all(FILES.map(f => fetch(new Request(f, { cache: 'reload' }))));
  if (all.some(r => !r.ok || r.redirected) || !(await whole(all[0]))) throw new Error('unvollständig');
  await Promise.all(FILES.map((f, i) => c.put(f, all[i])));
}
self.addEventListener('install', e => e.waitUntil(load().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const q = e.request.mode === 'navigate' ? './' : e.request;
  /* Klemmt der Speicher, wird noch einmal gesucht und sonst aus dem Netz geladen. War er leer (zum Beispiel nach einem iOS-Update), füllt er sich dabei wieder. */
  e.respondWith(find(q).then(r => r || find(q)).catch(() => null).then(r => r || fetch(e.request).then(n => { if (n.ok && !n.redirected) { const k = n.clone(); e.waitUntil((q === './' ? whole(k) : Promise.resolve(true)).then(y => y && caches.open(NAME).then(c => c.put(q, k))).catch(() => {})); } return n; })));
});
