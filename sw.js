/* My Finance Assistant 7.9.15 - Service Worker: NEVER cache auth/app shell */
var CACHE='mfa-v7.9.15';
/* Only static assets are cached. index.html and firebase-app.js are ALWAYS network-first
   so a login fix is never hidden behind a stale cache. */
var CORE=['./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch',function(e){
  var url=new URL(e.request.url);
  if(e.request.method!=='GET') return;
  var path=url.pathname;
  var isShell = path.endsWith('/index.html') || path.endsWith('/') || path.endsWith('firebase-app.js');
  if(isShell){
    /* App shell + auth code: network first, cache only as offline fallback */
    e.respondWith(fetch(e.request).then(function(res){
      if(res && res.status===200 && url.origin===self.location.origin){
        var copy=res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return res;
    }).catch(function(){ return caches.match(e.request); }));
    return;
  }
  if(url.hostname.indexOf('firestore')>=0||url.hostname.indexOf('googleapis')>=0||url.hostname.indexOf('firebase')>=0||url.hostname.indexOf('getdaleelak')>=0){
    e.respondWith(fetch(e.request).catch(function(){ return caches.match(e.request); }));
    return;
  }
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).catch(function(){ return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function(hit){
    var net=fetch(e.request).then(function(res){
      if(res&&res.status===200&&url.origin===self.location.origin){
        var copy=res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return res;
    }).catch(function(){ return hit; });
    return hit||net;
  }));
});
