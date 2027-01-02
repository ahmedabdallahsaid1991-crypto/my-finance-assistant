// My Finance Assistant 7.9.86 MIX - login 6.3 + direct-write family (NO Cloud Functions, NO Blaze)
// Family spaces use direct Firestore writes (families/{joinCode} + requests) like 6.3 - works with current rules
// Upload this file NEXT TO index.html on GitHub Pages. Do NOT rename it.
/* 7.9.101: تحميل Firebase مؤجّل — مكتبات جوجل ما تتنزّلش مع فتح التطبيق.
   بتتحمّل أول ما التطبيق يحتاجها فعلًا: دخول/تسجيل/استعادة كلمة مرور، أو لو الجهاز
   عليه جلسة داخلة قبل كده. الدخول المحلي والتصفح من غير حساب مش محتاجينها. */
(function(){
  var LIBS = [
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js'
  ];
  window.__MFA_GOOGLE_ENABLED = true;
  window.__MFA_fbReal = window.__MFA_fbReal || {};
  var loading = null;
  function setStatus(m, k){ try{ if(window.__MFA_setCloudStatus) window.__MFA_setCloudStatus(m, k||'gold'); }catch(e){} }
  function ensure(){
    if(window.__MFA_fbReady) return Promise.resolve(true);
    if(loading) return loading;
    setStatus('جارٍ تجهيز خدمات الدخول...', 'gold');
    loading = new Promise(function(resolve){
      var left = LIBS.length;
      function finish(){
        loading = null;
        if(!window.firebase){ setStatus('تعذر تحميل Firebase - شغال محلي', 'red'); resolve(false); return; }
        try{ window.__MFA_initFirebase(); }catch(e){
          try{ console.warn('[MFA] init error', e); }catch(_e){}
          setStatus('خطأ في إعداد Firebase - شغال محلي', 'red'); resolve(false); return;
        }
        window.__MFA_fbReady = true;
        resolve(true);
      }
      LIBS.forEach(function(src){
        var s = document.createElement('script');
        s.src = src; s.async = false;   /* async=false: التنفيذ بنفس ترتيب الإضافة */
        s.onload = function(){ if(--left === 0) finish(); };
        s.onerror = function(){ if(--left === 0) finish(); };
        (document.head || document.documentElement).appendChild(s);
      });
    });
    return loading;
  }
  window.__MFA_loadFirebase = ensure;
  window.__MFA_firebaseLoaded = function(){ return !!window.__MFA_fbReady; };
  /* دوال بتنتظر تحميل Firebase بعدين تشتغل — نفس الأسماء القديمة */
  function needReal(name, busyMsg){
    return function(){
      var self = this, args = arguments;
      var m = document.getElementById('authMsg');
      if(m && busyMsg){ m.textContent = busyMsg; m.className = ''; }
      return ensure().then(function(ok){
        if(!ok){
          if(m){ m.textContent = 'تعذر تحميل خدمات الدخول — اتأكد من النت وجرّب تاني'; m.className = 'negative'; }
          throw {code:'auth/network-request-failed'};
        }
        var fn = window.__MFA_fbReal[name] || window[name];
        if(typeof fn !== 'function') throw {code:'auth/network-request-failed'};
        return fn.apply(self, args);
      });
    };
  }
  window.firebaseEmailLogin = needReal('firebaseEmailLogin', 'جارٍ تجهيز الدخول...');
  window.firebaseEmailSignup = needReal('firebaseEmailSignup', 'جارٍ تجهيز الحساب...');
  window.firebaseSignIn = needReal('firebaseSignIn', 'جارٍ تجهيز الدخول بجوجل...');
  window.firebaseSignInRedirect = window.firebaseSignIn;
  window.firebaseForgotPassword = needReal('firebaseForgotPassword');
  window.__MFA_updatePassword = needReal('__MFA_updatePassword');
  window.__MFA_deleteAccount = needReal('__MFA_deleteAccount');
  window.__MFA_resetCloudData = needReal('__MFA_resetCloudData');
  window.firebaseSignOut = function(){
    if(window.__MFA_fbReady) return;
    try{ localStorage.removeItem('mfa_fb_session'); }catch(e){}
    try{ location.reload(); }catch(e){}
  };
  window.firebaseSyncFamilySpace = function(){
    var real = window.__MFA_fbReal.firebaseSyncFamilySpace;
    if(window.__MFA_fbReady && typeof real === 'function') return real.apply(this, arguments);
  };
  window.__MFA_guestEntry = function(){
    try{ localStorage.setItem('mfa_guest','1'); }catch(e){}
    try{ localStorage.removeItem('mfa_fb_session'); }catch(e){}
    try{ sessionStorage.removeItem('mfa_just_signed_out'); sessionStorage.removeItem('mfa_so_ts'); }catch(e){}
    try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){}
    setStatus('دخول محلي - بياناتك على الجهاز بس، ودوس Google بعدين للمزامنة', 'gold');
  };
  /* 7.9.108: وضع الضيف يفضل داخل بعد إعادة تحميل الصفحة في نفس المتصفح.
     مفتاح mfa_guest بيتشال عند تسجيل الخروج (__MFA_signOut)، فمش هيرجع لوحده بعد الخروج. */
  function restoreGuest(){
    try{
      if(localStorage.getItem('mfa_guest') !== '1') return;
      if(window.__MFA_appShown) return;
      var soTs = +(sessionStorage.getItem('mfa_so_ts') || 0);
      if(sessionStorage.getItem('mfa_just_signed_out') === '1' && soTs > 0 && (Date.now() - soTs) < 12000) return;
      if(window.__MFA_guestEntry) window.__MFA_guestEntry();
    }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', restoreGuest);
  else restoreGuest();
  /* استرجاع الجلسة: لو الجهاز عليه حساب دخل قبل كده، حمّل Firebase بعد ما الشاشة تظهر */
  function warmup(){
    try{
      var hint = localStorage.getItem('mfa_fb_session') === '1';
      var back = sessionStorage.getItem('mfa_redirect_started') === '1';
      if(hint || back) ensure();
    }catch(e){}
  }
  if(document.readyState === 'complete') setTimeout(warmup, 250);
  else window.addEventListener('load', function(){ setTimeout(warmup, 250); });
})();

