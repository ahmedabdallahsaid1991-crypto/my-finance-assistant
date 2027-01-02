/* ---- block @1711 ---- */
window.__MFA_authMode = 'login';
window.__MFA_toggleSignup = function(){ window.__MFA_authMode = (window.__MFA_authMode==='login') ? 'signup' : 'login'; var titleEl = document.getElementById('authTitle'); if(titleEl) titleEl.textContent = (window.__MFA_authMode==='signup') ? 'إنشاء العائلة' : 'تسجيل الدخول'; var nameEl = document.getElementById('famNameInput'); var btn = document.getElementById('famAuthBtn'); var link = document.getElementById('famToggleLink'); var msg = document.getElementById('authMsg'); if(window.__MFA_authMode==='signup'){ if(nameEl) nameEl.style.display='block'; if(btn) btn.textContent='إنشاء العائلة'; if(link) link.textContent='عندك حساب؟ دوس دخول'; if(msg) msg.textContent='اكتب اسم العائلة والبريد وكلمة المرور لإنشاء حساب العائلة.'; } else { if(nameEl) nameEl.style.display='none'; if(btn) btn.textContent='دخول'; if(link) link.textContent='لسه معندكش حساب؟ سجّل عائلة جديدة'; if(msg) msg.textContent=''; } };
/* v1 - التسجيل بياخد الاسم والبريد: بنحطهم في البروفايل وفي عضو المالك، عشان الهيدر ما يقولش «مستخدم» */
window.__MFA_signupIdentity = (function(){
  var K='mfa_signup_identity';
  function get(){ try{ var s=sessionStorage.getItem(K); return s?JSON.parse(s):null; }catch(e){ return null; } }
  function set(o){ try{ sessionStorage.setItem(K, JSON.stringify(o||{})); }catch(e){} }
  function clear(){ try{ sessionStorage.removeItem(K); }catch(e){} }
  function apply(){
    var id=get(); if(!id) return false;
    try{
      var _ae=''; try{ _ae=String((firebase.auth().currentUser||{}).email||'').toLowerCase(); }catch(e){}
      var _ie=String(id.email||'').toLowerCase();
      if(_ae && _ie && _ae!==_ie){ clear(); return false; }
    }catch(e){}
    var d=window.__MFA_getDB?window.__MFA_getDB():null; if(!d) return false;
    var nm=String(id.name||'').trim(), em=String(id.email||'').trim();
    if(!nm && !em) return false;
    var changed=false;
    d.profile=d.profile||{};
    if(nm && d.profile.name!==nm){ d.profile.name=nm; changed=true; }
    if(em && d.profile.email!==em){ d.profile.email=em; changed=true; }
    var sps=d.spaces||[];
    var sp=sps.filter(function(x){ return x.id===d.activeSpace; })[0]||sps[0];
    (sps||[]).forEach(function(x){
      if(!x || x.type!=='family') return;
      (x.members||[]).forEach(function(m){
        if(!m || m.role!=='owner') return;
        if(em && (!String(m.email||'').trim() || String(m.email||'').toLowerCase()===em)){ if(m.email!==em){ m.email=em; changed=true; } delete m.noAccount; if(nm && m.name!==nm){ m.name=nm; changed=true; } }
      });
    });
    if(sp){
      if(nm && sp.type==='family' && sp.name!==nm){ sp.name=nm; changed=true; }
      (sp.members||[]).forEach(function(m){
        if(m && (m.role==='owner' || (em && String(m.email||'')===em))){ if(nm&&m.name!==nm){m.name=nm;changed=true;} if(em&&m.email!==em){m.email=em;changed=true;} }
      });
    }
    if(changed){ try{ window.__MFA_setDB(d); }catch(e){} }
    return changed;
  }
  return {get:get,set:set,clear:clear,apply:apply};
})();
window.__MFA_applySignupIdentity = function(name, email){
  try{
    var d=window.__MFA_getDB?window.__MFA_getDB():null; if(!d) return false;
    var nm=String(name||'').trim(), em=String(email||'').trim();
    try{ window.__MFA_signupIdentity.set({name:nm,email:em}); }catch(e){}
    d.profile=d.profile||{};
    if(nm) d.profile.name=nm;
    if(em) d.profile.email=em;
    var sps=d.spaces||[];
    var sp=sps.filter(function(x){ return x.id===d.activeSpace; })[0]||sps[0];
    if(sp){
      if(nm&&sp.type==='family') sp.name=nm;
      (sp.members||[]).forEach(function(m){
        if(m && (m.role==='owner' || String(m.email||'')===em)){ if(nm)m.name=nm; if(em)m.email=em; }
      });
    }
    try{ window.__MFA_setDB(d); }catch(e){}
    try{ window.__MFA_showApp(); }catch(e){}
    try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(d); }catch(e){}
    return true;
  }catch(e){ return false; }
};
(function(){
  var orig=window.firebaseEmailSignup;
  if(!orig) return;
  function uidNow(){ try{ return (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; }catch(e){ return ''; } }
  function waitUid(n){ return new Promise(function(res){ (function step(k){ var u=uidNow(); if(u||k<=0){ return res(u); } setTimeout(function(){ step(k-1); },250); })(n); }); }
  window.firebaseEmailSignup=function(familyName,email,pass){
    var p=orig.apply(this,arguments);
    if(!p||!p.then) return p;
    return p.then(function(res){
      var uid=(res&&res.user&&res.user.uid)||uidNow();
      var ensure=function(){
        if(uid) return Promise.resolve(uid);
        return waitUid(4).then(function(u){
          if(u) return u;
          if(!(window.firebaseEmailLogin&&email&&pass)) return '';
          return window.firebaseEmailLogin(email,pass).then(function(){ return waitUid(12); },function(){ return waitUid(6); });
        });
      };
      return ensure().then(function(u){
        if(u){ try{ var _m=document.getElementById('authMsg'); if(_m){ _m.textContent='تم إنشاء العائلة ✅'; _m.style.color=''; } }catch(e){} try{ window.__MFA_applySignupIdentity(familyName,email); }catch(e){} return res; }
        throw {code:'auth/no-session', message:'no session after create'};
      });
    });
  };
})();
window.__MFA_doFamilyAuth = function(){ var email = (document.getElementById('famEmailInput').value||'').trim(); var pass = document.getElementById('famPassInput').value||''; var msg = document.getElementById('authMsg'); var btn = document.getElementById('famAuthBtn'); if(window.__MFA_inviteMode){ var code = (document.getElementById('inviteCodeInput').value||'').trim().toUpperCase(); var nm = (document.getElementById('inviteNameInput').value||'').trim(); if(code.length < 4){ msg.textContent='اكتب كود الدعوة الأول.'; return; } if(!nm){ msg.textContent='اكتب اسمك زي ما مكتوب في الدعوة.'; return; } if(!email || email.indexOf('@')<0){ msg.textContent='اكتب بريد إلكتروني صحيح.'; return; } if(pass.length < 6){ msg.textContent='كلمة المرور لازم 6 أحرف على الأقل.'; return; } window.__MFA_pendingInvite = {code: code, name: nm}; if(btn) btn.disabled = true; msg.textContent='جارٍ إنشاء حسابك وإرسال طلب الانضمام...'; if(window.firebaseEmailLogin) window.firebaseEmailLogin(email, pass).catch(function(e){ if(e && (e.code==='auth/user-not-found' || e.code==='auth/invalid-credential')){ if(window.firebaseEmailSignup) return window.firebaseEmailSignup('', email, pass).catch(function(se){ if(se && se.code==='auth/email-already-in-use') throw {code:'auth/wrong-password'}; throw se; }); } throw e; }).then(function(){ if(btn) btn.disabled = false; }).catch(function(e){ if(btn) btn.disabled = false; if(e && (e.code==='auth/wrong-password' || e.code==='auth/invalid-credential')) msg.textContent='كلمة المرور غلط - أو دوس "نسيت كلمة المرور".'; else msg.textContent = window.__MFA_authErrorText(e); }); return; } if(!email || email.indexOf('@')<0){ msg.textContent='اكتب بريد إلكتروني صحيح.'; return; } if(pass.length < 6){ msg.textContent='كلمة المرور لازم 6 أحرف على الأقل.'; return; } if(btn) btn.disabled = true; msg.textContent='جارٍ...'; if(window.__MFA_authMode==='signup'){ var fam = (document.getElementById('famNameInput').value||'').trim(); if(!fam){ msg.textContent='اكتب اسم العائلة الأول.'; if(btn) btn.disabled = false; return; } if(window.firebaseEmailSignup) window.firebaseEmailSignup(fam, email, pass).catch(function(e){ if(btn) btn.disabled = false; msg.textContent = window.__MFA_authErrorText(e); }); } else { if(window.firebaseEmailLogin) window.firebaseEmailLogin(email, pass).then(function(){ msg.textContent=''; }).catch(function(e){ if(btn) btn.disabled = false; msg.textContent = window.__MFA_authErrorText(e); }); } };
window.__MFA_forgotPass = function(){
  var email = (document.getElementById('famEmailInput').value||'').trim();
  var msg = document.getElementById('authMsg'), link = document.getElementById('authForgotLink');
  function say(t, ok){ if(msg){ msg.textContent = t; msg.style.color = ok ? '#16a34a' : '#dc2626'; } }
  if(!email || email.indexOf('@') < 1 || email.indexOf('.') < 0){ say('اكتب بريدك الإلكتروني كامل الأول وبعدين دوس نسيت كلمة المرور.'); return; }
  if(!window.firebaseForgotPassword || !window.__MFA_fbReady){ say('خدمة الدخول لسه بتجهّز — جرّب بعد ثانية.'); return; }
  if(link && link.getAttribute('data-busy') === '1') return;
  if(link){ link.setAttribute('data-busy','1'); link.textContent = 'بنجهّز الرابط...'; }
  function restore(){ if(link){ link.removeAttribute('data-busy'); link.textContent = 'نسيت كلمة المرور؟'; } }
  window.firebaseForgotPassword(email).then(function(){
    restore();
    say('لو البريد ده مسجّل عندنا هيوصلك رابط استعادة من Firebase خلال دقيقة. شوف بريدك ومجلد السبام.', true);
  }).catch(function(e){
    restore();
    var c = (e && e.code) || '';
    if(c === 'auth/user-not-found') say('مفيش حساب بالبريد ده — اتأكد من البريد أو دوس "سجّل عائلة جديدة".');
    else if(c === 'auth/invalid-email') say('البريد الإلكتروني مش صحيح.');
    else if(c === 'auth/too-many-requests') say('طلبت الرابط كتير — استنى شوية وجرّب تاني.');
    else if(c === 'auth/network-request-failed' || c === 'auth/timeout') say('النت وقع — اتأكد من الاتصال وجرّب تاني.');
    else say('تعذر إرسال الرابط دلوقتي' + (c ? ' (' + c + ')' : '') + ' — جرّب تاني بعد شوية.');
  });
};
window.__MFA_authErrorText = function(e){ var c=(e&&e.code)||''; if(c==='auth/user-not-found') return 'مفيش حساب بالبريد ده - دوس "سجّل عائلة جديدة" تحت.'; if(c==='auth/wrong-password'||c==='auth/invalid-credential') return 'كلمة المرور غلط - جرّب تاني أو دوس "نسيت كلمة المرور؟".'; if(c==='auth/invalid-email') return 'البريد الإلكتروني مش صحيح.'; if(c==='auth/too-many-requests') return 'محاولات كتير - استنى شوية وحاول تاني.'; if(c==='auth/network-request-failed') return 'مشكلة في الشبكة - اتأكد من النت وجرّب تاني.'; if(c==='auth/operation-not-allowed') return 'الدخول بالبريد مش مفعّل في Firebase - فعّله من Authentication.'; if(c==='auth/email-already-in-use') return 'البريد ده متسجّل قبل كده - جرّب تدخل بيه.'; if(c==='auth/weak-password') return 'كلمة المرور ضعيفة - 6 أحرف على الأقل.'; if(c==='auth/no-session') return 'الحساب اتعمل، بس الدخول مش قايم. دوس «دخول» بنفس البريد وكلمة المرور.'; return 'تعذر الدخول - جرّب تاني.'; };
window.__MFA_autoAcceptInvite = function(sp, req){ if(!sp || !req) return; var ruid = req.uid||req.id; if(!(sp.members||[]).some(function(m){ return (m.email||'').toLowerCase() === (req.email||'').toLowerCase(); })){ sp.members = sp.members||[]; sp.members.push({id: uid(), firebaseUid: ruid, name: req.name||'عضو', email: req.email||'', photo: req.photo||'', role: req.familyRole||'member', permissions:{transactions:true}}); } sp.memberUids = sp.memberUids||[]; if(ruid && sp.memberUids.indexOf(ruid)<0) sp.memberUids.push(ruid); req.status = 'accepted'; try{ db.familyMembers = db.familyMembers||[]; if(!db.familyMembers.some(function(m){ return (m.email||'').toLowerCase() === (req.email||'').toLowerCase(); })){ db.familyMembers.push({id: ruid, name: (String(req.name||'').trim()||req.email||'عضو'), role: req.familyRole||'member', email: req.email||''}); } }catch(e){} if(window.firebaseAnswerJoinRequest && sp.joinCode) window.firebaseAnswerJoinRequest(sp.joinCode, ruid, true); var _prev = db.activeSpace; db.activeSpace = sp.id; try{ persist(); }catch(e){} db.activeSpace = _prev; try{ render(); }catch(e){} try{ notifyUser('✅ انضم ' + (req.name||'عضو') + ' للعائلة', 'دعوته كانت موجودة فتم قبوله أوتوماتيك بدور: ' + (req.familyRole||'عضو')); }catch(e){} };
window.__MFA_onFamilyDeleted = function(code){ try{ var sp=(db.spaces||[]).find(function(x){ return x.joinCode===code && x.type==='family'; }); if(!sp) return; db.spaces=db.spaces.filter(function(x){ return x.id!==sp.id; }); if(!db.spaces.length) db.spaces.push(freshSpace('شخصية','personal')); db.activeSpace=db.spaces[0].id; persist(); toast('تم حذف مساحة العائلة دي بواسطة رب الأسرة'); }catch(e){} };
window.__MFA_familySpace = function(){ return (db.spaces||[]).find(function(s){ return s.type==='family' && s.joinCode; }) || null; };
window.__MFA_selectedInviteSpace = function(){ var sel = document.getElementById('inviteSpace'); var code = sel ? sel.value : ''; var spaces = (db.spaces||[]).filter(function(s){ return s.type==='family' && s.joinCode; }); if(code){ var found = spaces.find(function(s){ return s.joinCode===code; }); if(found) return found; } var meUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; return spaces.find(function(s){ return s.ownerUid===meUid; }) || spaces[0] || null; };
window.__MFA_renderInviteSpaces = function(){ try{ var sel = document.getElementById('inviteSpace'); if(!sel) return; var meUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; var spaces = (db.spaces||[]).filter(function(s){ return s.type==='family' && s.joinCode; }); var prev = sel.value; sel.innerHTML = spaces.map(function(s){ var label = esc(s.name||'مساحة') + (s.kind==='sub' ? ' (فرعية)' : ' (رئيسية)') + (s.ownerUid===meUid ? ' - مساحتي' : ''); return '<option value="' + esc(s.joinCode) + '">' + label + '</option>'; }).join('') || '<option value="">مفيش مساحة عائلية لسه</option>'; if(prev && spaces.some(function(s){ return s.joinCode===prev; })) sel.value = prev; }catch(e){} };
window.__MFA_createInvite = async function(){ var nameEl = document.getElementById('inviteName'); var roleEl = document.getElementById('inviteRole'); var emailEl = document.getElementById('inviteEmail'); var name = (nameEl.value||'').trim(); var role = roleEl ? roleEl.value : 'عضو'; var email = (emailEl.value||'').trim().toLowerCase(); if(!name){ await mfaAlert('اكتب اسم الفرد الأول.',{title:'دعوة فرد'}); return; } if(!email || email.indexOf('@')<0){ await mfaAlert('اكتب بريد الفرد الصحيح.',{title:'دعوة فرد'}); return; } var sp = window.__MFA_selectedInviteSpace(); if(!sp){ try{ if(typeof createFamilySpace === 'function') await createFamilySpace(); }catch(e){} sp = window.__MFA_selectedInviteSpace(); if(!sp){ await mfaAlert('اعمل مساحة عائلة الأول من صفحة العائلة.',{title:'دعوة فرد'}); return; } } sp.invites = sp.invites||[]; sp.invites.push({id:'inv'+Date.now(), name:name, role:role, email:email, status:'pending', spaceCode: sp.joinCode, createdAt: Date.now()}); try{ persist(); }catch(e){} if(nameEl) nameEl.value=''; if(emailEl) emailEl.value=''; window.__MFA_renderInvites(); toast('تم إنشاء الدعوة ✅ - ابعتها للفرد'); };
window.__MFA_inviteText = function(inv){ var sp = window.__MFA_selectedInviteSpace(); var code = (inv && inv.spaceCode) || (sp ? sp.joinCode : ''); var link = location.origin + location.pathname; return 'دعوتك للانضمام لعائلة ' + (db.familyName||'عائلتنا') + ' في My Finance Assistant: افتح التطبيق ' + link + ' ودوس «كود دعوة» وادخل الكود: ' + code + ' - اسمك في الدعوة: ' + inv.name + ' - دورك: ' + inv.role + ' - اعمل حساب ببريدك ده: ' + inv.email + ' وكلمة مرور من اختيارك.'; };
window.__MFA_findInvite = function(id){ var found = null; (db.spaces||[]).forEach(function(s){ (s.invites||[]).forEach(function(v){ if(v.id===id) found = v; }); }); return found; };
window.__MFA_copyInvite = function(id){ var inv = window.__MFA_findInvite(id); if(!inv) return; var txt = window.__MFA_inviteText(inv); try{ navigator.clipboard.writeText(txt).then(function(){ toast('تم نسخ الدعوة ✅'); }); }catch(e){ var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('تم نسخ الدعوة ✅'); } };
window.__MFA_whatsappInvite = function(id){ var inv = window.__MFA_findInvite(id); if(!inv) return; window.open('https://wa.me/?text=' + encodeURIComponent(window.__MFA_inviteText(inv)), '_blank'); };
window.__MFA_renderInvites = function(){ try{ var box = document.getElementById('familyInvitesList'); if(!box) return; try{ window.__MFA_renderInviteSpaces && window.__MFA_renderInviteSpaces(); }catch(e){} var sp = window.__MFA_selectedInviteSpace(); var invs = (sp && sp.invites || []).filter(function(v){ return v.status==='pending'; }); if(!invs.length){ box.innerHTML = '<small class="muted">مفيش دعوات معلقة.</small>'; return; } box.innerHTML = invs.map(function(v){ return '<div style="background:var(--panel2);border-radius:10px;padding:8px 10px;margin-bottom:6px"><b>' + esc(v.name||'') + '</b> <small class="muted">- ' + esc(v.role||'') + '</small><br><small class="muted">' + esc(v.email||'') + '</small><br><small>كود الدعوة: <b style="letter-spacing:3px">' + esc(v.spaceCode||sp.joinCode||'') + '</b></small><div class="row" style="margin-top:6px"><button class="btn small" onclick="window.__MFA_copyInvite&&window.__MFA_copyInvite(\'' + v.id + '\')">📋 نسخ الدعوة</button><button class="btn small" onclick="window.__MFA_whatsappInvite&&window.__MFA_whatsappInvite(\'' + v.id + '\')">💬 ابعت واتساب</button></div></div>'; }).join(''); }catch(e){} };
window.__MFA_inviteResult = function(state, info){ if(state==='sent'){ try{ toast('تم إرسال طلبك ✅ - لو دعوتك موجودة هتتقبل أوتوماتيك'); }catch(e){} try{ notifyUser('✅ تم إرسال طلب الانضمام', 'لو دعوتك موجودة عند رب الأسرة هتتقبل أوتوماتيك وتدخل شات العائلة.'); }catch(e){} var m = document.getElementById('authMsg'); if(m) m.textContent = 'تم إرسال طلبك ✅ - لو دعوتك موجودة هتتقبل أوتوماتيك وتدخل شات العائلة.'; } else { var m2 = document.getElementById('authMsg'); if(m2) m2.textContent = 'تعذر إرسال طلب الانضمام - اتأكد من الكود وحاول من صفحة العائلة.'; } };
window.__MFA_inviteMode = false;
window.__MFA_toggleInvite = function(){ window.__MFA_inviteMode=false; if(window.__mfaSetMode) window.__mfaSetMode('join'); };/* 7.9.51: الدعوة بقت من تاب واحد بس */
window.__MFA_renderMembers = function(){ try{ var d = window.__MFA_getDB ? window.__MFA_getDB() : null; if(!d) return; if(!d.familyMembers) d.familyMembers = []; var label = document.getElementById('famNameLabel'); if(label) label.textContent = d.familyName || ''; var list = document.getElementById('familyMembersList'); if(!list) return; if(!d.familyMembers.length){ list.innerHTML = '<small class="muted">لسه مفيش أفراد - ضيف أول فرد تحت.</small>'; return; } list.innerHTML = d.familyMembers.map(function(m){ var del = (m.id==='head') ? '' : ' <button class="btn small" onclick="window.__MFA_removeMember&&window.__MFA_removeMember(\'' + m.id + '\')">✕</button>'; return '<div class="row between" style="background:var(--panel2);border-radius:10px;padding:8px 10px"><span><b>' + (m.name||'').replace(/</g,'&lt;') + '</b> <small class="muted">- ' + (m.role||'') + '</small></span>' + del + '</div>'; }).join(''); }catch(e){}  try{ window.__MFA_renderInvites && window.__MFA_renderInvites(); }catch(e){} };
window.__MFA_saveMembers = function(){ try{ if(typeof KEY !== 'undefined' && typeof db !== 'undefined'){ localStorage.setItem(KEY, JSON.stringify(db)); } }catch(e){} try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){} };
window.__MFA_addMember = async function(){ var nameEl = document.getElementById('newMemberName'); var roleEl = document.getElementById('newMemberRole'); var name = (nameEl.value||'').trim(); var role = roleEl ? roleEl.value : 'قريب'; if(!name){ await mfaAlert('اكتب اسم الفرد الأول.',{title:'إضافة فرد'}); return; } var d = window.__MFA_getDB ? window.__MFA_getDB() : null; if(!d) return; if(!d.familyMembers) d.familyMembers = []; d.familyMembers.push({id:'m'+Date.now(), name:name, role:role}); nameEl.value=''; window.__MFA_saveMembers(); window.__MFA_renderMembers(); };
window.__MFA_removeMember = async function(id){ var d = window.__MFA_getDB ? window.__MFA_getDB() : null; if(!d || !d.familyMembers) return; if(!(await mfaConfirm('تحذف الفرد ده من العائلة؟',{title:'حذف فرد',ok:'احذف',danger:true}))) return; d.familyMembers = d.familyMembers.filter(function(m){ return String(m.id) !== String(id); }); window.__MFA_saveMembers(); window.__MFA_renderMembers(); };
;

