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
    status('جارٍ فتح Google...', 'gold');
    auth.signInWithPopup(provider).catch(function(e){
      console.warn(e);
      status('تعذر الدخول بـ Google - تأكد من Authorized domains', 'red');
      alert('تعذر الدخول بـ Google.\nتأكد إن دومين GitHub Pages مضاف في Firebase > Authentication > Settings > Authorized domains.');
    });
  };
  window.firebaseSignOut = function(){
    auth.signOut().then(function(){
      currentUid = null;
      status('تم تسجيل الخروج - شغال محلي', 'gold');
      location.reload();
    });
  };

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