window.__MFA_initFirebase = function(){
  var CONFIG = {
    apiKey: "AIzaSyDcg94xo5l-u27lgRT_FYHp9k8ae4HplSk",
    authDomain: "my-finance-assistant-ee45d.firebaseapp.com",
    projectId: "my-finance-assistant-ee45d",
    storageBucket: "my-finance-assistant-ee45d.firebasestorage.app",
    messagingSenderId: "314382058607",
    appId: "1:314382058607:web:a8640fec17e004b074b99a"
  };
  // ---- Login diagnostics: HIDDEN for visitors. Show it only with ?debug=1 in the URL
  //      (or localStorage.setItem('mfa_debug','1')) when you need to debug a login. ----
  var DEBUG_LOGIN = false;
  try{
    DEBUG_LOGIN = /(^|[?&])debug=1(&|=|$)/.test(location.search) || localStorage.getItem('mfa_debug')==='1';
  }catch(e){}
  function loginDebug(msg){
    if(!DEBUG_LOGIN) return;
    try{
      var el = document.getElementById('mfa-login-debug');
      if(!el){
        el = document.createElement('div');
        el.id = 'mfa-login-debug';
        el.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;background:#1a0000;border:2px solid #ff6b6b;color:#fff;border-radius:12px;padding:10px;font-size:13px;line-height:1.8;text-align:right;direction:rtl';
        document.body.appendChild(el);
      }
      el.innerHTML = '<b>تشخيص الدخول - ملف الدخول v7.9.86 شغال ✅</b><br>' + msg;
      el.style.display = 'block';
    }catch(e){}
  }
  function hideLoginDebug(){ try{ var el = document.getElementById('mfa-login-debug'); if(el) el.style.display = 'none'; }catch(e){} }
  loginDebug('الرابط: ' + location.pathname + '<br>search: ' + (location.search||'(فاضي)').slice(0,120) + '<br>hash: ' + (location.hash||'(فاضي)').slice(0,120) + '<br>الحالة: بيستنى نتيجة الدخول...');
  function status(msg, kind){
    try{ if(window.__MFA_setCloudStatus) window.__MFA_setCloudStatus(msg, kind||'gold'); }catch(e){}
    console.log('[MFA cloud]', msg);
  }
  if(!window.firebase){
    status('تعذر تحميل Firebase - شغال محلي', 'red');
    return;
  }
  var app;
  try{
    app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(CONFIG);
  }catch(e){
    status('خطأ في إعداد Firebase - شغال محلي', 'red');
    return;
  }
  var auth = firebase.auth();
  var db = firebase.firestore();
  /* one quiet error handler for every live listener: a refused path stops instead of throwing uncaught */
  function quietListen(ref, onNext){
    try{
      return ref.onSnapshot(onNext, function(err){
        var c=(err&&err.code)||'';
        if(c==='permission-denied'||c==='firestore/permission-denied'){ try{ console.info('[MFA] listener stopped - no access to that path'); }catch(e){} }
        else { try{ console.warn('[MFA] listener error', c); }catch(e){} }
      });
    }catch(e){ try{ console.warn('[MFA] listener setup failed', e&&e.code); }catch(x){} return function(){}; }
  }
  /* 7.9.48: الكاش المحلي الدايم - أي كتابة بتتسجل على الجهاز الأول وتتبعت لوحدها لما النت يرجع */
  try{
    db.enablePersistence({ synchronizeTabs: true }).catch(function(e){
      try{ console.warn('offline cache:', e && e.code); }catch(x){}
    });
  }catch(e){}
  window.__mfaPendingWrites = 0;
  function track(p){
    window.__mfaPendingWrites = (window.__mfaPendingWrites||0) + 1;
    try{ window.__mfaSyncUpdate && window.__mfaSyncUpdate(window.__mfaPendingWrites, null); }catch(e){}
    var done=function(err){
      window.__mfaPendingWrites = Math.max(0,(window.__mfaPendingWrites||1)-1);
      try{ window.__mfaSyncUpdate && window.__mfaSyncUpdate(window.__mfaPendingWrites, err||null); }catch(e){}
    };
    return p.then(function(r){ done(null); return r; }, function(e){ done(e); throw e; });
  }
  window.__mfaTrackWrite = track;
  /* الدخول بجوجل: أحمد فعّل مزوّد Google في Firebase وضاف الدومين
     ahmedabdallahsaid1991-crypto.github.io في Authorized domains (25 ديسمبر 2026).
     لو رجع اتعطّل في الكونسول، خلي القيمة دي false والزرار هيختفي لوحده. */
  var GOOGLE_SIGNIN_ENABLED = true;
  try{ window.__MFA_GOOGLE_ENABLED = GOOGLE_SIGNIN_ENABLED; }catch(e){}
  var provider = new firebase.auth.GoogleAuthProvider();
  /* دايمًا اختيار الحساب — عشان لو فيه أكتر من حساب جوجل على الجهاز */
  try{ provider.setCustomParameters({ prompt: 'select_account' }); }catch(e){}
  var currentUid = null, saving = false, dirty = false, unsavedAt = 0;

  function docRef(uid){ return db.collection('users').doc(uid); }


  // ===== Private per-user notes (mushaf bookmarks, favourites, reflections) =====
  // Stored in the user's own document users/{uid}.private.* — never in the family space.
  window.firebasePrivateGet = function(){
    if(!currentUid) return Promise.resolve(null);
    return docRef(currentUid).get().then(function(d){ var j=d.data()||{}; return j.private||null; }).catch(function(){ return null; });
  };
  window.firebasePrivateSet = function(key, value){
    if(!currentUid) return Promise.resolve('no-user');
    var o={}; o['private.'+String(key)] = value;
    return track(docRef(currentUid).set(o, { merge: true })).then(function(){ return 'saved'; }).catch(function(e){ console.warn('private save', e); return 'error'; });
  };
  /* 7.9.100: مزامنة أذكى — بصمة محتوى (من غير التواريخ) عشان ما نكتب نفس المستند تاني،
     ودفعة تأجيل قصيرة بدل ما نرفع مع كل تعديل. */
  function contentSig(obj){
    try{
      var c = JSON.parse(JSON.stringify(obj||{}));
      delete c.updatedAt; delete c.cloudUpdatedAt;
      var sps = c.spaces||[];
      for(var i=0;i<sps.length;i++){ if(sps[i]) delete sps[i].updatedAt; }
      var str = JSON.stringify(c), h = 5381;
      for(var j=0;j<str.length;j++){ h = ((h<<5) + h + str.charCodeAt(j)) | 0; }
      return h + ':' + str.length;
    }catch(e){ return ''; }
  }
  window.__MFA_contentSig = contentSig;
  var savePending=false, saveTimer=null, lastCloudHash='', lastCloudUid='';
  var CLOUD_SAVE_DEBOUNCE = 1800;
  function saveCloud(force){
    if(saving){ savePending=true; return; }
    if(!auth.currentUser || !currentUid){ status('محفوظ على الجهاز بس — مفيش حساب سحابي داخل', 'gold'); return; }
    try{
      var data = window.__MFA_getDB ? window.__MFA_getDB() : null;
      if(!data) return;
      try{ if(!Number(data.updatedAt)) data.updatedAt = Date.now(); }catch(e){}
      /* آخر فرصة: البروفايل مايتحفظش في السحابة وهو لسه «مستخدم» أو من غير بريد */
      /* ممنوع نرفع بيانات حساب على حساب تاني */
      try{
        var _au=String((auth.currentUser&&auth.currentUser.email)||'').toLowerCase();
        var _pu=String(((data.profile||{}).email)||'').toLowerCase();
        if(_au && _pu && _pu!==_au){ status('البيانات دي مش بتاعة الحساب اللي داخل — مش هترفع', 'gold'); return; }
      }catch(e){}
      try{ var _p=data.profile||(data.profile={}); var _u=auth.currentUser;
        if(_u){ if(!_p.email && _u.email) _p.email=_u.email;
          if(!_p.name || _p.name==='مستخدم'){ var _dn=String(_u.displayName||'').trim(); if(_dn) _p.name=_dn; } }
      }catch(e){}
      /* لو نفس المحتوى اللي اترفع آخر مرة: مش محتاج كتابة جديدة */
      var _sig = contentSig(data);
      if(!force && _sig && _sig === lastCloudHash && lastCloudUid === currentUid) return;
      /* حماية من المسح: لو اللي هنرفعه فاضي والسحابة فيها حركات أو محافظ، منكتبش فوقها */
      var _empty = true;
      try{ _empty = (data.spaces||[]).every(function(sp){
        return !((sp.transactions||[]).length) && !((sp.bills||[]).length); }); }catch(e){ _empty=false; }
      if(_empty && !force){
        saving = true;
        status('بنتأكد من النسخة السحابية قبل الحفظ...', 'gold');
        track(docRef(currentUid).get()).then(function(snap){
          var cd = (snap && snap.exists && snap.data() && snap.data().data) || null;
          var hasData = false;
          try{ hasData = !!(cd && (cd.spaces||[]).some(function(sp){
            return (sp.transactions||[]).length || (sp.bills||[]).length; })); }catch(e){}
          if(hasData){
            saving = false;
            status('السحابة فيها بياناتك — مش هنكتب فوقها', 'red');
            try{ window.__MFA_cloudConflict = cd; }catch(e){}
            try{ if(window.__MFA_cloudConflictPrompt) window.__MFA_cloudConflictPrompt(); }catch(e){}
            return;
          }
          saving = false;
          /* 7.9.87: force — من غيرها كان بيرجع يفحص تاني ويلف على نفسه للأبد
             لأي حساب جديد لسه مفيهوش حركات، والكتابة ماكانتش بتوصل للسحابة خالص */
          saveCloud(true);
        }).catch(function(){ saving = false; saveCloud(true); });
        return;
      }
      saving = true;
      status('جارٍ الحفظ في السحابة...', 'gold');
      track(docRef(currentUid).set({ data: data, dataUpdatedAt: Number(data.updatedAt||Date.now()), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }))
        .then(function(){ saving = false; unsavedAt = 0; lastCloudHash = _sig; lastCloudUid = currentUid; status('تم الحفظ في السحابة ✅', 'green'); if(savePending){ savePending=false; saveCloud(); } })
        .catch(function(e){ saving = false; lastCloudHash = ''; status('تعذر الحفظ - شغال محلي', 'red'); console.warn(e); if(savePending){ savePending=false; saveCloud(); } });
    }catch(e){ saving = false; }
  }
    // ---- Family spaces 7.9 MIX: direct Firestore writes (6.3 style). NO Cloud Functions. ----
  // families/{joinCode} doc: { space, joinCode, ownerUid, memberUids, ... }
  // families/{joinCode}/requests/{uid} : join requests, one per requester
  var famUnsub = null, famSyncTimer = null, famSyncing = false, famLastSig = {};
  var watchedReqCode = null, reqUnsub = null, watchedMyCode = null, myReqUnsub = null;
  var watchedChatCode = null, chatUnsub = null;
  var dmWatchChatId = null, dmUnsub = null;
  function famDoc(code){ return db.collection('families').doc(code); }
  function reqDoc(code, uid){ return famDoc(code).collection('requests').doc(uid); }
  function makeCode(){ var c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o=''; for(var i=0;i<6;i++) o+=c[Math.floor(Math.random()*c.length)]; return o; }
  function famCodeOf(s){ return s && (s.joinCode || s.familyId) || null; }
  window.__MFA_getFirebaseUid = function(){ return currentUid; };
  
  window.__MFA_getFirebaseEmail = function(){ try{ return auth.currentUser ? (auth.currentUser.email||'') : ''; }catch(e){ return ''; } };
  // Reset cloud data: deletes ONLY this account's own cloud doc + join requests.
  // Auth account stays - use when an account still shows another account's data.
  window.__MFA_resetCloudData = function(){
    var uid = currentUid || (auth.currentUser && auth.currentUser.uid);
    if(!uid) return Promise.resolve('no-user');
    var jobs = [docRef(uid).delete()];
    try{ var dd = window.__MFA_getDB ? window.__MFA_getDB() : null;
      (dd && dd.spaces || []).forEach(function(sp){
        if(sp.type !== 'family' || !sp.joinCode) return;
        jobs.push(famDoc(sp.joinCode).collection('requests').doc(uid).delete().catch(function(){}));
      });
    }catch(e){}
    return Promise.all(jobs).then(function(){ return 'reset'; }).catch(function(e){ console.warn(e); return 'error'; });
  };
  window.firebaseLeaveFamily = function(code, uid){ if(!currentUid) return Promise.reject(new Error('no-user')); var ref = famDoc(code); return ref.get().then(function(snap){ if(!snap.exists) return false; var d = snap.data(); var sp = d.space||{}; sp.members = (sp.members||[]).filter(function(m){ return m.firebaseUid!==uid && m.id!==uid; }); sp.memberUids = (sp.memberUids||[]).filter(function(x){ return x!==uid; }); var uids = (d.memberUids||[]).filter(function(x){ return x!==uid; }); return ref.update({space: sp, memberUids: uids}).then(function(){ return true; }); }); };
window.firebaseDeleteFamily = function(code){ if(!currentUid) return Promise.reject(new Error('no-user')); return famDoc(code).delete().then(function(){ return true; }); };
window.firebaseRemoveSubSpaceRef = function(parentCode, subCode){ if(!currentUid) return Promise.reject(new Error('no-user')); var ref = famDoc(parentCode); return ref.get().then(function(snap){ if(!snap.exists) return false; var d = snap.data(); var sp = d.space||{}; sp.subSpaces = (sp.subSpaces||[]).filter(function(x){ return x.code!==subCode; }); return ref.update({space: sp}).then(function(){ return true; }); }); };
  /* ممنوع نشيل عضو من مستند العيلة: أي كتابة لـ memberUids بتضم اللي موجود في السحابة كمان */
  function mergeMemberUids(code, wanted){
    wanted = (wanted||[]).filter(Boolean);
    return famDoc(code).get().then(function(snap){
      var cur = (snap && snap.exists && snap.data() && snap.data().memberUids) || [];
      var out = [];
      cur.concat(wanted).concat([currentUid]).forEach(function(u){ if(u && out.indexOf(u)<0) out.push(u); });
      return out;
    }).catch(function(){
      var out = [];
      wanted.concat([currentUid]).forEach(function(u){ if(u && out.indexOf(u)<0) out.push(u); });
      return out;
    });
  }
// ===== 7.9.74: لما السيرفر يرفض حفظ مساحة العيلة، نقول للمستخدم بصراحة ونحاول تاني في هدوء =====
var famSyncRetries = 0, famRetryTimer = null;
/*ARCH-BEGIN*/
// ===== 7.9.86: أرشفة الحركات القديمة (تخزين بارد) — بتنقل الحركات الأقدم من 12 شهر لمستندات شهرية منفصلة =====
var ARCH = (function(){
  function pad(n){ return ('0' + n).slice(-2); }
  function cutoff(now, keep){ var d = new Date(now || Date.now()); d.setDate(1); d.setMonth(d.getMonth() - (keep || 12)); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-01'; }
  function sortTx(a){ return (a || []).slice().sort(function(x, y){ return String(x.id).localeCompare(String(y.id)); }); }
  function canon(txs){ return JSON.stringify(sortTx(txs)); }
  function hash(str){ var h = 5381; for(var i = 0; i < str.length; i++){ h = ((h << 5) + h + str.charCodeAt(i)) | 0; } return h + ':' + str.length; }
  function group(txs, cut){
    var months = {}, recent = [];
    (txs || []).forEach(function(t){
      var d = t && String(t.date || '');
      if(t && t.id && d && d < cut){ var k = d.slice(0, 7); (months[k] = months[k] || []).push(t); } else recent.push(t);
    });
    return { months: months, recent: recent };
  }
  function monthOf(txs, month){ return (txs || []).filter(function(t){ return t && String(t.date || '').slice(0, 7) === month; }); }
  function union(remote, local){            // same id: the local copy wins
    var map = {}, out = [];
    (remote || []).forEach(function(t){ if(t && t.id) map[t.id] = t; });
    (local || []).forEach(function(t){ if(t && t.id) map[t.id] = t; });
    Object.keys(map).forEach(function(k){ out.push(map[k]); });
    return out;
  }
  // What should this device hold for a month after fetching the cloud copy?
  function mergeMonth(local, remote, seenHash){
    var dirty = local.length > 0 && (seenHash === undefined || hash(canon(local)) !== seenHash);
    return dirty ? union(remote, local) : (remote || []);
  }
  return { cutoff: cutoff, sortTx: sortTx, canon: canon, hash: hash, group: group, monthOf: monthOf, union: union, mergeMonth: mergeMonth };
})();
window.__MFA_arch = ARCH;
function archCol(code){ return famDoc(code).collection('archive'); }
function archSeen(code){ try{ return JSON.parse(localStorage.getItem('mfa_arch_seen_' + code) || '{}') || {}; }catch(e){ return {}; } }
function archSetSeen(code, m){ try{ localStorage.setItem('mfa_arch_seen_' + code, JSON.stringify(m)); }catch(e){} }
window.__MFA_archSeen = archSeen; window.__MFA_archSetSeen = archSetSeen;
// Writes every old month whose content changed since this device last synced it (one document per month).
function archUpload(code, g){
  var seen = archSeen(code), col = archCol(code), months = Object.keys(g.months), emptyH = ARCH.hash(ARCH.canon([]));
  Object.keys(seen).forEach(function(m){ if(months.indexOf(m) < 0 && seen[m] !== emptyH) months.push(m); });   // everything in that month was deleted here
  var chain = Promise.resolve();
  months.forEach(function(m){
    var txs = g.months[m] || [];
    if(seen[m] === ARCH.hash(ARCH.canon(txs))) return;
    chain = chain.then(function(){
      var write = function(list){
        return col.doc(m).set({ month: m, txs: ARCH.sortTx(list), count: list.length, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), by: currentUid || '' })
          .then(function(){ seen[m] = ARCH.hash(ARCH.canon(list)); archSetSeen(code, seen); });
      };
      if(seen[m] === undefined){     // first time this device writes this month: merge with the cloud copy, never overwrite it
        return col.doc(m).get().then(function(snap){
          var d = snap.exists ? snap.data() : null;
          return write(ARCH.union(d && Array.isArray(d.txs) ? d.txs : [], txs));
        });
      }
      return write(txs);
    });
  });
  return chain;
}
window.firebaseArchiveFetch = function(code){
  return archCol(code).get().then(function(qs){
    var out = []; qs.forEach(function(d){ var x = d.data() || {}; out.push({ month: d.id, txs: Array.isArray(x.txs) ? x.txs : [] }); });
    return out;
  });
};
/*ARCH-END*/
var FAM_SIZE_MSG='مساحة العيلة وصلت للحد الأقصى للتخزين السحابي (1 ميجا) فمش هتتزامن لحد ما نقلّل حجمها. كل بياناتك محفوظة على تليفونك. افتح "حالة المزامنة" من القايمة.';
function famSyncBanner(show,msg){
  try{
    var id='mfaFamSyncNote', el=document.getElementById(id);
    if(!show){ if(el){ el.remove(); } return; }
    if(el){
      if(msg && el.getAttribute('data-m')!==msg){ var sp=el.querySelector('span'); if(sp) sp.textContent=msg; el.setAttribute('data-m',msg); }
      return;
    }
    el=document.createElement('div'); el.id=id;
    el.style.cssText='position:fixed;left:10px;right:10px;bottom:calc(var(--barh,62px) + env(safe-area-inset-bottom) + 14px);z-index:10090;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:14px;padding:10px 12px;font-size:12.5px;font-weight:700;line-height:1.6;box-shadow:0 10px 26px -16px rgba(0,0,0,.5)';
    el.setAttribute('data-m', msg||'');
    el.innerHTML='<span>'+(msg||'مش قادر أرفع تعديلات مساحة العيلة للسحابة دلوقتي — كل حاجة محفوظة على تليفونك وهحاول تاني لوحدي.')+'</span>';
    document.body.appendChild(el);
  }catch(e){}
}
function famRetryLater(){
  try{
    if(famRetryTimer) return;
    famSyncRetries++;
    var wait = Math.min(30000, 8000 * famSyncRetries);
    famRetryTimer = setTimeout(function(){
      famRetryTimer = null;
      try{ if(famSyncRetries<=8 && window.firebaseSyncFamilySpace) window.firebaseSyncFamilySpace(); }catch(e){}
    }, wait);
  }catch(e){}
}
window.__MFA_fbReal.firebaseSyncFamilySpace = function(){
    if(!currentUid || famSyncing) return;
    try{
      var s = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(!s || s.type !== 'family' || !famCodeOf(s) || s.status === 'pending') return;
      clearTimeout(famSyncTimer);
      famSyncTimer = setTimeout(function(){
        famSyncing = true;
        var payload = JSON.parse(JSON.stringify(s));
        // Chat also rides the space document as a fallback (last 60, text only) until the
        // chat subcollection rule is published. Receivers merge by id, so nothing is lost.
        try{
          payload.familyChat = (s.familyChat||[]).slice(-60).map(function(m){
            return { id:String(m.id||''), who:m.who||'', whoEmail:m.whoEmail||'', text:m.text||'', time:m.time||'', type:m.type||'text',
                     photoUrl: (m.photoUrl && String(m.photoUrl).length < 20000) ? m.photoUrl : '' };
          });
        }catch(e){ payload.familyChat = []; }
        delete payload.chat;
        payload.cloudUpdatedAt = Date.now();
        payload.ownerUid = s.ownerUid || currentUid;
        var isOwner = payload.ownerUid === currentUid;
        var _code = famCodeOf(s), _prep = Promise.resolve();
        try{
          // Archive on: old months go to their own documents FIRST; only after that succeeds is the space trimmed.
          if(s.archiveEnabled && window.__MFA_archFetched && window.__MFA_archFetched[_code]){
            var _cut = ARCH.cutoff(Date.now(), 12), _g = ARCH.group(payload.transactions, _cut);
            _prep = archUpload(_code, _g).then(function(){ payload.transactions = _g.recent; payload.archiveCutoff = _cut; payload.archiveEnabled = true; });
          }
        }catch(_e){}
        _prep.then(function(){
        var _bytes = 0; try{ _bytes = new Blob([JSON.stringify(payload)]).size; }catch(_e){}
        window.__MFA_famBytes = _bytes;
        if(_bytes > 1000000){            // Firestore rejects documents above 1,048,576 bytes: don't retry in vain
          famSyncing = false; try{ famSyncBanner(true, FAM_SIZE_MSG); }catch(_e){}
          return;
        }
        var ref = famDoc(famCodeOf(s));
        try{ if(s.familyId&&s.familyId!==famCodeOf(s)){ /* doc id wins once known */ } }catch(e){}
        /* 7.9.100: نفس محتوى آخر رفع ناجح؟ مفيش داعي لكتابة جديدة */
        var _famKey = famCodeOf(s), _fsig = contentSig(payload);
        if(_fsig && famLastSig[_famKey] === _fsig){ famSyncing = false; try{ window.__MFA_lastSync = Date.now(); localStorage.setItem('mfa_last_sync', String(window.__MFA_lastSync)); }catch(_e){} return; }
        var ts = firebase.firestore.FieldValue.serverTimestamp(), ms = Date.now();
        var done = function(){ famSyncing = false; try{ famSyncBanner(false); }catch(_e){} famSyncRetries = 0; if(_fsig) famLastSig[_famKey] = _fsig; try{ window.__MFA_lastSync = Date.now(); localStorage.setItem('mfa_last_sync', String(window.__MFA_lastSync)); }catch(_e){} };
        var fail = function(e){
          famSyncing = false; famLastSig[_famKey] = ''; console.warn(e);
          var c = (e && e.code) || '', m = String((e && e.message) || '');
          if(c === 'invalid-argument' || /exceeds the maximum|too large|1048576/i.test(m)){ try{ famSyncBanner(true, FAM_SIZE_MSG); }catch(_e){} return; }
          if(c === 'permission-denied' && !isOwner){ try{ famSyncBanner(true, 'مش مسموحلك تحفظ في مساحة العيلة دي. اتأكد إن اسمك لسه عضو فيها، أو إن القواعد في Firebase منشورة.'); }catch(_e){} return; }
          try{ famSyncBanner(true); }catch(_e){} famRetryLater();
        };
        // Only the shared space is written. memberUids/ownerUid change ONLY via the owner's accept flow.
        track(ref.update({ space: payload, updatedAt: ts, updatedMs: ms })).then(done).catch(function(e){
          var c = (e && e.code) || '';
          if(isOwner && (c === 'permission-denied' || c === 'not-found')){
            // First sync of a new family: create it (rules require the creator as the only member).
            mergeMemberUids(famCodeOf(s), payload.memberUids || []).then(function(uids){
              payload.memberUids = uids;
              return ref.set({ space: payload, joinCode: famCodeOf(s), ownerUid: payload.ownerUid || currentUid, memberUids: uids, updatedAt: ts, updatedMs: ms });
            }).then(done).catch(fail);
          } else { fail(e); }
        });
        }).catch(function(e){
          famSyncing = false; console.warn(e);
          try{ famSyncBanner(true); }catch(_e){} famRetryLater();
        });
      }, 1500);
    }catch(e){ famSyncing = false; }
  };
  // Make sure the document at the code the app shows really exists.
  // If the family lives under a different document id, copy it to the shown code (the old doc is left alone).
  window.firebaseEnsureFamilyDoc = function(space){
    if(!currentUid || !space || space.type!=='family' || space.status==='pending') return Promise.resolve('skip');
    var code = famCodeOf(space);
    if(!code) return Promise.resolve('no-code');
    return famDoc(code).get().then(function(snap){
      if(snap.exists){
        if(space.familyId!==code){ space.familyId=code; try{ window.__MFA_markDirty&&window.__MFA_markDirty(); }catch(e){} }
        return 'exists';
      }
      var other = space.familyId && space.familyId!==code ? space.familyId : (space.cloudFamilyId && space.cloudFamilyId!==code ? space.cloudFamilyId : null);
      var write = function(payload, ownerUid, memberUids){
        return mergeMemberUids(code, memberUids||[]).then(function(uids){
        return famDoc(code).set({ space: payload, joinCode: code, ownerUid: ownerUid, memberUids: uids, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() }, { merge: true })
          .then(function(){ space.familyId=code; return 'migrated'; });
        });
      };
      if(other){
        return famDoc(other).get().then(function(o){
          if(o.exists && o.data()){
            var d=o.data()||{}, payload=JSON.parse(JSON.stringify(d.space||space));
            payload.joinCode=code; payload.familyId=code;
            return write(payload, d.ownerUid||space.ownerUid||currentUid, (d.memberUids&&d.memberUids.length)?d.memberUids:[currentUid]);
          }
          var p2=JSON.parse(JSON.stringify(space)); p2.joinCode=code; p2.familyId=code;
          return write(p2, space.ownerUid||currentUid, [currentUid]);
        }).catch(function(){
          var p3=JSON.parse(JSON.stringify(space)); p3.joinCode=code; p3.familyId=code;
          return write(p3, space.ownerUid||currentUid, [currentUid]);
        });
      }
      var p4=JSON.parse(JSON.stringify(space)); p4.joinCode=code; p4.familyId=code;
      return write(p4, space.ownerUid||currentUid, [currentUid]);
    }).catch(function(e){ console.warn('ensureFamilyDoc', e); return 'error'; });
  };
  // Move the family document to a new code (used when the owner regenerates the code)
  window.firebaseMoveFamily = function(oldCode, newCode, space){
    if(!currentUid || !newCode) return Promise.reject(new Error('no-user'));
    var payload = JSON.parse(JSON.stringify(space||{}));
    payload.joinCode = newCode; payload.familyId = newCode;
    var ownerUid = payload.ownerUid || currentUid;
    var memberUids = (payload.memberUids&&payload.memberUids.length)?payload.memberUids:[currentUid];
    var doWrite = function(){
      return famDoc(newCode).set({ space: payload, joinCode: newCode, ownerUid: ownerUid, memberUids: memberUids, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() }, { merge: true });
    };
    var readOld = (oldCode && oldCode!==newCode) ? famDoc(oldCode).get().catch(function(){ return null; }) : Promise.resolve(null);
    return readOld.then(function(o){
      if(o && o.exists && o.data() && o.data().space){
        payload = JSON.parse(JSON.stringify(o.data().space));
        payload.joinCode = newCode; payload.familyId = newCode;
        ownerUid = o.data().ownerUid || ownerUid;
        memberUids = (o.data().memberUids&&o.data().memberUids.length)?o.data().memberUids:memberUids;
      }
      return doWrite();
    }).then(function(){ if(space){ space.familyId=newCode; } return {familyId:newCode, joinCode:newCode}; });
  };
  // Create a family doc DIRECTLY. Returns {familyId, joinCode} like the 7.0 UI expects.
  window.firebaseCreateFamily = function(name, space){
    if(!currentUid) return Promise.reject(new Error('no-user'));
    var code = (space && famCodeOf(space)) || makeCode();
    var payload = JSON.parse(JSON.stringify(space || {}));
    payload.joinCode = code; payload.familyId = code;
    payload.cloudUpdatedAt = Date.now();
    payload.ownerUid = (space && space.ownerUid) || currentUid;
    payload.memberUids = payload.memberUids && payload.memberUids.length ? payload.memberUids : [];
    return mergeMemberUids(code, payload.memberUids).then(function(uids){
      payload.memberUids = uids;
      return famDoc(code).set({ space: payload, joinCode: code, ownerUid: payload.ownerUid, memberUids: uids, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() }, { merge: true })
      .then(function(){ window.firebaseWatchFamily(code); return { familyId: code, joinCode: code, code: code }; });
    });
  };
  // Re-join / re-sync an existing family (already a member locally)
  window.firebaseJoinFamily = function(code){
    if(!currentUid || !code) return Promise.resolve('no-user');
    return famDoc(code).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().space){
        if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(snap.data().space, code);
        window.firebaseWatchFamily(code);
        return 'joined';
      }
      return 'not-found';
    }).catch(function(e){ console.warn(e); return 'error'; });
  };
  // Join = write ONE request doc under the family. No read of the family doc needed.
  window.firebaseSendJoinRequest = function(code, profile){
    if(!currentUid || !code) return Promise.resolve('no-user');
    profile = profile || {};
    return reqDoc(code, currentUid).delete().catch(function(){}).then(function(){ return reqDoc(code, currentUid).set({ uid: currentUid, name: profile.name||'عضو', email: profile.email||'', photo: profile.photo||'', familyRole: profile.familyRole||'', time: new Date().toLocaleString('ar-EG'), status: 'pending', createdAt: firebase.firestore.FieldValue.serverTimestamp() }); })
      .then(function(){ status('تم إرسال طلبك ✅ استنى موافقة رب الأسرة', 'green'); window.firebaseWatchMyRequest(code); return 'sent'; })
      .catch(function(e){
        console.warn(e);
        var c=(e&&e.code)||'', msg=(e&&e.message)||'';
        var reason = (c==='permission-denied') ? 'permission-denied'
          : (c==='not-found') ? 'not-found'
          : (c==='unavailable'||c==='network-request-failed') ? 'network'
          : (c||'unknown');
        try{ window.__mfaLastJoinError={code:c,message:msg,reason:reason}; }catch(_e){}
        status('تعذر إرسال الطلب ('+reason+')', 'red');
        return 'error';
      });
  };
  // ===== Family chat: one document per message in families/{code}/chat =====
  // Append-only so two phones can never overwrite each other's messages.
  window.firebaseSendFamilyChatMsg = function(msg){
    if(!currentUid || !msg || !msg.id) return Promise.resolve('no-user');
    var s = dmSpace();
    var code = s && famCodeOf(s);
    if(!code) return Promise.resolve('no-code');
    var payload = {
      id: String(msg.id),
      uid: currentUid,
      who: msg.who || '',
      whoEmail: msg.whoEmail || '',
      text: msg.text || '',
      type: msg.type || 'text',
      time: msg.time || '',
      photoUrl: (msg.photoUrl && String(msg.photoUrl).length < 600000) ? msg.photoUrl : '',
      clientMs: Number(msg.clientMs) || Date.now(),
      serverTime: firebase.firestore.FieldValue.serverTimestamp()
    };
    if(msg.replyTo && msg.replyTo.id) payload.replyTo = { id:String(msg.replyTo.id), who:String(msg.replyTo.who||''), text:String(msg.replyTo.text||'').slice(0,200) };
    if(msg.reactions && typeof msg.reactions==='object'){ var rk={}, rn=0; Object.keys(msg.reactions).forEach(function(k){ if(rn<40){ rk[String(k).slice(0,60)]=String(msg.reactions[k]).slice(0,8); rn++; } }); payload.reactions=rk; }
    if(msg.forwarded) payload.forwarded = true;
    if(msg.fwdFrom) payload.fwdFrom = String(msg.fwdFrom).slice(0,60);
    /* v2: the family chat travels inside the family document itself.
       The old families/{code}/chat subcollection is denied by the project's rules,
       so it is no longer written to at all. */
    try{
      var sp = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(sp){
        sp.familyChat = sp.familyChat || [];
        var exists = sp.familyChat.some(function(m){ return m && String(m.id)===String(payload.id); });
        if(!exists) sp.familyChat.push(payload);
        if(window.__MFA_cloudSave) window.__MFA_cloudSave(window.__MFA_getDB ? window.__MFA_getDB() : undefined);
      }
      try{ window.__mfaChatError=null; window.__mfaChatWatchError=null; }catch(_e){}
      return Promise.resolve('sent');
    }catch(e){
      try{ window.__mfaChatError={code:(e&&e.code)||'',message:(e&&e.message)||''}; }catch(_e){}
      return Promise.resolve('error');
    }
  };
  window.firebaseWatchFamilyChat = function(code){
    /* v2: nothing to watch here any more. The family chat rides in the family document,
       which the app already keeps in sync, so the denied subcollection listener is gone. */
    try{ window.__mfaChatWatchError=null; window.__mfaChatError=null; }catch(e){}
  };
  // ===== Private chat: one document per message in families/{code}/direct =====
  window.firebaseSendDirectMsg = function(msg){
    if(!currentUid || !msg || !msg.id) return Promise.resolve('no-user');
    var s = dmSpace();
    var code = s && famCodeOf(s);
    if(!code) return Promise.resolve('no-code');
    var payload = {
      id: String(msg.id), chatId: String(msg.chatId||''),
      participants: (msg.participants||[]).map(function(x){ return String(x||'').trim().toLowerCase(); }),
      fromUid: currentUid, fromEmail: msg.fromEmail||'', fromName: msg.fromName||'',
      to: msg.to||'', text: msg.text||'', type: msg.type||'text',
      photoUrl: msg.photoUrl||'', audioUrl: msg.audioUrl||'', time: msg.time||'',
      clientMs: Date.now(), serverTime: firebase.firestore.FieldValue.serverTimestamp()
    };
    return famDoc(code).collection('direct').doc(payload.id).set(payload,{merge:true})
      .then(function(){ return 'sent'; })
      .catch(function(e){ console.warn('dm send', e); try{ window.__mfaDMError={code:(e&&e.code)||'',message:(e&&e.message)||''}; }catch(_e){} return 'error'; });
  };
  /* الشات الخاص لازم يمشي في المساحة المشتركة (العيلة)، مش في المساحة الشخصية */
  function dmSpace(){
    try{
      var s = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(s && s.type==='family' && famCodeOf(s)) return s;
      var d = window.__MFA_getDB ? window.__MFA_getDB() : null;
      var fam = (d && d.spaces || []).filter(function(x){ return x && x.type==='family' && famCodeOf(x) && x.status!=='pending'; })[0];
      return fam || s;
    }catch(e){ return null; }
  }
  /* مسح للطرفين: صاحب الرسالة بس، والقواعد بتسمح له يعدّل مستنده */
  window.firebaseDeleteDirectMsg = function(msgId){
    if(!currentUid || !msgId) return Promise.resolve('no-user');
    var s = dmSpace();
    var code = s && famCodeOf(s);
    if(!code) return Promise.resolve('no-code');
    return famDoc(code).collection('direct').doc(String(msgId))
      .update({text:'تم حذف هذه الرسالة', type:'text', photoUrl:'', audioUrl:''})
      .then(function(){ return 'sent'; })
      .catch(function(e){ console.warn('dm delete', e); try{ window.__mfaDMDeleteError={code:(e&&e.code)||'',message:(e&&e.message)||''}; }catch(_e){} return 'error'; });
  };
  window.firebaseWatchDirectMsgs = function(chatId){
    if(!currentUid || !chatId) return;
    var _key = currentUid + '::' + chatId;
    if(dmWatchChatId===_key && dmUnsub) return;
    dmWatchChatId = _key;
    if(dmUnsub){ try{ dmUnsub(); }catch(e){} dmUnsub=null; }
    var s = dmSpace();
    var code = s && famCodeOf(s); if(!code) return;
    var _myEm = ''; try{ _myEm = String((auth.currentUser && auth.currentUser.email) || '').trim().toLowerCase(); }catch(_e){}
    if(!_myEm) return;
    dmUnsub = quietListen(famDoc(code).collection('direct').where('chatId','==',String(chatId)).where('participants','array-contains',_myEm).limit(200), function(qs){
      var msgs=[]; qs.forEach(function(d){ var m=d.data()||{}; if(!m.id) m.id=d.id; msgs.push(m); });
      try{ if(window.__MFA_mergeDirectMsgs) window.__MFA_mergeDirectMsgs(chatId, msgs); }catch(e){}
    }, function(e){ console.warn('dm watch', e); try{ window.__mfaDMWatchError={code:(e&&e.code)||'',message:(e&&e.message)||''}; }catch(_e){} });
  };
  // Owner watches pending requests live
  window.firebaseWatchJoinRequests = function(code){
    if(!currentUid || !code || watchedReqCode === code) return;
    watchedReqCode = code;
    if(reqUnsub) reqUnsub();
    reqUnsub = quietListen(famDoc(code).collection('requests').where('status', '==', 'pending'), function(qs){
      var reqs = [];
      qs.forEach(function(d){ var r = d.data(); if(r) reqs.push(Object.assign({ uid: d.id }, r)); });
      if(window.__MFA_setJoinRequests) window.__MFA_setJoinRequests(code, reqs);
    }, function(e){ console.warn(e); });
  };
  // Requester watches their own request for accept/reject
  window.firebaseWatchMyRequest = function(code){
    if(!currentUid || !code || watchedMyCode === code) return;
    watchedMyCode = code;
    if(myReqUnsub) myReqUnsub();
    myReqUnsub = quietListen(reqDoc(code, currentUid), function(snap){
      if(!snap.exists) return;
      var r = snap.data(); if(!r) return;
      if(r.status === 'accepted' && window.__MFA_onJoinAccepted) window.__MFA_onJoinAccepted(code);
      if(r.status === 'rejected' && window.__MFA_onJoinRejected) window.__MFA_onJoinRejected(code);
    }, function(e){ console.warn(e); });
  };
  // Owner answers: accept adds uid to memberUids, then marks the request
  window.firebaseAnswerJoinRequest = function(code, reqUid, accept){
    if(!currentUid || !code || !reqUid) return Promise.resolve('no-user');
    if(!accept) return reqDoc(code, reqUid).update({ status: 'rejected' }).catch(function(e){ console.warn(e); });
    return db.runTransaction(function(tx){
      return tx.get(famDoc(code)).then(function(snap){
        if(!snap.exists) throw new Error('no-family');
        var mu = snap.data().memberUids || [];
        if(mu.indexOf(reqUid) < 0) mu.push(reqUid);
        tx.update(famDoc(code), { memberUids: mu, updatedMs: Date.now() });
        tx.update(reqDoc(code, reqUid), { status: 'accepted' });
      });
    }).catch(function(e){ console.warn(e); return 'error'; });
  };
  window.firebaseWatchFamily = function(code){
    if(!code) return;
    if(famUnsub) famUnsub();
    famUnsub = famDoc(code).onSnapshot(function(snap){
      if(!snap.exists){ try{ if(window.__MFA_onFamilyDeleted) window.__MFA_onFamilyDeleted(code); }catch(e){} return; }
      var d = snap.data(); if(!d || !d.space) return;
      var local = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(local && famCodeOf(local) === code && local.cloudUpdatedAt && d.updatedMs && d.updatedMs <= local.cloudUpdatedAt) return;
      if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(d.space, code);
    }, function(err){
      var c=(err&&err.code)||'';
      try{ if(famUnsub) famUnsub(); }catch(e){}
      famUnsub=null;
      if(c==='permission-denied'||c==='firestore/permission-denied'){ console.info('[MFA] family watch: stopped, no access to families/'+code); }
      else { console.warn('[MFA] family watch error', c); }
    });
  };
  window.firebaseLoadFamily = function(code){
    if(!code) return Promise.resolve();
    return famDoc(code).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().space){
        if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(snap.data().space, code);
        window.firebaseWatchFamily(code);
      }
    }).catch(function(e){ console.warn(e); return 'not-member'; });
  };