/* ---- block @1840 ---- */
function aiMuted(){ try{ return localStorage.getItem('mfa_ai_mute')==='1'; }catch(e){ return false; } }
function toggleAIMute(){ try{ localStorage.setItem('mfa_ai_mute', aiMuted()?'0':'1'); }catch(e){} var b=document.getElementById('aiMuteBtn'); if(b) b.textContent = aiMuted() ? '🔇' : '🔊'; }
function speakAI(text){ if(aiMuted()) return; try{ if(!('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(text); u.lang='ar-EG'; u.rate=1; window.speechSynthesis.speak(u); }catch(e){} }
function toggleFloatAI(forceClose){ var p=document.getElementById('floatAIPanel'); if(!p) return; var show = forceClose ? false : (p.style.display==='none'); p.style.display = show ? 'block' : 'none'; if(show){ var b=document.getElementById('aiMuteBtn'); if(b) b.textContent = aiMuted() ? '🔇' : '🔊'; var log=document.getElementById('aiLog'); if(log && !log.children.length) aiPush('المساعد','أهلاً 👋 أنا مساعدك المحلي — بجاوب من بياناتك المسجلة. جرّب: "ملخص الشهر" / "ميزانيتي" / "أهدافي" / "قارن بالشهر اللي فات" / "نصيحة" / "صرفت 200 أكل".'); } }
function aiPush(role, text){ var log=document.getElementById('aiLog'); if(!log) return; var d=document.createElement('div'); d.style.cssText='max-width:92%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.6;white-space:pre-wrap;'+(role==='أنت'?'align-self:flex-end;background:var(--blue);color:#fff':'align-self:flex-start;background:var(--panel2)'); d.textContent=(role==='أنت'?'أنت: ':('🤖 '))+text; log.appendChild(d); log.scrollTop=log.scrollHeight; }
async function askAI(){ var inp=document.getElementById('aiInput'); if(!inp) return; var q=inp.value.trim(); if(!q) return; inp.value=''; aiPush('أنت', q); var ans=''; try{ ans=smartAssistant(q); }catch(e){ ans='اسألني: ملخص الشهر؟ ميزانيتي؟ أهدافي؟ قارن بالشهر اللي فات؟ نصيحة؟'; } aiPush('المساعد', ans); speakAI(ans); }
function toggleFloatChat(forceClose){
  var p = document.getElementById('floatChatPanel');
  if(!p) return;
  var show = forceClose ? false : (p.style.display === 'none');
  p.style.display = show ? 'block' : 'none';
  if(show) renderFloatChat();
}
function renderFloatChat(){
  var box = document.getElementById('floatChatBox');
  if(!box || typeof current === 'undefined') return;
  var s = current(); var msgs = s.familyChat || [];
  box.innerHTML = msgs.length ? msgs.slice(-40).map(function(m){ return chatBubble(m); }).join('') : '<small class="muted">لسه مفيش رسائل - ابدأ انت بأول رسالة 👋</small>';
  box.scrollTop = box.scrollHeight;
}
function floatSendChat(){
  var inp = document.getElementById('floatChatInput');
  var txt = inp.value.trim(); if(!txt) return;
  var s = current(); s.familyChat = s.familyChat || [];
  s.familyChat.push({id: uid(), who: db.profile.name||'أنت', whoEmail: db.profile.email||'', photo: db.profile.photo||'', text: txt, time: new Date().toLocaleString('en-GB'), type: 'text'});
  inp.value = ''; persist(); renderFloatChat();
}
;

/* ---- block @1870 ---- */
function compressImage(file, cb){
  var r = new FileReader();
  r.onload = function(){
    var img = new Image();
    img.onload = function(){
      var max = 800, w = img.width, h = img.height;
      if(w > max){ h = Math.round(h*max/w); w = max; }
      var c = document.createElement('canvas'); c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      cb(c.toDataURL('image/jpeg', 0.7));
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}
function mfaSafeUrl(u){ u=String(u==null?'':u).trim(); return /^(https:\/\/|data:image\/|data:audio\/|blob:)/i.test(u) ? u : ''; }
function chatBubble(c){
  var mine = c.whoEmail===db.profile.email || c.who===(db.profile.name||'أنت');
  var avatar = mfaSafeUrl(c.photo || (mine ? (db.profile.photo||'') : ''));
  var avatarHtml = avatar ? '<img src="'+esc(avatar)+'" style="width:34px;height:34px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display=\'none\'">' : '<span style="width:34px;height:34px;border-radius:50%;background:var(--panel2);display:flex;align-items:center;justify-content:center;flex-shrink:0">👤</span>';
  var media = '';
  if(c.type==='photo' && mfaSafeUrl(c.photoUrl)) media = '<img src="'+esc(mfaSafeUrl(c.photoUrl))+'" style="max-width:220px;border-radius:12px;margin-top:6px;display:block">';
  if(c.type==='voice' && mfaSafeUrl(c.audioUrl)) media = '<audio controls src="'+esc(mfaSafeUrl(c.audioUrl))+'" style="max-width:220px;margin-top:6px"></audio>';
  if(c.type==='system'){ return '<div style="justify-self:center;background:var(--panel2);color:var(--muted);padding:6px 14px;border-radius:20px;font-size:12px;max-width:92%;text-align:center">'+esc(c.text||'')+'<small style="display:block;font-size:10px">'+esc(c.time||'')+'</small></div>'; }
  var text = c.text ? '<div style="margin:4px 0">'+esc(c.text)+'</div>' : '';
  var actions = '';
  if(mine && c.id && c.type!=='system'){ actions = '<div style="display:flex;gap:6px;margin-top:4px;align-items:center"><button class="btn small" id="editmsg_'+esc(c.id)+'" onclick="window.__MFA_editChatMsg && window.__MFA_editChatMsg(this.id.slice(8))">✏️ تعديل</button><button class="btn small" id="delmsg_'+esc(c.id)+'" onclick="window.__MFA_deleteChatMsg && window.__MFA_deleteChatMsg(this.id.slice(7))">🗑️ حذف</button>'+(c.edited?'<small class="muted">تم التعديل</small>':'')+'</div>'; }
  return '<div style="display:flex;gap:8px;max-width:88%;'+(mine?'justify-self:end;flex-direction:row-reverse':'justify-self:start')+'">'+avatarHtml+'<div style="background:'+(mine?'#1c3c69':'var(--panel)')+';padding:10px 12px;border-radius:14px;border:1px solid var(--line)"><b style="font-size:12px">'+esc(c.who||'عضو')+'</b>'+text+media+actions+'<small class="muted" style="font-size:10px;display:block">'+esc(c.time||'')+'</small></div></div>';
}
;

/* ---- block @1903 ---- */
var __mfaRecorder = null, __mfaChunks = [], __mfaRecording = false, __mfaStream = null, __mfaCallTimer = null, __mfaCallSecs = 0;
function pushChatMsg(msg){
  var s = current(); s.familyChat = s.familyChat || [];
  s.familyChat.push(Object.assign({id: uid(), who: db.profile.name||'أنت', whoEmail: db.profile.email||'', photo: db.profile.photo||'', time: new Date().toLocaleString('en-GB')}, msg));
  persist(); renderFloatChat();
  var box = document.getElementById('famBox');
  if(box){ box.innerHTML = (s.familyChat||[]).map(function(c){ return chatBubble(c); }).join(''); box.scrollTop = box.scrollHeight; }
}
function sendChatPhoto(file){
  if(!file) return;
  savePhotoToCloud(file, function(url){ pushChatMsg({type:'photo', photoUrl:url, text:''}); toast('تم إرسال الصورة ✅'); });
}
function toggleVoiceNote(){
  var btn = document.getElementById('famVoiceBtn');
  if(__mfaRecording){
    __mfaRecorder.stop(); __mfaRecording = false;
    if(btn) btn.textContent = '🎤';
    return;
  }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast('المتصفح ده مش بيدعم تسجيل الصوت'); return; }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    __mfaChunks = [];
    __mfaRecorder = new MediaRecorder(stream);
    __mfaRecorder.ondataavailable = function(e){ if(e.data.size) __mfaChunks.push(e.data); };
    __mfaRecorder.onstop = function(){
      var blob = new Blob(__mfaChunks, {type:'audio/webm'});
      var r = new FileReader();
      r.onload = function(){ pushChatMsg({type:'voice', audioUrl:r.result, text:''}); toast('تم إرسال الفويس ✅'); };
      r.readAsDataURL(blob);
      stream.getTracks().forEach(function(tr){ tr.stop(); });
    };
    __mfaRecorder.start(); __mfaRecording = true;
    if(btn) btn.textContent = '⏹ وقف';
    toast('بيسجل... دوس تاني عشان توقف وتبعت');
  }).catch(function(){ toast('اسمح للميكروفون عشان تسجل فويس'); });
}
function startVoiceCall(){   var s = current(); var to='family'; try{ var dmOv=document.getElementById('dmOverlay'); if(dmOv && dmOv.style.display==='flex' && __mfaDM && __mfaDM.email) to=__mfaDM.email; }catch(e){}
  if(s && s.type==='family' && s.joinCode && window.firebaseStartCall){ window.firebaseStartCall(s.joinCode, to); return; }
  var ov = document.getElementById('voiceCallOverlay');
  ov.style.display = 'flex';
  document.getElementById('callStatus').textContent = 'بيطلب الإذن للميكروفون...';
  __mfaCallSecs = 0;
  if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      __mfaStream = stream;
      document.getElementById('callStatus').textContent = 'متصل - الميكروفون شغال 🎙';
      clearInterval(__mfaCallTimer);
      __mfaCallTimer = setInterval(function(){ __mfaCallSecs++; var m = Math.floor(__mfaCallSecs/60), ss = String(__mfaCallSecs%60).padStart(2,'0'); document.getElementById('callTimer').textContent = m + ':' + ss; }, 1000);
    }).catch(function(){ document.getElementById('callStatus').textContent = 'اسمح للميكروفون عشان المكالمة تشتغل'; });
  } else { document.getElementById('callStatus').textContent = 'المتصفح ده مش بيدعم المكالمات'; }
}
function endVoiceCall(){
  if(window.firebaseEndCall) window.firebaseEndCall(); if(__mfaStream){ __mfaStream.getTracks().forEach(function(tr){ tr.stop(); }); __mfaStream = null; }
  clearInterval(__mfaCallTimer);
  document.getElementById('voiceCallOverlay').style.display = 'none';
  document.getElementById('callTimer').textContent = '0:00';
}
;

