/* Service worker — مواعيد الصلاة */
const VERSION = 'v2.1.0';
const SHELL = `shell-${VERSION}`;
const RUNTIME = `runtime-${VERSION}`;
// جدول المواعيد اللي الصفحة بتكتبه، عشان نقدر ننبّه والتطبيق مقفول
const SCHED = 'adhan-schedule-v1';
const SCHED_URL = new URL('./__adhan-schedule.json', self.registration.scope).href;
const SHELL_FILES = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png',
  './Amiri-400-arabic.woff2', './Amiri-400-latin.woff2',
  './Amiri-700-arabic.woff2', './Amiri-700-latin.woff2',
  './PlexSansArabic-400-arabic.woff2', './PlexSansArabic-400-latin.woff2',
  './PlexSansArabic-500-arabic.woff2', './PlexSansArabic-500-latin.woff2',
  './ArefRuqaa-400-arabic.woff2', './ArefRuqaa-400-latin.woff2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== RUNTIME && k !== SCHED).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Aladhan API: network first, then cache
  if (url.hostname === 'api.aladhan.com') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(RUNTIME).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || new Response('{"offline":true}', {
        headers: { 'Content-Type': 'application/json' }
      })))
    );
    return;
  }

  // Navigations: network first so a new deploy lands on the next visit, cache when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then(c => c.put('./index.html', copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Same-origin shell: cache first, refresh in background
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(hit => {
        const network = fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit || caches.match('./index.html'));
        return hit || network;
      })
    );
    return;
  }

  // everything else: stale-while-revalidate
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(RUNTIME).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});

/* ---------- تنبيه والتطبيق مقفول (أفضل محاولة) ---------- */
const pad2 = n => String(n).padStart(2, '0');
function hmOf(ms) {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function ymdOf(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
const DUE_WINDOW = 10 * 60 * 1000;

// المتصفح بيصحّي الـservice worker كل فترة (أندرويد، تطبيق مثبّت). لو صحّى في
// وقت قريب من الأذان بنبعت التنبيه؛ لو صحّى متأخر بنسيب اللي فات ومبنبعتش حاجة
// غلط، عشان التنبيه المتأخر بضاعة بايظة في تطبيق صلاة.
async function checkSchedule() {
  let cache;
  try { cache = await caches.open(SCHED); } catch { return; }
  const res = await cache.match(SCHED_URL);
  if (!res) return;
  let sched;
  try { sched = await res.json(); } catch { return; }
  if (!sched || !sched.on || !Array.isArray(sched.entries)) return;
  const now = Date.now();
  const due = sched.entries.filter(e => e && e.at <= now && e.at > now - DUE_WINDOW);
  for (const e of due) {
    const title = e.key === 'Sunrise' ? 'طلعت الشمس' : `حان الآن وقت أذان ${e.name}`;
    try {
      await self.registration.showNotification(title, {
        body: `${sched.city || ''} · ${hmOf(e.at)}`,
        icon: './icon-192.png', badge: './icon-192.png', dir: 'rtl', lang: 'ar',
        tag: `adhan-${e.key}-${ymdOf(e.at)}`, renotify: true, vibrate: [180, 90, 180],
        data: { url: './' }
      });
    } catch {}
  }
  if (due.length) {
    sched.entries = sched.entries.filter(e => e.at > now - DUE_WINDOW);
    try {
      await cache.put(SCHED_URL, new Response(JSON.stringify(sched), {
        headers: { 'Content-Type': 'application/json' }
      }));
    } catch {}
  }
}

self.addEventListener('periodicsync', event => {
  if (event.tag === 'adhan-check') event.waitUntil(checkSchedule());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});