// ---- Real call (WebRTC) - signaling via Firestore ----
  var __pc = null, __callId = null, __callUnsub = null, __candUnsub = null, __localStream = null, __pendingCand = [], __callVideo = false;
  function callDoc(code, id){ return famDoc(code).collection('calls').doc(id); }
  function flushCand(){
    if(!__pc || !__pc.remoteDescription || !__pc.remoteDescription.type) return;
    var q = __pendingCand; __pendingCand = [];
    q.forEach(function(c){ try{ __pc.addIceCandidate(new RTCIceCandidate(c)); }catch(e){} });
  }
  function closePC(){
    try{ if(__pc) __pc.close(); }catch(e){} __pc = null; __pendingCand = [];
    try{ if(__localStream) __localStream.getTracks().forEach(function(tr){ tr.stop(); }); }catch(e){} __localStream = null;
    if(__callUnsub){ try{ __callUnsub(); }catch(e){} } __callUnsub = null;
    if(__candUnsub){ try{ __candUnsub(); }catch(e){} } __candUnsub = null;
    var v = document.getElementById('localVideo'); if(v){ try{ v.srcObject = null; }catch(e){} }
    var rv = document.getElementById('remoteVideo'); if(rv){ try{ rv.srcObject = null; }catch(e){} rv.style.display = 'none'; }
  }
  function mediaFor(video){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('no-media'));
    var want = video ? { audio: true, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } } : { audio: true };
    return navigator.mediaDevices.getUserMedia(want).catch(function(e){
      if(video){
        try{ if(window.__MFA_callStatus) window.__MFA_callStatus('الكاميرا مش متاحة - هجرب مكالمة صوت بس'); }catch(_){}
        __callVideo = false;
        return navigator.mediaDevices.getUserMedia({ audio: true });
      }
      throw e;
    });
  }
  function makePC(code, callId){
    var pc = new RTCPeerConnection({ iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:openrelay.metered.ca:80' },
        { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
      ] });
    pc.onicecandidate = function(e){ if(e.candidate){ callDoc(code, callId).collection('candidates').add({ from: currentUid, candidate: e.candidate.toJSON() }).catch(function(){}); } };
    pc.ontrack = function(e){
      var st = (e.streams && e.streams[0]) || null;
      if(!st) return;
      if(e.track && e.track.kind === 'video'){
        var v = document.getElementById('remoteVideo');
        if(v){ v.srcObject = st; v.style.display = 'block'; try{ v.play().catch(function(){}); }catch(_){} }
        try{ if(window.__MFA_callVideoOn) window.__MFA_callVideoOn(true); }catch(_){}
      } else {
        var a = document.getElementById('remoteAudio');
        if(a){ a.srcObject = st; try{ a.play().catch(function(){}); }catch(_){} }
      }
    };
    pc.oniceconnectionstatechange = function(){ try{ if(window.__MFA_callNet) window.__MFA_callNet(pc.iceConnectionState); }catch(e){} };
    return pc;
  }
  function listenCandidates(code, callId){
    if(__candUnsub){ try{ __candUnsub(); }catch(e){} }
    __candUnsub = quietListen(callDoc(code, callId).collection('candidates'), function(qs){
      qs.docChanges().forEach(function(ch){
        if(ch.type !== 'added') return;
        var d = ch.doc.data(); if(!d || d.from === currentUid || !__pc) return;
        if(!__pc.remoteDescription || !__pc.remoteDescription.type){ __pendingCand.push(d.candidate); return; }
        try{ __pc.addIceCandidate(new RTCIceCandidate(d.candidate)); }catch(e){ __pendingCand.push(d.candidate); }
      });
    });
  }
  function dropCandidates(code, callId){
    try{
      callDoc(code, callId).collection('candidates').get().then(function(qs){
        qs.forEach(function(d){ d.ref.delete().catch(function(){}); });
      }).catch(function(){});
    }catch(e){}
  }
  window.__MFA_callDebug = function(){
    return __pc ? { ice: __pc.iceConnectionState, conn: __pc.connectionState, sig: __pc.signalingState, local: !!__localStream, video: __callVideo, callId: __callId, cand: __pendingCand.length } : { none: true, callId: __callId };
  };
  window.__MFA_callStats = function(){
    if(!__pc) return Promise.resolve(null);
    return __pc.getStats().then(function(rep){
      var out = { inboundAudio: 0, inboundVideo: 0, outboundAudio: 0, outboundVideo: 0, paired: 0, candidates: 0 };
      rep.forEach(function(s){
        if(s.type === 'inbound-rtp'){ if(s.kind === 'audio') out.inboundAudio += (s.bytesReceived || 0); if(s.kind === 'video') out.inboundVideo += (s.bytesReceived || 0); }
        if(s.type === 'outbound-rtp'){ if(s.kind === 'audio') out.outboundAudio += (s.bytesSent || 0); if(s.kind === 'video') out.outboundVideo += (s.bytesSent || 0); }
        if(s.type === 'candidate-pair' && s.state === 'succeeded'){ out.paired = 1; }
        if(s.type === 'local-candidate' || s.type === 'remote-candidate'){ out.candidates++; }
      });
      return out;
    }).catch(function(){ return null; });
  };
  window.firebaseStartCall = function(code, to, opts){
    if(!currentUid || !code) return;
    __callVideo = !!(opts && opts.video);
    var callId = 'call_' + Date.now() + '_' + Math.floor(Math.random()*1000);
    __callId = callId;
    window.__MFA_currentFamilyCode = code;
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(true, __callVideo);
    if(window.__MFA_callStatus) window.__MFA_callStatus('بيطلب الإذن للميكروفون' + (__callVideo ? ' والكاميرا' : '') + '...');
    mediaFor(__callVideo).then(function(stream){
      __localStream = stream;
      try{ if(window.__MFA_localStreamReady) window.__MFA_localStreamReady(stream, __callVideo); }catch(e){}
      __pc = makePC(code, callId);
      stream.getTracks().forEach(function(tr){ __pc.addTrack(tr, stream); });
      return __pc.createOffer().then(function(offer){
        return __pc.setLocalDescription(offer).then(function(){
          return callDoc(code, callId).set({ from: currentUid, fromName: (window.__MFA_getProfileName && window.__MFA_getProfileName()) || 'عضو', to: to || 'family', status: 'ringing', video: __callVideo, offer: { type: offer.type, sdp: offer.sdp }, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        });
      });
    }).then(function(){
      if(window.__MFA_callStatus) window.__MFA_callStatus('بيرن... مستني الطرف التاني يرد');
      listenCandidates(code, callId);
      __callUnsub = quietListen(callDoc(code, callId), function(snap){
        if(!snap.exists) return;
        var d = snap.data();
        if(d.answer && __pc && !__pc.currentRemoteDescription){
          __pc.setRemoteDescription(new RTCSessionDescription(d.answer)).then(function(){ flushCand(); }).catch(function(e){ console.warn(e); });
        }
        if(d.status === 'rejected'){ if(window.__MFA_callStatus) window.__MFA_callStatus('الطرف التاني رفض المكالمة'); setTimeout(function(){ window.firebaseEndCall(); }, 1500); }
        if(d.status === 'ended'){ window.firebaseEndCall(); }
      });
      setTimeout(function(){
        if(__callId === callId && __pc && !__pc.currentRemoteDescription){
          if(window.__MFA_callStatus) window.__MFA_callStatus('محدش رد - المكالمة اتقفلت');
          setTimeout(function(){ window.firebaseEndCall(); }, 1500);
        }
      }, 45000);
    }).catch(function(e){
      console.warn(e);
      if(window.__MFA_callStatus) window.__MFA_callStatus('اسمح للميكروفون' + (__callVideo ? ' والكاميرا' : '') + ' عشان المكالمة تشتغل');
    });
  };
  window.firebaseAnswerCall = function(callId, accept){
    var code = window.__MFA_lastIncomingCode; if(!code || !callId) return;
    if(!accept){ callDoc(code, callId).update({ status: 'rejected' }).catch(function(){}); return; }
    __callId = callId;
    window.__MFA_currentFamilyCode = code;
    var withVideo = !!window.__MFA_incomingVideo;
    __callVideo = withVideo;
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(true, withVideo);
    if(window.__MFA_callStatus) window.__MFA_callStatus('بيطلب الإذن للميكروفون' + (withVideo ? ' والكاميرا' : '') + '...');
    mediaFor(withVideo).then(function(stream){
      __localStream = stream;
      try{ if(window.__MFA_localStreamReady) window.__MFA_localStreamReady(stream, withVideo); }catch(e){}
      return callDoc(code, callId).get().then(function(snap){
        var d = snap.data();
        __pc = makePC(code, callId);
        stream.getTracks().forEach(function(tr){ __pc.addTrack(tr, stream); });
        return __pc.setRemoteDescription(new RTCSessionDescription(d.offer)).then(function(){
          flushCand();
          return __pc.createAnswer().then(function(answer){
            return __pc.setLocalDescription(answer).then(function(){
              return callDoc(code, callId).update({ answer: { type: answer.type, sdp: answer.sdp }, status: 'active' });
            });
          });
        });
      });
    }).then(function(){
      if(window.__MFA_callStatus) window.__MFA_callStatus('جاري الربط...');
      listenCandidates(code, callId);
      __callUnsub = quietListen(callDoc(code, callId), function(snap){ if(snap.exists && snap.data().status === 'ended') window.firebaseEndCall(); });
    }).catch(function(e){
      console.warn(e);
      if(window.__MFA_callStatus) window.__MFA_callStatus('اسمح للميكروفون' + (withVideo ? ' والكاميرا' : '') + ' عشان المكالمة تشتغل');
    });
  };
  window.firebaseEndCall = function(){
    var code = window.__MFA_currentFamilyCode;
    var id = __callId; __callId = null;
    closePC();
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(false);
    if(code && id){ callDoc(code, id).update({ status: 'ended' }).catch(function(){}); dropCandidates(code, id); }
  };
  window.firebaseWatchCalls = function(code){
    if(!currentUid || !code) return;
    window.__MFA_currentFamilyCode = code;
    quietListen(famDoc(code).collection('calls').where('status', '==', 'ringing'), function(qs){
      qs.forEach(function(doc){
        var d = doc.data(); if(!d || d.from === currentUid) return;
        var myEmail = (window.__MFA_getProfileEmail && window.__MFA_getProfileEmail()) || '';
        if(d.to !== 'family' && d.to !== myEmail) return;
        window.__MFA_lastIncomingCode = code;
        window.__MFA_incomingVideo = !!d.video;
        if(window.__MFA_showIncomingCall) window.__MFA_showIncomingCall({ id: doc.id, from: d.from, fromName: d.fromName, video: !!d.video });
      });
    });
  };
  function markDirty(){ dirty = true; }
  window.__MFA_cloudSave = function(){
    try{
      if(!currentUid) return;
      unsavedAt = Date.now();
      /* 7.9.100: نجمع التعديلات المتتالية في حفظ واحد بدل حفظ مع كل خطوة */
      if(saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function(){
        saveTimer = null;
        try{ if(!saving) saveCloud(); else { dirty = true; savePending = true; } }catch(e){}
      }, CLOUD_SAVE_DEBOUNCE);
    }catch(e){}
  };
  window.__MFA_flushCloudSave = function(){
    try{
      if(saveTimer){ clearTimeout(saveTimer); saveTimer = null; }
      if(!currentUid) return;
      if(!saving) saveCloud(); else { dirty = true; savePending = true; }
    }catch(e){}
  };
  // Auto-save: after any click/input + every 15s if changed
  document.addEventListener('click', markDirty, true);
  document.addEventListener('input', markDirty, true);
  document.addEventListener('change', markDirty, true);
  setInterval(function(){ if(dirty && currentUid){ dirty = false; if(saveTimer){ clearTimeout(saveTimer); saveTimer = null; } saveCloud(); } }, 15000);
  /* الموبايل بيقفل التاب من غير beforeunload — نلحق نحفظ لما الشاشة تختفي */
  document.addEventListener('visibilitychange', function(){ if(document.hidden){ try{ if(saveTimer) window.__MFA_flushCloudSave(); }catch(e){} } });
  window.addEventListener('online', function(){ try{ if(saveTimer) window.__MFA_flushCloudSave(); }catch(e){} });
  window.addEventListener('beforeunload', function(e){
    if(!currentUid) return;
    if(saveTimer){ clearTimeout(saveTimer); saveTimer = null; try{ saveCloud(); }catch(_e){} }
    var pending = saving || savePending || (unsavedAt && (Date.now()-unsavedAt) < 30000);
    if(!pending) return;
    try{ saveCloud(); }catch(_e){}
    try{
      e.preventDefault();
      e.returnValue = 'لسه فيه حفظ ماخلصش — لو قفلت دلوقتي ممكن الحركة الأخيرة ماتوصلش للسحابة.';
      return e.returnValue;
    }catch(_e){}
  });

  /* لما نختار نسخة الجهاز، منسيبش حاجة من السحابة تضيع: بنضم أي حركة موجودة هناك ومش هنا */
  function mergeKeepBoth(localData, cloudData){
    try{
      (localData.spaces||[]).forEach(function(ls){
        if(!ls) return;
        var cs=(cloudData.spaces||[]).filter(function(x){ return x && x.id===ls.id; })[0];
        if(!cs) return;
        ['transactions','budgets','bills','goals','assets','liabilities','recurring','gam3eya'].forEach(function(k){
          var l=ls[k]||[], c=cs[k]||[], have={};
          l.forEach(function(x){ if(x&&x.id) have[x.id]=1; });
          c.forEach(function(x){ if(x&&x.id&&!have[x.id]){ l.push(x); have[x.id]=1; } });
          ls[k]=l;
        });
      });
    }catch(e){}
    return localData;
  }
  function loadCloud(uid){
    status('جارٍ تحميل بياناتك...', 'gold');
    return docRef(uid).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().data){
        // Cloud exists. قبل ما نستبدل اللي على الجهاز: لو اللي على الجهاز أحدث
        // (حفظ لسه ماوصلش السحابة) منمسحوش — نرفعه بدل ما ننزّل القديم.
        var _cd = snap.data().data;
        var _localDB = window.__MFA_getDB ? window.__MFA_getDB() : null;
        var _cv = Number((_cd && _cd.updatedAt) || snap.data().dataUpdatedAt || 0) || 0;
        var _lv = Number((_localDB && _localDB.updatedAt) || 0) || 0;
        var _keepLocal = !!(_localDB && _lv > _cv && _localDB.ownerUid === uid);
        if(_keepLocal){
          try{ localStorage.setItem('mfa_cloud_kept_' + uid, JSON.stringify(_cd)); }catch(_e){}
          try{ mergeKeepBoth(_localDB, _cd); }catch(_e){}
          status('في تعديل على الجهاز أحدث من السحابة — حفظته في السحابة', 'gold');
          try{ saveCloud(); }catch(_e){}
        }
        try{
          /* 7.9.100: اللي نزل من السحابة هو الأساس — مش هنرفعه تاني من غير تعديل */
          if(!_keepLocal){ lastCloudHash = contentSig(_cd); lastCloudUid = uid; }
          if(!_keepLocal && window.__MFA_setDB) window.__MFA_setDB(_cd);
          try{
            var _si = window.__MFA_signupIdentity && window.__MFA_signupIdentity.get();
            if(_si){
              var _pn = String((snap.data().data.profile && snap.data().data.profile.name)||'');
              if(_pn === String(_si.name||'')){ window.__MFA_signupIdentity.clear(); }
              else if(window.__MFA_signupIdentity.apply()){ saveCloud(); }
            }
          }catch(e){}
          try{ var fs = window.__MFA_getCurrentSpace && window.__MFA_getCurrentSpace(); if(fs && fs.type==='family' && fs.joinCode) window.firebaseLoadFamily(fs.joinCode); }catch(e){}
          status('تم تحميل بياناتك من السحابة ✅', 'green');
          try{ var _db = window.__MFA_getDB ? window.__MFA_getDB() : null;
            (_db && _db.spaces || []).forEach(function(sp){
              if(sp.type !== 'family' || !sp.joinCode) return;
              if(sp.status === 'pending') window.firebaseWatchMyRequest(sp.joinCode);
              else if(sp.ownerUid === uid) window.firebaseWatchJoinRequests(sp.joinCode);
              if(sp.type === 'family' && sp.status !== 'pending') window.firebaseWatchCalls(sp.joinCode);
            });
          }catch(e){}
        }catch(e){ status('بيانات السحابة غير صالحة - شغال محلي', 'red'); }
      } else {
        // First time: upload silently - NO confirm dialog (user asked to remove it).
        // Safety: never upload data stamped with ANOTHER account's uid.
        var _db0 = window.__MFA_getDB ? window.__MFA_getDB() : null;
        if(_db0 && _db0.ownerUid && _db0.ownerUid !== uid){ status('شغال محلي - بياناتك على جهازك زي ما هي', 'gold'); }
        else { try{ if(window.__MFA_signupIdentity) window.__MFA_signupIdentity.apply(); }catch(e){} saveCloud(); }
      }
    }).catch(function(e){
      console.warn(e);
      status('تعذر تحميل السحابة - شغال محلي (راجع قواعد Firestore)', 'red');
    });
  }

  window.firebaseMarkDirty = markDirty;

  /* رسائل جوجل: كل فشل لازم يبان على شاشة الدخول.
     قبل كده كان في نداء لدالة اسمها loginError مش موجودة أصلًا، فالرسالة كانت
     بتضيع في صمت والشاشة ترجع لليوزر كأن مفيش حاجة حصلت. */
  function googleError(msg){
    try{ var el=document.getElementById('authMsg'); if(el){ el.textContent=msg; el.className='negative'; } }catch(e){}
    try{ status(msg,'red'); }catch(e){}
    try{ loginDebug('Google: '+msg); }catch(e){}
  }
  function googleErrorText(c){
    return c==='auth/unauthorized-domain' ? 'الدومين مش مصرّح في Firebase (Authorized domains)'
      : c==='auth/operation-not-allowed' ? 'الدخول بجوجل مش مفعّل في Firebase (Authentication ← Sign-in method)'
      : c==='auth/popup-blocked' ? 'المتصفح منع النافذة المنبثقة'
      : c==='auth/web-storage-unsupported' ? 'المتصفح مانع التخزين — افتح التطبيق في تاب عادي مش في وضع التطبيق المثبّت'
      : c==='auth/network-request-failed' ? 'النت وقع — جرّب تاني'
      : c==='auth/account-exists-with-different-credential' ? 'فيه حساب بنفس البريد بطريقة دخول تانية — ادخل بالبريد وكلمة المرور'
      : c==='auth/unauthorized-continue-uri' ? 'إعداد جوجل ناقص — كلّم اللي بيدير التطبيق'
      : 'تعذر الدخول بجوجل' + (c ? (' (' + c + ')') : '');
  }
  function redirectFallback(){
    try{
      sessionStorage.setItem('mfa_redirect_started','1');
      status('جارٍ تحويلك لصفحة جوجل...','gold');
      loginDebug('popup مش متاح — بنحوّل لـ redirect');
      return auth.signInWithRedirect(provider);
    }catch(err){
      googleError('المتصفح مش قادر يفتح جوجل — افتح التطبيق في Chrome وجرّب');
    }
  }
  window.firebaseSignIn = function(){
    if(!GOOGLE_SIGNIN_ENABLED){ googleError('الدخول بجوجل مش متفعّل — ادخل بالبريد وكلمة المرور'); return Promise.resolve('disabled'); }
    status('جارٍ فتح جوجل...', 'gold');
    loginDebug('دخول بجوجل: بنجرّب النافذة المنبثقة الأول');
    var p;
    try{ p = auth.signInWithPopup(provider); }catch(e){ return redirectFallback(); }
    return p.then(function(res){
      loginDebug('دخل بجوجل ✅ ' + ((res && res.user && res.user.email) || ''));
      status('تم الدخول بـ Google ✅','green');
      try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){}
      return res;
    }).catch(function(e){
      var c=(e && e.code) || '';
      loginDebug('فشل popup: <b>' + c + '</b>');
      if(c==='auth/popup-blocked' || c==='auth/operation-not-supported-in-this-environment' || c==='auth/web-storage-unsupported' || c==='auth/cancelled-popup-request'){
        return redirectFallback();
      }
      if(c==='auth/popup-closed-by-user'){ googleError('اتقفلت نافذة جوجل قبل ما تختار حسابك — جرّب تاني'); return; }
      googleError(googleErrorText(c));
    });
  };
  window.firebaseSignInRedirect = window.firebaseSignIn;
  /* 7.9.101: __MFA_guestEntry بقت فوق برا init عشان الدخول المحلي يشتغل من غير Firebase */
  // Redirect is ONLY used when the user taps it explicitly (popup-blocked box).
  // A flag marks the redirect so the return handler knows a redirect really happened.
  window.firebaseSignInRedirect = function(){
    if(!GOOGLE_SIGNIN_ENABLED){ status('الدخول بجوجل مش متفعّل — ادخل بالبريد وكلمة المرور', 'gold'); return; }
    try{ sessionStorage.setItem('mfa_redirect_started','1'); }catch(e){}
    status('جارٍ فتح Google...', 'gold');
    auth.signInWithRedirect(provider);
  };
  window.firebaseEmailLogin = function(email, pass){ status('جارٍ تسجيل الدخول...', 'gold'); return auth.signInWithEmailAndPassword(email, pass).then(function(res){ loginDebug('تم الدخول ✅ - ' + (res.user.email||'')); status('تم الدخول ✅', 'green'); try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){} try{ hideLoginDebug(); }catch(e){} return res; }).catch(function(e){ var msg = (e.code==='auth/user-not-found') ? 'مفيش حساب بالبريد ده - سجّل عائلة جديدة' : (e.code==='auth/wrong-password' || e.code==='auth/invalid-credential') ? 'كلمة المرور غلط' : (e.code==='auth/invalid-email') ? 'البريد مش صحيح' : (e.code==='auth/too-many-requests') ? 'محاولات كتير - استنى شوية وحاول تاني' : (e.message||''); loginDebug('خطأ في الدخول: <b>' + (e.code||'') + '</b><br>' + msg); status('تعذر الدخول', 'red'); throw e; }); };
