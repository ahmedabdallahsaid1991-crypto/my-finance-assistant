/* My Finance Assistant 1 - Service Worker
   7.9.87: الشل بيتقدّم من الكاش فورًا (cache-first) وبيتحدث في الخلفية،
   ورقم البيلد هو اللي بيفرّق النسخ: كل بيلد جديد بيكاش جديد والقديم بيتمسح.
   الملفات اللي بتتغير على السيرفر (build.json) بتتقري من الشبكة الأول. */
var SW_BUILD = '2027-01-02-1527';
var CACHE = 'mfa-' + SW_BUILD;
var V = '?v=202701021527';

/* الملفات اللي لازم تتخزن على الجهاز عشان التطبيق يفتح بسرعة ومن غير نت */
var SHELL = [
  './',
  './index.html',
  './styles.css' + V,
  './perf.css' + V,
  './ui.css' + V,
  './rwd.css' + V,
  './js/mfa-errors.js' + V,
  './js/mfa-finance.js' + V,
  './js/mfa-insights.js' + V,
  './js/mfa-merge.js' + V,
  './js/mfa-dialog.js' + V,
  './js/app-core.js' + V,
  './js/app-main.js' + V,
  './js/app-chat.js' + V,
  './js/app-daily.js' + V,
  './js/app-tools.js' + V,
  './js/app-muna.js' + V,
  './js/app-quran.js' + V,
  './js/app-ui.js' + V,
  './js/app-extras.js' + V,
  './js/mfa-loader.js' + V,
  './firebase-app.js' + V,
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './favicon.ico'
];

/* كاش بيانات الإشعارات - عمره ما يتمسح مع كاش الشل */
var DATA_CACHE = 'mfa-alerts-data';

function isShellAsset(path) {
  return path.endsWith('/') || path.endsWith('/index.html') ||
         path.endsWith('styles.css') || path.endsWith('rwd.css') || path.endsWith('perf.css') || path.endsWith('ui.css') || path.endsWith('firebase-app.js') ||
         path.indexOf('/js/app-') >= 0 || path.indexOf('/js/mfa-') >= 0;
}
function isDynamicHost(host) {
  return host.indexOf('firestore') >= 0 || host.indexOf('googleapis') >= 0 ||
         host.indexOf('getdaleelak') >= 0 || host.indexOf('firebaseio') >= 0;
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* cache:'reload' عشان ناخد نسخة السيرفر مش نسخة كاش المتصفح */
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* ملف ناقص ميهدّش التثبيت */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE && k !== DATA_CACHE && k.indexOf('mfa-') === 0;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* cache-first مع تحديث في الخلفية: بترجّع اللي على الجهاز فورًا وبتحدّثه بهدوء */
function cacheFirst(e) {
  e.respondWith((async function () {
    var cache = await caches.open(CACHE);
    var hit = await cache.match(e.request, { ignoreSearch: false });
    var net = fetch(e.request).then(function (res) {
      if (res && res.status === 200) { cache.put(e.request, res.clone()).catch(function () {}); }
      return res;
    }).catch(function () { return null; });
    if (hit) { e.waitUntil(net); return hit; }
    var fresh = await net;
    if (fresh) return fresh;
    /* أوفلاين ومفيش حاجة متخزنة: الشل على الأقل */
    var shell = await cache.match('./index.html');
    return shell || Response.error();
  })());
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var path = url.pathname;

  if (url.origin === self.location.origin) {
    /* build.json لازم يكون حديث عشان التطبيق يعرف إن فيه نسخة جديدة */
    if (path.endsWith('build.json') || path.endsWith('mfa-snapshot.json')) {
      var storeKey = path.endsWith('build.json') ? './build.json' : './mfa-snapshot.json';
      e.respondWith(fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(storeKey, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return caches.match(storeKey); }));
      return;
    }
    /* أي فتح صفحة: الشل من الكاش فورًا */
    if (req.mode === 'navigate') {
      e.respondWith((async function () {
        var cache = await caches.open(CACHE);
        var hit = await cache.match('./index.html');
        var net = fetch(req, { cache: 'no-store' }).then(function (res) {
          if (res && res.status === 200) { cache.put('./index.html', res.clone()).catch(function () {}); }
          return res;
        }).catch(function () { return null; });
        if (hit) { e.waitUntil(net); return hit; }
        var fresh = await net;
        return fresh || Response.error();
      })());
      return;
    }
    if (isShellAsset(path)) { cacheFirst(e); return; }
    cacheFirst(e);
    return;
  }

  /* خدمات البيانات الحية: الشبكة الأول ومفيش كاش إلا لو النت وقع */
  if (isDynamicHost(url.hostname)) {
    e.respondWith(fetch(req).catch(function () { return caches.match(req); }));
    return;
  }
  /* مكتبات Firebase من جوجل + أي أصل ثابت تاني */
  cacheFirst(e);
});

