// My Finance Assistant 4.2 - Firebase Final
// Google Auth + per-user Firestore sync (one document per user)
// Upload this file NEXT TO index.html on GitHub Pages. Do NOT rename it.
(function(){
  var CONFIG = {
    apiKey: "AIzaSyDcg94xo5l-u27lgRT_FYHp9k8ae4HplSk",
    authDomain: "my-finance-assistant-ee45d.firebaseapp.com",
    projectId: "my-finance-assistant-ee45d",
    storageBucket: "my-finance-assistant-ee45d.firebasestorage.app",
    messagingSenderId: "314382058607",
    appId: "1:314382058607:web:a8640fec17e004b074b99a"
  };
  function status(msg, kind){
    try{ if(window.__MFA_setCloudStatus) window.__MFA_setCloudStatus(msg, kind||'gold'); }catch(e){}
    try{ var m = document.getElementById('cloudAuthMsg'); if(m) m.textContent = msg; }catch(e){}
    console.log('[MFA cloud]', msg);
  }
  function forceShowApp(){
    try{ var el = document.getElementById('authScreen'); if(el) el.style.display = 'none'; }catch(e){}
    forceShowApp();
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
  var provider = new firebase.auth.GoogleAuthProvider();
  var currentUid = null, saving = false, dirty = false;

  function docRef(uid){ return db.collection('users').doc(uid); }

  function saveCloud(){
    if(!currentUid || saving) return;
    try{
      var data = window.__MFA_getDB ? window.__MFA_getDB() : null;
      if(!data) return;
      saving = true;
      status('جارٍ الحفظ في السحابة...', 'gold');
      docRef(currentUid).set({ data: data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
        .then(function(){ saving = false; status('تم الحفظ في السحابة ✅', 'green'); })
        .catch(function(e){ saving = false; status('تعذر الحفظ - شغال محلي', 'red'); console.warn(e); });
    }catch(e){ saving = false; }
  }
  function markDirty(){ dirty = true; }
  // Auto-save: after any click/input + every 15s if changed
  document.addEventListener('click', markDirty, true);
  document.addEventListener('input', markDirty, true);
  document.addEventListener('change', markDirty, true);
  setInterval(function(){ if(dirty && currentUid){ dirty = false; saveCloud(); } }, 15000);
  window.addEventListener('beforeunload', function(){ if(currentUid && dirty){ try{ saveCloud(); }catch(e){} } });

  function loadCloud(uid){
    status('جارٍ تحميل بياناتك...', 'gold');
    return docRef(uid).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().data){
        // Cloud exists -> use it (it replaces local in-memory data)
        try{
          if(window.__MFA_setDB) window.__MFA_setDB(snap.data().data);
          status('تم تحميل بياناتك من السحابة ✅', 'green');
          forceShowApp();
        }catch(e){ status('بيانات السحابة غير صالحة - شغال محلي', 'red'); }
      } else {
        // First time: migrate local data to cloud after confirmation
        var go = confirm('أهلاً بيك لأول مرة في السحابة.\nنرفع بياناتك الحالية على حسابك؟\nلو دوست إلغاء هنبدأ بمساحة نضيفة.');
        if(go){ saveCloud(); }
        else {
          try{ if(window.__MFA_setDB && window.__MFA_seedDB){ window.__MFA_setDB(window.__MFA_seedDB()); } }catch(e){}
          saveCloud();
        }
        forceShowApp();
        status('تم إنشاء حسابك السحابي ✅', 'green');
      }
    }).catch(function(e){
      console.warn(e);
      status('تعذر تحميل السحابة - شغال محلي (راجع قواعد Firestore)', 'red');
    });
  }

  window.firebaseSignIn = function(){
    status('جارٍ فتح Google... لو متفتحش، اسمح للنوافذ المنبثقة', 'gold');
    auth.signInWithRedirect(provider).catch(function(e){
      console.warn(e);
      status('تعذر الدخول بـ Google: ' + (e && e.message ? e.message : e), 'red');
      alert('تعذر الدخول بـ Google.\n' + (e && e.message ? e.message : '') + '\nتأكد إن دومين GitHub Pages مضاف في Firebase > Authentication > Settings > Authorized domains.');
    });
  };
  window.firebaseSignOut = function(){
    auth.signOut().then(function(){
      currentUid = null;
      status('تم تسجيل الخروج - شغال محلي', 'gold');
      location.reload();
    });
  };

  // After returning from Google redirect, complete sign-in
  try{
    auth.getRedirectResult().then(function(res){
      if(res && res.user){ status('تم الدخول بـ Google ✅', 'green'); forceShowApp(); }
    }).catch(function(e){ console.warn(e); status('تعذر إكمال الدخول: ' + (e && e.message ? e.message : e), 'red'); });
  }catch(e){}

  // Emergency entry: if cloud hangs, let user enter the app locally (data stays local)
  setTimeout(function(){
    try{
      var screen = document.getElementById('authScreen');
      if(screen && screen.style.display !== 'none' && !document.getElementById('mfaSkipBtn')){
        var b = document.createElement('button');
        b.id = 'mfaSkipBtn';
        b.textContent = 'تخطي والدخول بدون سحابة (تجريبي)';
        b.style.cssText = 'width:100%;padding:12px;margin-top:10px;border:1px solid #fff;border-radius:12px;background:transparent;color:#fff;font-size:14px;cursor:pointer';
        b.onclick = function(){ forceShowApp(); status('دخلت بدون سحابة - بياناتك محلية على الجهاز ده بس', 'gold'); };
        var btn = document.getElementById('googleSignInBtn');
        if(btn && btn.parentNode) btn.parentNode.insertBefore(b, btn.nextSibling);
      }
    }catch(e){}
  }, 5000);

  auth.onAuthStateChanged(function(user){
    if(user){
      currentUid = user.uid;
      try{ if(window.__MFA_setProfile) window.__MFA_setProfile(user); }catch(e){}
      try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){}
      loadCloud(user.uid);
    } else {
      currentUid = null;
      status('سجّل بـ Google للمزامنة السحابية', 'gold');
    }
  });
})();