window.__MFA_fbReal.firebaseEmailSignup = function(familyName, email, pass){ status('جارٍ إنشاء العائلة...', 'gold'); return auth.createUserWithEmailAndPassword(email, pass).then(function(res){ try{ window.__MFA_pendingFamilyName = familyName; }catch(e){} try{ var _db = window.__MFA_getDB ? window.__MFA_getDB() : null; if(_db){ _db.familyName = familyName; if(!_db.familyMembers || !_db.familyMembers.length){ _db.familyMembers = [{id:'head', name:'رب الأسرة', role:'رب الأسرة'}]; } } }catch(e){} loginDebug('الحساب اتعمل - بنتأكد من الجلسة'); status('بنتأكد من الدخول...', 'gold'); return res; }).catch(function(e){ var msg = (e.code==='auth/email-already-in-use') ? 'البريد ده مسجّل قبل كده - دوس دخول بدل التسجيل' : (e.code==='auth/weak-password') ? 'كلمة المرور ضعيفة - لازم 6 أحرف على الأقل' : (e.code==='auth/invalid-email') ? 'البريد مش صحيح' : (e.message||''); loginDebug('خطأ: <b>' + (e.code||'') + '</b><br>' + msg); status('تعذر إنشاء العائلة', 'red'); throw e; }); };
window.__MFA_updatePassword = function(currentPass, newPass){
    var u = auth.currentUser;
    if(!u || !u.email) return Promise.reject({code:'auth/no-user'});
    var cred = firebase.auth.EmailAuthProvider.credential(u.email, currentPass);
    return u.reauthenticateWithCredential(cred).then(function(){ return u.updatePassword(newPass); });
  };
