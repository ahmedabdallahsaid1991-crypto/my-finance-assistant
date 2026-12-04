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
  // ---- Shared family space (one Firestore doc per join code) ----
  var famUnsub = null, famSyncTimer = null, famSyncing = false;
  function famDoc(code){ return db.collection('families').doc(code); }
  window.firebaseSyncFamilySpace = function(){
    if(!currentUid || famSyncing) return;
    try{
      var s = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(!s || s.type !== 'family' || !s.joinCode) return;
      clearTimeout(famSyncTimer);
      famSyncTimer = setTimeout(function(){
        famSyncing = true;
        var payload = JSON.parse(JSON.stringify(s));
        payload.cloudUpdatedAt = Date.now();
        famDoc(s.joinCode).set({ space: payload, joinCode: s.joinCode, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() }, { merge: true })
          .then(function(){ famSyncing = false; })
          .catch(function(e){ famSyncing = false; console.warn(e); });
      }, 1500);
    }catch(e){}
  };
  window.firebaseJoinFamily = function(code){
    if(!currentUid || !code) return Promise.resolve('no-user');
    return famDoc(code).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().space){
        if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(snap.data().space, code);
        window.firebaseWatchFamily(code);
        return 'joined';
      }
      var s = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(s){
        var payload = JSON.parse(JSON.stringify(s));
        payload.cloudUpdatedAt = Date.now();
        return famDoc(code).set({ space: payload, joinCode: code, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() })
          .then(function(){ window.firebaseWatchFamily(code); return 'created'; });
      }
      return 'empty';
    }).catch(function(e){ console.warn(e); return 'error'; });
  };
  window.firebaseWatchFamily = function(code){
    if(!code) return;
    if(famUnsub) famUnsub();
    famUnsub = famDoc(code).onSnapshot(function(snap){
      if(!snap.exists) return;
      var d = snap.data(); if(!d || !d.space) return;
      var local = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(local && local.joinCode === code && local.cloudUpdatedAt && d.updatedMs && d.updatedMs <= local.cloudUpdatedAt) return;
      if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(d.space, code);
    });
  };
  window.firebaseLoadFamily = function(code){
    if(!code) return Promise.resolve();
    return famDoc(code).get().then(function(snap){
      if(snap.exists && snap.data() && snap.data().space){
        if(window.__MFA_applyFamilySpace) window.__MFA_applyFamilySpace(snap.data().space, code);
        window.firebaseWatchFamily(code);
      }
    }).catch(function(e){ console.warn(e); });
  };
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
          try{ var fs = window.__MFA_getCurrentSpace && window.__MFA_getCurrentSpace(); if(fs && fs.type==='family' && fs.joinCode) window.firebaseLoadFamily(fs.joinCode); }catch(e){}
          status('تم تحميل بياناتك من السحابة ✅', 'green');
        }catch(e){ status('بيانات السحابة غير صالحة - شغال محلي', 'red'); }
      } else {
        // First time: migrate local data to cloud after confirmation
        var go = confirm('أهلاً بيك لأول مرة في السحابة.\nنرفع بياناتك الحالية على حسابك؟\nلو دوست إلغاء هنبدأ بمساحة نضيفة.');
        if(go){ saveCloud(); }
        else {
          try{ if(window.__MFA_seedDB){ window.__MFA_seedDB(); } }catch(e){}
          saveCloud();
        }
        status('تم إنشاء حسابك السحابي ✅', 'green');
      }
    }).catch(function(e){
      console.warn(e);
      status('تعذر تحميل السحابة - شغال محلي (راجع قواعد Firestore)', 'red');
    });
  }

  window.firebaseSignUpEmail = function(name, email, pass){
    status('جارٍ إنشاء حسابك...', 'gold');
    auth.createUserWithEmailAndPassword(email, pass).then(function(cred){
      return cred.user.updateProfile({displayName: name}).then(function(){ return cred.user; });
    }).then(function(user){
      try{ if(window.__MFA_setProfile) window.__MFA_setProfile(user); }catch(e){}
      status('تم إنشاء حسابك ✅ أهلاً ' + name, 'green');
      forceShowApp();
      loadCloud(user.uid);
    }).catch(function(e){
      console.warn(e);
      var msg = e && e.code === 'auth/email-already-in-use' ? 'الإيميل ده متسجل قبل كده - دوس دخول بدل إنشاء حساب' : (e && e.message ? e.message : e);
      status(msg, 'red'); alert(msg);
    });
  };
  window.firebaseSignInEmail = function(email, pass){
    status('جارٍ الدخول...', 'gold');
    auth.signInWithEmailAndPassword(email, pass).then(function(cred){
      try{ if(window.__MFA_setProfile) window.__MFA_setProfile(cred.user); }catch(e){}
      status('تم الدخول ✅', 'green');
      forceShowApp();
      loadCloud(cred.user.uid);
    }).catch(function(e){
      console.warn(e);
      var msg = (e && (e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential')) ? 'الإيميل أو كلمة السر غلط - اتأكد منهم أو اعمل حساب جديد' : (e && e.message ? e.message : e);
      status(msg, 'red'); alert(msg);
    });
  };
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