/* ===== 7.9.50: إشعارات بتوصل والتطبيق مقفول ===== */
var SNAP_URL = './mfa-snapshot.json';
var SEEN_KEY = './mfa-alert-seen.json';

function readCacheJson(name) {
  return caches.open(DATA_CACHE).then(function (c) {
    return c.match(name).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; });
  });
}
function writeCacheJson(name, obj) {
  return caches.open(DATA_CACHE).then(function (c) {
    return c.put(name, new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json' } }));
  }).catch(function () {});
}
function daysLeftInMonth() {
  var d = new Date();
  var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Math.max(1, last - d.getDate() + 1);
}
function buildAlerts(snap) {
  var out = [], seen = snap.seen || {}, now = Date.now(), mm = snap.month || '';
  var key = function (k) { return k + ':' + (snap.dayKey || ''); };
  if (!snap.alertsOn) return [];
  (snap.bills || []).forEach(function (b) {
    if (!b || b.paid) return;
    var today = new Date().getDate(), d = Number(b.day) || 0;
    if (!d) return;
    var diff = d - today;
    if (diff < 0 || diff <= 3) {
      var k = key('bill:' + b.id);
      if (seen[k]) return;
      var when = diff < 0 ? ('فات ميعادها — كانت يوم ' + d) : (diff === 0 ? 'مستحقة النهاردة' : diff === 1 ? 'مستحقة بكرة' : diff === 2 ? 'بعد يومين' : ('بعد ' + diff + ' أيام'));
      out.push({ k: k, title: 'فاتورة ' + b.name, body: when + ' · ' + Math.round(b.amount) + ' ج.م' });
    }
  });
  (snap.budgets || []).forEach(function (b) {
    var pct = b.limit ? Math.round(b.spent / b.limit * 100) : 0;
    if (pct >= 85) {
      var k = key('budget:' + b.category);
      if (seen[k]) return;
      out.push({ k: k, title: 'ميزانية ' + b.category + ' قربت تخلص', body: pct + '% — فاضل ' + Math.round(b.limit - b.spent) + ' ج.م من ' + Math.round(b.limit) + ' ج.م' });
    }
  });
  if (snap.me && snap.me.daily !== null && snap.me.daily <= 60) {
    var kd = key('daily:me');
    if (!seen[kd]) out.push({ k: kd, title: 'المسموح تصرفه النهاردة بقى قليل', body: 'فاضل ' + (snap.me.daily || 0) + ' ج.م بس من ميزانية الشهر' });
  }
  (snap.bigTx || []).forEach(function (t) {
    var k = 'tx:' + t.id;
    if (seen[k]) return;
    out.push({ k: k, title: 'مصروف كبير اتسجل', body: (t.who ? t.who + ' سجل ' : '') + Math.round(t.amount) + ' ج.م' + (t.category ? (' — ' + t.category) : '') });
  });
  return out;
}
self.addEventListener('periodicsync', function (e) {
  if (e.tag !== 'mfa-alerts') return;
  e.waitUntil((async function () {
    var snap = await readCacheJson(SNAP_URL);
    if (!snap || !snap.alertsOn) return;
    var seen = (await readCacheJson(SEEN_KEY)) || {};
    snap.seen = seen;
    var list = buildAlerts(snap);
    if (!list.length) return;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      try {
        await self.registration.showNotification(a.title, { body: a.body, tag: a.k, icon: './icon-192.png', badge: './icon-192.png', data: { url: './index.html' } });
      } catch (err) {}
      seen[a.k] = Date.now();
    }
    await writeCacheJson(SEEN_KEY, seen);
  })());
});
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'mfa-version') { try { e.source.postMessage({ type: 'mfa-version', build: SW_BUILD, cache: CACHE }); } catch (err) {} }
  if (d.type === 'mfa-test') {
    e.waitUntil(self.registration.showNotification('إشعار تجريبي ✅', { body: 'لو وصلتك الرسالة دي، الإشعارات شغالة على الموبايل.', icon: './icon-192.png', badge: './icon-192.png', data: { url: './index.html' } }));
  }
  if (d.type === 'mfa-check-now') {
    e.waitUntil((async function () {
      var snap = await readCacheJson(SNAP_URL);
      if (!snap || !snap.alertsOn) return;
      var seen = (await readCacheJson(SEEN_KEY)) || {};
      snap.seen = seen;
      var list = buildAlerts(snap);
      for (var i = 0; i < list.length; i++) {
        try { await self.registration.showNotification(list[i].title, { body: list[i].body, tag: list[i].k, icon: './icon-192.png', badge: './icon-192.png', data: { url: './index.html' } }); } catch (err) {}
        seen[list[i].k] = Date.now();
      }
      await writeCacheJson(SEEN_KEY, seen);
    })());
  }
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) return cs[i].focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./index.html');
  }));
});