window.firebaseForgotPassword = function(email){ return auth.sendPasswordResetEmail(email).then(function(){ loginDebug('بعتنا رابط استعادة كلمة المرور على بريدك ✅'); status('اتبعَت رابط الاستعادة ✅', 'green'); }).catch(function(e){ loginDebug('خطأ: ' + (e.code||'')); status('تعذر إرسال الرابط', 'red'); throw e; }); };
window.firebaseSignOut = function(){
    try{ var _k='myfinanceassistant56_html_local_v1'; var _d=localStorage.getItem(_k); if(_d && currentUid) localStorage.setItem(_k+'_backup_'+currentUid, _d); localStorage.removeItem(_k); localStorage.removeItem('mfa_guest'); localStorage.removeItem('mfa_fb_session'); }catch(e){} try{ sessionStorage.setItem('mfa_just_signed_out','1'); sessionStorage.setItem('mfa_so_ts', String(Date.now())); }catch(e){} try{ auth.signOut().then(function(){
      currentUid = null;
      status('تم تسجيل الخروج - شغال محلي', 'gold');
      location.reload();
    }).catch(function(){ location.reload(); }); }catch(e){ location.reload(); }
  };

  // Delete account: remove user's cloud doc + their join requests, then delete the Auth user.
  // Family space docs are kept so other members are not kicked out.
  window.__MFA_deleteAccount = function(){
    var user = auth.currentUser;
    if(!user) return Promise.resolve('no-user');
    var uid = user.uid;
    var jobs = [docRef(uid).delete()];
    try{
      var dd = window.__MFA_getDB ? window.__MFA_getDB() : null;
      (dd && dd.spaces || []).forEach(function(sp){
        if(sp.type !== 'family' || !sp.joinCode) return;
        jobs.push(famDoc(sp.joinCode).collection('requests').doc(uid).delete().catch(function(){}));
      });
    }catch(e){}
    return Promise.all(jobs).then(function(){ return user.delete(); })
      .then(function(){ currentUid = null; return 'deleted'; })
      .catch(function(e){
        if(e && e.code === 'auth/requires-recent-login') return 'reauth';
        console.warn(e); return 'error';
      });
  };

  auth.getRedirectResult().then(function(res){
    var wasRedirect = false;
    try{ wasRedirect = sessionStorage.getItem('mfa_redirect_started') === '1'; sessionStorage.removeItem('mfa_redirect_started'); }catch(e){}
    if(res && res.user){ loginDebug('رجع من Google: داخل ✅ - ' + (res.user.email||'')); status('تم الدخول بـ Google ✅', 'green'); }
    else if(wasRedirect){ googleError('رجعت من جوجل بس الجلسة مكتملتش — دوس «الدخول بجوجل» تاني، ولو حصل نفس الحاجة افتح التطبيق من Chrome مش من الأيقونة المثبتة.'); }
    // else: normal fresh load - nothing to report
  }).catch(function(e){
    console.warn(e);
    loginDebug('خطأ في إكمال الدخول: <b>' + (e&&e.code||'') + '</b><br>' + (e&&e.message||''));
    googleError(googleErrorText((e && e.code) || ''));
  });

  auth.onAuthStateChanged(function(user){
    if(user){ try{ var _soTs=+(sessionStorage.getItem('mfa_so_ts')||0); var _soFresh=_soTs>0 && (Date.now()-_soTs)<12000; if(sessionStorage.getItem('mfa_just_signed_out')==='1' && _soFresh){ sessionStorage.removeItem('mfa_just_signed_out'); sessionStorage.removeItem('mfa_so_ts'); try{ localStorage.removeItem('mfa_fb_session'); }catch(e){} try{ auth.signOut(); }catch(e){} try{ var _a=document.getElementById('authScreen'); if(_a){_a.style.display='flex';_a.style.visibility='visible';} }catch(e){} status('تم تسجيل الخروج ✅', 'green'); return; } }catch(e){} try{ if(window.__MFA_pendingInvite && window.__MFA_pendingInvite.code){ var _inv = window.__MFA_pendingInvite; window.__MFA_pendingInvite = null; try{ window.firebaseSendJoinRequest(_inv.code, {name: _inv.name||'عضو', email: user.email||'', photo: user.photoURL||'', familyRole: ''}).then(function(r){ try{ if(r === 'sent' && window.firebaseWatchMyRequest) window.firebaseWatchMyRequest(_inv.code); }catch(e){} if(window.__MFA_inviteResult) window.__MFA_inviteResult(r === 'sent' ? 'sent' : 'error', r); }).catch(function(e){ if(window.__MFA_inviteResult) window.__MFA_inviteResult('error', (e&&e.code)||''); }); }catch(e){ if(window.__MFA_inviteResult) window.__MFA_inviteResult('error', ''); } } }catch(e){} try{ if(window.__MFA_pendingFamilyName){ var _pdb = window.__MFA_getDB ? window.__MFA_getDB() : null; if(_pdb){ _pdb.familyName = window.__MFA_pendingFamilyName; if(!_pdb.familyMembers || !_pdb.familyMembers.length){ _pdb.familyMembers = [{id:'head', name:'رب الأسرة', role:'رب الأسرة'}]; } } window.__MFA_pendingFamilyName = null; } }catch(e){} try{ localStorage.removeItem('mfa_guest'); }catch(e){}
      hideLoginDebug();
      if(dmUnsub){ try{ dmUnsub(); }catch(e){} dmUnsub=null; }
      dmWatchChatId = null;
      currentUid = user.uid;
      try{ localStorage.setItem('mfa_fb_session','1'); }catch(e){}
      lastCloudHash = ''; lastCloudUid = ''; famLastSig = {};
      /* بيانات حساب تاني على نفس الجهاز: تتحفظ على جنب وتتشال قبل أي تحميل أو رفع */
      try{
        var _ld2 = window.__MFA_getDB ? window.__MFA_getDB() : null;
        var _ae2 = String((user.email||'')).toLowerCase();
        var _pe2 = _ld2 && _ld2.profile ? String(_ld2.profile.email||'').toLowerCase() : '';
        if(_ld2 && _ae2 && _pe2 && _pe2 !== _ae2 && window.__MFA_resetLocalData){ window.__MFA_resetLocalData('sign-in as '+_ae2); }
      }catch(e){}
      try{ var _k='myfinanceassistant56_html_local_v1'; var _raw=localStorage.getItem(_k); if(_raw){ var _ld=null; try{ _ld=JSON.parse(_raw); }catch(e){} if(_ld && _ld.ownerUid && _ld.ownerUid!==user.uid){ localStorage.setItem(_k+'_backup_'+_ld.ownerUid, _raw); localStorage.removeItem(_k); if(window.__MFA_seedDB && window.__MFA_setDB) window.__MFA_setDB(window.__MFA_seedDB()); } } }catch(e){}
      try{ if(window.__MFA_setProfile) window.__MFA_setProfile(user); }catch(e){}
      try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){} try{ var _a=document.getElementById('authScreen'); if(_a){_a.style.display='none';_a.style.visibility='hidden';} }catch(e){} try{ hideLoginDebug(); }catch(e){}
      loadCloud(user.uid);
    } else {
      currentUid = null; try{ localStorage.removeItem('mfa_fb_session'); }catch(e){} lastCloudHash = ''; lastCloudUid = ''; famLastSig = {};
      try{ var _soTs2=+(sessionStorage.getItem('mfa_so_ts')||0); if(!_soTs2 || (Date.now()-_soTs2)>12000){ sessionStorage.removeItem('mfa_just_signed_out'); sessionStorage.removeItem('mfa_so_ts'); } }catch(e){}
      loginDebug('مفيش مستخدم داخل - الدخول بالبريد وكلمة المرور. الرابط: ' + location.pathname + '<br>search: ' + (location.search||'(فاضي)').slice(0,120) + '<br>hash: ' + (location.hash||'(فاضي)').slice(0,120));
      try{
        if(navigator.serviceWorker){
          /* مش بنلغي الـ service worker هنا: الإلغاء كان بيحصل في نفس اللحظة اللي الصفحة بتحدّثه فيها،
             فكان بيطلع 3 أخطاء في الكونسول مع كل تحميل. الكاش بيتفضّى زي الأول، والـ sw بيجيب
             index.html و firebase-app.js من الشبكة الأول، فمفيش نسخة قديمة بتتخبى. */
          /* 7.9.87: مبنمسحش الكاش هنا — كان بيمسح الشل كل مرة حد يفتح التطبيق وهو مش داخل،
             فالفتح كان بيرجع ينزّل ٨٥٠ كيلو من الشبكة كل مرة. الكاش بقى مربوط برقم البيلد
             والـ service worker بيمسح النسخة القديمة لوحده لما ينزل بيلد جديد. */
        }
      }catch(e){}
      status('سجّل دخول للمزامنة السحابية', 'gold');
    }
  });

  // ---- Photo upload to Firebase Storage ----
  window.__MFA_uploadPhotoBlob = function(blob){
    if(!currentUid || !firebase.storage) return Promise.resolve(null);
    var ref = firebase.storage().ref('photos/' + currentUid + '/' + Date.now() + '.jpg');
    return ref.put(blob).then(function(){ return ref.getDownloadURL(); }).catch(function(e){ console.warn(e); return null; });
  };

  // ---- Push notifications (FCM) ----
  // يشتغل لما المستخدم يفعّل الإشعارات من الإعدادات ويلصق مفتاح VAPID من Firebase Console > Cloud Messaging.
  window.firebaseRequestPush = function(){
    try{
      if(!firebase.messaging || !('Notification' in window)) return;
      if(Notification.permission !== 'granted'){ Notification.requestPermission().then(function(p){ if(p==='granted') window.firebaseRequestPush(); }); return; }
      var vapid=''; try{ vapid=localStorage.getItem('mfa_fcm_vapid')||''; }catch(e){}
      if(!vapid) return; // من غير VAPID: إشعارات المتصفح المحلية شغالة من التطبيق نفسه
      var messaging = firebase.messaging();
      messaging.getToken({vapidKey: vapid}).then(function(token){
        if(token && currentUid){ firebase.firestore().collection('users').doc(currentUid).set({pushTokens: firebase.firestore.FieldValue.arrayUnion(token)}, {merge:true}).catch(function(){}); }
      }).catch(function(e){ console.warn(e); });
      messaging.onMessage(function(payload){ try{ var t=(payload.notification&&payload.notification.title)||'My Finance Assistant'; var b=(payload.notification&&payload.notification.body)||''; new Notification(t, {body:b}); }catch(e){} });
    }catch(e){ console.warn(e); }
  };
};

