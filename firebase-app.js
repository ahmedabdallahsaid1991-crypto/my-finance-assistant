// My Finance Assistant 6.5 - Firebase with membership + WebRTC calls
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
  // ---- Login diagnostics (v6.4): quiet by default; real errors show a dismissible box ----
  var DEBUG_ON = false;
  try{ DEBUG_ON = /[?&]debug=1/.test(location.search) || localStorage.getItem('mfa_debug') === '1'; }catch(e){}
  function showBox(msg){
    try{
      var el = document.getElementById('mfa-login-debug');
      if(!el){
        el = document.createElement('div');
        el.id = 'mfa-login-debug';
        el.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;background:#1a0000;border:2px solid #ff6b6b;color:#fff;border-radius:12px;padding:10px;font-size:13px;line-height:1.8;text-align:right;direction:rtl';
        document.body.appendChild(el);
      }
      el.innerHTML = '';
      var x = document.createElement('button');
      x.type = 'button'; x.textContent = '✕';
      x.style.cssText = 'float:left;border:0;border-radius:8px;padding:2px 10px;font-size:15px;cursor:pointer';
      x.onclick = function(){ el.style.display = 'none'; };
      var d = document.createElement('div');
      d.innerHTML = '<b>تشخيص الدخول</b><br>' + msg;
      el.appendChild(x); el.appendChild(d);
      el.style.display = 'block';
    }catch(e){}
  }
  function loginDebug(msg){
    try{ console.log('[MFA login]', String(msg).replace(/<[^>]*>/g, ' ')); }catch(e){}
    if(DEBUG_ON) showBox(msg);
  }
  function loginError(msg){
    try{ console.warn('[MFA login]', String(msg).replace(/<[^>]*>/g, ' ')); }catch(e){}
    showBox(msg);
  }
  function hideLoginDebug(){ try{ var el = document.getElementById('mfa-login-debug'); if(el) el.style.display = 'none'; }catch(e){} }
  loginDebug('الرابط: ' + location.pathname + '<br>الحالة: بيستنى نتيجة الدخول...');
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
  // ---- Shared family space with membership (5.9) ----
  // families/{joinCode} doc: { space, joinCode, ownerUid, memberUids, ... }
  // families/{joinCode}/requests/{uid} : join requests, one per requester
  var famUnsub = null, famSyncTimer = null, famSyncing = false;
  var watchedReqCode = null, reqUnsub = null, watchedMyCode = null, myReqUnsub = null;
  function famDoc(code){ return db.collection('families').doc(code); }
  function reqDoc(code, uid){ return famDoc(code).collection('requests').doc(uid); }
  window.__MFA_getFirebaseUid = function(){ return currentUid; };
  window.firebaseSyncFamilySpace = function(){
    if(!currentUid || famSyncing) return;
    try{
      var s = window.__MFA_getCurrentSpace ? window.__MFA_getCurrentSpace() : null;
      if(!s || s.type !== 'family' || !s.joinCode || s.status === 'pending') return;
      clearTimeout(famSyncTimer);
      famSyncTimer = setTimeout(function(){
        famSyncing = true;
        var payload = JSON.parse(JSON.stringify(s));
        payload.cloudUpdatedAt = Date.now();
        payload.ownerUid = s.ownerUid || currentUid;
        var isOwner = payload.ownerUid === currentUid;
        var ref = famDoc(s.joinCode);
        var ts = firebase.firestore.FieldValue.serverTimestamp(), ms = Date.now();
        var done = function(){ famSyncing = false; };
        var fail = function(e){ famSyncing = false; console.warn(e); };
        // Only the shared space is written. memberUids/ownerUid are changed ONLY by the owner's accept flow.
        ref.update({ space: payload, updatedAt: ts, updatedMs: ms }).then(done).catch(function(e){
          var c = (e && e.code) || '';
          if(isOwner && (c === 'permission-denied' || c === 'not-found')){
            // First sync of a new family: create it (rules require the creator as the only member).
            payload.memberUids = [currentUid];
            ref.set({ space: payload, joinCode: s.joinCode, ownerUid: currentUid, memberUids: [currentUid], updatedAt: ts, updatedMs: ms }).then(done).catch(fail);
          } else { fail(e); }
        });
      }, 1500);
    }catch(e){ famSyncing = false; }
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
        payload.ownerUid = s.ownerUid || currentUid;
        payload.memberUids = [currentUid];
        return famDoc(code).set({ space: payload, joinCode: code, ownerUid: payload.ownerUid, memberUids: payload.memberUids, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedMs: Date.now() })
          .then(function(){ window.firebaseWatchFamily(code); return 'created'; });
      }
      return 'empty';
    }).catch(function(e){ console.warn(e); return 'not-member'; });
  };
  // Join = write ONE request doc under the family. No read of the family doc needed.
  window.firebaseSendJoinRequest = function(code, profile){
    if(!currentUid || !code) return Promise.resolve('no-user');
    return reqDoc(code, currentUid).delete().catch(function(){}).then(function(){ return reqDoc(code, currentUid).set({ uid: currentUid, name: profile.name||'عضو', email: profile.email||'', photo: profile.photo||'', familyRole: profile.familyRole||'', time: new Date().toLocaleString('ar-EG'), status: 'pending', createdAt: firebase.firestore.FieldValue.serverTimestamp() }); })
      .then(function(){ status('تم إرسال طلبك ✅ استنى موافقة رب الأسرة', 'green'); window.firebaseWatchMyRequest(code); return 'sent'; })
      .catch(function(e){ console.warn(e); status('تعذر إرسال الطلب - تأكد من الكود وقواعد Firestore', 'red'); return 'error'; });
  };
  // Owner watches pending requests live
  window.firebaseWatchJoinRequests = function(code){
    if(!currentUid || !code || watchedReqCode === code) return;
    watchedReqCode = code;
    if(reqUnsub) reqUnsub();
    reqUnsub = famDoc(code).collection('requests').onSnapshot(function(qs){
      var reqs = [];
      qs.forEach(function(d){ var r = d.data(); if(r && r.status === 'pending') reqs.push(r); });
      if(window.__MFA_setJoinRequests) window.__MFA_setJoinRequests(code, reqs);
    }, function(e){ console.warn(e); });
  };
  // Requester watches their own request for accept/reject
  window.firebaseWatchMyRequest = function(code){
    if(!currentUid || !code || watchedMyCode === code) return;
    watchedMyCode = code;
    if(myReqUnsub) myReqUnsub();
    myReqUnsub = reqDoc(code, currentUid).onSnapshot(function(snap){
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
    }).catch(function(e){ console.warn(e); return 'not-member'; });
  };
  // ---- Real voice call (WebRTC) - signaling via Firestore ----
  var __pc = null, __callId = null, __callUnsub = null, __candUnsub = null, __localStream = null;
  function callDoc(code, id){ return famDoc(code).collection('calls').doc(id); }
  function closePC(){
    try{ if(__pc) __pc.close(); }catch(e){} __pc = null;
    try{ if(__localStream) __localStream.getTracks().forEach(function(tr){ tr.stop(); }); }catch(e){} __localStream = null;
    if(__callUnsub) __callUnsub(); __callUnsub = null;
    if(__candUnsub) __candUnsub(); __candUnsub = null;
  }
  function makePC(code, callId){
    var pc = new RTCPeerConnection({ iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:openrelay.metered.ca:80' },
        { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
      ] });
    pc.onicecandidate = function(e){ if(e.candidate){ callDoc(code, callId).collection('candidates').add({ from: currentUid, candidate: e.candidate.toJSON() }).catch(function(){}); } };
    pc.ontrack = function(e){ var a = document.getElementById('remoteAudio'); if(a){ a.srcObject = e.streams[0]; a.play().catch(function(){}); } };
    return pc;
  }
  function listenCandidates(code, callId){
    if(__candUnsub) __candUnsub();
    __candUnsub = callDoc(code, callId).collection('candidates').onSnapshot(function(qs){
      qs.docChanges().forEach(function(ch){
        if(ch.type !== 'added') return;
        var d = ch.doc.data(); if(!d || d.from === currentUid || !__pc) return;
        try{ __pc.addIceCandidate(new RTCIceCandidate(d.candidate)); }catch(e){}
      });
    });
  }
  window.firebaseStartCall = function(code, to){
    if(!currentUid || !code) return;
    var callId = 'call_' + Date.now() + '_' + Math.floor(Math.random()*1000);
    __callId = callId;
    window.__MFA_currentFamilyCode = code;
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(true);
    if(window.__MFA_callStatus) window.__MFA_callStatus('بيطلب الإذن للميكروفون...');
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      __localStream = stream;
      __pc = makePC(code, callId);
      stream.getTracks().forEach(function(tr){ __pc.addTrack(tr, stream); });
      return __pc.createOffer().then(function(offer){
        return __pc.setLocalDescription(offer).then(function(){
          return callDoc(code, callId).set({ from: currentUid, fromName: (window.__MFA_getProfileName && window.__MFA_getProfileName()) || 'عضو', to: to || 'family', status: 'ringing', offer: { type: offer.type, sdp: offer.sdp }, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        });
      });
    }).then(function(){
      if(window.__MFA_callStatus) window.__MFA_callStatus('بيرن... مستني الطرف التاني يرد');
      listenCandidates(code, callId);
      __callUnsub = callDoc(code, callId).onSnapshot(function(snap){
        if(!snap.exists) return;
        var d = snap.data();
        if(d.answer && __pc && !__pc.currentRemoteDescription){
          __pc.setRemoteDescription(new RTCSessionDescription(d.answer)).then(function(){ if(window.__MFA_callStatus) window.__MFA_callStatus('متصل 🎙'); }).catch(function(){});
        }
        if(d.status === 'rejected'){ if(window.__MFA_callStatus) window.__MFA_callStatus('الطرف التاني رفض المكالمة'); setTimeout(function(){ window.firebaseEndCall(); }, 1500); }
        if(d.status === 'ended'){ window.firebaseEndCall(); }
      });
      setTimeout(function(){ if(__callId === callId && __pc && !__pc.currentRemoteDescription){ if(window.__MFA_callStatus) window.__MFA_callStatus('محدش رد - المكالمة اتقفلت'); setTimeout(function(){ window.firebaseEndCall(); }, 1500); } }, 45000);
    }).catch(function(e){ console.warn(e); if(window.__MFA_callStatus) window.__MFA_callStatus('اسمح للميكروفون عشان المكالمة تشتغل'); });
  };
  window.firebaseAnswerCall = function(callId, accept){
    var code = window.__MFA_lastIncomingCode; if(!code || !callId) return;
    if(!accept){ callDoc(code, callId).update({ status: 'rejected' }).catch(function(){}); return; }
    __callId = callId;
    window.__MFA_currentFamilyCode = code;
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(true);
    if(window.__MFA_callStatus) window.__MFA_callStatus('بيطلب الإذن للميكروفون...');
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      __localStream = stream;
      return callDoc(code, callId).get().then(function(snap){
        var d = snap.data();
        __pc = makePC(code, callId);
        stream.getTracks().forEach(function(tr){ __pc.addTrack(tr, stream); });
        return __pc.setRemoteDescription(new RTCSessionDescription(d.offer)).then(function(){
          return __pc.createAnswer().then(function(answer){
            return __pc.setLocalDescription(answer).then(function(){
              return callDoc(code, callId).update({ answer: { type: answer.type, sdp: answer.sdp }, status: 'active' });
            });
          });
        });
      });
    }).then(function(){
      if(window.__MFA_callStatus) window.__MFA_callStatus('متصل 🎙');
      listenCandidates(code, callId);
      __callUnsub = callDoc(code, callId).onSnapshot(function(snap){ if(snap.exists && snap.data().status === 'ended') window.firebaseEndCall(); });
    }).catch(function(e){ console.warn(e); if(window.__MFA_callStatus) window.__MFA_callStatus('اسمح للميكروفون عشان المكالمة تشتغل'); });
  };
  window.firebaseEndCall = function(){
    var code = window.__MFA_currentFamilyCode;
    var id = __callId; __callId = null;
    closePC();
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(false);
    if(code && id) callDoc(code, id).update({ status: 'ended' }).catch(function(){});
  };
  window.firebaseWatchCalls = function(code){
    if(!currentUid || !code) return;
    window.__MFA_currentFamilyCode = code;
    famDoc(code).collection('calls').where('status', '==', 'ringing').onSnapshot(function(qs){
      qs.forEach(function(doc){
        var d = doc.data(); if(!d || d.from === currentUid) return;
        var myEmail = (window.__MFA_getProfileEmail && window.__MFA_getProfileEmail()) || '';
        if(d.to !== 'family' && d.to !== myEmail) return;
        window.__MFA_lastIncomingCode = code;
        if(window.__MFA_showIncomingCall) window.__MFA_showIncomingCall({ id: doc.id, from: d.from, fromName: d.fromName });
      });
    });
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

  // ---- Sign-in v6.5: Google Identity Services (no firebaseapp.com redirect/handler needed) ----
  var GOOGLE_CLIENT_ID = ''; // optional: paste your Web client ID here; otherwise the app asks once and remembers it
  try{ if(/[?&]resetgid=1/.test(location.search)) localStorage.removeItem('mfa_google_client_id'); }catch(e){}
  function getClientId(){
    try{ return GOOGLE_CLIENT_ID || localStorage.getItem('mfa_google_client_id') || ''; }catch(e){ return GOOGLE_CLIENT_ID; }
  }
  var gisReady = false;
  (function loadGis(){
    var sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true; sc.defer = true;
    sc.onload = function(){ gisReady = !!(window.google && google.accounts && google.accounts.oauth2); };
    document.head.appendChild(sc);
  })();

  function firebasePopupSignIn(){
    auth.signInWithPopup(provider).catch(function(e){
      var c = (e && e.code) || '';
      console.warn(e);
      if(c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request'){
        status('اتلغى الدخول - دوس الزرار تاني', 'gold');
        return;
      }
      if(c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment'){
        loginDebug('الـ Popup اتمنع - هجرّب Redirect...');
        auth.signInWithRedirect(provider);
        return;
      }
      loginError('خطأ في الدخول: <b>' + c + '</b><br>' + ((e && e.message) || ''));
      status('تعذر الدخول بـ Google (' + c + ')', 'red');
    });
  }

  window.firebaseSignIn = function(){
    var cid = getClientId();
    if(!cid){
      var v = null;
      try{ v = prompt('مرة واحدة بس: الصق Web client ID\n(Firebase > Authentication > Sign-in method > Google > Web SDK configuration)\nشكله: xxxx.apps.googleusercontent.com'); }catch(e){}
      v = (v || '').trim();
      if(/\.apps\.googleusercontent\.com$/.test(v)){ cid = v; try{ localStorage.setItem('mfa_google_client_id', v); }catch(e){} }
    }
    if(cid && gisReady){
      status('جارٍ فتح Google...', 'gold');
      try{
        var tc = google.accounts.oauth2.initTokenClient({
          client_id: cid,
          scope: 'openid email profile',
          callback: function(resp){
            if(resp && resp.access_token){
              status('جارٍ تسجيل الدخول...', 'gold');
              auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null, resp.access_token))
                .catch(function(e){
                  console.warn(e);
                  loginError('خطأ Firebase: <b>' + ((e && e.code) || '') + '</b><br>' + ((e && e.message) || ''));
                  status('تعذر الدخول (' + ((e && e.code) || '') + ')', 'red');
                });
            } else {
              loginError('Google رجّع خطأ: <b>' + ((resp && (resp.error || resp.error_description)) || 'غير معروف') + '</b>');
              status('تعذر الدخول بـ Google', 'red');
            }
          },
          error_callback: function(err){
            var t = (err && err.type) || '';
            if(t === 'popup_closed'){ status('اتلغى الدخول - دوس الزرار تاني', 'gold'); return; }
            if(t === 'popup_failed_to_open'){ firebasePopupSignIn(); return; }
            loginError('خطأ Google: <b>' + t + '</b>');
          }
        });
        tc.requestAccessToken({ prompt: 'select_account' });
        return;
      }catch(e){ console.warn(e); }
    }
    status('جارٍ فتح Google...', 'gold');
    firebasePopupSignIn();
  };

  window.firebaseSignOut = function(){
    auth.signOut().then(function(){
      currentUid = null;
      status('تم تسجيل الخروج - شغال محلي', 'gold');
      location.reload();
    });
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
    if(res && res.user){ loginDebug('رجع من Google: داخل ✅ - ' + (res.user.email||'')); status('تم الدخول بـ Google ✅', 'green'); }
    else { loginDebug('رجع من Google: مفيش مستخدم راجع (النتيجة ضاعت) - الرابط: ' + location.pathname + '<br>search: ' + (location.search||'(فاضي)').slice(0,120) + '<br>hash: ' + (location.hash||'(فاضي)').slice(0,120)); }
  }).catch(function(e){
    console.warn(e);
    loginError('خطأ في إكمال الدخول: <b>' + (e&&e.code||'') + '</b><br>' + (e&&e.message||''));
    status('تعذر إكمال الدخول بـ Google (' + (e&&e.code||'') + ') - تأكد إن دومين GitHub Pages مضاف في Firebase > Authentication > Settings > Authorized domains', 'red');
  });

  auth.onAuthStateChanged(function(user){
    if(user){
      hideLoginDebug();
      currentUid = user.uid;
      try{ if(window.__MFA_setProfile) window.__MFA_setProfile(user); }catch(e){}
      try{ if(window.__MFA_showApp) window.__MFA_showApp(); }catch(e){}
      loadCloud(user.uid);
    } else {
      currentUid = null;
      loginDebug('مفيش مستخدم داخل - دوس زرار Google. الرابط: ' + location.pathname + '<br>search: ' + (location.search||'(فاضي)').slice(0,120) + '<br>hash: ' + (location.hash||'(فاضي)').slice(0,120));
      status('سجّل بـ Google للمزامنة السحابية', 'gold');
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
})();