/* ---- block @1973 ---- */
function copyJoinCode(){
  var sp=current();
  if(!sp||sp.type!=='family'){ try{ toast('الكود ده بيخص مساحة العيلة بس. انت دلوقتي في مساحتك الشخصية.'); }catch(e){} return; }
  var code = sp.joinCode || '';
  if(!code) return;
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(code).then(function(){ toast('تم نسخ الكود ✅ ابعته لعيلتك بس'); }); }
  else { window.mfaPrompt('انسخ الكود ده وابعته لعيلتك بس:', code, {title:'كود الدعوة',ok:'حسنًا',cancel:'إغلاق'}); }
}
async function regenJoinCode(){
  if(!(await mfaConfirm('هتغيّر كود الدعوة؟ الكود القديم هيقف، ولازم تبعت الجديد لعيلتك.',{title:'تغيير كود الدعوة',ok:'غيّر الكود'}))) return;
  var s = current(); var oldCode = s.joinCode || s.familyId; var newCode = makeJoinCode();
  s.joinCode = newCode; s.familyId = newCode; persist(); render();
  if(window.firebaseMoveFamily){
    toast('بنجهّز الكود الجديد على السيرفر...');
    window.firebaseMoveFamily(oldCode, newCode, s).then(function(){
      try{ s.familyId = newCode; }catch(e){}
      try{ persist(); render(); }catch(e){}
      toast('تم إنشاء كود جديد ✅ وشغّال على السيرفر');
    }).catch(function(e){
      console.warn(e);
      toast('الكود اتغير محليًا بس مش قادر أحدّثه على السيرفر — جرّب تاني');
    });
  } else {
    toast('تم إنشاء كود جديد ✅');
  }
}
function joinFamilyByCode(){
  var inp = document.getElementById('joinCodeInput');
  var code = String((inp&&inp.value)||'').trim().toUpperCase().replace(/[\s-]+/g,'');
  if(!code) return toast('اكتب كود الدعوة الأول');
  if(!/^[A-Z0-9]{6}$/.test(code)) return toast('كود الدعوة 6 حروف/أرقام — راجعه مع رب الأسرة (مفيش فيه 0 ولا O ولا I ولا 1)');
  var s = current();
  if(code === (s.joinCode||'')){
    var me = (s.members||[]).find(function(m){ return m.email === db.profile.email; });
    if(!me){ s.members = s.members||[]; s.members.push({id: uid(), name: db.profile.name||'عضو', email: db.profile.email||'', role:'member', permissions:{transactions:true}}); persist(); }
    toast('انت في العائلة دي بالفعل ✅');
    render(); if(window.firebaseJoinFamily)window.firebaseJoinFamily(code); return;
  }
  var existing = db.spaces.find(function(x){ return x.joinCode===code; });
  if(existing && existing.status==='pending'){ toast('طلبك اتبعت قبل كده، مستني موافقة رب الأسرة ⏳'); return; }
  if(existing && existing.status!=='pending'){ db.activeSpace = existing.id; db.activeSpaceByUser=true; render(); toast('رجعت لمساحة العائلة دي ✅'); return; }
  var prevSpace = db.activeSpace;
  var ns = freshSpace('بانتظار موافقة العائلة', 'family');
  ns.joinCode = code; ns.status = 'pending';
  ns.members = [];
  db.spaces.push(ns); db.activeSpace = ns.id; db.activeSpaceByUser=true; persist(); render();
  if(!window.firebaseSendJoinRequest){ toast('تم إرسال طلبك ✅ استنى موافقة رب الأسرة'); return; }
  /* 7.9.109: رسائل واضحة لو الكود غلط أو النت وقع، ومنسيبش العضو معلّق على كود غلط */
  window.firebaseSendJoinRequest(code, {name: db.profile.name||'عضو', email: db.profile.email||'', photo: db.profile.photo||''}).then(function(res){
    if(res === 'sent') return;                       /* الشاشة بتقول مستني الموافقة */
    if(res === 'no-user'){ revertJoin(); return toast('ادخل بحسابك الأول عشان نقدر نبعت طلب الانضمام'); }
    var why = (window.__mfaLastJoinError && window.__mfaLastJoinError.reason) || res;
    if(why === 'permission-denied' || why === 'not-found' || res === 'error'){ revertJoin(); return toast('مفيش عيلة بالكود ده — راجع الكود مع رب الأسرة'); }
    if(why === 'network'){ return toast('النت وقع — طلب الانضمام لسه مش متبعت. جرّب تاني لما النت يرجع'); }
    revertJoin(); toast('تعذر إرسال طلب الانضمام — جرّب تاني');
  }).catch(function(){
    revertJoin(); toast('تعذر إرسال طلب الانضمام — جرّب تاني');
  });
  function revertJoin(){
    try{
      db.spaces = (db.spaces || []).filter(function(x){ return x.id !== ns.id; });
      if(prevSpace && db.spaces.some(function(x){ return x.id === prevSpace; })) db.activeSpace = prevSpace;
      persist(); render();
    }catch(e){}
  }
}
async function createFamilySpace(){
  var ns = freshSpace('عائلتي', 'family'); ns.kind = 'main';
  ns.ownerUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||'';
  ns.members = [{id: ns.ownerUid||uid(), firebaseUid:ns.ownerUid, name: db.profile.name||'رب الأسرة', email: db.profile.email||'', role:'owner', permissions:{accounts:true,transactions:true,budgets:true,goals:true,assets:true,liabilities:true,reports:true,members:true}}];
  try {
    if(!window.firebaseCreateFamily) throw new Error('خدمة إنشاء الأسرة غير محملة');
    var created = await window.firebaseCreateFamily(ns.name, ns);
    ns.familyId = created.familyId; ns.joinCode = created.joinCode; ns.ownerUid = ns.ownerUid;
    ns.memberUids = ns.ownerUid ? [ns.ownerUid] : [];
    db.spaces.push(ns); db.activeSpace = ns.id; db.activeSpaceByUser=true; persist(); render();
    toast('تم إنشاء الأسرة بأمان. كود الانضمام: '+ns.joinCode);
  } catch(e) { console.error(e); toast('تعذر إنشاء الأسرة: '+(e.message||'حاول تاني')); }
}
function familyTreeCard(s){ try{ var subs = s.subSpaces||[]; var parentLine = s.parentCode ? '<div style="margin-bottom:8px">🌳 فرع من مساحة العائلة الكبيرة - كود الأب: <b style="letter-spacing:3px">' + esc(s.parentCode) + '</b></div>' : '<div style="margin-bottom:8px">🌳 المساحة الرئيسية - العائلة الكبيرة كلها هنا</div>'; var subsHtml = subs.length ? subs.map(function(x){ return '<div class="row between" style="background:var(--panel2);border-radius:10px;padding:8px 10px;margin-bottom:6px"><span><b>' + esc(x.name||'مساحة فرعية') + '</b> <small class="muted">- ' + esc(x.owner||'') + '</small></span><span><small>الكود: <b style="letter-spacing:2px">' + esc(x.code||'') + '</b></small> <button class="btn small" onclick="window.__MFA_copyText&&window.__MFA_copyText(\'' + esc(x.code||'') + '\')">📋</button></span></div>'; }).join('') : '<small class="muted">لسه مفيش مساحات فرعية - كل أب يقدر يفتح مساحته لعائلته الصغيرة من هنا.</small>'; return '<div class="card section"><h3>🌳 شجرة العائلة</h3>' + parentLine + subsHtml + '<button class="btn primary section" onclick="window.__MFA_createSubSpace&&window.__MFA_createSubSpace()">＋ افتح مساحة فرعية لعائلتي</button><small class="muted" style="display:block;margin-top:6px">المساحة الفرعية: انت + زوجتك + أبناءك. وانت هتفضل برضه في المساحة الكبيرة مع الجد والجدة وباقي العائلة.</small></div>'; }catch(e){ return ''; } }
window.__MFA_copyText = function(txt){ try{ navigator.clipboard.writeText(txt).then(function(){ toast('تم النسخ ✅'); }); }catch(e){ var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('تم النسخ ✅'); } };
window.__MFA_createSubSpace = async function(){ var parent = null; try{ parent = current(); }catch(e){} if(!parent || parent.type!=='family' || !parent.joinCode){ toast('افتح صفحة مساحة العائلة الأول.'); return; } var meUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; var ns = freshSpace('عائلة ' + (db.profile.name||'عائلتي'), 'family'); ns.ownerUid = meUid; ns.parentCode = parent.joinCode; ns.kind = 'sub'; ns.members = [{id: meUid||uid(), firebaseUid: meUid, name: db.profile.name||'رب الأسرة', email: db.profile.email||'', role:'owner', permissions:{accounts:true,transactions:true,budgets:true,goals:true,assets:true,liabilities:true,reports:true,members:true}}]; ns.memberUids = meUid ? [meUid] : []; try{ if(!window.firebaseCreateFamily) throw new Error('خدمة إنشاء الأسرة غير محملة'); var created = await window.firebaseCreateFamily(ns.name, ns); ns.familyId = created.familyId; ns.joinCode = created.joinCode; db.spaces.push(ns); parent.subSpaces = parent.subSpaces||[]; parent.subSpaces.push({code: ns.joinCode, name: ns.name, owner: db.profile.name||''}); db.activeSpace = ns.id; try{ persist(); }catch(e){} db.activeSpace = parent.id; try{ persist(); }catch(e){} db.activeSpace = ns.id; try{ goPage('family'); }catch(e){} render(); toast('تم إنشاء المساحة الفرعية ✅ - كودها: ' + ns.joinCode + ' - ادعِ زوجتك وأبناءك ليها من نموذج الدعوة'); }catch(e){ console.error(e); toast('تعذر إنشاء المساحة الفرعية: ' + (e.message||'حاول تاني')); } };
// ===== 7.9: chat edit/delete + member PIN + allowance + approvals + leave/delete =====
window.__MFA_txAuthor = function(){ if(window.__MFA_currentMember && window.__MFA_currentMember.email) return window.__MFA_currentMember; return {email: db.profile.email||'', name: db.profile.name||'أنت'}; };
window.__MFA_editChatMsg = async function(id){ var s=current(); var m=(s.familyChat||[]).find(function(x){ return x.id===id; }); if(!m) return; if(m.whoEmail && m.whoEmail!==(db.profile.email||'')) return toast('تقدر تعدّل رسايلك انت بس'); var v=await mfaPrompt('عدّل رسالتك:', m.text||'', {title:'تعديل الرسالة',ok:'حفظ'}); if(v===null) return; m.text=v; m.edited=1; persist(); };
window.__MFA_deleteChatMsg = async function(id){ var s=current(); var m=(s.familyChat||[]).find(function(x){ return x.id===id; }); if(!m) return; if(m.whoEmail && m.whoEmail!==(db.profile.email||'')) return toast('تقدر تحذف رسايلك انت بس'); if(!(await mfaConfirm('هتحذف الرسالة دي نهائيًا من عند كل الأعضاء؟',{title:'حذف الرسالة',ok:'احذف',danger:true}))) return; s.familyChat=(s.familyChat||[]).filter(function(x){ return x.id!==id; }); persist(); toast('تم حذف الرسالة 🗑️'); };
window.__MFA_setAllowance = function(i){ var s=current(); var m=(s.members||[])[i]; if(!m) return; var inp=document.getElementById('allowIdx_'+i); var v=Number(inp?inp.value:0); m.allowance = v>0 ? v : 0; persist(); toast('تم حفظ المصروف الشهري ✅'); };
window.__MFA_setThreshold = function(){ var s=current(); var inp=document.getElementById('approvalThresholdInput'); var v=Number(inp?inp.value:0); s.approvalThreshold = v>0 ? v : 0; persist(); toast(v>0 ? 'أي مصروف فوق '+money(v)+' هيحتاج موافقتك ✅' : 'تم إلغاء حد الموافقة'); };
window.__MFA_answerApproval = function(id, accept){ var s=current(); if(!isOwner(s)){ toast('رب الأسرة بس اللي يقبل أو يرفض'); return; } var ap=(s.pendingApprovals||[]).find(function(x){ return x.id===id; }); if(!ap || ap.status!=='pending') return; if(accept){ var w=(s.wallets||[]).find(function(x){ return x.id===ap.walletId; }); if(!w) return toast('المحفظة مش موجودة'); if(walletBalance(s,w) < ap.amount) return toast('رصيد المحفظة غير كافٍ: '+money(walletBalance(s,w))); s.transactions.push({id:uid(),by:ap.by||'',byName:ap.byName||'',type:'expense',title:ap.title||'مصروف',amount:ap.amount,currency:ap.currency||'EGP',walletId:ap.walletId,category:ap.category||'أخرى',date:ap.date||today(),note:ap.note||'',approved:1}); ap.status='approved'; } else { ap.status='rejected'; } s.familyChat=s.familyChat||[]; s.familyChat.push({id:uid(),who:'النظام',whoEmail:'',text:(accept?'✅ تمت الموافقة على مصروف "'+ap.title+'" ('+money(ap.amount,ap.currency)+') - '+ap.byName : '❌ تم رفض مصروف "'+ap.title+'" ('+money(ap.amount,ap.currency)+') - '+ap.byName),time:new Date().toLocaleString('en-GB'),type:'system'}); persist(); toast(accept?'تمت الموافقة ✅':'تم الرفض'); };
window.__MFA_leaveSpace = async function(){ var s=current(); if(!s || s.type!=='family') return; var owner=isOwner(s); if(owner){ if(!(await mfaConfirm('هتحذف مساحة "'+s.name+'" نهائيًا من السحابة ومن عند كل الأعضاء؟',{title:'حذف المساحة',ok:'احذف المساحة',danger:true}))) return; } else { if(!(await mfaConfirm('هتغادر مساحة "'+s.name+'"؟ مش هتشوف شاتها ولا ميزانيتها تاني.',{title:'مغادرة المساحة',ok:'غادر',danger:true}))) return; } var meUid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; try{ if(owner){ if(window.firebaseDeleteFamily) await window.firebaseDeleteFamily(s.joinCode); if(s.parentCode && window.firebaseRemoveSubSpaceRef) await window.firebaseRemoveSubSpaceRef(s.parentCode, s.joinCode); } else { if(window.firebaseLeaveFamily) await window.firebaseLeaveFamily(s.joinCode, meUid); } }catch(e){ console.error(e); toast('تعذر المزامنة مع السحابة - هيتم الحذف محليًا بس'); } if(owner && s.parentCode){ var par=(db.spaces||[]).find(function(x){ return x.joinCode===s.parentCode; }); if(par && par.subSpaces) par.subSpaces=par.subSpaces.filter(function(x){ return x.code!==s.joinCode; }); } db.spaces=db.spaces.filter(function(x){ return x.id!==s.id; }); if(!db.spaces.length) db.spaces.push(freshSpace('شخصية','personal')); db.activeSpace=db.spaces[0].id; try{ persist(); }catch(e){} try{ goPage('family'); }catch(e){} toast(owner?'تم حذف المساحة ✅':'تمت المغادرة ✅'); };
function spaceMembersCard(s){ try{ var members=s.members||[]; var month=String(today()||'').slice(0,7); var rows=members.map(function(m,i){ var spent=(s.transactions||[]).filter(function(t){ return t.type==='expense' && String(t.date||'').slice(0,7)===month && (t.by===m.email || (!t.by && t.byName===m.name)); }).reduce(function(a,t){ return a+(Number(t.amount)||0); },0); var allow=Number(m.allowance)||0; var pct=allow>0?Math.min(100,Math.round(spent/allow*100)):0; var bar=allow>0?'<div style="background:var(--panel2);height:10px;border-radius:6px;overflow:hidden;margin:6px 0"><div style="width:'+pct+'%;height:100%;background:'+(pct>=100?'#ff7185':pct>=80?'#f5c76a':'#48d6a0')+'"></div></div><small class="muted">صرف '+money(spent)+' من '+money(allow)+' ('+pct+'%)</small>':(spent>0?'<small class="muted">صرف الشهر ده: '+money(spent)+'</small>':'<small class="muted">'+(m.status||'مفيش حركات مسجلة باسمه الشهر ده')+'</small>'); return '<div style="background:var(--panel2);border-radius:10px;padding:10px;margin-bottom:8px"><div class="row between"><b>'+esc(m.name||'عضو')+'</b><span class="muted">'+(m.role==='owner'?'👑 رب الأسرة':'👤 '+(m.role||'عضو'))+'</span>'+(m.role==='owner'?'':'<button class="btn small danger" onclick="window.__mfaRemoveMember(\''+String(m.email||m.id||'').replace(/'/g,'')+'\',\''+String(m.name||'').replace(/'/g,'')+'\')" title="حذف العضو">🗑️</button>')+'</div>'+bar+'<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><input id="allowIdx_'+i+'" type="number" min="0" value="'+allow+'" placeholder="مصروف شهري" style="width:110px"><button class="btn small" onclick="window.__MFA_setAllowance && window.__MFA_setAllowance('+i+')">💰 حفظ المصروف</button></div></div>'; }).join(''); var thr=isOwner(s)?'<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><input id="approvalThresholdInput" type="number" min="0" value="'+(Number(s.approvalThreshold)||0)+'" placeholder="حد الموافقة (0 = مفيش)" style="width:150px"><button class="btn small" onclick="window.__MFA_setThreshold && window.__MFA_setThreshold()">⏳ حفظ حد الموافقة</button><small class="muted">أي مصروف فوق الحد ده من أي عضو هيجيلك طلب موافقة</small></div>':''; return '<div class="card section"><h3>👨‍👩‍👧 أعضاء المساحة - المصروف الشهري</h3>'+rows+thr+'</div>'; }catch(e){ return ''; } }
function approvalsCard(s){ try{ var list=s.pendingApprovals||[]; if(!list.length) return ''; var owner=isOwner(s); var show=owner?list.filter(function(x){ return x.status==='pending'; }):list.filter(function(x){ return x.by===(db.profile.email||''); }); if(!show.length) return ''; var html=show.map(function(ap){ var btns=owner?'<div class="row" style="gap:6px"><button class="btn small primary" id="appr_'+ap.id+'" onclick="window.__MFA_answerApproval && window.__MFA_answerApproval(this.id.slice(5),true)">✅ موافقة</button><button class="btn small" id="rej_'+ap.id+'" onclick="window.__MFA_answerApproval && window.__MFA_answerApproval(this.id.slice(4),false)">❌ رفض</button></div>':'<small class="muted">'+(ap.status==='pending'?'⏳ مستني موافقة رب الأسرة':ap.status==='approved'?'✅ تمت الموافقة':'❌ تم الرفض')+'</small>'; return '<div style="background:var(--panel2);border-radius:10px;padding:10px;margin-bottom:8px"><div class="row between"><b>'+esc(ap.title||'مصروف')+'</b><b>'+money(ap.amount,ap.currency)+'</b></div><small class="muted">من: '+esc(ap.byName||'')+' - '+esc(ap.date||'')+' - '+esc(ap.category||'')+'</small><div style="margin-top:6px">'+btns+'</div></div>'; }).join(''); return '<div class="card section"><h3>⏳ طلبات موافقة المصاريف</h3>'+html+'</div>'; }catch(e){ return ''; } }
function spaceManageCard(s){ try{ var owner=isOwner(s); return '<div class="card section"><h3>⚙️ إعدادات المساحة</h3><p class="muted tiny">'+(owner?'انت رب الأسرة - تقدر تحذف المساحة دي نهائيًا من عند كل الأعضاء.':'انت عضو - تقدر تغادر المساحة دي في أي وقت.')+'</p><button class="btn section" onclick="window.__MFA_leaveSpace && window.__MFA_leaveSpace()">'+(owner?'🗑️ حذف المساحة دي نهائيًا':'🚪 مغادرة المساحة دي')+'</button></div>'; }catch(e){ return ''; } }
window.__MFA_currentMember = null;
/* PIN feature removed (7.9.81): any PIN left in old data is deleted. */
window.__MFA_purgePins = function(){
  try{
    var changed=false;
    if(db.settings && db.settings.pin){ db.settings.pin=''; changed=true; }
    (db.spaces||[]).forEach(function(sp){ (sp.members||[]).forEach(function(m){
      if(m && (m.pin||m.pinHash||m.pinSalt)){ delete m.pin; delete m.pinHash; delete m.pinSalt; changed=true; }
    }); });
    if(changed) persist();
  }catch(e){}
};
window.__MFA_checkMemberLock = function(){ window.__MFA_purgePins(); };
(function(){ try{ var _op=persist; persist=function(){ _op(); try{ window.__MFA_checkMemberLock && window.__MFA_checkMemberLock(); }catch(e){} }; }catch(e){} try{ if(!window.__mfaLockTimer){ window.__mfaLockTimer=setInterval(function(){ try{ window.__MFA_checkMemberLock && window.__MFA_checkMemberLock(); }catch(e){} }, 5000); } }catch(e){} })();
function answerJoinRequest(reqId, accept){
  var s = current();
  s.joinRequests = s.joinRequests||[];
  var req = s.joinRequests.find(function(r){ return r.id===reqId; });
  if(!req) return;
  var ruid = req.uid||req.id;
  if(accept){
    if(!(s.members||[]).some(function(m){ return m.email===req.email; })){
      s.members = s.members||[];
      s.members.push({id: uid(), firebaseUid: ruid, name: (String(req.name||'').trim()||req.email||'عضو'), email: req.email||'', photo: req.photo||'', role: req.familyRole||'member', permissions:{transactions:true}}); try{ db.familyMembers = db.familyMembers||[]; if(!db.familyMembers.some(function(m){ return (m.email||'').toLowerCase() === (req.email||'').toLowerCase(); })){ db.familyMembers.push({id: ruid, name: (String(req.name||'').trim()||req.email||'عضو'), role: req.familyRole||'member', email: req.email||''}); } }catch(e){}
    }
    s.memberUids = s.memberUids||[];
    if(ruid && s.memberUids.indexOf(ruid)<0) s.memberUids.push(ruid);
    req.status = 'accepted'; toast('تم قبول ' + (req.name||'العضو') + ' ✅');
    if(window.firebaseAnswerJoinRequest && s.joinCode) window.firebaseAnswerJoinRequest(s.joinCode, ruid, true);
  } else { req.status = 'rejected'; toast('تم رفض الطلب'); if(window.firebaseAnswerJoinRequest && s.joinCode) window.firebaseAnswerJoinRequest(s.joinCode, ruid, false); }
  persist(); render();
}
function checkJoinStatus(){
  var s = current();
  if(window.firebaseLoadFamily) window.firebaseLoadFamily(s.joinCode);
  toast('جارٍ التحقق من حالة طلبك...');
}
var __mfaDM = null;
function openDM(email, name){
  if(!email){ toast('العضو ده معندوش إيميل مسجل'); return; }
  if(email === db.profile.email){ toast('ده انت 😄'); return; }
  __mfaDM = {email: email, name: name||'عضو'};
  var ov = document.getElementById('dmOverlay');
  document.getElementById('dmTitle').textContent = '💬 ' + (__mfaDM.name||'عضو');
  ov.style.display = 'flex';
  renderDM();
}
function closeDM(){ document.getElementById('dmOverlay').style.display = 'none'; __mfaDM = null; }
function renderDM(){
  var box = document.getElementById('dmBox');
  if(!box || !__mfaDM) return;
  var s = current(); s.directMessages = s.directMessages||[];
  var dm = s.directMessages.find(function(d){ return d.withEmail===__mfaDM.email; });
  var msgs = dm ? dm.messages||[] : [];
  box.innerHTML = msgs.length ? msgs.map(function(m){
    var mine = m.whoEmail===db.profile.email;
    return '<div style="align-self:'+(mine?'flex-start':'flex-end')+';max-width:85%;background:'+(mine?'var(--blue)':'var(--panel2)')+';color:'+(mine?'#fff':'var(--text)')+';padding:8px 12px;border-radius:14px"><div>'+esc(m.text||'')+'</div><small style="opacity:.7">'+esc(m.time||'')+'</small></div>';
  }).join('') : '<small class="muted">ابدأ أول رسالة بينكم 🤫</small>';
  box.scrollTop = box.scrollHeight;
}
function sendDM(){
  var inp = document.getElementById('dmInput');
  var txt = inp.value.trim(); if(!txt || !__mfaDM) return;
  var s = current(); s.directMessages = s.directMessages||[];
  var dm = s.directMessages.find(function(d){ return d.withEmail===__mfaDM.email; });
  if(!dm){ dm = {id: uid(), withEmail: __mfaDM.email, withName: __mfaDM.name, messages: []}; s.directMessages.push(dm); }
  dm.messages.push({id: uid(), who: db.profile.name||'أنت', whoEmail: db.profile.email||'', text: txt, time: new Date().toLocaleString('en-GB')});
  inp.value = ''; persist(); renderDM();
}
;

/* ---- block @2128 ---- */
/* ===== 7.9.31 review fixes ===== */
(function(){
  function n(x){return Number(x)||0;}
  function mk(){try{return monthKey();}catch(e){return new Date().toISOString().slice(0,7);}}
  function cur(){try{return current();}catch(e){return null;}}
  function base(x){try{return toBase(x.amount,x.currency);}catch(e){return n(x.amount);}}

  /* ---------- 1: assistant that understands open phrasings ---------- */
  function topCats(s){
    var m=mk(),cats={};
    (s.transactions||[]).filter(function(x){return x.type==='expense'&&x.date&&x.date.slice(0,7)===m;}).forEach(function(x){
      var k=x.category||'عام'; cats[k]=(cats[k]||0)+base(x);
    });
    var keys=Object.keys(cats).sort(function(a,b){return cats[b]-cats[a];});
    return {keys:keys,cats:cats,total:keys.reduce(function(a,k){return a+cats[k];},0)};
  }
  function unpaidBills(s){
    var m=mk(),list=(s.bills||[]).filter(function(b){return !b.paid && (!b.due||String(b.due).slice(0,7)===m||String(b.due).slice(0,7)>m);});
    var total=list.reduce(function(a,b){return a+n(b.amount);},0);
    return {list:list,total:total};
  }
  function memberSpend(s){
    var m=mk(),by={};
    (s.transactions||[]).filter(function(x){return x.type==='expense'&&x.date&&x.date.slice(0,7)===m;}).forEach(function(x){
      var k=x.byName||x.by||''; if(!k) return; by[k]=(by[k]||0)+base(x);
    });
    var keys=Object.keys(by).sort(function(a,b){return by[b]-by[a];});
    return {keys:keys,by:by};
  }
  window.__mfaAnswer=function(text){
    var s=cur(); if(!s) return null;
    var q=String(text||'').toLowerCase();
    var amt=0; try{ amt=parseAmount(text)||0; }catch(e){}
    var askingTop=/(أكتر|اكتر|أكثر|أعلى|اعلى|اكبر|أكبر|اهم|أهم)/.test(q)&&/(صرفت|مصروف|صرف|تصنيف|حاجة|حاجه|بند)/.test(q);
    var askingBill=/(فاضل|باقي|متبقي|متبقى|لسه|مستحق)/.test(q)&&/(فاتورة|فواتير|التزام|التزامات|إيجار|ايجار|قسط|أقساط|اقساط|نت|إنترنت|انترنت|كهربا|كهرباء|مياه|ميه|تأمين|تامين)/.test(q);
    var askingWho=amt===0&&/(مين|مين فيكم)/.test(q)&&/(صرف|صرفت|مصروف)/.test(q);
    var askingCompare=/(قارن|مقارنة|الفرق|زيادة|أقل|اقل|قل)/.test(q)&&/(شهر|الشهر)/.test(q);
    if(/(إزاي|ازاي|كيف|طريقة|بتعمل ايه|اعمل ازاي)/.test(q)){
      if(/(أضيف|اضيف|أسجل|اسجل|تسجيل)/.test(q)&&/(مصروف|حركة|حركه)/.test(q)) return 'عشان تضيف مصروف: دوس زرار ＋ اللي تحت، أو افتح صفحة الحركات واختار "إضافة حركة"، اكتب المبلغ واختار التصنيف والمحفظة.';
      return 'مش عارف أشرح ده من بياناتك. لو تقصد تسأل عن أرقامك: أقدر أقولك أكتر حاجة صرفت فيها، فاضل إيه في الفواتير، قارن بالشهر اللي فات، أو مين صرف أكتر.';
    }
    if(amt>0&&!/^\s*(صرفت|دفعت|قبضت|استلمت|ادخرت|حوشت|سجلت)/.test(String(text).trim())){
      if(/مين/.test(q)) return 'مش عندي بيانات بتربط كل مصروف بعضو معين، فمش عارف أقول مين صرف المبلغ ده. جرّب: "مين صرف أكتر الشهر ده".';
      return 'لو عايز أسجل حركة اكتبها كده: "صرفت 350 أكل". ولو بتسأل عن رقم، أقدر أجاوب على: أكتر حاجة صرفت فيها، فاضل إيه في الفواتير، قارن بالشهر اللي فات، أو رصيد المحافظ.';
    }
    if(amt>0&&/(صرفت|قبض|ادخر)/.test(q)) return null;
    if(askingWho){
      var ms=memberSpend(s);
      if(!ms.keys.length) return 'مفيش حركات متسجلة باسم أي عضو الشهر ده، فمش عارف أقول مين صرف أكتر.';
      return 'أكتر عضو صرف الشهر ده: '+ms.keys[0]+' بـ'+money(ms.by[ms.keys[0]])+(ms.keys[1]?'\nبعده '+ms.keys[1]+' بـ'+money(ms.by[ms.keys[1]]):'');
    }
    if(askingTop){
      var t=topCats(s);
      if(!t.keys.length) return 'مفيش مصاريف مسجلة الشهر ده لسه، فمش عندي حاجة أقولها عن أكتر بند صرفت فيه.';
      var top=t.keys[0],pct=t.total?Math.round(t.cats[top]/t.total*100):0;
      var rest=t.keys.slice(1,3).map(function(k){return k+' '+money(t.cats[k]);}).join('، ');
      return 'أكتر حاجة صرفت فيها الشهر ده: '+top+' بـ'+money(t.cats[top])+' ('+pct+'% من مصروف الشهر '+money(t.total)+').'+(rest?'\nبعديه: '+rest+'.':'');
    }
    if(askingBill){
      var mm=mk();
      var live=(s.bills||[]).filter(function(b){
        if(!b) return false;
        var pm=String(b.paidMonth||'').slice(0,7);
        if(pm&&pm===mm) return false;      // paid this month (payBill writes paidMonth)
        if(b.paid&&!pm) return false;      // legacy paid flag with no month
        return true;
      });
      var SYN=[['نت|إنترنت|انترنت','نت|إنترنت|انترنت'],['إيجار|ايجار','إيجار|ايجار'],['كهربا|كهرباء','كهربا|كهرباء'],['مياه|ميه|مية','مياه|ميه|مية'],['تأمين|تامين','تأمين|تامين'],['قسط|أقساط|اقساط','قسط|أقساط|اقساط'],['مدرسة|مدارس|تعليم','مدرسة|مدارس|تعليم|دراسة']];
      var named=[];
      SYN.forEach(function(pr){
        if(new RegExp(pr[0]).test(q)){ named=named.concat(live.filter(function(b){ return new RegExp(pr[1]).test(String(b.name||'')); })); }
      });
      if(named.length===1){
        var b0=named[0], d0=b0.due||b0.day;
        return 'فاضل '+money(n(b0.amount))+' على '+b0.name+(d0?' — مستحق يوم '+d0:'')+'.';
      }
      var list=named.length?named:live;
      if(!list.length) return named.length?'مفيش التزام مستحق بالاسم ده الشهر ده.':'مفيش التزامات مستحقة عليك الشهر ده.';
      var tot=list.reduce(function(a,b){return a+n(b.amount);},0);
      return 'فاضل عليك '+money(tot)+' في '+list.length+' التزام:\n'+list.map(function(b){var d=b.due||b.day;return '• '+b.name+': '+money(n(b.amount))+(d?' — يوم '+d:'');}).join('\n');
    }
    if(askingCompare){
      var m2=mk(),yy=+m2.slice(0,4),mm=+m2.slice(5,7)-1; if(mm===0){mm=12;yy--;}
      var pm=yy+'-'+String(mm).padStart(2,'0');
      var thisM=(s.transactions||[]).filter(function(x){return x.type==='expense'&&x.date&&x.date.slice(0,7)===m2;}).reduce(function(a,x){return a+base(x);},0);
      var lastM=(s.transactions||[]).filter(function(x){return x.type==='expense'&&x.date&&x.date.slice(0,7)===pm;}).reduce(function(a,x){return a+base(x);},0);
      var d=thisM-lastM;
      return 'مصروف الشهر ده '+money(thisM)+' مقابل '+money(lastM)+' الشهر اللي فات — '+(d>0?'زيادة '+money(d):d<0?'نقص '+money(-d):'زيادة صفر')+'.';
    }
    return null;
  };
  var _sa=window.smartAssistant;
  if(typeof _sa==='function'){
    var wrap=function(text){
      var mine=null; try{ mine=window.__mfaAnswer(text); }catch(e){}
      if(mine) return mine;
      var out=_sa.apply(this,arguments);
      if(typeof out==='string'&&/^أقدر أساعدك في:/.test(out.trim())) return 'مش عارف أجاوب على السؤال ده من بياناتك. أقدر أجاوب على: أكتر حاجة صرفت فيها، فاضل إيه في الفواتير، قارن بالشهر اللي فات، مين صرف أكتر، الميزانية، الأهداف، أو رصيد المحافظ.';
      return out;
    };
    wrap.__mfaWrapped=1; window.smartAssistant=wrap;
  }

  /* ---------- 11: never guess a category ---------- */
  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var r=_newTx.apply(this,arguments);
      try{
        var sel=document.getElementById('txCategory');
        if(sel){
          if(!sel.querySelector('option[value=""]')){
            var o=document.createElement('option'); o.value=''; o.textContent='اختار التصنيف'; sel.insertBefore(o,sel.firstChild);
          }
          sel.value='';
        }
      }catch(e){}
      return r;
    };
  }

  /* ---------- 7: a wrong invite code must change nothing ---------- */
  window.joinFamilyByCode=function(){
    var inp=document.getElementById('joinCodeInput');
    var code=((inp&&inp.value)||'').trim().toUpperCase();
    if(!code) return toast('اكتب كود الدعوة الأول');
    var s=cur()||{};
    if(code===(s.joinCode||'')){
      var me=(s.members||[]).filter(function(m){return (m.email||'')===(db.profile.email||'');})[0];
      if(!me){ s.members=s.members||[]; s.members.push({id:uid(),name:db.profile.name||'عضو',email:db.profile.email||'',role:'member',permissions:{transactions:true}}); persist(); }
      toast('انت في العائلة دي بالفعل ✅');
      if(window.firebaseJoinFamily) window.firebaseJoinFamily(code);
      return;
    }
    var existing=(db.spaces||[]).filter(function(x){return x.joinCode===code;})[0];
    if(existing&&existing.status==='pending'){ toast('طلبك اتبعت قبل كده، مستني موافقة رب الأسرة ⏳'); return; }
    if(existing&&existing.status!=='pending'){ db.activeSpace=existing.id; db.activeSpaceByUser=true; render(); toast('رجعت لمساحة العائلة دي ✅'); return; }
    var prof={name:db.profile.name||'عضو',email:db.profile.email||'',photo:db.profile.photo||''};
    var send=(window.firebaseSendJoinRequest?window.firebaseSendJoinRequest(code,prof):Promise.resolve('no-user'));
    if(inp) inp.disabled=true;
    Promise.resolve(send).then(function(res){
      if(inp) inp.disabled=false;
      if(res!=='sent'){
        try{
          var before=(db.spaces||[]).length;
          db.spaces=(db.spaces||[]).filter(function(x){ return !(x.status==='pending'&&x.joinCode===code&&!(x.members||[]).length); });
          if(db.spaces.length!==before){ persist(); render(); }
        }catch(e){}
        if(res==='no-user') toast('سجّل دخول الأول عشان نقدر نبعت طلب الانضمام');
        else {
          var le=window.__mfaLastJoinError||{};
          var why=(le.reason==='permission-denied')?'مفيش عيلة بالكود ده على السيرفر، أو القواعد رافضة الطلب (permission-denied)'
            :(le.reason==='not-found')?'مفيش عيلة بالكود ده (not-found)'
            :(le.reason==='network')?'النت واقف — جرّب تاني (network)'
            :('الطلب اترفض: '+(le.reason||'unknown'));
          toast('مقدرتش أبعت الطلب — '+why);
        }
        return;
      }
      var ns=freshSpace('بانتظار موافقة العائلة','family');
      ns.joinCode=code; ns.status='pending'; ns.members=[];
      db.spaces.push(ns); db.activeSpace=ns.id; db.activeSpaceByUser=true; persist(); render();
      toast('تم إرسال طلبك ✅ استنى موافقة رب الأسرة');
    }).catch(function(){
      if(inp) inp.disabled=false;
      toast('مش قادر أبعت الطلب دلوقتي — اتأكد من الاتصال والكود');
    });
  };

  /* ---------- ghost family spaces (leftover empty ones) ---------- */
  function isGhost(sp){
    try{
      if(!sp||sp.type!=='family') return false;
      if(sp.keep) return false; /* مساحة اختارها بنفسه مش زبالة */
      var ms=(sp.members||[]).filter(function(m){return m.email||m.uid;});
      var owners=ms.filter(function(m){return m.role==='owner';}).length;
      return (ms.length-owners)<=0 && !((sp.transactions||[]).length);
    }catch(e){ return false; }
  }
  window.__mfaIsGhost=isGhost;
  window.__mfaHideGhosts=function(){
    try{
      var live=(db.spaces||[]).filter(function(x){ return !isGhost(x); });
      if(!live.length) return;
      var cur=(db.spaces||[]).filter(function(x){return x.id===db.activeSpace;})[0];
      if(cur&&isGhost(cur)){
        db.activeSpace=live[0].id;
        try{ localStorage.setItem(KEY,JSON.stringify(db)); }catch(e){}
        try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(db); }catch(e){}
      }
      var sel=document.getElementById('spaceSelect');
      if(sel){
        [].forEach.call(sel.options,function(o){
          var sp=(db.spaces||[]).filter(function(x){return x.id===o.value;})[0];
          if(sp&&isGhost(sp)&&!o.hidden){ o.hidden=true; o.style.display='none'; }
        });
      }
    }catch(e){}
  };

  /* ---------- 1: drop the known placeholder + exact duplicates. Real people are never deleted ---------- */
  window.__mfaPlaceholderName='المالك';
  window.__mfaCleanMembers=function(){
    var changed=false;
    try{
      (db.spaces||[]).forEach(function(sp){
        var ms=sp.members||[];
        if(!ms.length) return;
        var placeholderName=window.__mfaPlaceholderName;
        function hasMoney(m){
          var em=String(m.email||'').toLowerCase(), nm=String(m.name||'').trim();
          return (sp.transactions||[]).some(function(t){
            if(!t) return false;
            if(em && String(t.by||'').toLowerCase()===em) return true;
            if(!t.by && nm && String(t.byName||'').trim()===nm) return true;
            return false;
          });
        }
        function isPlaceholder(m){
          var em=String(m.email||'').trim(), uid=String(m.uid||m.firebaseUid||'').trim(), nm=String(m.name||'').trim();
          return (!em && !uid && nm===placeholderName && !hasMoney(m));
        }
        var keepers=ms.filter(function(m){ return m && !isPlaceholder(m); });
        var seen={},out=[],touched=false;
        ms.forEach(function(m){
          if(!m||typeof m!=='object'){ touched=true; return; }
          var em=String(m.email||'').trim(), uid=String(m.uid||m.firebaseUid||'').trim(), nm=String(m.name||'').trim();
          if(isPlaceholder(m)){
            /* only when a real member is there to take over; never empty the space */
            if(keepers.length){ touched=true; return; }
          }
          if(!em && !uid){
            /* a real person without an account: keep, and say so */
            if(!m.noAccount){ m.noAccount=true; touched=true; }
            out.push(m);
            return;
          }
          if(m.noAccount){ delete m.noAccount; touched=true; }
          var k=(em||uid).toLowerCase();
          if(seen[k]){ touched=true; return; }
          seen[k]=1;
          out.push(m);
        });
        if(touched && out.length){ sp.members=out; changed=true; }
      });
      if(changed){
        try{ localStorage.setItem(KEY,JSON.stringify(db)); }catch(e){}
        try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(db); }catch(e){}
        try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
      }
    }catch(e){}
    return changed;
  };

  /* ---------- 1b: removing a member is his decision, never automatic ---------- */
  window.__mfaRemoveMember=async function(key,name){
    try{
      var kk=String(key||'').toLowerCase();
      if(!kk) return;
      var target=null, sp=null;
      (db.spaces||[]).forEach(function(x){
        (x.members||[]).forEach(function(m){
          var ids=[m.email,m.id,m.uid,m.firebaseUid].map(function(v){return String(v||'').toLowerCase();});
          if(!target && ids.indexOf(kk)>=0){ target=m; sp=x; }
        });
      });
      if(!target){ try{toast('العضو مش موجود');}catch(e){} return; }
      if(target.role==='owner'){ try{toast('مينفعش تحذف رب الأسرة');}catch(e){} return; }
      var label=String(name||target.name||'العضو').trim();
      if(!(await mfaConfirm('تحذف '+label+' من العيلة؟\nهيتشال من قايمة الأعضاء، ومش هيرجع غير لو انضم تاني بكود الدعوة.',{title:'حذف فرد من العيلة',ok:'احذف',danger:true}))) return;
      (db.spaces||[]).forEach(function(x){
        var before=(x.members||[]).length;
        x.members=(x.members||[]).filter(function(m){
          var ids=[m.email,m.id,m.uid,m.firebaseUid].map(function(v){return String(v||'').toLowerCase();});
          return ids.indexOf(kk)<0;
        });
        if((x.members||[]).length!==before){
          x.memberUids=(x.memberUids||[]).filter(function(u){ return String(u||'').toLowerCase()!==kk; });
        }
      });
      try{ db.familyMembers=(db.familyMembers||[]).filter(function(m){ return [m.email,m.id].map(function(v){return String(v||'').toLowerCase();}).indexOf(kk)<0; }); }catch(e){}
      persist();
      try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
      try{ if(window.__mfaMembersRefresh) window.__mfaMembersRefresh(); }catch(e){}
      render();
      try{ toast('تم حذف '+label); }catch(e){}
    }catch(e){}
  };
  /* ---------- 2: relationship label on a member ---------- */
  window.__mfaSetRel=function(key,val){
    try{
      (db.spaces||[]).forEach(function(sp){
        (sp.members||[]).forEach(function(m){
          var k=String(m.email||m.id||'').toLowerCase();
          if(k&&k===String(key||'').toLowerCase()) m.rel=val||'';
        });
      });
      persist();
    }catch(e){}
  };

  /* ---------- 9: sidebar family list + invite space picker ---------- */
  window.__mfaSideMembers=function(){
    try{
      var d=db, fam=(d.spaces||[]).filter(function(x){return x.type==='family';});
      var list=document.getElementById('familyMembersList');
      var label=document.getElementById('famNameLabel');
      if(label&&fam[0]) label.textContent=fam[0].name||'';
      if(list){
        var ms=(fam[0]&&fam[0].members)||[];
        list.innerHTML=ms.length?ms.map(function(m){
          return '<div class="row between" style="background:var(--panel2);border-radius:10px;padding:8px 10px"><span><b>'+String(m.name||'عضو').replace(/</g,'&lt;')+'</b> <small class="muted">- '+(m.role==='owner'?'رب الأسرة':'عضو')+'</small></span></div>';
        }).join(''):'<small class="muted">مفيش أعضاء في مساحة العيلة لسه.</small>';
      }
      var sel=document.getElementById('inviteSpace');
      if(sel){
        var opts=(d.spaces||[]).filter(function(x){return !(window.__mfaIsGhost&&window.__mfaIsGhost(x));}).map(function(x){return '<option value="'+x.id+'">'+(x.type==='family'?'عائلية: ':'شخصية: ')+String(x.name||'').replace(/</g,'&lt;')+'</option>';}).join('');
        if(sel.getAttribute('data-filled')!==opts){ sel.innerHTML=opts; sel.setAttribute('data-filled',opts); }
      }
    }catch(e){}
  };

  /* ---------- 2: assistant input visible on first load ---------- */
  window.__mfaAssistantFix=function(){
    try{
      var v=document.getElementById('view'); if(!v) return;
      var grid=v.querySelector('.grid.two'); if(!grid) return;
      var ask=[].filter.call(grid.children,function(c){return c.querySelector&&c.querySelector('input,textarea');})[0];
      if(ask&&grid.firstElementChild!==ask){ grid.insertBefore(ask,grid.firstElementChild); }
    }catch(e){}
  };

  /* ---------- 13: first-run guidance ---------- */
  window.__mfaOnboard=function(){
    try{
      var v=document.getElementById('view'); if(!v) return;
      var old=v.querySelector('.onb'); if(old) old.remove();
      var s=cur(); if(!s) return;
      var dismissed=false; try{ dismissed=localStorage.getItem('mfa_onb_done')==='1'; }catch(e){}
      var hasOpening=(s.wallets||[]).some(function(w){ return Number(w&&w.opening||0)>0; }) || (s.transactions||[]).length>0;
      var hasBudget=Number((s.periodLimits||{}).month||s.houseBudget||0)>0;
      if(!hasBudget){ try{
        var _em=String((db.profile&&db.profile.email)||'').toLowerCase();
        var _arr=s.members||[];
        var _me=_arr.filter(function(mm){ return _em && String((mm&&mm.email)||'').toLowerCase()===_em; })[0];
        if(!_me) _me=_arr.filter(function(mm){ return mm&&mm.role==='owner'; })[0];
        if(_me && Number(_me.allowance||0)>0) hasBudget=true;
      }catch(e){} }
      var hasTx=(s.transactions||[]).length>0;
      var done=hasOpening&&hasBudget&&hasTx;
      if(done || dismissed) return;
      var ios=/iPad|iPhone|iPod/.test(navigator.userAgent||'');
      var installed=false; try{ installed=window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true; }catch(e){}
      function step(ok,label,hint,btn,fn){
        return '<div class="row between wrap" style="gap:8px;padding:8px 0;border-bottom:1px solid var(--line)">'
          +'<div style="flex:1;min-width:180px"><b>'+(ok?'✅ ':'⬜ ')+esc(label)+'</b>'
          +'<div class="muted tiny" style="margin-top:2px">'+esc(hint)+'</div></div>'
          +(ok?'':'<button class="btn small primary" onclick="'+fn+'">'+esc(btn)+'</button>')+'</div>';
      }
      var n=(hasOpening?1:0)+(hasBudget?1:0)+(hasTx?1:0);
      var html='<div class="card onb section" style="border-color:#f5c76a">'
        +'<div class="row between wrap"><h3 style="margin:0">أهلاً بيك 👋 خلينا نبدأ</h3><span class="pill gold">'+n+' من 3</span></div>'
        +'<p class="muted tiny" style="margin:6px 0 4px">ثلاث خطوات وبعدها الأرقام في الرئيسية هتبقى ليها معنى. تقدر تعملها في أي وقت.</p>'
        +step(hasOpening,'رصيد البداية','كام فلوس معاك دلوقتي في المحفظة','حدده','__mfaAskOpening()')
        +step(hasBudget,'ميزانية الشهر','الشهر ده مسموح تصرف كام','حددها','__mfaSetPeriodLimit(\'month\')')
        +step(hasTx,'أول حركة','سجّل أول مصروف أو دخل','سجّلها','newTx()')
        +(ios&&!installed?step(false,'ثبّت التطبيق على شاشتك','عشان الإشعارات تشتغل على الآيفون لازم تفتحه من الأيقونة: زرار المشاركة ثم «إضافة إلى الشاشة الرئيسية»','إزاي','__mfaIosInstall()'):'')
        +'<div class="row between wrap" style="margin-top:10px"><button class="btn small" onclick="goPage(\'family\')">كوّن عيلتك (اختياري)</button>'
        +'<button class="btn small" onclick="localStorage.setItem(\'mfa_onb_done\',\'1\');render();">مش دلوقتي</button></div></div>';
      v.insertAdjacentHTML('afterbegin',html);
    }catch(e){}
  };
  window.__mfaIosInstall=function(){
    try{
      simpleModal('ثبّت التطبيق على الآيفون','<p class="muted tiny" style="line-height:1.9">افتح التطبيق في سفاري، دوس زرار المشاركة تحت، وانزل لـ «إضافة إلى الشاشة الرئيسية». بعد كده افتحه من الأيقونة — كده الإشعارات تقدر توصل، والتطبيق يشتغل ملء الشاشة.</p><p class="muted tiny">ملاحظة صريحة: سفاري مش بيسمح بإشعارات لموقع في التاب العادي على الآيفون، فلازم الخطوة دي.</p>',function(){});
    }catch(e){}
  };

  /* ---------- 10: keep chat media out of the space document ---------- */
  function compress(file,maxSide,q){
    return new Promise(function(res){
      try{
        var fr=new FileReader();
        fr.onload=function(){
          var img=new Image();
          img.onload=function(){
            var sc=Math.min(1,maxSide/Math.max(img.width,img.height));
            var cv=document.createElement('canvas');
            cv.width=Math.max(1,Math.round(img.width*sc)); cv.height=Math.max(1,Math.round(img.height*sc));
            cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
            cv.toBlob(function(b){ res(b?new File([b],'chat.jpg',{type:'image/jpeg'}):file); },'image/jpeg',q);
          };
          img.onerror=function(){ res(file); };
          img.src=fr.result;
        };
        fr.onerror=function(){ res(file); };
        fr.readAsDataURL(file);
      }catch(e){ res(file); }
    });
  }
  function uploadChatMedia(dataUrl){
    try{
      if(!window.firebase||!firebase.storage) return Promise.resolve(null);
      var s=cur()||{}; var key=(s.joinCode||s.id||'local');
      var ref=firebase.storage().ref('chat/'+key+'/'+Date.now()+'.jpg');
      return ref.putString(dataUrl,'data_url').then(function(snap){ return snap.ref.getDownloadURL(); }).catch(function(){ return null; });
    }catch(e){ return Promise.resolve(null); }
  }
  window.__mfaPruneChatMedia=function(s,keep){
    try{
      var arr=(s.familyChat||[]).filter(function(m){return m.photoUrl&&/^data:/.test(m.photoUrl);});
      var drop=arr.slice(0,Math.max(0,arr.length-(keep||8)));
      drop.forEach(function(m){ m.photoUrl=''; m.text=(m.text||'')+' [صورة قديمة اتشالت لتوفير المساحة]'; });
      if(drop.length) persist();
    }catch(e){}
  };
  var _sendPhoto=window.sendChatPhoto;
  if(typeof _sendPhoto==='function'){
    window.sendChatPhoto=function(file){
      if(!file) return;
      compress(file,900,0.6).then(function(small){
        try{ _sendPhoto(small); }catch(e){ return; }
        setTimeout(function(){
          try{
            var s=cur(); if(!s) return;
            var last=null;
            (s.familyChat||[]).forEach(function(m){ if(m.photoUrl&&/^data:/.test(m.photoUrl)) last=m; });
            if(!last) return;
            uploadChatMedia(last.photoUrl).then(function(url){
              if(url){ last.photoUrl=url; persist(); }
              else { window.__mfaPruneChatMedia(s,8); }
            });
          }catch(e){}
        },900);
      });
    };
  }

  /* ---------- 5+6: one clean family page ---------- */
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function titleOf(el){
    var h=el.querySelector('h1,h2,h3,h4'); var t=h?h.textContent:'';
    t=(t||'').replace(/\s+/g,' ').trim();
    return t?t.slice(0,42):'تفاصيل';
  }
  window.__mfaFamSwitch=function(tab){
    window.__mfaFamTab=tab;
    ['members','chat','req'].forEach(function(k){
      var el=document.getElementById('famPanel-'+k);
      if(el) el.style.display=(k===tab)?'':'none';
    });
    var t=document.querySelectorAll('#view .famTabs button');
    for(var i=0;i<t.length;i++){ t[i].classList.toggle('active',t[i].getAttribute('data-famtab')===tab); }
  };
  function isFamilySpace(){ try{ var c=(db.spaces||[]).filter(function(x){return x.id===db.activeSpace;})[0]; return !!(c&&c.type==='family'); }catch(e){ return false; } }
  window.__mfaFamTabs=function(){
    var v=document.getElementById('view'); if(!v) return;
    if(v.querySelector('.famTabs')) return;
    var all=[].slice.call(v.querySelectorAll('.card'));
    if(!all.some(function(c){ return c.querySelector('[onclick*="copyJoinCode"]'); })) return;
    function head(c){ var h=c.querySelector('h1,h2,h3,h4'); return ((h?h.textContent:'')||'').replace(/\s+/g,' ').trim(); }
    var idx=all.map(function(c,i){return i;});
    var b={members:[],chat:[],req:[]};
    all.slice().sort(function(x,y){ return all.indexOf(y)-all.indexOf(x); }).forEach(function(c){
      var h=head(c);
      if(!h&&/كود دعوة عيلتك/.test((c.textContent||''))) return;
      if(c.querySelector('#famBox')){ b.chat.push(c); return; }
      if(/طلبات الانضمام/.test(h)){ b.req.push(c); return; }
      if(/شات|محادثات|حالات|جروبات/.test(h)){ b.chat.push(c); return; }
      if(!isFamilySpace()&&/كود الانضمام|رسالة دعوة/.test(h)) return;
      if(!h&&(c.textContent||'').trim().length<4) return;
      b.members.push(c);
    });
    ['members','chat','req'].forEach(function(k){ b[k].sort(function(x,y){ return all.indexOf(x)-all.indexOf(y); }); });
    var reqCount=Math.round(b.req.reduce(function(a,k){return a+k.querySelectorAll('[onclick*="answerJoinRequest"]').length;},0)/2);
    var memCount=0; try{ (db.spaces||[]).forEach(function(x){ if(x.type==='family') memCount+=(x.members||[]).length; }); }catch(e){}
    var memWrap=document.createElement('div');
    if(!isFamilySpace()){
      b.members.forEach(function(k){ [].forEach.call(k.querySelectorAll('[onclick*="copyJoinCode"]'),function(x){ x.parentNode&&x.parentNode.removeChild(x); }); });
    }
    b.members.forEach(function(k){
      var h=head(k);
      var open=/كود الانضمام/.test(h);
      if(open||!h){ memWrap.appendChild(k); return; }
      var d=document.createElement('details'); d.className='acc';
      d.innerHTML='<summary>'+esc2(h.slice(0,46))+'</summary>';
      d.appendChild(k); memWrap.appendChild(d);
    });
    if(!isFamilySpace()){
      var note=document.createElement('div'); note.className='card';
      note.innerHTML='<h3 style="margin:0 0 6px">كود الدعوة بيظهر في مساحة العيلة بس</h3><p class="muted tiny" style="margin:0 0 10px">انت دلوقتي في مساحتك الشخصية، فمفيش كود دعوة هنا. افتح مساحة العيلة عشان تاخد الكود الصح.</p><button class="btn primary" onclick="switchToFamilySpace()">👨‍👩‍👧 افتح مساحة العيلة</button>';
      memWrap.appendChild(note);
    }
    // one sendable invite message inside the invite card
    try{
      var ic=[].filter.call(memWrap.querySelectorAll('.card'),function(c){ var h=c.querySelector('h1,h2,h3,h4'); return h&&/كود الانضمام/.test(h.textContent||''); })[0];
      if(ic&&!ic.querySelector('.inv-msg')){
        var codeEl=ic.querySelector('[data-invitecode]');
        var code=codeEl?String(codeEl.textContent||'').trim():'';
        if(!code) return;
        var LINK='https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/index.html';
        var msg='أنا عملت عيلتنا على تطبيق My Finance Assistant 👨‍👩‍👧\n\n'
          +'حمّل التطبيق من اللينك ده:\n'+LINK+'\n\n'
          +'كود الدعوة: '+code+'\n\n'
          +'الخطوات:\n1) افتح اللينك واعمل حساب ببريدك.\n2) دوس «كود دعوة» فوق.\n3) اكتب الكود: '+code+'\n4) ابعتلي طلب الانضمام وأنا هقبله.';
        var box=document.createElement('div'); box.className='inv-msg';
        box.innerHTML='<h4 style="margin:0 0 6px">📤 ابعت الدعوة كلها رسالة واحدة</h4>'
          +'<div class="inv-text">'+esc2(msg).replace(/\n/g,'<br>')+'</div>'
          +'<div class="row wrap" style="gap:8px;margin-top:10px">'
          +'<a class="btn primary" style="text-decoration:none" href="https://wa.me/?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener">واتساب</a>'
          +'<button class="btn" type="button" data-copyinv="1">📋 نسخ النص</button></div>';
        ic.appendChild(box);
        var cp=box.querySelector('[data-copyinv]');
        if(cp) cp.onclick=function(){
          try{
            if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(msg).then(function(){ try{toast('تم نسخ الدعوة ✅');}catch(e){} }); }
            else { var ta=document.createElement('textarea'); ta.value=msg; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); try{toast('تم نسخ الدعوة ✅');}catch(e){} }
          }catch(e){}
        };
      }
    }catch(e){}
    // rich member rows (avatar + role + status) on top, his card keeps permissions
    try{
      var rows=[];
      (db.spaces||[]).filter(function(x){return x.type==='family'&&!(window.__mfaIsGhost&&window.__mfaIsGhost(x));}).forEach(function(sp){
        (sp.members||[]).forEach(function(m){
          var nm=String(m.name||'عضو').trim(), own=m.role==='owner';
          var role=own?'رب الأسرة':(m.role==='admin'?'مدير':'عضو');
          var st=String(m.status||'').trim()||String(m.email||'من غير حساب');
          rows.push('<div class="mem-row"><span class="mem-av'+(own?' owner':'')+'">'+esc2(nm.charAt(0)||'ع')+'</span>'
            +'<div class="mem-main"><div class="mem-name"><span style="overflow:hidden;text-overflow:ellipsis">'+esc2(nm)+'</span><span class="mem-role'+(own?' owner':'')+'">'+role+'</span></div>'
            +'<div class="mem-sub"><select class="mem-rel" data-rel="'+esc2(m.email||m.id||'')+'">'+['','زوجة','زوج','ابن','ابنة','أب','أم'].map(function(v){return '<option value="'+v+'"'+(String(m.rel||'')===v?' selected':'')+'>'+(v||'صلة القرابة')+'</option>';}).join('')+'</select><span class="mem-stat">'+esc2(st)+'</span></div></div>'
            +(m.email?'<button class="btn small" data-dm="'+esc2(m.email)+'" data-dmname="'+esc2(nm)+'">💬</button>':'')
            +(own?'':'<button class="btn small" data-permmem="'+esc2(m.email||m.id||'')+'" data-permname="'+esc2(nm)+'" title="صلاحيات العضو">🔑 الصلاحيات</button>')
            +(own?'':'<button class="btn small" data-rmmem="'+esc2(m.email||m.id||'')+'" data-rmname="'+esc2(nm)+'" title="حذف العضو من العيلة">🗑️</button>')+'</div>');
        });
      });
      if(rows.length){
        var mc=document.createElement('div'); mc.className='card';
        mc.innerHTML='<h3 style="margin:0 0 4px">مين معاك في العيلة</h3><div class="mem-list">'+rows.join('')+'</div>';
        [].forEach.call(mc.querySelectorAll('[data-dm]'),function(btn){ btn.onclick=function(){ try{ openDM(btn.getAttribute('data-dm'),btn.getAttribute('data-dmname')); }catch(e){} }; });
        [].forEach.call(mc.querySelectorAll('[data-rmmem]'),function(btn){ btn.onclick=function(){ try{ window.__mfaRemoveMember(btn.getAttribute('data-rmmem'),btn.getAttribute('data-rmname')); }catch(e){} }; });
        [].forEach.call(mc.querySelectorAll('.mem-rel'),function(sel){ sel.onchange=function(){ try{ window.__mfaSetRel(sel.getAttribute('data-rel'),sel.value); }catch(e){} }; });
        memWrap.insertBefore(mc,memWrap.firstChild);
      }
    }catch(e){}
    try{
      var codeCard=[].filter.call(memWrap.querySelectorAll('.card'),function(c){ var h=c.querySelector('h1,h2,h3,h4'); return h&&/كود الانضمام/.test(h.textContent||''); })[0];
      if(codeCard) memWrap.insertBefore(codeCard,memWrap.firstChild);
    }catch(e){}
    var chatWrap=document.createElement('div'); b.chat.forEach(function(k){ chatWrap.appendChild(k); });
    var reqWrap=document.createElement('div'); b.req.forEach(function(k){ reqWrap.appendChild(k); });
    while(v.firstChild) v.removeChild(v.firstChild);
    var tabs=document.createElement('div'); tabs.className='famTabs';
    tabs.innerHTML='<button type="button" data-famtab="members" onclick="__mfaFamSwitch(\'members\')">الأعضاء'+(memCount?' <span class="cnt">('+memCount+')</span>':'')+'</button>'
      +'<button type="button" data-famtab="chat" onclick="__mfaFamSwitch(\'chat\')">الشات</button>'
      +'<button type="button" data-famtab="req" onclick="__mfaFamSwitch(\'req\')">الطلبات'+(reqCount?' <span class="cnt">('+reqCount+')</span>':'')+'</button>';
    var p1=document.createElement('div'); p1.id='famPanel-members'; p1.appendChild(memWrap);
    var p2=document.createElement('div'); p2.id='famPanel-chat'; p2.style.display='none'; p2.appendChild(chatWrap);
    var p3=document.createElement('div'); p3.id='famPanel-req'; p3.style.display='none'; p3.appendChild(reqWrap);
    v.appendChild(tabs); v.appendChild(p1); v.appendChild(p2); v.appendChild(p3);
    // the family thread must always be the first thing in the chat tab, whatever card it was nested in
    try{
      var box=document.getElementById('famBox');
      if(box){
        var thread=box.closest('.card')||box.parentElement;
        if(thread&&p2.firstChild!==thread){ p2.insertBefore(thread,p2.firstChild); }
      }
      if(p2&&!p2.querySelector('#famBox')){
        var miss=document.createElement('div'); miss.className='card';
        miss.innerHTML='<h3 style="margin:0 0 6px">شات العيلة</h3><p class="muted tiny" style="margin:0">مش لاقي خانة الشات في الصفحة دي. اقفل التطبيق وافتحه تاني، ولو لسه مش ظاهر ابعتلي صورة الشاشة.</p>';
        p2.appendChild(miss);
      }
    }catch(e){}
    if(!isFamilySpace()){ [].forEach.call(v.querySelectorAll('[onclick*="copyJoinCode"]'),function(x){ x.parentNode&&x.parentNode.removeChild(x); }); }
    window.__mfaFamSwitch(window.__mfaFamTab||'members');
  };

  /* ---------- run after every render ---------- */
  function after(){
    try{ window.__mfaCleanMembers(); }catch(e){}
    try{ window.__mfaHideGhosts(); }catch(e){}
    try{
      if(!window.__mfaEnsureDone && window.firebaseEnsureFamilyDoc){
        var sp=(db.spaces||[]).filter(function(x){return x.id===db.activeSpace;})[0];
        var fam=(db.spaces||[]).filter(function(x){return x.type==='family'&&x.status!=='pending';})[0];
        var target=fam||(sp&&sp.type==='family'?sp:null);
        if(target&&target.joinCode){
          window.__mfaEnsureDone=target.joinCode;
          window.firebaseEnsureFamilyDoc(target).then(function(r){
            if(r==='migrated'){ try{ persist(); render(); toast('تم تجهيز كود الدعوة على السيرفر ✅'); }catch(e){} }
          }).catch(function(){});
        }
      }
    }catch(e){}
    try{ window.__mfaIdentity(); }catch(e){}
    try{ window.__mfaSideMembers(); }catch(e){}
    try{ window.__mfaFamTabs(); }catch(e){}
    try{ var pt=document.getElementById('pageTitle'); if(pt&&/المساعد/.test(pt.textContent||'')) window.__mfaAssistantFix(); }catch(e){}
    try{ var pt2=document.getElementById('pageTitle'); if(pt2&&/لوحة التحكم/.test(pt2.textContent||'')) window.__mfaOnboard(); }catch(e){}
    try{
      if(window.innerWidth<=700){
        var nav=document.getElementById('sideNav');
        [].forEach.call(document.querySelectorAll('.logo'),function(e){ if(nav&&nav.contains(e)) return; e.style.width='28px'; e.style.height='28px'; e.style.fontSize='15px'; });
        [].forEach.call(document.querySelectorAll('b,small,span,div'),function(e){
          if(e.children.length) return;
          if(nav&&nav.contains(e)) return;
          if(e.closest&&e.closest('#authScreen')) return;
          var tx=(e.textContent||'').trim();
          if(/^My Finance Assistant/.test(tx)){ e.style.display=''; e.style.fontSize='13px'; }
          else if(/^Version 7\.9\./.test(tx)){ e.style.fontSize='10px'; }
        });
      }
    }catch(e){}
  }
  var t=0; function soon(){ clearTimeout(t); t=setTimeout(after,120); }
  var _r=window.render;
  if(typeof _r==='function'&&!_r.__mfaWrapped2){
    var w=function(){ var out=_r.apply(this,arguments); try{ after(); }catch(e){} soon(); return out; };
    w.__mfaWrapped2=1; window.render=w;
  }
  window.addEventListener('load',function(){ try{ window.__mfaCleanMembers(); }catch(e){} soon(); setTimeout(function(){ try{ window.__mfaCleanMembers(); }catch(e){} after(); },700); setTimeout(function(){ try{ window.__mfaCleanMembers(); }catch(e){} after(); },2000); });
  document.addEventListener('DOMContentLoaded',function(){ soon(); });
  soon();
})();
;