(function(){
  var _orig = window.firebaseEmailSignup;
  if(typeof _orig !== 'function') return;
  window.firebaseEmailSignup = function(familyName, email, pass){
    /* حساب جديد = مساحة جديدة: بيانات حساب تاني على نفس الجهاز تتشال قبل إنشاء العيلة */
    try{
      var d = window.__MFA_getDB ? window.__MFA_getDB() : null;
      var pe = d && d.profile ? String(d.profile.email||'').toLowerCase() : '';
      var ne = String(email||'').toLowerCase();
      if(d && pe && ne && pe !== ne && window.__MFA_resetLocalData){ window.__MFA_resetLocalData('signup as '+ne); }
    }catch(e){}
    return _orig.apply(this, arguments);
  };
})();

window.__MFA_restoreFromCloud = function(){
  /* مستقل عن الـ closure: بيقرأ مستند الحساب الحالي ويحطه في التطبيق */
  if(!window.__MFA_fbReady) return Promise.resolve('no-user');
  try{
    var u = (firebase.auth && firebase.auth().currentUser) || null;
    if(!u) return Promise.resolve('no-user');
    return firebase.firestore().collection('users').doc(u.uid).get().then(function(s){
      var d = (s && s.exists && s.data() && s.data().data) || null;
      if(!d) return 'no-data';
      try{ window.__MFA_cloudConflict = null; }catch(e){}
      if(window.__MFA_setDB) window.__MFA_setDB(d);
      try{ var st=document.getElementById('cloudStatus'); if(st){ st.textContent='تم استرجاع بياناتك من السحابة ✅'; st.className='pill green'; } }catch(e){}
      return 'restored';
    }).catch(function(e){ return 'error '+((e&&e.code)||''); });
  }catch(e){ return Promise.resolve('error'); }
};
