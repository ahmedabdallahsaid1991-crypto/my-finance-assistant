/* My Finance Assistant 6.4 - Service Worker
   - App files (html/js/json): network-first, cache as offline fallback  -> updates arrive immediately
   - Images/icons: cache-first
   - Firebase SDK (versioned gstatic URLs): cache-first -> app opens offline
   - Live data (Firestore/Auth/Storage APIs): never cached
   Bump CACHE on every release. */
var CACHE='mfa-v7';
var CORE=['./','./index.html','./firebase-app.js','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(CORE.map(function(u){ return c.add(u).catch(function(){}); }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
    }).then(function(){ return self.clients.claim(); })
  );
});

function put(req,res){
  if(!res||!(res.status===200||res.type==='opaque')) return;
  var copy=res.clone();
  caches.open(CACHE).then(function(c){ c.put(req,copy); }).catch(function(){});
}

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  var url=new URL(req.url);
  var host=url.hostname;
  var sameOrigin=url.origin===self.location.origin;

  // Firebase SDK files (immutable, versioned): cache-first so the app starts offline
  if(host==='www.gstatic.com' && url.pathname.indexOf('/firebasejs/')===0){
    e.respondWith(caches.match(req).then(function(hit){
      return hit||fetch(req).then(function(res){ put(req,res); return res; });
    }));
    return;
  }

  // Live data & auth: straight to the network, no caching
  if(host.indexOf('firestore')>=0||host.indexOf('googleapis')>=0||host.indexOf('firebaseapp.com')>=0||host.indexOf('firebasestorage')>=0||host.indexOf('identitytoolkit')>=0||host.indexOf('securetoken')>=0||host.indexOf('accounts.google')>=0||host.indexOf('getdaleelak')>=0){
    return;
  }

  if(!sameOrigin) return;

  // Pages and code: network-first, fall back to cache when offline
  if(req.mode==='navigate'||/\.(html|js|json)$/.test(url.pathname)||url.pathname.slice(-1)==='/'){
    e.respondWith(fetch(req).then(function(res){
      put(req,res);
      return res;
    }).catch(function(){
      return caches.match(req).then(function(hit){
        return hit||(req.mode==='navigate'?caches.match('./index.html'):undefined);
      });
    }));
    return;
  }

  // Images and everything else: cache-first
  e.respondWith(caches.match(req).then(function(hit){
    return hit||fetch(req).then(function(res){ put(req,res); return res; });
  }));
});
