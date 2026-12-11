/* My Finance Assistant 1 - Service Worker: NEVER cache auth/app shell */
var CACHE="mfa-v3";
var SW_BUILD="2026-12-11-1";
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
    e.respondWith(fetch(new Request(e.request,{cache:'no-store'})).then(function(res){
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

/* ===== 7.9.50: notifications that arrive with the app closed ===== */
var SNAP_URL='./mfa-snapshot.json';
var SEEN_KEY='./mfa-alert-seen.json';

var DATA_CACHE='mfa-alerts-data';
function readCacheJson(name){
  return caches.open(DATA_CACHE).then(function(c){
    return c.match(name).then(function(r){ return r?r.json():null; }).catch(function(){ return null; });
  });
}
function writeCacheJson(name,obj){
  return caches.open(DATA_CACHE).then(function(c){
    return c.put(name,new Response(JSON.stringify(obj),{headers:{'Content-Type':'application/json'}}));
  }).catch(function(){});
}
function daysLeftInMonth(){
  var d=new Date();
  var last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  return Math.max(1,last-d.getDate()+1);
}
function buildAlerts(snap){
  var out=[], seen=snap.seen||{}, now=Date.now(), mm=snap.month||'';
  var key=function(k){ return k+':'+(snap.dayKey||''); };
  if(!snap.alertsOn) return [];
  (snap.bills||[]).forEach(function(b){
    if(!b||b.paid) return;
    var today=new Date().getDate(), d=Number(b.day)||0;
    if(!d) return;
    var diff=d-today;
    if(diff<0 || diff<=3){
      var k=key('bill:'+b.id);
      if(seen[k]) return;
      var when = diff<0 ? ('فات ميعادها — كانت يوم '+d) : (diff===0?'مستحقة النهاردة':diff===1?'مستحقة بكرة':diff===2?'بعد يومين':('بعد '+diff+' أيام'));
      out.push({k:k,title:'فاتورة '+b.name,body:when+' · '+Math.round(b.amount)+' ج.م'});
    }
  });
  (snap.budgets||[]).forEach(function(b){
    var pct=b.limit?Math.round(b.spent/b.limit*100):0;
    if(pct>=85){
      var k=key('budget:'+b.category);
      if(seen[k]) return;
      out.push({k:k,title:'ميزانية '+b.category+' قربت تخلص',body:pct+'% — فاضل '+Math.round(b.limit-b.spent)+' ج.م من '+Math.round(b.limit)+' ج.م'});
    }
  });
  if(snap.me && snap.me.daily!==null && snap.me.daily<=60){
    var kd=key('daily:me');
    if(!seen[kd]) out.push({k:kd,title:'المسموح تصرفه النهاردة بقى قليل',body:'فاضل '+(snap.me.daily||0)+' ج.م بس من ميزانية الشهر'});
  }
  (snap.bigTx||[]).forEach(function(t){
    var k='tx:'+t.id;
    if(seen[k]) return;
    out.push({k:k,title:'مصروف كبير اتسجل',body:(t.who?t.who+' سجل ':'')+Math.round(t.amount)+' ج.م'+(t.category?(' — '+t.category):'')});
  });
  return out;
}
self.addEventListener('periodicsync',function(e){
  if(e.tag!=='mfa-alerts') return;
  e.waitUntil((async function(){
    var snap=await readCacheJson(SNAP_URL);
    if(!snap||!snap.alertsOn) return;
    var seen=(await readCacheJson(SEEN_KEY))||{};
    snap.seen=seen;
    var list=buildAlerts(snap);
    if(!list.length) return;
    for(var i=0;i<list.length;i++){
      var a=list[i];
      try{
        await self.registration.showNotification(a.title,{body:a.body,tag:a.k,icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./index.html'}});
      }catch(err){}
      seen[a.k]=Date.now();
    }
    await writeCacheJson(SEEN_KEY,seen);
  })());
});
self.addEventListener('message',function(e){
  var d=e.data||{};
  if(d.type==='mfa-version'){ try{ e.source.postMessage({type:'mfa-version',build:SW_BUILD,cache:CACHE}); }catch(err){} }
  if(d.type==='mfa-test'){
    e.waitUntil(self.registration.showNotification('إشعار تجريبي ✅',{body:'لو وصلتك الرسالة دي، الإشعارات شغالة على الموبايل.',icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./index.html'}}));
  }
  if(d.type==='mfa-check-now'){
    e.waitUntil((async function(){
      var snap=await readCacheJson(SNAP_URL);
      if(!snap||!snap.alertsOn) return;
      var seen=(await readCacheJson(SEEN_KEY))||{};
      snap.seen=seen;
      var list=buildAlerts(snap);
      for(var i=0;i<list.length;i++){
        try{ await self.registration.showNotification(list[i].title,{body:list[i].body,tag:list[i].k,icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./index.html'}}); }catch(err){}
        seen[list[i].k]=Date.now();
      }
      await writeCacheJson(SEEN_KEY,seen);
    })());
  }
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){ if('focus' in cs[i]) return cs[i].focus(); }
    if(self.clients.openWindow) return self.clients.openWindow('./index.html');
  }));
});
