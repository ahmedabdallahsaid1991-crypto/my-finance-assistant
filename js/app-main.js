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
window.__MFA_forgotPass = function(){ var email = (document.getElementById('famEmailInput').value||'').trim(); var msg = document.getElementById('authMsg'); if(!email || email.indexOf('@')<0){ msg.textContent='اكتب بريدك الأول وبعدين دوس نسيت كلمة المرور.'; return; } if(window.firebaseForgotPassword) window.firebaseForgotPassword(email).then(function(){ msg.textContent='بعتنا رابط الاستعادة على بريدك - افتح بريدك ودوس عليه.'; }).catch(function(){ msg.textContent='تعذر إرسال الرابط - اتأكد من البريد.'; }); };
window.__MFA_authErrorText = function(e){ var c=(e&&e.code)||''; if(c==='auth/user-not-found') return 'مفيش حساب بالبريد ده - دوس "سجّل عائلة جديدة" تحت.'; if(c==='auth/wrong-password'||c==='auth/invalid-credential') return 'كلمة المرور غلط - جرّب تاني أو دوس "نسيت كلمة المرور؟".'; if(c==='auth/invalid-email') return 'البريد الإلكتروني مش صحيح.'; if(c==='auth/too-many-requests') return 'محاولات كتير - استنى شوية وحاول تاني.'; if(c==='auth/network-request-failed') return 'مشكلة في الشبكة - اتأكد من النت وجرّب تاني.'; if(c==='auth/operation-not-allowed') return 'الدخول بالبريد مش مفعّل في Firebase - فعّله من Authentication.'; if(c==='auth/email-already-in-use') return 'البريد ده متسجّل قبل كده - جرّب تدخل بيه.'; if(c==='auth/weak-password') return 'كلمة المرور ضعيفة - 6 أحرف على الأقل.'; if(c==='auth/no-session') return 'الحساب اتعمل، بس الدخول مش قايم. دوس «دخول» بنفس البريد وكلمة المرور.'; return 'تعذر الدخول - جرّب تاني.'; };
window.__MFA_autoAcceptInvite = function(sp, req){ if(!sp || !req) return; var ruid = req.uid||req.id; if(!(sp.members||[]).some(function(m){ return (m.email||'').toLowerCase() === (req.email||'').toLowerCase(); })){ sp.members = sp.members||[]; sp.members.push({id: uid(), firebaseUid: ruid, name: req.name||'عضو', email: req.email||'', photo: req.photo||'', role: req.familyRole||'member', permissions:{transactions:true}}); } sp.memberUids = sp.memberUids||[]; if(ruid && sp.memberUids.indexOf(ruid)<0) sp.memberUids.push(ruid); req.status = 'accepted'; try{ db.familyMembers = db.familyMembers||[]; if(!db.familyMembers.some(function(m){ return (m.email||'').toLowerCase() === (req.email||'').toLowerCase(); })){ db.familyMembers.push({id: ruid, name: (String(req.name||'').trim()||req.email||'عضو'), role: req.familyRole||'member', email: req.email||''}); } }catch(e){} if(window.firebaseAnswerJoinRequest && sp.joinCode) window.firebaseAnswerJoinRequest(sp.joinCode, ruid, true); var _prev = db.activeSpace; db.activeSpace = sp.id; try{ persist(); }catch(e){} db.activeSpace = _prev; try{ render(); }catch(e){} try{ notifyUser('✅ انضم ' + (req.name||'عضو') + ' للعائلة', 'دعوته كانت موجودة فتم قبوله أوتوماتيك بدور: ' + (req.familyRole||'عضو')); }catch(e){} };
window.__MFA_onFamilyDeleted = function(code){ try{ var sp=(db.spaces||[]).find(function(x){ return x.joinCode===code && x.type==='family'; }); if(!sp) return; db.spaces=db.spaces.filter(function(x){ return x.id!==sp.id; }); if(!db.spaces.length) db.spaces.push(freshSpace('شخصية','personal')); db.activeSpace=db.spaces[0].id; persist(); toast('تم حذف مساحة العائلة دي بواسطة رب الأسرة'); }catch(e){} };
window.__MFA_familySpace = function(){ return (db.spaces||[]).find(function(s){ return s.type==='family' && s.joinCode; }) || null; };
window.__MFA_selectedInviteSpace = function(){ var sel = document.getElementById('inviteSpace'); var code = sel ? sel.value : ''; var spaces = (db.spaces||[]).filter(function(s){ return s.type==='family' && s.joinCode; }); if(code){ var found = spaces.find(function(s){ return s.joinCode===code; }); if(found) return found; } var meUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; return spaces.find(function(s){ return s.ownerUid===meUid; }) || spaces[0] || null; };
window.__MFA_renderInviteSpaces = function(){ try{ var sel = document.getElementById('inviteSpace'); if(!sel) return; var meUid = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; var spaces = (db.spaces||[]).filter(function(s){ return s.type==='family' && s.joinCode; }); var prev = sel.value; sel.innerHTML = spaces.map(function(s){ var label = esc(s.name||'مساحة') + (s.kind==='sub' ? ' (فرعية)' : ' (رئيسية)') + (s.ownerUid===meUid ? ' - مساحتي' : ''); return '<option value="' + esc(s.joinCode) + '">' + label + '</option>'; }).join('') || '<option value="">مفيش مساحة عائلية لسه</option>'; if(prev && spaces.some(function(s){ return s.joinCode===prev; })) sel.value = prev; }catch(e){} };
window.__MFA_createInvite = async function(){ var nameEl = document.getElementById('inviteName'); var roleEl = document.getElementById('inviteRole'); var emailEl = document.getElementById('inviteEmail'); var name = (nameEl.value||'').trim(); var role = roleEl ? roleEl.value : 'عضو'; var email = (emailEl.value||'').trim().toLowerCase(); if(!name){ alert('اكتب اسم الفرد الأول.'); return; } if(!email || email.indexOf('@')<0){ alert('اكتب بريد الفرد الصحيح.'); return; } var sp = window.__MFA_selectedInviteSpace(); if(!sp){ try{ if(typeof createFamilySpace === 'function') await createFamilySpace(); }catch(e){} sp = window.__MFA_selectedInviteSpace(); if(!sp){ alert('اعمل مساحة عائلة الأول من صفحة العائلة.'); return; } } sp.invites = sp.invites||[]; sp.invites.push({id:'inv'+Date.now(), name:name, role:role, email:email, status:'pending', spaceCode: sp.joinCode, createdAt: Date.now()}); try{ persist(); }catch(e){} if(nameEl) nameEl.value=''; if(emailEl) emailEl.value=''; window.__MFA_renderInvites(); toast('تم إنشاء الدعوة ✅ - ابعتها للفرد'); };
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
window.__MFA_addMember = function(){ var nameEl = document.getElementById('newMemberName'); var roleEl = document.getElementById('newMemberRole'); var name = (nameEl.value||'').trim(); var role = roleEl ? roleEl.value : 'قريب'; if(!name){ alert('اكتب اسم الفرد الأول.'); return; } var d = window.__MFA_getDB ? window.__MFA_getDB() : null; if(!d) return; if(!d.familyMembers) d.familyMembers = []; d.familyMembers.push({id:'m'+Date.now(), name:name, role:role}); nameEl.value=''; window.__MFA_saveMembers(); window.__MFA_renderMembers(); };
window.__MFA_removeMember = function(id){ var d = window.__MFA_getDB ? window.__MFA_getDB() : null; if(!d || !d.familyMembers) return; if(!confirm('تحذف الفرد ده من العائلة؟')) return; d.familyMembers = d.familyMembers.filter(function(m){ return String(m.id) !== String(id); }); window.__MFA_saveMembers(); window.__MFA_renderMembers(); };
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
  else { prompt('انسخ الكود ده وابعته لعيلتك بس:', code); }
}
function regenJoinCode(){
  if(!confirm('هتغيّر كود الدعوة؟ الكود القديم هيقف، ولازم تبعت الجديد لعيلتك.')) return;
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
  var code = (inp.value||'').trim().toUpperCase();
  if(!code) return toast('اكتب كود الدعوة الأول');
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
  var ns = freshSpace('بانتظار موافقة العائلة', 'family');
  ns.joinCode = code; ns.status = 'pending';
  ns.members = [];
  db.spaces.push(ns); db.activeSpace = ns.id; db.activeSpaceByUser=true; persist(); render();
  if(window.firebaseSendJoinRequest) window.firebaseSendJoinRequest(code, {name: db.profile.name||'عضو', email: db.profile.email||'', photo: db.profile.photo||''});
  else toast('تم إرسال طلبك ✅ استنى موافقة رب الأسرة');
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
window.__MFA_editChatMsg = function(id){ var s=current(); var m=(s.familyChat||[]).find(function(x){ return x.id===id; }); if(!m) return; if(m.whoEmail && m.whoEmail!==(db.profile.email||'')) return toast('تقدر تعدّل رسايلك انت بس'); var v=prompt('عدّل رسالتك:', m.text||''); if(v===null) return; m.text=v; m.edited=1; persist(); };
window.__MFA_deleteChatMsg = function(id){ var s=current(); var m=(s.familyChat||[]).find(function(x){ return x.id===id; }); if(!m) return; if(m.whoEmail && m.whoEmail!==(db.profile.email||'')) return toast('تقدر تحذف رسايلك انت بس'); if(!confirm('هتحذف الرسالة دي نهائيًا من عند كل الأعضاء؟')) return; s.familyChat=(s.familyChat||[]).filter(function(x){ return x.id!==id; }); persist(); toast('تم حذف الرسالة 🗑️'); };
window.__MFA_setAllowance = function(i){ var s=current(); var m=(s.members||[])[i]; if(!m) return; var inp=document.getElementById('allowIdx_'+i); var v=Number(inp?inp.value:0); m.allowance = v>0 ? v : 0; persist(); toast('تم حفظ المصروف الشهري ✅'); };
window.__MFA_setThreshold = function(){ var s=current(); var inp=document.getElementById('approvalThresholdInput'); var v=Number(inp?inp.value:0); s.approvalThreshold = v>0 ? v : 0; persist(); toast(v>0 ? 'أي مصروف فوق '+money(v)+' هيحتاج موافقتك ✅' : 'تم إلغاء حد الموافقة'); };
window.__MFA_answerApproval = function(id, accept){ var s=current(); if(!isOwner(s)){ toast('رب الأسرة بس اللي يقبل أو يرفض'); return; } var ap=(s.pendingApprovals||[]).find(function(x){ return x.id===id; }); if(!ap || ap.status!=='pending') return; if(accept){ var w=(s.wallets||[]).find(function(x){ return x.id===ap.walletId; }); if(!w) return toast('المحفظة مش موجودة'); if(walletBalance(s,w) < ap.amount) return toast('رصيد المحفظة غير كافٍ: '+money(walletBalance(s,w))); s.transactions.push({id:uid(),by:ap.by||'',byName:ap.byName||'',type:'expense',title:ap.title||'مصروف',amount:ap.amount,currency:ap.currency||'EGP',walletId:ap.walletId,category:ap.category||'أخرى',date:ap.date||today(),note:ap.note||'',approved:1}); ap.status='approved'; } else { ap.status='rejected'; } s.familyChat=s.familyChat||[]; s.familyChat.push({id:uid(),who:'النظام',whoEmail:'',text:(accept?'✅ تمت الموافقة على مصروف "'+ap.title+'" ('+money(ap.amount,ap.currency)+') - '+ap.byName : '❌ تم رفض مصروف "'+ap.title+'" ('+money(ap.amount,ap.currency)+') - '+ap.byName),time:new Date().toLocaleString('en-GB'),type:'system'}); persist(); toast(accept?'تمت الموافقة ✅':'تم الرفض'); };
window.__MFA_leaveSpace = async function(){ var s=current(); if(!s || s.type!=='family') return; var owner=isOwner(s); if(owner){ if(!confirm('هتحذف مساحة "'+s.name+'" نهائيًا من السحابة ومن عند كل الأعضاء؟')) return; } else { if(!confirm('هتغادر مساحة "'+s.name+'"؟ مش هتشوف شاتها ولا ميزانيتها تاني.')) return; } var meUid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; try{ if(owner){ if(window.firebaseDeleteFamily) await window.firebaseDeleteFamily(s.joinCode); if(s.parentCode && window.firebaseRemoveSubSpaceRef) await window.firebaseRemoveSubSpaceRef(s.parentCode, s.joinCode); } else { if(window.firebaseLeaveFamily) await window.firebaseLeaveFamily(s.joinCode, meUid); } }catch(e){ console.error(e); toast('تعذر المزامنة مع السحابة - هيتم الحذف محليًا بس'); } if(owner && s.parentCode){ var par=(db.spaces||[]).find(function(x){ return x.joinCode===s.parentCode; }); if(par && par.subSpaces) par.subSpaces=par.subSpaces.filter(function(x){ return x.code!==s.joinCode; }); } db.spaces=db.spaces.filter(function(x){ return x.id!==s.id; }); if(!db.spaces.length) db.spaces.push(freshSpace('شخصية','personal')); db.activeSpace=db.spaces[0].id; try{ persist(); }catch(e){} try{ goPage('family'); }catch(e){} toast(owner?'تم حذف المساحة ✅':'تمت المغادرة ✅'); };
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
  window.__mfaRemoveMember=function(key,name){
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
      if(!confirm('تحذف '+label+' من العيلة؟\nهيتشال من قايمة الأعضاء، ومش هيرجع غير لو انضم تاني بكود الدعوة.')) return;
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

/* ---- block @2755 ---- */
/* ===== 7.9.31: invited people can create an account and join in one step ===== */
(function(){
  var JOIN_KEY='mfa_join_pending';
  function $id(i){ return document.getElementById(i); }
  function msg(t,err){ var m=$id('authMsg'); if(m){ m.textContent=t||''; m.style.color=err?'#dc2626':''; } }

  window.__mfaSetMode=function(mode){
    mode=mode||'login';
    window.__MFA_authMode=(mode==='owner')?'signup':'login';
    window.__mfaMode=mode;
    var nameFld=$id('famNameInput')&&$id('famNameInput').closest('.auth-fld');
    var codeFld=$id('authCodeFld');
    var title=$id('authTitle'), btn=$id('famAuthBtn'), sub=document.querySelector('.auth-sub');
    var nameLbl=nameFld&&nameFld.querySelector('label');
    if(mode==='join'){
      if(nameFld) nameFld.style.display='';
      if($id('famNameInput')){ $id('famNameInput').style.display=''; $id('famNameInput').placeholder='اسمك'; }
      if(nameLbl) nameLbl.textContent='اسمك';
      if(codeFld) codeFld.style.display='';
      if(title) title.textContent='انضم لعيلة';
      if(sub) sub.textContent='اكتب اسمك وبريدك وكلمة مرورك وكود الدعوة - وهنبعت طلبك لرب الأسرة.';
      if(btn) btn.textContent='انضم للعيلة';
      if($id('famPassInput')) $id('famPassInput').setAttribute('autocomplete','new-password');
    } else if(mode==='owner'){
      if(nameFld) nameFld.style.display='';
      if($id('famNameInput')){ $id('famNameInput').style.display=''; $id('famNameInput').placeholder='اسم العائلة'; }
      if(nameLbl) nameLbl.textContent='اسم العائلة';
      if(codeFld) codeFld.style.display='none';
      if(title) title.textContent='إنشاء عيلة جديدة';
      if(sub) sub.textContent='هتعمل مساحة عيلة جديدة، وتبعت الكود لعيلتك عشان ينضموا.';
      if(btn) btn.textContent='إنشاء العائلة';
      if($id('famPassInput')) $id('famPassInput').setAttribute('autocomplete','new-password');
    } else {
      if(nameFld) nameFld.style.display='none';
      if($id('famNameInput')) $id('famNameInput').style.display='none';
      if(codeFld) codeFld.style.display='none';
      if(title) title.textContent='تسجيل الدخول';
      if(sub) sub.textContent='ادخل ببريدك وكلمة المرور';
      if(btn) btn.textContent='دخول';
      if($id('famPassInput')) $id('famPassInput').setAttribute('autocomplete','current-password');
    }
    var forgot=$id('authForgotLink');
    if(forgot) forgot.style.display=(mode==='login'||!mode)?'':'none';
    [].forEach.call(document.querySelectorAll('.auth-path'),function(b){ b.classList.toggle('active',b.getAttribute('data-mode')===mode); });
  };

  /* create the account, then send the join request - no family space of her own */
  window.__mfaJoinName=function(name,email){ return (String(name||'').trim()||String(email||'').trim()); };
  window.__mfaJoinSignup=function(name,email,pass,code){
    try{
      var _d=window.__MFA_getDB?window.__MFA_getDB():null;
      var _pe=_d&&_d.profile?String(_d.profile.email||'').toLowerCase():'';
      var _ne=String(email||'').trim().toLowerCase();
      if(_d&&_pe&&_ne&&_pe!==_ne&&window.__MFA_resetLocalData){ window.__MFA_resetLocalData('join signup as '+_ne); }
    }catch(e){}
    name=(name||'').trim(); email=(email||'').trim(); code=(code||'').trim().toUpperCase();
    var display=(name||email||'').trim();
    if(!display) return Promise.resolve({ok:false,err:'اكتب اسمك أو بريدك'});
    if(!email||email.indexOf('@')<0) return Promise.resolve({ok:false,err:'اكتب بريد صحيح'});
    if(!pass||pass.length<6) return Promise.resolve({ok:false,err:'كلمة المرور 6 أحرف على الأقل'});
    if(!code) return Promise.resolve({ok:false,err:'اكتب كود الدعوة'});
    if(!(window.firebase&&firebase.auth)){
      if(window.__MFA_loadFirebase) return window.__MFA_loadFirebase().then(function(ok){
        if(!(window.firebase&&firebase.auth)) return {ok:false,err:'محتاج نت عشان نعمل الحساب - جرّب لما النت يرجع'};
        return window.__mfaJoinSignup(name,email,pass,code);
      });
      return Promise.resolve({ok:false,err:'محتاج نت عشان نعمل الحساب - جرّب لما النت يرجع'});
    }
    var auth=firebase.auth();
    return auth.createUserWithEmailAndPassword(email,pass).then(function(res){
      try{ if(res.user&&res.user.updateProfile) res.user.updateProfile({displayName:display}); }catch(e){}
      try{ localStorage.setItem(JOIN_KEY,code); }catch(e){}
      var wait=function(n){
        var uid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||'';
        if(uid||n<=0) return Promise.resolve(uid);
        return new Promise(function(r){ setTimeout(function(){ r(wait(n-1)); },200); });
      };
      return wait(15).then(function(uid){
        if(!uid) return {ok:false,err:'الحساب اتعمل، بس لسه مأكدش الدخول - استنى لحظة وجرّب الكود تاني'};
        return window.firebaseSendJoinRequest(code,{name:display,email:email,photo:''}).then(function(r){
          if(r!=='sent'){
            var le2=window.__mfaLastJoinError||{};
            var why2=(le2.reason==='permission-denied')?'مفيش عيلة بالكود ده على السيرفر أو القواعد رافضة الطلب (permission-denied)'
              :(le2.reason==='not-found')?'مفيش عيلة بالكود ده (not-found)'
              :(le2.reason==='network')?'النت واقف — جرّب تاني'
              :(r==='error'?'الطلب اترفض: '+(le2.reason||'unknown'):'مش قادر أبعت الطلب دلوقتي');
            return {ok:false,err:why2};
          }
          try{
            var d=window.__MFA_getDB?window.__MFA_getDB():null;
            if(d){
              d.profile={name:display,email:email,photo:(d.profile&&d.profile.photo)||''};
              d.spaces=(d.spaces||[]).filter(function(sp){ return !(sp.type==='family'&&!(sp.members||[]).length&&!(sp.transactions||[]).length); });
              var pend={id:'pend-'+code,name:'بانتظار موافقة العائلة',type:'family',joinCode:code,status:'pending',members:[],wallets:[],transactions:[],budgets:[],bills:[],goals:[],assets:[],liabilities:[],chat:[],statuses:[],groups:[]};
              d.spaces.push(pend); d.activeSpace=pend.id;
              if(window.__MFA_setDB) window.__MFA_setDB(d);
              try{ localStorage.setItem(KEY,JSON.stringify(d)); }catch(e){}
            }
          }catch(e){}
          return {ok:true,code:code};
        });
      });
    }).catch(function(e){
      var c=(e&&e.code)||'';
      if(c==='auth/email-already-in-use') return {ok:false,err:'البريد ده معمول بيه حساب قبل كده — دوس دخول بكلمة المرور، أو استعمل بريد تاني'};
      if(c==='auth/weak-password') return {ok:false,err:'كلمة المرور 6 أحرف على الأقل'};
      if(c==='auth/invalid-email') return {ok:false,err:'اكتب بريد صحيح'};
      if(c==='auth/network-request-failed') return {ok:false,err:'النت واقف - جرّب تاني'};
      return {ok:false,err:'تعذر إنشاء الحساب: '+((e&&e.message)||'')};
    });
  };

  /* sign-in screen submit: join mode is ours, the rest stays as it was */
  var _auth=window.__MFA_doFamilyAuth;
  if(typeof _auth==='function'){
    window.__MFA_doFamilyAuth=function(){
      if(window.__mfaMode!=='join') return _auth.apply(this,arguments);
      var name=($id('famNameInput')||{}).value||'';
      var email=($id('famEmailInput')||{}).value||'';
      var pass=($id('famPassInput')||{}).value||'';
      var code=($id('authCodeInput')||{}).value||'';
      var btn=$id('famAuthBtn');
      if(btn){ btn.disabled=true; btn.textContent='بنبعت طلبك...'; }
      msg('بنعمل حسابك وبنبعت الطلب...');
      window.__mfaJoinSignup(name,email,pass,code).then(function(r){
        if(r.ok){
          msg('تم ✅ الحساب اتعمل والطلب اتبعت. استنى رب الأسرة يقبلك.');
          if(btn){ btn.disabled=false; btn.textContent='تم ✅'; }
          setTimeout(function(){ location.reload(); },1400);
        } else {
          msg(r.err,true);
          if(btn){ btn.disabled=false; btn.textContent='انضم للعيلة'; }
        }
      });
      return false;
    };
  }

  /* inside the app: a signed-out person entering a code gets the form, not a dead end */
  window.__mfaJoinModal=function(code){
    var old=$id('mfaJoinModal'); if(old) old.remove();
    var w=document.createElement('div'); w.id='mfaJoinModal'; w.className='mfa-sheet-wrap open';
    w.innerHTML='<div class="mfa-sheet-bd" onclick="document.getElementById(\'mfaJoinModal\').remove()"></div>'
      +'<div class="mfa-sheet" role="dialog" aria-label="انضم للعيلة"><div class="dropdown-grip"></div>'
      +'<h3>انضم لعيلة</h3><p class="muted tiny" style="margin:0 0 10px">اعمل حسابك في دقيقة، وهنبعت طلب الانضمام لرب الأسرة على طول.</p>'
      +'<input id="mjName" class="field" placeholder="اسمك" style="margin-bottom:8px">'
      +'<input id="mjEmail" class="field" type="email" dir="ltr" placeholder="بريدك الإلكتروني" style="margin-bottom:8px">'
      +'<input id="mjPass" class="field" type="password" dir="ltr" placeholder="كلمة مرور (6 أحرف على الأقل)" style="margin-bottom:8px">'
      +'<input id="mjCode" class="field" dir="ltr" value="'+String(code||'').replace(/"/g,'')+'" style="margin-bottom:8px">'
      +'<p id="mjMsg" class="tiny" style="color:#dc2626;margin:0 0 8px"></p>'
      +'<div class="row" style="gap:8px"><button class="btn primary" style="flex:1" id="mjGo">انضم</button><button class="btn" onclick="document.getElementById(\'mfaJoinModal\').remove()">إلغاء</button></div></div>';
    document.body.appendChild(w);
    $id('mjGo').onclick=function(){
      var b=$id('mjGo'); b.disabled=true; b.textContent='بنبعت...';
      window.__mfaJoinSignup($id('mjName').value,$id('mjEmail').value,$id('mjPass').value,$id('mjCode').value).then(function(r){
        if(r.ok){ $id('mjMsg').style.color='#16a34a'; $id('mjMsg').textContent='تم ✅ استنى رب الأسرة يقبلك'; setTimeout(function(){ location.reload(); },1400); }
        else { $id('mjMsg').style.color='#dc2626'; $id('mjMsg').textContent=r.err; b.disabled=false; b.textContent='انضم'; }
      });
    };
  };

  /* replace the old dead-end toast for signed-out joiners */
  var _join=window.joinFamilyByCode;
  if(typeof _join==='function'){
    window.joinFamilyByCode=function(){
      var inp=$id('joinCodeInput');
      var code=((inp&&inp.value)||'').trim().toUpperCase();
      var uid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||'';
      if(code&&!uid&&window.__mfaJoinModal){ window.__mfaJoinModal(code); return; }
      return _join.apply(this,arguments);
    };
  }

  /* first run after joining: no empty family space of her own */
  document.addEventListener('DOMContentLoaded',function(){
    try{ window.__mfaSetMode('login'); }catch(e){}
    try{
      if(localStorage.getItem(JOIN_KEY)){
        localStorage.removeItem(JOIN_KEY);
        setTimeout(function(){
          try{
            var d=window.__MFA_getDB?window.__MFA_getDB():null; if(!d) return;
            var before=(d.spaces||[]).length;
            d.spaces=(d.spaces||[]).filter(function(sp){ return !(sp.type==='family'&&!(sp.members||[]).length&&!(sp.transactions||[]).length&&sp.status!=='pending'); });
            if(d.spaces.length!==before){ if(window.__MFA_setDB) window.__MFA_setDB(d); try{ localStorage.setItem(KEY,JSON.stringify(d)); }catch(e){} try{ window.__MFA_cloudSave&&window.__MFA_cloudSave(d); }catch(e){} if(window.render) render(); }
          }catch(e){}
        },1200);
      }
    }catch(e){}
  });
})();
;

/* ---- block @2942 ---- */
/* ===== 7.9.31: family chat that is genuinely shared ===== */
(function(){
  var SENTKEY='mfa_chat_sent_ids', fails={};
  function sentSet(){ try{ return JSON.parse(localStorage.getItem(SENTKEY)||'[]'); }catch(e){ return []; } }
  function markSent(id){ try{ var a=sentSet(); if(a.indexOf(id)<0) a.push(id); if(a.length>800) a=a.slice(-800); localStorage.setItem(SENTKEY,JSON.stringify(a)); }catch(e){} }
  function curSpace(){ try{ return window.__MFA_getCurrentSpace?window.__MFA_getCurrentSpace():null; }catch(e){ return null; } }

  /* messages that arrive from the other phone */
  window.__MFA_mergeFamilyChat=function(msgs){
    try{
      var s=curSpace(); if(!s) return;
      s.familyChat=s.familyChat||[];
      var have={}; s.familyChat.forEach(function(m){ if(m&&m.id) have[m.id]=1; });
      var added=0;
      (msgs||[]).forEach(function(m){
        if(!m||!m.id) return;
        if(have[m.id]){
          /* 7.9.51: رسالة موجودة - نحدّث التفاعلات والرد عليها من غير ما نلمس ترتيبها */
          var loc=s.familyChat.filter(function(x){return x&&x.id===m.id;})[0];
          if(loc){
            if(m.reactions&&typeof m.reactions==='object') loc.reactions=m.reactions;
            if(m.replyTo&&m.replyTo.id) loc.replyTo=m.replyTo;
            if(m.forwarded) loc.forwarded=true;
            if(m.fwdFrom) loc.fwdFrom=m.fwdFrom;
            if(m.clientMs) loc.clientMs=m.clientMs;
          }
          return;
        }
        s.familyChat.push({id:m.id,who:m.who||'',whoEmail:m.whoEmail||'',photo:'',photoUrl:m.photoUrl||'',text:m.text||'',time:m.time||'',type:m.type||'text',remote:1,clientMs:m.clientMs||0,reactions:m.reactions||{},replyTo:m.replyTo||null,forwarded:!!m.forwarded,fwdFrom:m.fwdFrom||''});
        markSent(m.id); added++;
      });
      if(added){
        s.familyChat.sort(function(a,b){ return String(a.time||'').localeCompare(String(b.time||'')); });
        try{ localStorage.setItem(KEY,JSON.stringify(db)); }catch(e){}
        try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(db); }catch(e){}
        try{ if(window.render) render(); }catch(e){}
        try{ var p=document.getElementById('floatChatPanel'); if(p&&p.style.display!=='none'&&window.renderFloatChat) renderFloatChat(); }catch(e){}
      }
    }catch(e){}
  };

  /* anything typed here that the cloud does not have yet */
  function flushOutbox(){
    try{
      if(!window.firebaseSendFamilyChatMsg) return;
      var s=curSpace(); if(!s||s.type!=='family') return;
      var sent=sentSet(), me=String((db.profile&&db.profile.email)||'').toLowerCase();
      (s.familyChat||[]).forEach(function(m){
        if(!m||!m.id||m.remote) return;
        if(sent.indexOf(m.id)>-1) return;
        if(fails[m.id]>2) return;
        if(me && String(m.whoEmail||'').toLowerCase()!==me) return;
        window.firebaseSendFamilyChatMsg(m).then(function(r){
          if(r==='sent'){ markSent(m.id); }
          else if(r==='error'){ fails[m.id]=(fails[m.id]||0)+1; if(fails[m.id]===1){ try{ var ce=window.__mfaChatError||{}; toast('الشات مش بيتزامن ('+(ce.code||'error')+') — محتاج قواعد Firestore للشات'); }catch(e){} } }
        });
      });
    }catch(e){}
  }

  function startWatch(){
    try{
      if(!window.firebaseWatchFamilyChat) return;
      var s=curSpace();
      if(!s||s.type!=='family'||s.status==='pending') return;
      var code=s.joinCode||s.familyId; if(!code) return;
      window.firebaseWatchFamilyChat(code);
    }catch(e){}
  }

  var t=null;
  function tick(){ clearTimeout(t); t=setTimeout(function(){ try{ flushOutbox(); }catch(e){} try{ startWatch(); }catch(e){} }, 400); }
  document.addEventListener('DOMContentLoaded',function(){ tick(); setTimeout(tick,1500); setTimeout(tick,4000); });
  window.addEventListener('load',function(){ tick(); setTimeout(tick,2500); });
  var _r=window.render;
  if(typeof _r==='function'){
    var w=function(){ var out=_r.apply(this,arguments); tick(); return out; };
    w.__mfaChatWrapped=1; window.render=w;
  }
})();
;

/* ---- block @3024 ---- */
/* ===== 7.9.31: unread badge + arrival sound while the app is open ===== */
(function(){
  var SEEN='mfa_chat_seen_ms';
  function seenMs(){ return Number(localStorage.getItem(SEEN)||0); }
  function setSeen(v){ try{ localStorage.setItem(SEEN,String(v)); }catch(e){} }
  function myEmail(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function sp(){ try{ return window.__MFA_getCurrentSpace?window.__MFA_getCurrentSpace():null; }catch(e){ return null; } }
  function ms(m){
    if(m&&m.clientMs) return Number(m.clientMs);
    var t=Date.parse(String((m&&m.time)||'').replace(' ','T'));
    return isNaN(t)?0:t;
  }
  function incoming(){
    var s=sp(); if(!s) return [];
    var me=myEmail();
    return (s.familyChat||[]).filter(function(m){ return m && String(m.whoEmail||'').toLowerCase()!==me; });
  }
  window.__mfaChatUnread=function(){
    var k=seenMs();
    return incoming().filter(function(m){ return ms(m)>k; }).length;
  };
  window.__mfaChatMarkRead=function(){
    var all=incoming(), newest=0;
    all.forEach(function(m){ var v=ms(m); if(v>newest) newest=v; });
    if(newest>seenMs()) setSeen(newest);
    try{ window.__mfaChatPaint(); }catch(e){}
  };
  window.__mfaChatPaint=function(){
    var n=0; try{ n=window.__mfaChatUnread(); }catch(e){}
    try{
      var famBtn=document.querySelector('#bottomBar .bb-item[data-page="family"]');
      if(famBtn){
        var b=famBtn.querySelector('.bb-badge');
        if(!b){ b=document.createElement('span'); b.className='bb-badge'; famBtn.appendChild(b); }
        b.textContent=n>9?'9+':String(n);
        b.style.display=n?'grid':'none';
      }
      var tab=document.querySelector('.famTabs button[data-famtab="chat"]');
      if(tab){
        var c=tab.querySelector('.cnt');
        if(n){ if(!c){ c=document.createElement('span'); c.className='cnt'; tab.appendChild(c); } c.textContent='('+n+')'; }
        else if(c&&c.parentNode){ c.parentNode.removeChild(c); }
      }
      var box=document.getElementById('famBox');
      if(box){
        var warn=document.getElementById('mfaChatWarn');
        var err=window.__mfaChatWatchError||null;
        if(err&&!warn){
          warn=document.createElement('div'); warn.id='mfaChatWarn';
          warn.style.cssText='background:#fef3c7;color:#92400e;border-radius:10px;padding:8px 10px;font-size:12px;margin-bottom:6px';
          warn.textContent='الشات مش بيتزامن ('+(err.code||'error')+') — محتاج قاعدة Firestore للشات تحت families/{code}/chat';
          box.insertBefore(warn,box.firstChild);
        } else if(!err&&warn&&warn.parentNode){ warn.parentNode.removeChild(warn); }
      }
      var base='My Finance Assistant';
      document.title=(n?('('+n+') '):'')+base;
    }catch(e){}
  };

  /* arrival: sound + toast, only for the other person's messages */
  var _merge=window.__MFA_mergeFamilyChat;
  if(typeof _merge==='function'){
    window.__MFA_mergeFamilyChat=function(msgs){
      var before=window.__mfaChatUnread();
      var r=_merge.apply(this,arguments);
      try{
        var after=window.__mfaChatUnread();
        if(after>before){
          var me=myEmail();
          var fresh=(msgs||[]).filter(function(m){ return m && String(m.whoEmail||'').toLowerCase()!==me; });
          var last=fresh.length?fresh[fresh.length-1]:null;
          var who=(last&&last.who)||'حد في العيلة';
          var body=(last&&String(last.text||'').slice(0,60))||'رسالة جديدة';
          var soundOn=true; try{ soundOn=(db.settings.soundEffects!==false); }catch(e){}
          if(soundOn){ try{ if(window.beepAlarm) beepAlarm(); }catch(e){} }
          try{ toast('💬 '+who+': '+body); }catch(e){}
        }
      }catch(e){}
      try{ window.__mfaChatPaint(); }catch(e){}
      return r;
    };
  }

  /* opening the chat clears it */
  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest?e.target.closest('[data-famtab="chat"], #fcThread, [data-page="family"]'):null;
    if(t){ setTimeout(function(){ try{ window.__mfaChatMarkRead(); }catch(e){} }, 300); }
  },true);

  /* keep the badge in step with every render */
  var _r=window.render;
  if(typeof _r==='function'){
    var w=function(){ var out=_r.apply(this,arguments); try{ setTimeout(function(){ window.__mfaChatPaint(); },0); }catch(e){} return out; };
    w.__mfaBadgeWrapped=1; window.render=w;
  }
  document.addEventListener('DOMContentLoaded',function(){ setTimeout(function(){ window.__mfaChatPaint(); },900); });
  window.addEventListener('load',function(){ setTimeout(function(){ window.__mfaChatPaint(); },1200); });
})();
;

/* ---- block @3124 ---- */
/* ===== 7.9.31: floating private chat with text, photos and voice ===== */
(function(){
  var OPENKEY='mfa_dm_open';
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); } catch(e){ return ''; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function thread(email){
    try{
      var s=current(); s.directMessages=s.directMessages||[];
      var em=String(email||'').toLowerCase();
      var th=s.directMessages.filter(function(d){ return String(d.withEmail||'').toLowerCase()===em; })[0];
      if(!th){ th={withEmail:em,messages:[]}; s.directMessages.push(th); }
      th.messages=th.messages||[];
      return th;
    }catch(e){ return {messages:[]}; }
  }
  function chatId(email){
    var a=me(), b=String(email||'').toLowerCase();
    return [a,b].sort().join('|');
  }
  window.__dmCid=function(t){ return chatId((t&&t.email)||''); };
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(db)); }catch(e){} try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(db); }catch(e){} }

  function panel(){
    var p=document.getElementById('dmFloat');
    if(p) return p;
    p=document.createElement('div'); p.id='dmFloat';
    p.innerHTML='<div class="dm-head"><span class="dm-hbtn" id="dmFloatBack" onclick="__mfaDmBack()" title="رجوع للقايمة">→</span><b id="dmFloatTitle">💬</b>'
      +'<span class="dm-hbtn" onclick="__mfaClearDirectAsk()" title="امسح الشات">🗑️</span>'
      +'<span class="dm-hbtn" onclick="__mfaDMClose()" title="اقفل">✕</span></div>'
      +'<div id="dmFloatBox" class="dm-box"></div>'
      +'<div class="dm-compose">'
      +'<input id="dmFloatInput" class="field" placeholder="اكتب رسالة..." onkeydown="if(event.key===\'Enter\')__mfaDMSend()">'
      +'<label class="dm-ic" title="صورة">📷<input id="dmFloatPhoto" type="file" accept="image/*" hidden></label>'
      +'<button class="dm-ic" id="dmFloatVoice" type="button" title="فويس" onclick="__mfaDMVoice()">🎤</button>'
      +'<button class="btn primary dm-send" type="button" onclick="__mfaDMSend()">إرسال</button>'
      +'</div>';
    document.body.appendChild(p);
    var ph=document.getElementById('dmFloatPhoto');
    if(ph) ph.onchange=function(){ var f=ph.files&&ph.files[0]; ph.value=''; if(f) window.__mfaDMPhoto(f); };
    return p;
  }

  window.__mfaDMOpen=function(email,name){
    if(!email){ try{toast('العضو ده معندوش إيميل مسجل');}catch(e){} return; }
    if(String(email).toLowerCase()===me()){ try{toast('ده انت 😄');}catch(e){} return; }
    window.__mfaDMTarget={email:String(email).toLowerCase(),name:name||'عضو'};
    try{ localStorage.setItem(OPENKEY,JSON.stringify(window.__mfaDMTarget)); }catch(e){}
    var p=panel();
    document.getElementById('dmFloatTitle').textContent='💬 '+(name||'عضو');
    p.classList.add('open');
    window.__mfaDMRender();
    try{ if(window.firebaseWatchDirectMsgs) window.firebaseWatchDirectMsgs(chatId(email)); }catch(e){}
    try{ if(window.__MFA_renderDirect) window.__MFA_renderDirect(); }catch(e){}
  };
  window.__mfaDMClose=function(){
    var p=document.getElementById('dmFloat'); if(p) p.classList.remove('open');
    try{ localStorage.removeItem(OPENKEY); }catch(e){}
    window.__mfaDMTarget=null;
  };

  window.__mfaDMRender=function(){
    var t=window.__mfaDMTarget; if(!t) return;
    var box=document.getElementById('dmFloatBox'); if(!box) return;
    var th=thread(t.email);
    var msgs=(th.messages||[]).slice().sort(function(a,b){ return String(a.time||'').localeCompare(String(b.time||'')); });
    box.innerHTML = msgs.length ? msgs.map(function(m){
      var mine=String(m.whoEmail||'').toLowerCase()===me();
      var inner='';
      if(m.type==='photo'&&(m.photoUrl||m.photo)) inner='<img src="'+esc2(/^(https:\/\/|data:image\/|blob:)/i.test(String(m.photoUrl||m.photo||'').trim())?String(m.photoUrl||m.photo).trim():'')+'" style="max-width:100%;border-radius:10px;display:block" alt="">';
      else if(m.type==='voice'&&m.audioUrl) inner='<audio controls src="'+esc2(m.audioUrl)+'" style="max-width:190px"></audio>';
      else inner='<div>'+esc2(m.text||'')+'</div>';
      return '<div class="dm-b'+(mine?' mine':'')+'">'+inner+'<small>'+esc2(m.time||'')+'</small></div>';
    }).join('') : '<div class="dm-empty">لسه مفيش رسائل بينكم — ابدأ بأول رسالة 🤫</div>';
    box.scrollTop=box.scrollHeight;
  };

  function push(msg){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email);
    th.messages.push(msg);
    save();
    window.__mfaDMRender();
    try{
      if(window.firebaseSendDirectMsg){
        window.firebaseSendDirectMsg({
          id:msg.id, chatId:window.__dmCid(t), participants:[me(),t.email],
          fromEmail:msg.whoEmail, fromName:msg.who, to:t.email,
          text:msg.text||'', type:msg.type||'text', photoUrl:msg.photoUrl||'', audioUrl:msg.audioUrl||'', time:msg.time||''
        }).then(function(r){ if(r==='error'){ try{ var e=window.__mfaDMError||{}; toast('الشات الخاص مش بيتزامن ('+(e.code||'error')+')'); }catch(_e){} } });
      }
    }catch(e){}
  }

  window.__mfaDMSend=function(){
    var inp=document.getElementById('dmFloatInput'); if(!inp) return;
    var txt=(inp.value||'').trim(); if(!txt) return;
    inp.value='';
    push({id:uid(),who:db.profile.name||'أنت',whoEmail:db.profile.email||'',text:txt,time:new Date().toLocaleString('en-GB'),type:'text'});
  };

  window.__mfaDMPhoto=function(file){
    if(!file) return;
    try{
      var fr=new FileReader();
      fr.onload=function(){
        var img=new Image();
        img.onload=function(){
          var sc=Math.min(1,900/Math.max(img.width,img.height));
          var cv=document.createElement('canvas'); cv.width=Math.round(img.width*sc); cv.height=Math.round(img.height*sc);
          cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
          var data=cv.toDataURL('image/jpeg',0.6);
          push({id:uid(),who:db.profile.name||'أنت',whoEmail:db.profile.email||'',text:'',photoUrl:data,time:new Date().toLocaleString('en-GB'),type:'photo'});
        };
        img.onerror=function(){ try{toast('مش قادر أقرا الصورة');}catch(e){} };
        img.src=fr.result;
      };
      fr.readAsDataURL(file);
    }catch(e){}
  };

  var rec=null, chunks=[];
  window.__mfaDMVoice=function(){
    var btn=document.getElementById('dmFloatVoice');
    if(rec){
      try{ rec.stop(); }catch(e){}
      return;
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ try{toast('المتصفح ده مش بيدعم تسجيل الصوت');}catch(e){} return; }
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      chunks=[];
      rec=new MediaRecorder(stream);
      rec.ondataavailable=function(e){ if(e.data.size) chunks.push(e.data); };
      rec.onstop=function(){
        var blob=new Blob(chunks,{type:'audio/webm'});
        stream.getTracks().forEach(function(t){ t.stop(); });
        rec=null; if(btn) btn.textContent='🎤';
        if(blob.size>240000){ try{toast('الفويس طويل شوية — جرّب أقصر');}catch(e){} return; }
        var r=new FileReader();
        r.onload=function(){
          push({id:uid(),who:db.profile.name||'أنت',whoEmail:db.profile.email||'',text:'',audioUrl:r.result,time:new Date().toLocaleString('en-GB'),type:'voice'});
          try{toast('تم إرسال الفويس ✅');}catch(e){}
        };
        r.readAsDataURL(blob);
      };
      rec.start(); if(btn) btn.textContent='⏹';
      setTimeout(function(){ if(rec){ try{ rec.stop(); }catch(e){} } }, 30000);
      try{toast('بيسجل... دوس تاني عشان توقف وتبعت');}catch(e){}
    }).catch(function(){ try{toast('اسمح للميكروفون عشان تسجل فويس');}catch(e){} });
  };

  /* messages arriving from the other phone */
  window.__MFA_mergeDirectMsgs=function(id,msgs){
    try{
      var t=window.__mfaDMTarget; if(!t) return;
      if(String(id)!==window.__dmCid(t)) return;
      var th=thread(t.email), have={};
      (th.messages||[]).forEach(function(m){ if(m&&m.id) have[m.id]=1; });
      var added=0;
      (msgs||[]).forEach(function(m){
        if(!m||!m.id) return;
        if(have[m.id]){
          var cur=(th.messages||[]).filter(function(x){ return String(x.id)===String(m.id); })[0];
          if(cur && String(m.text||'')!==String(cur.text||'')){
            cur.text=m.text||''; cur.type=m.type||'text'; cur.photoUrl=m.photoUrl||''; cur.audioUrl=m.audioUrl||''; added++;
          }
          return;
        }
        th.messages.push({id:m.id,who:m.fromName||'',whoEmail:m.fromEmail||'',text:m.text||'',type:m.type||'text',photoUrl:m.photoUrl||'',audioUrl:m.audioUrl||'',time:m.time||''});
        have[m.id]=1; added++;
      });
      if(added){ save(); window.__mfaDMRender(); try{ if(window.__mfaChatPaint) window.__mfaChatPaint(); }catch(e){} }
    }catch(e){}
  };

  /* replaces the old centred dialog: same entry points, floating panel instead */
  window.openDM=function(email,name){ window.__mfaDMOpen(email,name); };

  /* private messages count in the same badge */
  var DMSEEN='mfa_dm_seen_ms';
  function dmSeen(){ return Number(localStorage.getItem(DMSEEN)||0); }
  function dmMs(m){ var t=Date.parse(String((m&&m.time)||'').replace(' ','T')); return isNaN(t)?0:t; }
  function dmUnread(){
    try{
      var s=current(), n=0, k=dmSeen();
      (s.directMessages||[]).forEach(function(th){
        (th.messages||[]).forEach(function(m){
          if(!m||String(m.whoEmail||'').toLowerCase()===me()) return;
          if(dmMs(m)>k) n++;
        });
      });
      return n;
    }catch(e){ return 0; }
  }
  window.__mfaDMUnread=dmUnread;
  window.__mfaDMMarkRead=function(){
    try{
      var s=current(), newest=0;
      (s.directMessages||[]).forEach(function(th){ (th.messages||[]).forEach(function(m){ var v=dmMs(m); if(v>newest) newest=v; }); });
      if(newest>dmSeen()) localStorage.setItem(DMSEEN,String(newest));
    }catch(e){}
  };
  var _unread=window.__mfaChatUnread;
  if(typeof _unread==='function'){
    window.__mfaChatUnread=function(){ return (_unread.apply(this,arguments)||0)+dmUnread(); };
  }
  var _open=window.__mfaDMOpen;
  window.__mfaDMOpen=function(e,n){ _open(e,n); setTimeout(function(){ window.__mfaDMMarkRead(); try{ window.__mfaChatPaint(); }catch(x){} },200); };

  /* keep the panel across page changes */
  document.addEventListener('DOMContentLoaded',function(){
    try{
      var saved=JSON.parse(localStorage.getItem(OPENKEY)||'null');
      if(saved&&saved.email) setTimeout(function(){ window.__mfaDMOpen(saved.email,saved.name); },1200);
    }catch(e){}
  });
})();
;

/* ---- block @3342 ---- */
/* ===== 7.9.31: assets that value themselves (property, gold, car, FX) ===== */
(function(){
  var KARAT={'24':1,'21':0.875,'18':0.75};
  function num(id){ var e=document.getElementById(id); return e?Number(String(e.value).replace(/[^\d.\-]/g,''))||0:0; }
  function val(id){ var e=document.getElementById(id); return e?String(e.value||'').trim():''; }
  function today(){ return new Date().toISOString().slice(0,10); }
  function fmtDate(d){ if(!d) return ''; var p=String(d).split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):d; }
  function gain(cost,value){
    if(!(cost>0)||!(value>0)) return null;
    var d=value-cost;
    return {d:d,pct:Math.round(d/cost*1000)/10};
  }

  /* ---------- adaptive form ---------- */
  window.newAsset=function(id){
    var s=current(), a=(s.assets||[]).filter(function(x){return x.id===id;})[0]||null;
    var type=a?(a.type||a.kind||'other'):'property';
    function sel(o,cur){ return o.map(function(x){ return '<option value="'+x[0]+'"'+(String(cur)===x[0]?' selected':'')+'>'+x[1]+'</option>'; }).join(''); }
    var html='<div class="form-grid">'
      +'<label>النوع<select class="field" id="asType" onchange="__mfaAssetForm()">'+sel([['property','عقار'],['land','أرض'],['gold','ذهب'],['vehicle','سيارة'],['fx','عملة أجنبية'],['other','أخرى']],type)+'</select></label>'
      +'<label>اسم الأصل<input class="field" id="asName" value="'+String(a?a.name:'')+'" placeholder="مثال: شقة المعادي"></label>'
      +'<div id="asG1" style="display:none"><label>المساحة (م²)<input class="field" id="asArea" type="number" value="'+(a&&a.area?a.area:'')+'"></label>'
      +'<label>سعر المتر وقت الشراء<input class="field" id="asBuyPerM" type="number" value="'+(a&&a.buyPerM?a.buyPerM:'')+'"></label>'
      +'<label>سعر المتر الحالي<input class="field" id="asCurPerM" type="number" value="'+(a&&a.curPerM?a.curPerM:'')+'"></label></div>'
      +'<div id="asG2" style="display:none"><label>العيار<select class="field" id="asKarat">'+sel([['24','24'],['21','21'],['18','18']],a&&a.karat?a.karat:'21')+'</select></label>'
      +'<label>الشكل<select class="field" id="asForm">'+sel([['bar','سبيكة'],['coin','جنيه / عملة'],['jewel','مشغولات'],['other','أخرى']],a&&a.form?a.form:'bar')+'</select></label>'
      +'<label>الوزن (جرام)<input class="field" id="asGrams" type="number" value="'+(a&&a.grams?a.grams:'')+'"></label>'
      +'<label>سعر الجرام وقت الشراء<input class="field" id="asBuyPerGram" type="number" value="'+(a&&a.buyPerGram?a.buyPerGram:'')+'"></label>'
      +'<label>مصنعية / فرق المشغولات<input class="field" id="asMaking" type="number" value="'+(a&&a.makingCharge?a.makingCharge:'')+'"></label>'
      +'<label>سعر الجرام الحالي<input class="field" id="asCurPerGram" type="number" value="'+(a&&a.curPerGram?a.curPerGram:'')+'"></label></div>'
      +'<div id="asG3" style="display:none"><label>سعر الشراء الإجمالي<input class="field" id="asBuyTotal" type="number" value="'+(a&&a.cost?a.cost:'')+'"></label>'
      +'<label>القيمة الحالية<input class="field" id="asCurValue" type="number" value="'+(a&&a.value?a.value:'')+'"></label></div>'
      +'<div id="asG4" style="display:none"><label>العملة<select class="field" id="asCur">'+sel([['USD','دولار'],['EUR','يورو'],['SAR','ريال سعودي'],['AED','درهم'],['GBP','جنيه إسترليني']],a&&a.currency?a.currency:'USD')+'</select></label>'
      +'<label>الكمية<input class="field" id="asAmount" type="number" value="'+(a&&a.amount?a.amount:'')+'"></label>'
      +'<label>سعر الشراء للوحدة<input class="field" id="asBuyRate" type="number" value="'+(a&&a.buyRate?a.buyRate:'')+'"></label>'
      +'<label>السعر الحالي للوحدة<input class="field" id="asCurRate" type="number" value="'+(a&&a.curRate?a.curRate:'')+'"></label></div>'
      +'<label>تاريخ السعر الحالي<input class="field" id="asDate" type="date" value="'+(a&&a.priceDate?a.priceDate:today())+'"></label>'
      +'</div>';
    simpleModal(a?'تعديل أصل':'إضافة أصل', html, function(){
      var t=val('asType'), name=val('asName')||'أصل', o=a||{id:uid()};
      o.name=name; o.type=t; o.kind=(t==='property'||t==='land')?'property':(t==='gold'?'gold':(t==='vehicle'?'vehicle':(t==='fx'?'investment':'other')));
      o.priceDate=val('asDate')||today();
      if(t==='property'||t==='land'){
        o.area=num('asArea'); o.buyPerM=num('asBuyPerM'); o.curPerM=num('asCurPerM');
        o.cost=Math.round(o.area*o.buyPerM); o.value=Math.round(o.area*(o.curPerM||o.buyPerM));
      } else if(t==='gold'){
        o.karat=val('asKarat'); o.form=val('asForm'); o.grams=num('asGrams');
        o.buyPerGram=num('asBuyPerGram'); o.makingCharge=num('asMaking'); o.curPerGram=num('asCurPerGram');
        var metal=o.grams*o.buyPerGram;
        o.cost=Math.round(metal+o.makingCharge);
        o.value=Math.round(o.grams*(o.curPerGram||o.buyPerGram));
      } else if(t==='fx'){
        o.currency=val('asCur'); o.amount=num('asAmount'); o.buyRate=num('asBuyRate'); o.curRate=num('asCurRate');
        o.cost=Math.round(o.amount*o.buyRate); o.value=Math.round(o.amount*(o.curRate||o.buyRate));
      } else {
        o.cost=num('asBuyTotal'); o.value=num('asCurValue');
      }
      o.priceSource=o.priceSource||'manual';
      s.assets=s.assets||[];
      if(!a) s.assets.push(o);
      persist(); closeModal();
      try{ toast('تم حفظ الأصل ✅'); }catch(e){}
    });
    window.__mfaAssetForm();
  };
  window.__mfaAssetForm=function(){
    var t=(document.getElementById('asType')||{}).value||'other';
    function show(id,on){ var e=document.getElementById(id); if(e) e.style.display=on?'':'none'; }
    show('asG1',t==='property'||t==='land');
    show('asG2',t==='gold');
    show('asG3',t==='vehicle'||t==='other');
    show('asG4',t==='fx');
  };

  /* ---------- per-asset card ---------- */
  function row(l,v){ return '<div class="row between" style="gap:8px;font-size:12.5px;padding:3px 0"><span class="muted">'+l+'</span><b>'+v+'</b></div>'; }
  window.__mfaAssetCard=function(a){
    var g=gain(Number(a.cost)||0,Number(a.value)||0);
    var body='';
    if(a.type==='property'||a.type==='land'){
      body+=row('المساحة',(a.area||0)+' م²');
      body+=row('سعر المتر وقت الشراء',money(a.buyPerM||0));
      body+=row('إجمالي التكلفة',money(a.cost||0));
      body+=row('سعر المتر الحالي',money(a.curPerM||0));
      body+=row('القيمة الحالية',money(a.value||0));
    } else if(a.type==='gold'){
      var formName={bar:'سبيكة',coin:'جنيه / عملة',jewel:'مشغولات',other:'أخرى'}[a.form||'bar']||'—';
      body+=row('العيار والشكل',(a.karat||'—')+' · '+formName);
      body+=row('الوزن',(a.grams||0)+' جرام');
      body+=row('سعر الجرام وقت الشراء',money(a.buyPerGram||0));
      if(a.makingCharge) body+=row('المصنعية',money(a.makingCharge));
      body+=row('إجمالي التكلفة',money(a.cost||0));
      body+=row('سعر الجرام الحالي',money(a.curPerGram||0));
      body+=row('القيمة الحالية',money(a.value||0));
    } else if(a.type==='fx'){
      body+=row('العملة والكمية',(a.amount||0)+' '+(a.currency||''));
      body+=row('سعر الشراء',money(a.buyRate||0));
      body+=row('السعر الحالي',money(a.curRate||0));
      body+=row('إجمالي التكلفة',money(a.cost||0));
      body+=row('القيمة الحالية',money(a.value||0));
    } else {
      body+=row('سعر الشراء',money(a.cost||0));
      body+=row('القيمة الحالية',money(a.value||0));
    }
    var gl = g ? '<div class="row between" style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)"><span class="muted" style="font-size:12px">'+(g.d>=0?'مكسب':'خسارة')+'</span><b style="color:'+(g.d>=0?'var(--green)':'var(--red)')+'">'+money(Math.abs(g.d))+' ('+(g.d>=0?'+':'−')+Math.abs(g.pct)+'%)</b></div>'
      : '<div class="muted tiny" style="margin-top:8px">مش كفاية بيانات لحساب المكسب أو الخسارة</div>';
    var src=(a.priceSource==='net'?'سعر من النت':'سعر يدوي')+(a.priceDate?' · '+fmtDate(a.priceDate):'');
    return '<div class="card" style="margin-bottom:10px"><div class="row between wrap" style="gap:8px"><b style="font-size:14px">'+(a.type==='gold'?'🥇':(a.type==='property'||a.type==='land')?'🏠':a.type==='vehicle'?'🚗':a.type==='fx'?'💵':'📦')+' '+String(a.name||'أصل').replace(/</g,'&lt;')+'</b>'
      +'<button class="btn small" onclick="newAsset(\''+a.id+'\')">تعديل</button></div>'
      +'<div style="margin-top:6px">'+body+'</div>'+gl
      +'<div class="muted tiny" style="margin-top:6px">'+src+'</div></div>';
  };

  function injectDetails(){
    try{
      var v=document.getElementById('view'); if(!v) return;
      var t=document.getElementById('pageTitle');
      var isAssets=(t&&/ثروتي|الأصول|ممتلكاتي/.test(t.textContent||''))||!!document.querySelector('#view [data-action="new-asset"]');
      if(!isAssets) return;
      if(document.getElementById('mfaAssetDetails')) return;
      var s=current(), list=(s.assets||[]);
      var wrap=document.createElement('div'); wrap.id='mfaAssetDetails'; wrap.className='section';
      wrap.innerHTML='<div class="row between wrap" style="gap:8px;margin-bottom:10px"><h3 style="margin:0">تفاصيل الأصول والمكسب</h3>'
        +'<button class="btn small" onclick="__mfaRefreshPrices()">🔄 تحديث أسعار الذهب والدولار من النت</button></div>'
        +(list.length?list.map(function(a){return window.__mfaAssetCard(a);}).join(''):'<p class="muted tiny">لسه مفيش أصول مسجلة.</p>');
      v.appendChild(wrap);
    }catch(e){}
  }

  /* ---------- live prices (gold spot + USD/EGP) ---------- */
  window.__mfaRefreshPrices=function(){
    var s=current();
    var goldUrl='https://api.gold-api.com/price/XAU';
    var fxUrl='https://open.er-api.com/v6/latest/USD';
    Promise.all([
      fetch(goldUrl,{cache:'no-store'}).then(function(r){return r.json();}),
      fetch(fxUrl,{cache:'no-store'}).then(function(r){return r.json();})
    ]).then(function(res){
      var spot=Number(res[0]&&res[0].price)||0;
      var egp=Number(res[1]&&res[1].rates&&res[1].rates.EGP)||0;
      if(!spot||!egp) throw new Error('no data');
      var g24=spot*egp/31.1035;
      var d=today(), n=0;
      (s.assets||[]).forEach(function(a){
        if(a.type==='gold'){
          var k=String(a.karat||'21');
          a.curPerGram=Math.round(g24*(KARAT[k]||0.875));
          a.value=Math.round((a.grams||0)*a.curPerGram);
          a.priceDate=d; a.priceSource='net'; n++;
        } else if(a.type==='fx'){
          var r=Number(res[1].rates[a.currency]||0);
          if(r){ a.curRate=Math.round(r*100)/100; a.value=Math.round((a.amount||0)*a.curRate); a.priceDate=d; a.priceSource='net'; n++; }
        }
      });
      persist();
      try{ toast(n?('تم تحديث '+n+' أصل بسعر النهاردة ✅ (دولار '+Math.round(egp*100)/100+' ج.م)'):'مفيش أصول ذهب أو عملة تحتاج تحديث'); }catch(e){}
    }).catch(function(e){
      console.warn(e);
      try{ toast('مش قادر أجيب الأسعار من النت دلوقتي — السعر اللي عندك يدوي وبتاريخه زي ما هو'); }catch(_e){}
    });
  };

  var _r=window.render;
  if(typeof _r==='function'){
    var w=function(){ var out=_r.apply(this,arguments); setTimeout(injectDetails,60); return out; };
    w.__mfaAssetsWrapped=1; window.render=w;
  }
  document.addEventListener('DOMContentLoaded',function(){ setTimeout(injectDetails,900); });
})();
;

/* ---- block @3513 ---- */
/* ===== 7.9.32: one compact header + friends list in the floating chat ===== */
(function(){
  function byId(id){ return document.getElementById(id); }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function cur(){ try{ return current(); }catch(e){ return null; } }
  function msOf(m){
    if(m&&m.clientMs) return Number(m.clientMs);
    var str=String((m&&m.time)||'');
    var p=str.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(p) return new Date(+p[3],+p[2]-1,+p[1],+p[4],+p[5],+(p[6]||0)).getTime();
    var t=Date.parse(str.replace(' ','T'));
    return isNaN(t)?0:t;
  }
  function seenKey(e){ return 'mfa_dmseen_'+String(e||'').toLowerCase(); }
  function seenMs(e){ return Number(localStorage.getItem(seenKey(e))||0); }

  /* ---------- 1: the phone header keeps one row; the space switcher and cloud state move into the menu ---------- */
  var mq=window.matchMedia('(max-width:700px)');
  function placeControls(){
    var slot=byId('ddCtl'), actions=document.querySelector('.mfa-head .top-actions');
    var sel=byId('spaceSelect'), cloud=byId('cloudStatus'), inst=byId('installBtn'), notif=byId('notifBtn'), qa=byId('quickAdd');
    if(!slot||!actions||!sel||!notif) return;
    if(mq.matches){
      if(sel.parentNode!==slot){
        slot.appendChild(sel);
        if(cloud) slot.appendChild(cloud);
        if(inst) slot.appendChild(inst);
      }
      sel.style.width='100%'; sel.style.maxWidth='none';
    } else {
      if(sel.parentNode!==actions){
        actions.insertBefore(sel,notif);
        if(cloud) actions.insertBefore(cloud,notif);
        if(inst&&qa) actions.insertBefore(inst,qa);
      }
      sel.style.width='auto'; sel.style.maxWidth='190px';
    }
  }
  placeControls();
  if(mq.addEventListener) mq.addEventListener('change',placeControls);
  else if(mq.addListener) mq.addListener(placeControls);

  /* ---------- 2: who can be messaged privately ---------- */
  function friends(){
    var out=[], seen={}, mine=me(), s=cur();
    var spaces=(db.spaces||[]).filter(function(sp){ return sp.type==='family'; });
    if(s&&s.type==='family') spaces=[s].concat(spaces);
    spaces.forEach(function(sp){
      (sp.members||[]).forEach(function(m){
        var em=String(m.email||'').toLowerCase();
        if(!em||em===mine||seen[em]) return;
        seen[em]=1;
        out.push({email:em,name:String(m.name||'عضو').trim(),rel:String(m.rel||'').trim(),photo:m.photo||'',role:m.role||'member'});
      });
    });
    return out;
  }
  function threadOf(s,email){
    var em=String(email||'').toLowerCase(), list=(s&&s.directMessages)||[];
    for(var i=0;i<list.length;i++){ if(String(list[i].withEmail||'').toLowerCase()===em) return list[i]; }
    return null;
  }
  function unreadFor(email){
    var s=cur(); if(!s) return 0;
    var th=threadOf(s,email); if(!th) return 0;
    var k=seenMs(email), mine=me(), n=0;
    (th.messages||[]).forEach(function(m){
      if(!m) return;
      if(String(m.whoEmail||'').toLowerCase()===mine) return;
      if(msOf(m)>k) n++;
    });
    return n;
  }
  function markSeen(email){
    var s=cur(); if(!s) return;
    var th=threadOf(s,email); if(!th) return;
    var newest=0;
    (th.messages||[]).forEach(function(m){ var v=msOf(m); if(v>newest) newest=v; });
    if(newest>seenMs(email)){ try{ localStorage.setItem(seenKey(email),String(newest)); }catch(e){} }
  }

  var GROUP_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3.6 19c0-3 2.4-5 5.4-5s5.4 2 5.4 5"/><path d="M16 6.4a3 3 0 0 1 0 5.2"/><path d="M17.6 14.6c1.8.7 2.8 2.2 2.8 4.4"/></svg>';
  function avatarHtml(f){
    var ch=String(f.name||'ع').trim().charAt(0)||'ع';
    var initial='<span class="fc-av fc-av-t">'+esc2(ch)+'</span>';
    if(!f.photo) return initial;
    return '<span class="fc-avw">'+initial+'<img src="'+esc2(f.photo)+'" alt="" onerror="this.remove()"></span>';
  }
  function badge(n){ return n?'<span class="fc-badge">'+(n>9?'9+':n)+'</span>':''; }

  window.__mfaFcRender=function(){
    var list=byId('fcList'); if(!list) return;
    var s=cur(), rows='';
    var fam=(s&&s.familyChat)||[];
    var last=fam.length?fam[fam.length-1]:null;
    var sub='لسه مفيش رسائل — ابدأ أول رسالة';
    if(last){
      var body=last.text||(last.type==='photo'?'صورة':last.type==='voice'?'فويس':'رسالة');
      sub=String(last.who||'عضو')+': '+String(body).slice(0,38);
    }
    var fu=0; try{ fu=window.__mfaChatUnread?window.__mfaChatUnread():0; }catch(e){}
    rows+='<button type="button" class="fc-row" data-fcfam="1"><span class="fc-av fc-av-g">'+GROUP_SVG+'</span>'
      +'<span class="fc-main"><b>شات العائلة</b><small>'+esc2(sub)+'</small></span>'+badge(fu)+'</button>';
    rows+='<div class="fc-sect">الأصدقاء — أفراد العيلة</div>';
    var fs=friends();
    if(!fs.length){
      rows+='<div class="fc-empty">لسه مفيش حد في العيلة. ابعت كود الدعوة من صفحة العائلة، وأول ما ينضم هتلاقيه هنا وتقدر تكلمه لوحده.</div>';
    } else {
      fs.forEach(function(f){
        var u=unreadFor(f.email);
        var roleTxt=f.rel||(f.role==='owner'?'رب الأسرة':f.role==='admin'?'مدير':'عضو');
        rows+='<button type="button" class="fc-row" data-fcopen="'+esc2(f.email)+'" data-fcname="'+esc2(f.name)+'">'
          +avatarHtml(f)+'<span class="fc-main"><b>'+esc2(f.name)+'</b><small>'+esc2(roleTxt)+'</small></span>'+badge(u)+'</button>';
      });
    }
    list.innerHTML=rows;
  };

  function showList(){
    window.__mfaFcMode='list';
    var l=byId('fcList'), t=byId('fcThread'), b=byId('fcBack'), p=byId('fcPageBtn'), ti=byId('fcTitle'), ic=byId('fcIco');
    if(l) l.style.display='block';
    if(t) t.style.display='none';
    if(b) b.style.display='none';
    if(p) p.style.display='none';
    if(ti) ti.textContent='الشات';
    if(ic) ic.textContent='💬';
    try{ window.__mfaFcRender(); }catch(e){}
  }
  function showFamily(){
    window.__mfaFcMode='family';
    var l=byId('fcList'), t=byId('fcThread'), b=byId('fcBack'), p=byId('fcPageBtn'), ti=byId('fcTitle'), ic=byId('fcIco');
    if(l) l.style.display='none';
    if(t) t.style.display='flex';
    if(b) b.style.display='inline-flex';
    if(p) p.style.display='inline-flex';
    if(ti) ti.textContent='شات العائلة';
    if(ic) ic.textContent='💬';
    try{ if(window.renderFloatChat) window.renderFloatChat(); }catch(e){}
    try{ if(window.__mfaChatMarkRead) window.__mfaChatMarkRead(); }catch(e){}
  }
  window.__mfaFcList=function(){ showList(); };

  /* opening the chat shows the list first */
  var _tfc=window.toggleFloatChat;
  window.toggleFloatChat=function(forceClose){
    var p=byId('floatChatPanel');
    if(!p) return (typeof _tfc==='function')?_tfc.apply(this,arguments):undefined;
    var show = forceClose ? false : (p.style.display==='none');
    p.style.display = show ? 'block' : 'none';
    if(show) showList();
  };

  /* the family thread is the only conversation this panel renders itself */
  var _rfc=window.renderFloatChat;
  window.renderFloatChat=function(){
    if(window.__mfaFcMode!=='family'){ try{ window.__mfaFcRender(); }catch(e){} return; }
    return (typeof _rfc==='function')?_rfc.apply(this,arguments):undefined;
  };

  /* back from a private thread returns to the friends list */
  window.__mfaDmBack=function(){
    try{ if(window.__mfaDMClose) window.__mfaDMClose(); }catch(e){}
    setTimeout(function(){ try{ window.toggleFloatChat(); }catch(e){} },120);
  };

  document.addEventListener('click',function(e){
    var t=(e.target&&e.target.closest)?e.target.closest('#fcList [data-fcfam],#fcList [data-fcopen]'):null;
    if(!t) return;
    if(t.hasAttribute('data-fcfam')){ showFamily(); return; }
    var em=t.getAttribute('data-fcopen'), nm=t.getAttribute('data-fcname');
    try{ window.toggleFloatChat(true); }catch(_e){}
    setTimeout(function(){
      try{ if(window.__mfaDMOpen) window.__mfaDMOpen(em,nm); }catch(_e){}
      markSeen(em);
      try{ window.__mfaFcRender(); }catch(_e){}
    },140);
  },false);

  /* a thread that is open counts as read while it stays open */
  var _dmr=window.__mfaDMRender;
  if(typeof _dmr==='function'){
    window.__mfaDMRender=function(){
      var out=_dmr.apply(this,arguments);
      try{ var t=window.__mfaDMTarget; if(t&&t.email) markSeen(t.email); }catch(e){}
      return out;
    };
  }
  var _merge=window.__MFA_mergeDirectMsgs;
  if(typeof _merge==='function'){
    window.__MFA_mergeDirectMsgs=function(){
      var out=_merge.apply(this,arguments);
      try{ if(window.__mfaFcMode==='list') window.__mfaFcRender(); }catch(e){}
      return out;
    };
  }
})();
;

/* ---- block @3714 ---- */
/* ===== 7.9.33: the assistant answers the question, from his own data ===== */
(function(){
  function n(x){ return Number(x)||0; }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function base(x){ try{ return toBase(x.amount,x.currency); }catch(e){ return n(x.amount); } }
  function mk(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } }
  function todayStr(){ try{ return today(); }catch(e){ return new Date().toISOString().slice(0,10); } }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(n(x))); } }
  function fmtDay(d){ return d?String(d):''; }

  /* ---------- normalise the way he actually types ---------- */
  var AR='٠١٢٣٤٥٦٧٨٩', FA='۰۱۲۳۴۵۶۷۸۹';
  function norm(s){
    var t=String(s==null?'':s);
    t=t.replace(/[٠-٩]/g,function(c){return String(AR.indexOf(c));});
    t=t.replace(/[۰-۹]/g,function(c){return String(FA.indexOf(c));});
    t=t.replace(/[\u064B-\u0652\u0670\u0640]/g,'');           // tashkeel + tatweel
    t=t.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
    t=t.replace(/[؟?؟!.,،؛:;'"«»\(\)\[\]]/g,' ');
    t=t.replace(/[ـ]/g,'');
    t=t.replace(/\s+/g,' ').trim().toLowerCase();
    return t;
  }
  function words(q){ return q?q.split(' ').filter(Boolean):[]; }
  function has(q,re){ return re.test(q); }

  /* ---------- money out of free text ---------- */
  function amountIn(raw){
    var t=norm(raw);
    var m=t.match(/(\d+(?:\.\d+)?)\s*(الف|ألف|k|الاف|آلاف)?/);
    if(!m) return 0;
    var v=parseFloat(m[1]);
    if(m[2]&&/الف|ألف|الاف|آلاف|k/.test(m[2])) v*=1000;
    return v||0;
  }

  /* ---------- vocabulary ---------- */
  var V={
    bill:/(فاضل|باقي|متبقي|متبقي|لسه|مستحق|عليا|عليه|دفعت|سددت|اتدفع|اتسدد|متسدد|مسدد|خلاص|سداد|ميعاد|استحقاق|موعد)/,
    billWord:/(فاتوره|فواتير|التزام|التزامات|ايجار|قسط|اقساط|اقساط|نت|انترنت|كهربا|كهرباء|مياه|ميه|تامين|مدرسه|مدارس|تعليم|اشتراك|فاتوره|تليفون|موبايل|جيم|نادي)/,
    due:/(قريب|جاي|الجاي|الشهر ده|الاسبوع ده|مستحق|متاخر|فات|عليه|لسه)/,
    spend:/(صرفت|مصروف|مصاريف|صرف|دفعت|اشتريت|طلع)/,
    askHowMuch:/(كام|قد ايه|كم|بكام)/,
    wallet:/(محفظه|محفظتي|المحفظه|رصيد|رصيدي|الحساب|حسابي|البنك|بنكي|كاش|الكاش|في جيبي|جيبي)/,
    after:/(لو|بعد ما|بعد|هيتبقي|هيتبقالي|يفضل|هيفضل|ابقى|يبقى)/,
    assets:/(اصل|اصول|الاصول|املاك|ممتلكات|دهب|ذهب|الدهب|الذهب|عقار|شقه|عربيه|سياره|استثمار|قيمته|قيمتها|قيمتهم|بكام|تساوي)/,
    net:/(صافي|ثرو|الثروه|ثروتي|صافي الثروه)/,
    income:/(دخل|دخلت|قبضت|قبض|مرتب|المرتب|راتب)/,
    top:/(اكتر|اكثر|اعلي|اعلى|اكبر|اهم)/,
    compare:/(قارن|مقارنه|الفرق|الشهر اللي فات|الشهر اللي فات|الشهر الماضي)/,
    budget:/(ميزانيه|ميزانيات|ميزانيتي)/,
    goal:/(هدف|اهداف|اهدافي|حوشت|ادخرت|ادخار)/,
    clarify:/(تقصد|انهي|ايه بالظبط)/
  };
  var SYN=[
    ['ايجار','ايجار|شقه|سكن'],
    ['نت','نت|انترنت|واي فاي|wifi'],
    ['تامين','تامين|تأمين'],
    ['قسط','قسط|اقساط|تقسيط|تليفون|موبايل'],
    ['كهربا','كهربا|كهرباء|نور'],
    ['مياه','مياه|ميه|مياه'],
    ['مدرسه','مدرسه|مدارس|تعليم|دراسه'],
    ['جيم','جيم|نادي|رياضه']
  ];

  /* ---------- bills ---------- */
  function bills(s){ return (s.bills||[]).filter(Boolean); }
  function isPaid(b,month){ return String(b.paidMonth||'').slice(0,7)===month || (b.paid&&!b.paidMonth); }
  function billLine(b,month){
    var paid=isPaid(b,month), day=fmtDay(b.day||b.due);
    if(paid) return '• '+b.name+': '+M(b.amount)+' — متسدد الشهر ده ✅'+(day?' (ميعاده يوم '+day+')':'');
    return '• '+b.name+': '+M(b.amount)+' — لسه ما اتدفعش'+(day?('، مستحق يوم '+day):'');
  }
  function matchBills(s,q){
    var qq=' '+q+' ', out=[];
    bills(s).forEach(function(b){
      var bn=norm(b.name), hit=false;
      words(bn).forEach(function(w){ if(w.length>2 && qq.indexOf(' '+w+' ')>=0) hit=true; });
      if(!hit){
        SYN.forEach(function(pair){
          var key=pair[0], rx=new RegExp('('+pair[1]+')');
          if(rx.test(q) && rx.test(bn)) hit=true;
        });
      }
      if(hit) out.push(b);
    });
    return out;
  }
  function remaining(s,month){
    return bills(s).filter(function(b){ return !isPaid(b,month); });
  }
  function sumBills(list){ return list.reduce(function(a,b){ return a+n(b.amount); },0); }
  function breakdown(list){ return list.map(function(b){ return b.name+' '+M(b.amount); }).join(' + '); }

  function billAnswer(q,s){
    var month=mk();
    var named=matchBills(s,q);
    var all=bills(s);
    if(!all.length) return 'مفيش التزامات مسجلة عندك. ضيفها من صفحة الالتزامات وأنا أتابعها معاك.';
    if(named.length===1){
      var b=named[0], paid=isPaid(b,month), rest=remaining(s,month).filter(function(x){ return x.id!==b.id; });
      var out='';
      if(paid){
        out=b.name+': '+M(b.amount)+' — متسدد الشهر ده ✅، مفيش عليه حاجة فاضلة.';
        out+= rest.length ? ('\nاللي لسه عليك الشهر ده: '+breakdown(rest)+' = '+M(sumBills(rest))+'.')
                          : '\nومفيش أي التزام تاني فاضل عليك الشهر ده.';
      } else {
        out=b.name+': '+M(b.amount)+' — لسه ما اتدفعش'+(b.day?('، مستحق يوم '+b.day):'')+'. فاضل عليه '+M(b.amount)+'.';
        var others=rest;
        if(others.length) out+='\nمعاه لسه عليك: '+breakdown(others)+' = '+M(sumBills(others))+'.';
        out+='\nإجمالي اللي فاضل عليك الشهر ده: '+M(sumBills(remaining(s,month)))+'.';
      }
      return out;
    }
    if(named.length>1){
      return 'في أكتر من التزام بيطابق سؤالك، تقصد أنهي واحد؟\n'+named.map(function(b){ return billLine(b,month); }).join('\n')+'\nقولي اسم واحد منهم بالظبط.';
    }
    // no name in the question: the whole picture
    var paidList=all.filter(function(b){ return isPaid(b,month); });
    var unpaid=remaining(s,month);
    var lines=[];
    lines.push(unpaid.length? ('اللي فاضل عليك الشهر ده '+M(sumBills(unpaid))+' في '+unpaid.length+' التزام:\n'+unpaid.map(function(b){ return billLine(b,month); }).join('\n'))
                            : 'مفيش أي التزام فاضل عليك الشهر ده — كله متسدد ✅');
    if(paidList.length) lines.push('ومتسدد خلاص: '+paidList.map(function(b){ return b.name+' '+M(b.amount); }).join(' + ')+'.');
    return lines.join('\n');
  }

  function dueAnswer(q,s){
    var month=mk(), td=new Date().getDate();
    var unpaid=remaining(s,month);
    if(!unpaid.length) return 'مفيش أي التزام فاضل عليك الشهر ده — كله متسدد ✅';
    var soon=unpaid.filter(function(b){ var d=n(b.day); return d && d>=td && d-td<=7; });
    var late=unpaid.filter(function(b){ var d=n(b.day); return d && d<td; });
    var later=unpaid.filter(function(b){ var d=n(b.day); return !d || d-td>7; });
    var out=[];
    if(late.length) out.push('متأخر عن ميعاده:\n'+late.map(function(b){ return billLine(b,month)+' (كان يوم '+b.day+')'; }).join('\n'));
    if(soon.length) out.push('مستحق خلال أسبوع:\n'+soon.map(function(b){ return billLine(b,month); }).join('\n'));
    if(later.length) out.push('بعد كده:\n'+later.map(function(b){ return billLine(b,month); }).join('\n'));
    out.push('إجمالي الفاضل الشهر ده: '+M(sumBills(unpaid))+'.');
    return out.join('\n');
  }

  /* ---------- spending ---------- */
  function monthTx(s){ var m=mk(); return (s.transactions||[]).filter(function(x){ return x.type==='expense'&&!x.transfer&&String(x.date||'').slice(0,7)===m; }); }
  function byCat(list){
    var o={};
    list.forEach(function(x){ var k=x.category||'عام'; o[k]=(o[k]||0)+base(x); });
    return o;
  }
  function catMatch(q,list){
    var cats=Object.keys(byCat(list));
    var found=null;
    cats.forEach(function(c){
      var cn=norm(c);
      words(cn).forEach(function(w){ if(w.length>2 && q.indexOf(w)>=0) found=found||c; });
    });
    if(found) return found;
    var alias=[['اكل','اكل|مطاعم|مطعم|قهوه|كافيه'],['مواصلات','مواصلات|بنزين|وقود|تاكسي|اوبر'],['فواتير','فواتير|فواتير والتزامات|كهربا|نت'],['تعليم','تعليم|مدارس|مدرسه|دروس'],['صحه','صحه|علاج|دوا|صيدليه'],['ملابس','ملابس|هدايا']];
    for(var i=0;i<alias.length;i++){
      var rx=new RegExp(alias[i][1]);
      if(rx.test(q)){
        for(var j=0;j<cats.length;j++){ if(rx.test(norm(cats[j]))) return cats[j]; }
        return alias[i][0];
      }
    }
    return null;
  }
  function spendMonthAnswer(s){
    var list=monthTx(s), total=list.reduce(function(a,x){ return a+base(x); },0);
    if(!list.length) return 'مفيش مصاريف مسجلة الشهر ده لسه.';
    var cats=byCat(list), keys=Object.keys(cats).sort(function(a,b){ return cats[b]-cats[a]; });
    var top=keys.slice(0,4).map(function(k){ return k+' '+M(cats[k]); }).join('، ');
    var rest=keys.slice(4);
    var restSum=rest.reduce(function(a,k){ return a+cats[k]; },0);
    return 'صرفت الشهر ده '+M(total)+' في '+list.length+' حركة.\nأكبر البنود: '+top+(rest.length?('، وباقي '+rest.length+' بند '+M(restSum)):'')+'.';
  }
  function spendCatAnswer(q,s){
    var list=monthTx(s), cat=catMatch(q,list);
    if(!cat) return null;
    var mine=list.filter(function(x){ return (x.category||'عام')===cat; });
    var total=mine.reduce(function(a,x){ return a+base(x); },0);
    if(!mine.length) return 'مفيش مصاريف مسجلة على "'+cat+'" الشهر ده.';
    var all=list.reduce(function(a,x){ return a+base(x); },0);
    var pct=all?Math.round(total/all*100):0;
    var last=mine.slice().sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); })[0];
    return 'صرفت على '+cat+' '+M(total)+' الشهر ده في '+mine.length+' حركة ('+pct+'% من مصروف الشهر '+M(all)+').'
      +(last?('\nآخر حركة: '+String(last.title||'')+' '+M(base(last))+' يوم '+String(last.date||'')):'');
  }
  function todayAnswer(s){
    var d=todayStr();
    var list=(s.transactions||[]).filter(function(x){ return x.type==='expense'&&!x.transfer&&x.date===d; });
    if(!list.length) return 'مفيش مصاريف مسجلة النهاردة.';
    var total=list.reduce(function(a,x){ return a+base(x); },0);
    return 'صرفت النهاردة '+M(total)+' في '+list.length+' حركة: '+list.map(function(x){ return (x.title||x.category||'مصروف')+' '+M(base(x)); }).join('، ')+'.';
  }

  /* ---------- wallets and balances ---------- */
  var GENERIC={ 'محفظه':1,'المحفظه':1,'محفظتي':1,'رصيد':1,'رصيدي':1,'حساب':1,'الحساب':1,'حسابي':1,'بنك':1,'البنك':1,'بنكي':1,'كاش':1,'الكاش':1,'فلوس':1,'الفلوس':1,'جيبي':1,'في':1,'كام':1 };
  function walletMatch(q,s){
    var best=null,bestScore=0;
    (s.wallets||[]).forEach(function(w){
      var wn=norm(w.name), score=0;
      words(wn).forEach(function(x){ if(x.length>2 && !GENERIC[x] && q.indexOf(x)>=0) score++; });
      if(score>bestScore){ bestScore=score; best=w; }
    });
    if(best) return best;
    if(/بنك|حسابي|الحساب/.test(q)){ var b=(s.wallets||[]).filter(function(w){ return /بنك|حساب/.test(norm(w.name)); })[0]; if(b) return b; }
    if(/كاش|جيبي/.test(q)){ var c=(s.wallets||[]).filter(function(w){ return /كاش|نقد/.test(norm(w.name)); })[0]; if(c) return c; }
    return null;
  }
  function walletAnswer(q,s){
    var w=walletMatch(q,s);
    if(w){
      var bal=walletBalance(s,w);
      return 'رصيد '+w.name+' '+M(bal)+(bal<0?' — الرصيد سالب، راجعه.':'.')
        +'\nإجمالي كل المحافظ بعد التحويل للعملة الأساسية: '+M(totalBase(s))+'.';
    }
    var lines=(s.wallets||[]).map(function(x){ return '• '+x.name+': '+M(walletBalance(s,x)); }).join('\n');
    return 'إجمالي أرصدة المحافظ '+M(totalBase(s))+':\n'+lines;
  }
  function afterAnswer(q,s){
    var amt=amountIn(q);
    var named=matchBills(s,q);
    var target=null;
    if(!amt && named.length===1){ amt=n(named[0].amount); target=named[0]; }
    if(!amt) return 'لو هتصرف كام؟ اكتب المبلغ مع السؤال، مثال: "لو صرفت 500 هيتبقى كام".';
    var total=totalBase(s);
    var left=total-amt;
    var out=(target?('لو دفعت '+target.name+' ('+M(amt)+'):'):('لو صرفت '+M(amt)+':'))+'\nإجمالي المحافظ دلوقتي '+M(total)+'، هيبقى '+M(left)+'.';
    if(left<0) out+='\n⚠️ ده أكتر من اللي في محافظك بـ'+M(-left)+'.';
    return out;
  }

  /* ---------- assets ---------- */
  function assetsAnswer(q,s){
    var list=(s.assets||[]).filter(Boolean);
    if(!list.length) return 'مفيش أصول مسجلة عندك لسه.';
    var wantGold=/دهب|ذهب/.test(q);
    var mine=wantGold? list.filter(function(a){ return a.kind==='gold'||a.type==='gold'; }) : list;
    if(!mine.length) return 'مفيش أصول دهب مسجلة عندك.';
    var total=mine.reduce(function(a,x){ return a+n(x.value); },0);
    var lines=mine.map(function(a){
      var g=(a.cost>0&&a.value>0)?Math.round((n(a.value)-n(a.cost))/n(a.cost)*1000)/10:null;
      return '• '+a.name+': '+M(n(a.value))+(g!==null?(' ('+(g>=0?'+':'')+g+'%)'):'')+(a.priceDate?(' — سعر '+a.priceDate):'');
    }).join('\n');
    return (wantGold?'الدهب اللي عندك قيمته دلوقتي ':'أصولك قيمتها دلوقتي ')+M(total)+':\n'+lines;
  }

  /* ---------- the router ---------- */
  function ask(text){
    var s=S(); if(!s) return null;
    var q=norm(text); if(!q) return null;
    var amt=amountIn(q);

    var isBillish = V.bill.test(q) || (V.billWord.test(q) && (V.askHowMuch.test(q)||V.due.test(q)||matchBills(s,q).length>0));
    var namedBills=matchBills(s,q);

    if(V.compare.test(q)) return null;            // keep the old compare answer
    if(V.budget.test(q)||V.goal.test(q)) return null;

    if(V.after.test(q) && (amt>0 || namedBills.length===1) && /هيتبقي|هيتبقالي|هيفضل|يبقي|يبقى|ابقى|هيبقي/.test(q)) return afterAnswer(q,s);
    if(V.assets.test(q) && !V.wallet.test(q)) return assetsAnswer(q,s);
    if(V.net.test(q)) return 'صافي ثروتك: '+M(totalBase(s)+(s.assets||[]).reduce(function(a,x){ return a+n(x.value); },0)-(s.liabilities||[]).reduce(function(a,x){ return a+n(x.balance); },0))+'\n(المحافظ '+M(totalBase(s))+' + الأصول '+M((s.assets||[]).reduce(function(a,x){ return a+n(x.value); },0))+' − الديون '+M((s.liabilities||[]).reduce(function(a,x){ return a+n(x.balance); },0))+')';
    if(isBillish || namedBills.length) {
      if(V.due.test(q) && !namedBills.length && /مستحق|قريب|جاي|الجاي|الاسبوع|متاخر/.test(q)) return dueAnswer(q,s);
      return billAnswer(q,s);
    }
    if(V.wallet.test(q)) {
      if(V.after.test(q)&&amt>0) return afterAnswer(q,s);
      return walletAnswer(q,s);
    }
    if(V.spend.test(q) && V.askHowMuch.test(q)){
      if(/النهارده|اليوم/.test(q)) return todayAnswer(s);
      var byCat1=spendCatAnswer(q,s);
      if(byCat1) return byCat1;
      return spendMonthAnswer(s);
    }
    if(V.income.test(q)){ var m=mk(); var inc=(s.transactions||[]).filter(function(x){ return x.type==='income'&&String(x.date||'').slice(0,7)===m; }).reduce(function(a,x){ return a+base(x); },0);
      return 'الدخل المسجل الشهر ده '+M(inc)+((s.transactions||[]).filter(function(x){ return x.type==='income'&&String(x.date||'').slice(0,7)===m; }).length?(' في '+(s.transactions||[]).filter(function(x){ return x.type==='income'&&String(x.date||'').slice(0,7)===m; }).length+' حركة'):'')+'.'; }
    if(V.top.test(q) && V.spend.test(q)){
      var list=monthTx(s); if(!list.length) return 'مفيش مصاريف مسجلة الشهر ده لسه.';
      var cats=byCat(list), keys=Object.keys(cats).sort(function(a,b){ return cats[b]-cats[a]; });
      var tot=list.reduce(function(a,x){ return a+base(x); },0);
      return 'أكتر حاجة صرفت فيها الشهر ده: '+keys[0]+' بـ'+M(cats[keys[0]])+' ('+Math.round(cats[keys[0]]/tot*100)+'% من '+M(tot)+').'
        +(keys[1]?('\nبعده '+keys[1]+' '+M(cats[keys[1]])):'');
    }
    if(V.spend.test(q)){ var byCat2=spendCatAnswer(q,s); if(byCat2) return byCat2; return spendMonthAnswer(s); }
    if(V.billWord.test(q)) return billAnswer(q,s);
    return null;
  }

  /* ---------- install over the old assistant ---------- */
  var prev=window.smartAssistant;
  function looksLikeWrite(q){
    return /^\s*(صرفت|دفعت|قبضت|استلمت|ادخرت|حوشت|سجلت)\b/.test(q) && amountIn(q)>0 && !/(كام|قد ايه|فاضل|باقي|متبقي)/.test(q);
  }
  window.__mfaAsk=function(text){ try{ return ask(text); }catch(e){ return null; } };
  window.smartAssistant=function(text){
    var q=norm(text);
    if(looksLikeWrite(q) && typeof prev==='function') return prev.apply(this,arguments);
    var a=null; try{ a=ask(text); }catch(e){ a=null; }
    if(a) return a;
    if(typeof prev==='function'){
      var old=prev.apply(this,arguments);
      if(typeof old==='string' && !/^أقدر أساعدك في:/.test(old.trim())) return old;
    }
    return 'مش متأكد من السؤال ده. أقدر أجاوبك على: فاضل كام على أي فاتورة أو قسط، صرفت كام الشهر ده وعلى إيه، رصيد أي محفظة، لو صرفت مبلغ هيتبقى كام، اللي مستحق قريب، قيمة الدهب والأصول، أو صافي ثروتك.';
  };
})();
;

/* ---- block @4026 ---- */
/* ===== 7.9.34: one number per person - المسموح تصرفه النهاردة ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function base(x){ try{ return toBase(x.amount,x.currency); }catch(e){ return num(x.amount); } }
  function month(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function daysLeft(){
    var d=new Date();
    var last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return Math.max(1,last-d.getDate()+1);
  }
  function memberKey(m){ return String((m&&(m.email||m.id))||''); }
  function spentOf(s,m){
    var mm=month(), em=String((m&&m.email)||'').toLowerCase(), nm=String((m&&m.name)||'').trim();
    if(!em && !nm) return 0;
    return (s.transactions||[]).filter(function(t){
      if(!t||t.type!=='expense'||String(t.date||'').slice(0,7)!==mm) return false;
      if(em && String(t.by||'').toLowerCase()===em) return true;
      if(!t.by && nm && String(t.byName||'').trim()===nm) return true;
      return false;
    }).reduce(function(a,t){ return a+base(t); },0);
  }
  /* الالتزامات اللي لسه عليها الدور قبل آخر الشهر بتتحجز من الفاضي قبل ما نقسم على الأيام */
  window.__mfaBillsReserve=function(s){
    s=s||S(); if(!s) return 0;
    var now=new Date(), mk=month();
    var last=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
    var today=now.getDate();
    return (s.bills||[]).filter(function(b){
      if(!b) return false;
      if(String(b.paidMonth||'')===mk) return false;
      var day=Math.max(1,Math.min(last,Number(b.day)||1));
      return day>=today;
    }).reduce(function(a,b){ return a+base(b); },0);
  };
  window.__mfaDaily=function(s,m){
    s=s||S(); m=m||{};
    var allow=num(m.allowance), spent=spentOf(s,m), reserve=window.__mfaBillsReserve(s);
    var left=allow-spent-reserve, days=daysLeft();
    return {allow:allow,spent:spent,reserve:reserve,left:left,days:days,daily:allow>0?Math.max(0,Math.floor(left/days)):null};
  };
  function meMember(s){
    try{ var me=myMember(s); if(me) return me; }catch(e){}
    var em=String((db.profile&&db.profile.email)||'').toLowerCase();
    var hit=(s.members||[]).filter(function(m){ return String(m.email||'').toLowerCase()===em; })[0];
    if(hit) return hit;
    return (s.members||[]).filter(function(m){ return m.role==='owner'; })[0]||(s.members||[])[0]||null;
  }

  /* ---- set a member's monthly budget in one tap ---- */
  window.__mfaSetAllow=function(key,name){
    var s=S(); if(!s) return;
    var m=(s.members||[]).filter(function(x){ return memberKey(x)===String(key); })[0];
    if(!m) return;
    var label=String(name||m.name||'العضو');
    try{
      simpleModal('ميزانية '+label+' الشهرية',
        '<p class="muted tiny" style="margin:0 0 10px">اكتب المبلغ اللي مسموح لـ'+esc(label)+' يصرفه في الشهر. هنقسم الفاضل منه على أيام الشهر ونطلع رقم النهاردة.</p>'
        +'<label>الميزانية الشهرية<input id="allowInput" class="field" type="number" inputmode="numeric" min="0" value="'+(num(m.allowance)||'')+'" placeholder="مثال: 8000"></label>',
        function(){
          var el=document.getElementById('allowInput');
          var v=Math.max(0,Number(el&&el.value)||0);
          m.allowance=v;
          try{ persist(); }catch(e){}
          try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(v?('تم حفظ ميزانية '+label+' ✅'):'تم مسح الميزانية'); }catch(e){}
        });
    }catch(e){}
  };

  /* ---- home screen: one number ---- */
  window.__mfaDailyCard=function(s){
    s=s||S(); if(!s) return '';
    var m=meMember(s);
    if(!m) return '';
    var d=window.__mfaDaily(s,m);
    var key=memberKey(m), name=String(m.name||'أنت');
    var head='<div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">'+esc(name)+'</span></div>';
    if(d.daily===null){
      return '<div class="card section mfa-daily mfa-daily-empty">'+head
        +'<p class="mfa-daily-none">لسه مفيش ميزانية شهرية محددة ليك، فمفيش رقم أقدر أطلعه.</p>'
        +'<button class="btn primary" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">حدد ميزانيتك الشهرية</button>'
        +'<p class="mfa-daily-foot">أول ما تحددها هقسم الفاضل منها على أيام الشهر وأقولك تصرف كام النهاردة.</p></div>';
    }
    var over=d.left<0;
    return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'">'+head
      +'<div class="mfa-daily-num">'+M(d.daily)+'</div>'
      +'<p class="mfa-daily-foot">فاضل من ميزانية الشهر '+M(d.left)+' على '+d.days+' '+((d.days>=2&&d.days<=10)?'أيام':'يوم')+' — ميزانيتك '+M(d.allow)+' وصرفت '+M(d.spent)+'.'
      +(over?' خلصت ميزانية الشهر ✅':'')+'</p>'
      +'<button class="btn small" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">تعديل الميزانية</button></div>';
  };

  /* ---- family view: one row per member ---- */
  /* ---- the house's own money: shared bills + untagged expenses ---- */
  window.__mfaHouse=function(s){
    s=s||S();
    var mm=month();
    var shared=(s.transactions||[]).filter(function(t){
      if(!t||t.type!=='expense'||String(t.date||'').slice(0,7)!==mm) return false;
      if(t.source) return t.source==='family';
      var by=String(t.by||'').trim(), bn=String(t.byName||'').trim();
      if(t.house===1 || by==='house') return true;
      if(bn==='البيت' || bn==='بيت' || bn==='البيت (مش باسم حد)') return true;
      return !by && !bn;                       // nobody's name on it = the house's
    });
    var spent=shared.reduce(function(a,t){ return a+base(t); },0);
    var budget=num(s.houseBudget);
    var left=budget-spent, days=daysLeft();
    return {spent:spent,budget:budget,left:left,days:days,daily:budget>0?Math.max(0,Math.floor(left/days)):null,count:shared.length};
  };
  window.__mfaSetHouseBudget=function(){
    var s=S(); if(!s) return;
    try{
      simpleModal('ميزانية البيت الشهرية',
        '<p class="muted tiny" style="margin:0 0 10px">دي فلوس البيت: الإيجار والفواتير وأي مصروف مش متسجل باسم حد. ميزانية كل فرد تفضل لوحدها ومش بتتأثر بيها.</p>'
        +'<label>ميزانية البيت في الشهر<input id="houseBudgetInput" class="field" type="number" inputmode="numeric" min="0" value="'+(num(s.houseBudget)||'')+'" placeholder="مثال: 9000"></label>',
        function(){
          var el=document.getElementById('houseBudgetInput');
          s.houseBudget=Math.max(0,Number(el&&el.value)||0);
          try{ persist(); }catch(e){}
          try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(s.houseBudget?'تم حفظ ميزانية البيت ✅':'تم مسح ميزانية البيت'); }catch(e){}
        });
    }catch(e){}
  };

  window.__mfaDailyFamilyCard=function(s){
    s=s||S(); if(!s) return '';
    var members=(s.members||[]).filter(Boolean);
    var house=window.__mfaHouse(s);
    var houseRow='<div class="mfa-drow mfa-drow-house"><div class="mfa-drow-main"><b>فلوس البيت 🏠</b>'
      +'<small>الإيجار والفواتير وأي مصروف من غير اسم حد — بتتخصم من البيت، مش من حد</small>'
      +'<small class="muted">'+(house.daily===null
          ? ('مصروف البيت الشهر ده '+M(house.spent)+' في '+house.count+' حركة — ومفيش ميزانية للبيت محددة')
          : ('مصروف البيت الشهر ده '+M(house.spent)+' من ميزانية '+M(house.budget)+' — فاضل '+M(house.left)+' على '+house.days+' '+((house.days>=2&&house.days<=10)?'أيام':'يوم')))+'</small></div>'
      +'<div class="mfa-drow-side">'+(house.daily===null
          ? '<span class="mfa-row-none">لسه مفيش ميزانية للبيت</span>'
          : '<b class="mfa-row-num'+(house.left<0?' over':'')+'">'+M(house.daily)+'</b>')
      +'<button class="btn small" onclick="__mfaSetHouseBudget()">'+(house.daily===null?'حدد':'تعديل')+'</button></div></div>';
    var rows=members.map(function(m){
      var d=window.__mfaDaily(s,m), key=memberKey(m), name=String(m.name||'عضو');
      var rel=String(m.rel||'').trim()||(m.role==='owner'?'رب الأسرة':m.role==='admin'?'مدير':'عضو');
      var noAcc=(!m.email)?' · من غير حساب':'';
      var value=d.daily===null
        ? '<span class="mfa-row-none">لسه مفيش ميزانية ليه</span>'
        : '<b class="mfa-row-num'+(d.left<0?' over':'')+'">'+M(d.daily)+'</b>';
      var sub=d.daily===null
        ? 'حدد ميزانيته عشان يطلع رقمه'
        : ('فاضل له '+M(d.left)+' من ميزانيته '+M(d.allow)+' على '+d.days+' '+((d.days>=2&&d.days<=10)?'أيام':'يوم')+' — دي فلوسه هو');
      return '<div class="mfa-drow"><div class="mfa-drow-main"><b>'+esc(name)+'</b><small>'+esc(rel)+noAcc+'</small><small class="muted">'+esc(sub)+'</small></div>'
        +'<div class="mfa-drow-side">'+value
        +'<button class="btn small" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">'+(d.daily===null?'حدد':'تعديل')+'</button></div></div>';
    }).join('');
    return '<div class="card section mfa-daily-family"><div class="row between wrap"><div><div class="mfa-daily-title">المسموح تصرفه النهاردة</div>'
      +'<p class="muted tiny" style="margin:4px 0 0">لكل واحد رقمه من ميزانيته هو — والبيت ليه رقمه من فلوس البيت. فاتورة البيت مش بتقلل رقم حد.</p></div>'
      +'<span class="pill">'+members.length+' أفراد + البيت</span></div>'
      +'<div class="mfa-dlist">'+houseRow+'</div>'
      +'<div class="mfa-split">كل فرد لوحده</div>'
      +'<div class="mfa-dlist">'+rows+'</div></div>';
  };
})();
;

/* ---- block @4197 ---- */
(function(){
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{
        var card=document.querySelector('.mfa-daily-family');
        if(card){
          var det=card.closest?card.closest('details.acc'):null;
          if(det&&det.parentNode){ det.parentNode.insertBefore(card,det); det.parentNode.removeChild(det); }
          if(card.parentNode&&card.parentNode.firstElementChild!==card) card.parentNode.insertBefore(card,card.parentNode.firstChild);
        }
      }catch(e){}
      return out;
    };
    window.render.__mfaDailyWrapped=1;
  }
})();
;

/* ---- block @4217 ---- */
/* ===== 7.9.36: مدخرات العيلة للكل، وتحويشتي للفرد ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function isFam(s){ return !!(s&&s.type==='family'); }
  window.__mfaSavingsLabel=function(s){ return isFam(s||S())?'مدخرات العيلة':'تحويشتي'; };
  function pot(s){
    s=s||S()||{};
    var ws=(s.wallets||[]).filter(function(w){ return w&&(w.isSavings||w.kind==='savings'); });
    var raw=ws.reduce(function(a,w){ return a+(typeof walletBalance==='function'?walletBalance(s,w):num(w.opening)); },0);
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var gap=(s.transactions||[]).filter(function(t){ return t&&Number(t.uncovered)>0&&String(t.date||'').slice(0,7)===mm; })
      .reduce(function(a,t){ return a+Number(t.uncovered); },0);
    return {total:Math.max(0,raw),raw:raw,short:raw<0?-raw:0,uncovered:gap,wallets:ws,goals:(s.goals||[])};
  }
  window.__mfaPot=pot;

  window.__mfaSavingsCard=function(s){
    s=s||S(); if(!s) return '';
    var label=window.__mfaSavingsLabel(s), p=pot(s);
    var saved=p.goals.reduce(function(a,g){ return a+num(g.saved); },0);
    var target=p.goals.reduce(function(a,g){ return a+num(g.target); },0);
    var rows=p.goals.map(function(g){
      var sv=num(g.saved), tg=num(g.target), pct=tg?Math.min(100,Math.round(sv/tg*100)):0;
      return '<div class="mfa-pot-goal"><div class="row between"><b>'+esc(g.name)+'</b><small class="muted">'+M(sv)+' من '+M(tg)+' ('+pct+'%)</small></div>'
        +'<div class="mfa-pot-bar"><i style="width:'+pct+'%"></i></div></div>';
    }).join('');
    return '<div class="card section mfa-pot"><div class="row between wrap"><div>'
      +'<div class="mfa-pot-title">'+(isFam(s)?'💰 ':'🪙 ')+label+'</div>'
      +'<p class="muted tiny" style="margin:4px 0 0">'+(isFam(s)?'فلوس العيلة كلها في مكان واحد — كل فرد يشوفها.':'فلوسك انت لوحدك — مش بتتخلط مع فلوس البيت.')+'</p></div>'
      +(isFam(s)?'<span class="pill">للعيلة كلها</span>':'<span class="pill">شخصي</span>')+'</div>'
      +'<div class="mfa-pot-num">'+M(p.total)+'</div>'
      +'<p class="mfa-pot-foot">'+(p.goals.length?('فيها '+p.goals.length+' هدف — محوّش '+M(saved)+' من '+M(target)+'.'):'')+(p.goals.length?'':'')+'</p>'
      +((p.short>0)?('<p class="mfa-pot-warn">⚠️ اتصرف من المدخرات أكتر من اللي فيها بـ '+M(p.short)+' — الرقم اللي فوق هو المتاح فعلاً (صفر)، والفرق لازم يتغطى من دخل أو يتسجل دين.</p>'):'')
      +((p.uncovered>0)?('<p class="mfa-pot-warn">فيه حركات الشهر ده مش مغطاة بـ '+M(p.uncovered)+' — شوفها في الحركات.</p>'):'')
      +(rows?'<div class="mfa-pot-list">'+rows+'</div>':'')
      +'</div>';
  };

  /* savings page (الأهداف) gets the pot on top and the right words */
  var _goals=window.goals;
  if(typeof _goals==='function'){
    window.goals=function(s){
      var out=_goals.apply(this,arguments);
      try{
        var label=window.__mfaSavingsLabel(s);
        out=String(out).replace('خططك وأهدافك المستقبلية', isFam(s)?('خطط العيلة وأهدافها — كلها من '+label):('خططك وأهدافك — كلها من '+label));
      }catch(e){}
      return window.__mfaSavingsCard(s)+out;
    };
  }
  /* savings wallets say whose money they are */
  var _wallets=window.wallets;
  if(typeof _wallets==='function'){
    window.wallets=function(s){
      var out=String(_wallets.apply(this,arguments));
      var pref=isFam(s)?'💰 مدخرات العيلة: ':'💰 تحويشتي: ';
      return out.split('💰 ادخار: ').join(pref);
    };
  }
  /* the family view carries the shared pot next to the household line */
  var _fam=window.__mfaDailyFamilyCard;
  if(typeof _fam==='function'){
    window.__mfaDailyFamilyCard=function(s){
      var out=_fam.apply(this,arguments);
      try{
        var p=pot(s);
        var row='<div class="mfa-drow mfa-drow-pot"><div class="mfa-drow-main"><b>مدخرات العيلة 💰</b>'
          +'<small>فلوس العيلة المحوّشة — كل فرد يشوفها، والأهداف كلها تحتها</small>'
          +'<small class="muted">'+(p.goals.length?('فيها '+p.goals.length+' هدف — محوّش '+M(p.goals.reduce(function(a,g){return a+num(g.saved);},0))+' من '+M(p.goals.reduce(function(a,g){return a+num(g.target);},0))):'مفيش أهداف مسجلة تحتها')
          +((window.__mfaPotSpent&&window.__mfaPotSpent(s,'family'))?(' · اتخصم منها الشهر ده '+M(window.__mfaPotSpent(s,'family'))):'')
          +((p.short>0)?(' · ⚠️ اتصرف أكتر من اللي فيها بـ '+M(p.short)+' (مش مغطى)'):'')
          +((p.uncovered>0)?(' · حركات مش مغطاة '+M(p.uncovered)):'')+'</small></div>'
          +'<div class="mfa-drow-side"><b class="mfa-row-num">'+M(p.total)+'</b><button class="btn small" onclick="__mfaGoGoals()">افتح</button></div></div>';
        out=String(out).replace('<div class="mfa-split">', row+'<div class="mfa-split">');
      }catch(e){}
      return out;
    };
  }
  window.__mfaGoGoals=function(){ try{ goPage('goals'); }catch(e){} };
  /* the assistant speaks the same words */
  var _sa=window.smartAssistant;
  if(typeof _sa==='function'){
    window.smartAssistant=function(text){
      var t=String(text||'');
      var isSavings=/حوشت|تحويش|مدخرات|ادخار|اهداف|أهداف|هدف/.test(t);
      var isWrite=/^\s*(ادخرت|حوشت)\s*\d/.test(t);
      if(isSavings && !isWrite){
        var s=S(); var label=window.__mfaSavingsLabel(s), p=pot(s);
        if(!p.goals.length) return 'مفيش أهداف تحت '+label+' لسه. '+label+' دلوقتي '+M(p.total)+'.';
        return label+' دلوقتي '+M(p.total)+' وفيها '+p.goals.length+' هدف:\n'
          +p.goals.map(function(g){ var sv=num(g.saved), tg=num(g.target); return '• '+g.name+': '+M(sv)+' من '+M(tg)+' ('+(tg?Math.round(sv/tg*100):0)+'%)'; }).join('\n')
          +(isFam(s)?'\nدي فلوس العيلة كلها، مش فلوس حد لوحده.':'\nدي فلوسك انت لوحدك.');
      }
      return _sa.apply(this,arguments);
    };
  }
})();
;

/* ---- block @4320 ---- */
/* ===== 7.9.36b: every expense has a source — البيت ولا تحويشة مين ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function key(m){ return 'm:'+String((m&&(m.email||m.id))||''); }
  function members(s){ return (s.members||[]).filter(Boolean); }
  function memberByKey(s,k){ var kk=String(k||''); return members(s).filter(function(m){ return key(m)===kk; })[0]; }

  /* the pot a source points at, created the first time it is needed */
  window.__mfaPotWallet=function(s,src){
    s=s||S(); if(!s||!src||src==='unassigned') return null;
    var cur=(s.wallets||[])[0]?((s.wallets||[])[0].currency||'EGP'):'EGP';
    var w=(s.wallets||[]).filter(function(x){ return x&&x.potKey===src; })[0];
    if(w) return w;
    var name= src==='family' ? '💰 مدخرات الأسرة' : ('💰 تحويشة '+((memberByKey(s,src)||{}).name||'فرد'));
    w={id:uid(),name:name,kind:'savings',isSavings:true,potKey:src,currency:cur,opening:0};
    s.wallets=s.wallets||[]; s.wallets.push(w);
    return w;
  };
  window.__mfaSrcName=function(s,src){
    if(src==='family') return 'مدخرات الأسرة';
    var m=memberByKey(s,src);
    return 'تحويشة '+(m?String(m.name||'فرد'):'فرد');
  };

  /* ---- the chooser inside the add-expense form ---- */
  function catNow(){
    var c=document.getElementById('txCategory');
    var v=(c&&c.value)||'';
    var n=document.getElementById('txCategoryNew');
    if(n&&String(n.value||'').trim()) v=String(n.value).trim();
    return String(v||'').trim();
  }
  function remembered(cat){
    try{ var m=(db.settings&&db.settings.srcByCat)||{}; return m[cat]||''; }catch(e){ return ''; }
  }
  function remember(cat,src){
    try{ db.settings=db.settings||{}; db.settings.srcByCat=db.settings.srcByCat||{}; if(cat) db.settings.srcByCat[cat]=src; }catch(e){}
  }
  function paint(){
    var s=S(); if(!s) return;
    var box=document.getElementById('mfaSrcBox'); if(!box) return;
    var type=(document.getElementById('txType')||{}).value;
    box.style.display = type==='expense' ? 'block' : 'none';
    if(type!=='expense') return;
    var chips=document.getElementById('mfaSrcChips'); if(!chips) return;
    if(!window.__mfaTxTouched){ window.__mfaTxSrc=remembered(catNow()); }
    var cur=window.__mfaTxSrc||'';
    var pots={};
    (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) pots[w.potKey]=w; });
    var html='';
    if(pots['family']) html+='<button type="button" class="mfa-src-chip'+(cur==='family'?' on':'')+'" data-src="family">مدخرات الأسرة</button>';
    members(s).forEach(function(m){ var k=key(m); if(!pots[k]) return; html+='<button type="button" class="mfa-src-chip'+(cur===k?' on':'')+'" data-src="'+esc(k)+'">تحويشة '+esc(String(m.name||'فرد'))+'</button>'; });
    if(!html) html='<span class="muted tiny">مفيش مصدر متسجل للحركة دي، وده عادي ومش مطلوب دلوقتي. محتاج.</span>';
    chips.innerHTML=html;
    var note=document.getElementById('mfaSrcNote');
    if(note){
      if(cur==='family') note.textContent='هيتخصم من مدخرات الأسرة ✅ — ده اختيارك في الفئة دي قبل كده، تقدر تغيّره.';
      else if(cur) note.textContent='هيتخصم من '+window.__mfaSrcName(s,cur)+' ✅ — ده اختيارك في الفئة دي قبل كده، تقدر تغيّره.';
      else note.textContent='لسه مختارتش — لو حفظت من غير ما تحدد، هيتسجل من غير مصدر وأسألك بعدها.';
    }
  }
  window.__mfaSrcPaint=paint;
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-src],[data-pick]'):null;
    if(!b) return;
    if(b.hasAttribute('data-src')){ window.__mfaTxSrc=b.getAttribute('data-src'); window.__mfaTxTouched=1; paint(); return; }
    var src=b.getAttribute('data-pick'), id=window.__mfaAskTx;
    var s2=S(); if(!s2) return;
    var tx=(s2.transactions||[]).filter(function(x){ return x.id===id; })[0];
    if(tx) applySource(s2,tx,src);
    try{ closeModal(); }catch(e){}
    try{ toast('اتربط بـ'+window.__mfaSrcName(s2,src)+' ✅'); }catch(e){}
  },false);
  function build(){
    var body=document.getElementById('modalBody'); if(!body) return;
    if(document.getElementById('mfaSrcBox')) { paint(); return; }
    var type=(document.getElementById('txType')||{}).value;
    if(!document.getElementById('txType')) return;
    var box=document.createElement('div');
    box.id='mfaSrcBox'; box.className='mfa-src';
    box.innerHTML='<div class="mfa-src-q">أخصمها من مدخرات الأسرة ولا من تحويشة مين؟</div><div class="mfa-src-chips" id="mfaSrcChips"></div><div class="mfa-src-note" id="mfaSrcNote"></div>';
    var anchor=document.getElementById('saveTx');
    if(anchor&&anchor.parentNode&&anchor.parentNode.parentNode) anchor.parentNode.parentNode.insertBefore(box,anchor.parentNode);
    else body.appendChild(box);
    window.__mfaTxSrc='';
    var t=document.getElementById('txTitle'), c=document.getElementById('txCategory'), n=document.getElementById('txCategoryNew');
    window.__mfaTxTouched=0;
    if(c) c.addEventListener('change',function(){ window.__mfaTxTouched=0; paint(); });
    if(n) n.addEventListener('input',function(){ window.__mfaTxTouched=0; paint(); });
    if(t) t.addEventListener('input',function(){ paint(); });
    paint();
  }

  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var out=_newTx.apply(this,arguments);
      try{
        build();
        var t=document.getElementById('txType');
        if(t){
          var prev=t.onchange;
          t.onchange=function(){ if(typeof prev==='function') prev.apply(this,arguments); paint(); };
        }
        var save=document.getElementById('saveTx');
        if(save){
          var orig=save.onclick;
          save.onclick=function(){
            var type=(document.getElementById('txType')||{}).value;
            var s0=S(); var before=(s0&&s0.transactions?s0.transactions.length:0);
            var src=window.__mfaTxSrc||'';
            var r=typeof orig==='function'?orig.apply(this,arguments):undefined;
            try{
              var s=S();
              if(type!=='expense'||!s) return r;
              var list=s.transactions||[];
              if(list.length<=before) return r;                    // the save was refused by validation
              var tx=list[list.length-1];
              applySource(s,tx,src);
              if(!src){
                var _pots2={}; (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) _pots2[w.potKey]=w; });
                if(Object.keys(_pots2).length) askLater(tx.id);
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }

  function pullFrom(s,pot,pay,amount,label,link){
    if(!pot||!pay||amount<=0||pot.id===pay.id||pot.currency!==pay.currency) return 0;
    var avail=Math.max(0,walletBalance(s,pot));
    var take=Math.min(amount,avail);
    if(take<=0) return 0;
    s.transactions.push({id:uid(),type:'transfer',transfer:true,title:label,amount:take,currency:pay.currency,walletId:pot.id,toWalletId:pay.id,date:today(),note:'سحب من المصدر عشان المصروف',sourceLink:link});
    return take;
  }
  function applySource(s,tx,src){
    tx.source=src||'unassigned';
    if(src) remember(String(tx.category||''),src);
    var pay=(s.wallets||[]).filter(function(w){ return w.id===tx.walletId; })[0];
    var amount=Number(tx.amount)||0;
    if(src&&pay){
      var pot=window.__mfaPotWallet(s,src);
      var fromPot=0, fromFam=0;
      if(pot&&pot.id!==pay.id){
        fromPot=pullFrom(s,pot,pay,amount,'من '+pot.name,tx.id);
        var short=amount-fromPot;
        if(short>0){
          var fam=(src==='family')?null:window.__mfaPotWallet(s,'family');
          if(fam&&fam.id!==pay.id&&fam.id!==pot.id) fromFam=pullFrom(s,fam,pay,short,'تغطية من مدخرات الأسرة',tx.id);
        }
      } else if(src==='family'&&pot){
        fromPot=pullFrom(s,pot,pay,amount,'من '+pot.name,tx.id);
      }
      var uncovered=Math.max(0,amount-fromPot-fromFam);
      tx.fromPot=fromPot; tx.fromFamily=fromFam; tx.uncovered=uncovered;
      var parts=[];
      if(fromPot>0) parts.push((src==='family'?'مدخرات الأسرة':'تحويشة '+(window.__mfaSrcName(s,src).replace('تحويشة ','')))+' '+M(fromPot));
      if(fromFam>0) parts.push('مدخرات الأسرة '+M(fromFam));
      if(uncovered>0) parts.push('فاضل '+M(uncovered)+' مش مغطى');
      if(parts.length) tx.split='اتدفعت من: '+parts.join(' + ');
    }
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
  }

  /* asked once, after the fact, for anything saved without a source */
  function askLater(txId){
    var s=S(); if(!s) return;
    try{ var old=document.getElementById('mfaAskBd'); if(old) old.remove(); }catch(e){}
    var _pots={}; (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) _pots[w.potKey]=w; });
    var chips='';
    if(_pots['family']) chips+='<button type="button" class="mfa-src-chip" data-pick="family">مدخرات الأسرة</button>';
    chips+=members(s).filter(function(m){ return _pots[key(m)]; }).map(function(m){ return '<button type="button" class="mfa-src-chip" data-pick="'+esc(key(m))+'">تحويشة '+esc(String(m.name||'فرد'))+'</button>'; }).join('');
    if(!chips) chips='<p class="muted tiny" style="margin:6px 0">مفيش مصدر متسجل لسه، وده مش مطلوب دلوقتي.</p>';
    var bd=document.createElement('div');
    bd.id='mfaAskBd'; bd.className='mfa-ask-bd';
    bd.innerHTML='<div class="mfa-ask"><b>المصروف ده اتحسب من أنهي مصدر؟</b>'
      +'<p>سجلناه من غير مصدر، ومش هنختار بدالك. اختار مرة واحدة وهنربطه بالبوت الصح.</p>'
      +'<div class="mfa-src-chips" id="mfaAskChips">'+chips+'</div>'
      +'<button type="button" class="btn small" id="mfaAskSkip">سيبه من غير مصدر</button></div>';
    document.body.appendChild(bd);
    [].forEach.call(bd.querySelectorAll('[data-pick]'),function(btn){
      btn.onclick=function(){
        var src=btn.getAttribute('data-pick');
        var s2=S(); var tx=(s2.transactions||[]).filter(function(x){ return x.id===txId; })[0];
        if(tx) applySource(s2,tx,src);
        try{ bd.remove(); }catch(e){}
        try{ toast('اتربط بـ'+window.__mfaSrcName(s2,src)+' ✅'); }catch(e){}
      };
    });
    var sk=bd.querySelector('#mfaAskSkip');
    if(sk) sk.onclick=function(){ try{ bd.remove(); }catch(e){} };
  }
  window.__mfaAskSource=askLater;

  /* what came out of each pot this month, visible on the pot itself */
  window.__mfaPotSpent=function(s,src){
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var pot=window.__mfaPotWallet(s,src);
    var out=0;
    if(pot){
      out=(s.transactions||[]).filter(function(t){
        return t&&t.type==='transfer'&&t.walletId===pot.id&&String(t.date||'').slice(0,7)===mm;
      }).reduce(function(a,t){ var v=Number(t.amount)||0; try{ v=toBase(t.amount,t.currency); }catch(e){} return a+v; },0);
    }
    var direct=(s.transactions||[]).filter(function(t){
      return t&&t.type==='expense'&&t.source===src&&String(t.date||'').slice(0,7)===mm;
    }).reduce(function(a,t){ var v=Number(t.amount)||0; try{ v=toBase(t.amount,t.currency); }catch(e){} return a+v; },0);
    return Math.max(out,direct);
  };
})();
;

/* ---- block @4542 ---- */
/* ===== 7.9.38: قول المصروف بصوتك ===== */
(function(){
  var AR='٠١٢٣٤٥٦٧٨٩';
  var WORDS={ 'مية':100,'ميه':100,'مئه':100,'الف':1000,'ألف':1000,'الفين':2000,'ألفين':2000,'تلاته':3,'ثلاثه':3,'عشره':10,'عشرة':10,'عشرين':20,'خمسه':5,'خمسين':50,'ميتين':200,'مئتين':200,'تلاتين':30,'اربعين':40,'ستين':60,'سبعين':70,'تمانين':80,'تسعين':90,'مليون':1000000 };
  function norm(x){
    var t=String(x==null?'':x);
    t=t.replace(/[٠-٩]/g,function(c){return String(AR.indexOf(c));});
    t=t.replace(/[\u064B-\u0652\u0640]/g,'');
    t=t.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
    t=t.replace(/[؟?!.,،؛:;'"«»]/g,' ');
    return t.replace(/\s+/g,' ').trim().toLowerCase();
  }
  function num(t){
    var m=t.match(/(\d+(?:[.,]\d+)?)/);
    if(m) return Math.round(parseFloat(m[1].replace(',','.')))||0;
    var total=0, hit=false;
    t.split(' ').forEach(function(w){
      var k=w.replace(/^(ب|و|ال)/,'');
      if(WORDS[k]!==undefined){ total+=WORDS[k]; hit=true; }
    });
    return hit?total:0;
  }
  function cats(){
    try{ return categoryList(); }catch(e){ return []; }
  }
  function bills(){ try{ return (current().bills||[]); }catch(e){ return []; } }
  function pickCategory(t){
    var list=cats().map(function(c){ return {c:c,n:norm(c)}; });
    var found=null;
    list.forEach(function(x){
      x.n.split(' ').forEach(function(w){ if(w.length>2 && t.indexOf(w)>=0) found=found||x.c; });
    });
    if(found) return found;
    var alias=[['اكل','غدا|غداء|فطار|فطور|عشا|عشاء|مطعم|مطاعم|قهوه|كافيه|اكل|أكل'],['بقاله','سوبر|ماركت|بقاله|خضار|لحمه|فراخ'],['مواصلات','بنزين|وقود|تاكسي|اوبر|مترو|اتوبيس|مواصله'],['فواتير','كهربا|كهرباء|مياه|ميه|نت|انترنت|فاتوره'],['صحه','دوا|صيدليه|دكتور|علاج'],['ملابس','هدوم|ملابس|جزمة|حزام'],['تعليم','مدرسه|مدارس|دروس|كتب']];
    for(var i=0;i<alias.length;i++){
      var rx=new RegExp(alias[i][1]);
      if(rx.test(t)){
        var want=alias[i][0];
        var hit=list.filter(function(x){ return x.n.indexOf(norm(want))>=0; })[0];
        if(hit) return hit.c;
        var any=list.filter(function(x){ return rx.test(x.n); })[0];
        if(any) return any.c;
        var food=list.filter(function(x){ return /مطاعم|قهوه|بقاله|اكل/.test(x.n); })[0];
        if(want==='اكل'&&food) return food.c;
      }
    }
    return '';
  }
  function pickSource(t){
    try{
      if(/مدخرات الاسره|مدخرات العيله|من البيت|فلوس البيت/.test(t)) return 'family';
      var ms=(current().members||[]);
      for(var i=0;i<ms.length;i++){
        var nm=norm(ms[i].name||'');
        if(nm && t.indexOf(nm)>=0) return 'm:'+String(ms[i].email||ms[i].id||'');
      }
    }catch(e){}
    return '';
  }
  window.__mfaVoiceParse=function(text){
    var t=norm(text);
    var out={raw:String(text||''),amount:num(t),title:'',category:'',source:pickSource(t),kind:'expense'};
    if(/قبضت|استلمت|دخل|مرتب/.test(t)) out.kind='income';
    var b=bills().filter(function(x){ var n=norm(x.name||''); return n.split(' ').some(function(w){ return w.length>2 && t.indexOf(w)>=0; }); })[0];
    if(b){ out.title=b.name; out.category='فواتير والتزامات'; out.billId=b.id; }
    if(!out.title){
      var m=t.match(/(?:علي|علا|في|عشان)\s+([^0-9]{3,30})/);
      out.title = m? m[1].trim() : (t.replace(/\d+/g,'').replace(/(صرفت|دفعت|خدت|اشتريت|قبضت|استلمت|جنيه|ج\.م|علي|علا|في|بـ|تحويشه|مدخرات|الاسره)/g,'').replace(/\s+/g,' ').trim());
    }
    out.title=String(out.title||'').slice(0,40);
    out.category=pickCategory(t)||'';
    return out;
  };
  /* ---- the button ---- */
  function supported(){
    return !!(window.SpeechRecognition||window.webkitSpeechRecognition);
  }
  function fill(p){
    try{
      newTx();
      setTimeout(function(){
        var ti=document.getElementById('txTitle'), am=document.getElementById('txAmount'), ca=document.getElementById('txCategory'), ty=document.getElementById('txType');
        if(ty&&p.kind){ ty.value=p.kind; if(ty.onchange) ty.onchange(); }
        if(ti&&p.title) ti.value=p.title;
        if(am&&p.amount) am.value=p.amount;
        if(ca&&p.category){ ca.value=p.category; if(ca.onchange) ca.onchange(); }
        if(window.__mfaTxSrc!==undefined&&p.source){ window.__mfaTxSrc=p.source; window.__mfaTxTouched=1; if(window.__mfaSrcPaint) window.__mfaSrcPaint(); }
        try{ toast('راجع البيانات ودوس حفظ ✅'); }catch(e){}
      },260);
    }catch(e){}
  }
  window.__mfaVoiceFill=fill;
  window.__mfaVoiceStart=function(){
    if(!supported()){
      try{ toast('المتصفح ده مش بيدعم التسجيل بالصوت — اكتبها بالطريقة العادية وهسجلها زي أي مصروف.'); }catch(e){}
      try{ newTx(); }catch(e){}
      return;
    }
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var r=new SR(); r.lang='ar-EG'; r.interimResults=false; r.maxAlternatives=1;
    var btn=document.getElementById('mfaVoiceBtn');
    if(btn) btn.classList.add('on');
    try{ toast('بتسمعك… قول المصروف'); }catch(e){}
    r.onresult=function(ev){
      var txt=(ev.results&&ev.results[0]&&ev.results[0][0]&&ev.results[0][0].transcript)||'';
      if(btn) btn.classList.remove('on');
      if(!txt) { try{ toast('مسمعتش حاجة — جرّب تاني'); }catch(e){} return; }
      fill(window.__mfaVoiceParse(txt));
    };
    r.onerror=function(e){
      if(btn) btn.classList.remove('on');
      var m=(e&&e.error)==='not-allowed'?'لازم تسمح للميكروفون من إعدادات المتصفح':'مش قادر أسمع دلوقتي';
      try{ toast(m+' — اكتب المصروف عادي وهسجله.'); }catch(x){}
      try{ newTx(); }catch(x){}
    };
    r.onend=function(){ if(btn) btn.classList.remove('on'); };
    try{ r.start(); }catch(e){ if(btn) btn.classList.remove('on'); try{ newTx(); }catch(x){} }
  };
  var b=document.createElement('button');
  b.id='mfaVoiceBtn'; b.type='button'; b.setAttribute('aria-label','سجل مصروف بصوتك');
  var micSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>';
  function micPaint(mobile){
    b.innerHTML = mobile ? ('<span class="ico">'+micSvg+'</span>') : micSvg;
    b.className = mobile ? 'bb-item' : 'btn icon';
    b.title = 'سجل مصروف بصوتك';
    b.setAttribute('aria-label','سجل مصروف بصوتك');
  }
  var fabOrig = null;
  function fabDock(){
    try{
      /* 7.9.104: زر + بقى عايم فوق الشريط السفلي بدل ما يزحمه */
      var fab = document.getElementById('fabMain');
      if(!fab) return;
      if(fabOrig===null) fabOrig = fab.innerHTML;
      if(fab.parentNode!==document.body){
        fab.innerHTML = fabOrig;
        document.body.appendChild(fab);
      }
    }catch(e){}
  }
  function micDock(){
    try{
      var mobile = window.matchMedia('(max-width:700px)').matches;
      if(mobile){
        /* 7.9.104: المايك اتنقل لشيت «المزيد» عشان الشريط السفلي يفضل ٥ أزرار بس */
        var grid = document.querySelector('#moreSheet .more-grid');
        if(grid && b.parentNode!==grid){
          b.className = '';
          b.innerHTML = micSvg + 'سجّل بالصوت';
          b.title = 'سجّل مصروف بصوتك';
          b.setAttribute('aria-label','سجّل مصروف بصوتك');
          grid.insertBefore(b, grid.children[2] || null);
        }
        fabDock();
        return;
      }
      var host = document.querySelector('.mfa-head .top-actions')||document.querySelector('.top-actions');
      if(host && b.parentNode!==host){
        if(host.querySelector('#quickAdd')) host.insertBefore(b, host.querySelector('#quickAdd'));
        else host.appendChild(b);
        micPaint(false);
      }
      fabDock();
    }catch(e){}
  }
  b.onclick=function(){ try{ if(window.toggleMoreSheet) toggleMoreSheet(false); }catch(e){} window.__mfaVoiceStart(); };
  document.body.appendChild(b);
  micDock();
  window.addEventListener('resize', micDock);
  setInterval(micDock, 1200);
})();
;

/* ---- block @4710 ---- */
/* ===== 7.9.51: إشعارات توصل للموبايل والتطبيق مقفول ===== */
(function(){
  var DATA_CACHE='mfa-alerts-data';
  function on(){ try{ return localStorage.getItem('mfa_alerts')==='1'; }catch(e){ return false; } }
  function setOn(v){ try{ localStorage.setItem('mfa_alerts',v?'1':'0'); }catch(e){} }
  function perm(){ try{ return ('Notification' in window)?Notification.permission:'unsupported'; }catch(e){ return 'unsupported'; } }
  function hasPeriodic(){ try{ return 'serviceWorker' in navigator && 'periodicSync' in (window.ServiceWorkerRegistration.prototype||{}); }catch(e){ return false; } }
  function installed(){ try{ return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true; }catch(e){ return false; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(Number(x)||0)); } }

  function snapshot(){
    var s=null; try{ s=current(); }catch(e){}
    if(!s) return null;
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var today=(function(){ try{ return today(); }catch(e){ return new Date().toISOString().slice(0,10); } })();
    var bills=(s.bills||[]).map(function(b){ return {id:b.id,name:b.name,amount:Number(b.amount)||0,day:Number(b.day)||0,paid:String(b.paidMonth||'').slice(0,7)===mm}; });
    var budgets=(s.budgets||[]).map(function(b){
      var spent=0; try{ spent=window.MfaFinance.budgetSpent(s,b.category,mm,(db&&db.settings&&db.settings.rates)||{},(db&&db.settings&&db.settings.baseCurrency)||'EGP'); }catch(e){ spent=Number(b.spent)||0; }
      return {category:b.category,limit:Number(b.limit)||0,spent:spent};
    });
    var me=null;
    try{
      var m=(typeof myMember==='function'?myMember(s):null)||(s.members||[])[0];
      if(m&&window.__mfaDaily){ var d=window.__mfaDaily(s,m); me={key:String(m.email||m.id||''),name:m.name,daily:d.daily}; }
    }catch(e){}
    var since=Date.now()-24*3600*1000;
    var bigTx=(s.transactions||[]).filter(function(t){
      if(t.type!=='expense') return false;
      var v=Number(t.amount)||0;
      if(v<1000) return false;
      var d=new Date(String(t.date||'')+'T12:00:00').getTime();
      return !isNaN(d)&&d>=since;
    }).slice(-5).map(function(t){ return {id:t.id,amount:Number(t.amount)||0,category:t.category||'',who:t.byName||''}; });
    return {alertsOn:on(),month:mm,dayKey:today,bills:bills,budgets:budgets,me:me,bigTx:bigTx};
  }
  function writeSnapshot(){
    var snap=snapshot(); if(!snap) return Promise.resolve();
    if(!('caches' in window)) return Promise.resolve();
    return caches.open(DATA_CACHE).then(function(c){
      return c.put('./mfa-snapshot.json',new Response(JSON.stringify(snap),{headers:{'Content-Type':'application/json'}}));
    }).catch(function(){});
  }
  window.__mfaWriteSnapshot=writeSnapshot;
  function sw(){ return ('serviceWorker' in navigator)?navigator.serviceWorker.ready:Promise.reject(new Error('no sw')); }
  function post(type){ try{ sw().then(function(r){ if(r.active) r.active.postMessage({type:type}); }); }catch(e){} }

  /* على الآيفون مفيش إشعارات لموقع في التاب: لازم يكون مثبّت على الشاشة الرئيسية */
  function iosNeedsInstall(){ try{ var ios=/iPad|iPhone|iPod/.test(navigator.userAgent||''); if(!ios) return false;
    var inst=window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true; return !inst; }catch(e){ return false; } }
  window.__mfaAlertsEnable=function(){
    if(iosNeedsInstall()){ try{ if(window.__mfaIosInstall) window.__mfaIosInstall(); }catch(e){} return; }
    if(!('Notification' in window)){ try{ toast('المتصفح ده مش بيدعم الإشعارات.'); }catch(e){} return; }
    Notification.requestPermission().then(function(p){
      if(p!=='granted'){ try{ toast('من غير إذن الإشعارات مش هتوصل — تقدر تسمح بيها من إعدادات الموقع في كروم.'); }catch(e){} paint(); return; }
      setOn(true); writeSnapshot();
      if(hasPeriodic()){
        sw().then(function(r){ return r.periodicSync.register('mfa-alerts',{minInterval:6*3600*1000}); })
          .then(function(){ try{ toast('اتفعلت ✅ هنبلغك باللي يهمك.'); }catch(e){} paint(); })
          .catch(function(){ try{ toast('اتفعلت، بس كروم رفض يفعّل الفحص الدوري — الإشعارات هتوصلك لما تفتح التطبيق.'); }catch(e){} paint(); });
      } else {
        try{ toast('اتفعلت — بس المتصفح ده مش بيدعم الفحص في الخلفية، فهنبلّغك أول ما تفتح التطبيق.'); }catch(e){}
        paint();
      }
    }).catch(function(){ try{ toast('مش قادر أطلب إذن الإشعارات.'); }catch(e){} });
  };
  window.__mfaAlertsDisable=function(){
    setOn(false);
    try{ sw().then(function(r){ return r.periodicSync&&r.periodicSync.unregister?r.periodicSync.unregister('mfa-alerts'):null; }); }catch(e){}
    try{ toast('اتقفلت — مش هتوصلك إشعارات.'); }catch(e){}
    paint();
  };
  window.__mfaAlertsTest=function(){
    if(iosNeedsInstall()){ try{ if(window.__mfaIosInstall) window.__mfaIosInstall(); }catch(e){} return; }
    if(!('Notification' in window)){ try{ toast('المتصفح ده مش بيدعم الإشعارات.'); }catch(e){} return; }
    Notification.requestPermission().then(function(p){
      if(p!=='granted'){ try{ toast('لازم تسمح بالإشعارات الأول.'); }catch(e){} return; }
      setOn(true); writeSnapshot().then(function(){ post('mfa-test'); try{ toast('بعتنا إشعار تجريبي — استنى ثانية.'); }catch(e){} paint(); });
    });
  };
  function paint(){
    var box=document.getElementById('mfaAlertsCard'); if(!box) return;
    var p=perm(), isOn=on();
    var state = p==='granted' ? (isOn?'شغالة ✅':'مقفولة') : (p==='denied'?'مرفوضة من المتصفح':'لسه ما اتطلبتش');
    var line = hasPeriodic() ? (installed()?'التطبيق متثبت — كروم يقدر يوقّظه في الخلفية.':'ثبّت التطبيق على الشاشة الرئيسية عشان يشتغل والتطبيق مقفول.')
                             : 'المتصفح ده مش بيدعم الفحص في الخلفية — الإشعارات هتوصلك لما تفتح التطبيق.';
    var s=document.getElementById('mfaAlertsState'); if(s) s.textContent=state;
    var l=document.getElementById('mfaAlertsLine'); if(l) l.textContent=line;
    var b=document.getElementById('mfaAlertsToggle'); if(b){ b.textContent=isOn?'اقفل الإشعارات':'فعّل الإشعارات'; b.className='btn '+(isOn?'':'primary'); b.onclick=isOn?window.__mfaAlertsDisable:window.__mfaAlertsEnable; }
  }
  window.__mfaAlertsCard=function(){
    return '<div class="card section" id="mfaAlertsCard"><div class="row between wrap"><h3 style="margin:0">🔔 إشعارات على الموبايل</h3><span class="pill" id="mfaAlertsState">…</span></div>'
      +'<p class="muted tiny" style="margin:8px 0 10px;line-height:1.8">هنبلّغك بأربع حاجات بس: فاتورة قرب ميعادها · ميزانية قربت تخلص · مصروف كبير حد في العيلة سجله · المسموح تصرفه النهاردة بقى قليل.</p>'
      +'<p class="muted tiny" id="mfaAlertsLine" style="margin:0 0 12px"></p>'
      +'<div class="row wrap" style="gap:8px"><button class="btn" id="mfaAlertsToggle" onclick="__mfaAlertsEnable()">فعّل الإشعارات</button>'
      +'<button class="btn" onclick="__mfaAlertsTest()">جرّب إشعار</button></div>'
      +'<p class="muted tiny" style="margin-top:10px">مجاني بالكامل، من غير أي خدمة مدفوعة أو مفتاح.</p></div>';
  };
  var _set=window.settings;
  if(typeof _set==='function'){
    window.settings=function(){
      var out=_set.apply(this,arguments);
      try{ setTimeout(paint,0); }catch(e){}
      return window.__mfaAlertsCard()+out;
    };
  }
  /* keep the snapshot fresh for the service worker */
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{ if(on()) setTimeout(writeSnapshot,50); }catch(e){}
      return out;
    };
  }
  document.addEventListener('DOMContentLoaded',function(){ setTimeout(function(){ if(on()) writeSnapshot(); },1500); });
})();
;

/* ---- block @4830 ---- */
/* ===== 7.9.51: ميزانية يومي/أسبوعي/شهري/سنوي + مقارنة الفترات ===== */
(function(){
  var PERIODS=[['day','اليوم'],['week','الأسبوع'],['month','الشهر'],['year','السنة']];
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function pad(n){return (n<10?'0':'')+n;}
  function dstr(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
  function dparse(s){var p=String(s||'').split('-');return new Date(num(p[0])||1970,(num(p[1])||1)-1,num(p[2])||1);}
  function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}
  function todayD(){var t;try{t=today();}catch(e){t=new Date().toISOString().slice(0,10);}return dparse(t);}
  function startWeek(d){var w=d.getDay();return addDays(d,-((w+1)%7));} /* الأسبوع من السبت */
  function daysInMonth(d){return new Date(d.getFullYear(),d.getMonth()+1,0).getDate();}
  function win(period,ref){
    ref=ref||todayD();
    if(period==='day') return [ref,ref];
    if(period==='week') return [startWeek(ref),ref];
    if(period==='month') return [new Date(ref.getFullYear(),ref.getMonth(),1),ref];
    return [new Date(ref.getFullYear(),0,1),ref];
  }
  function periodStart(period,ref){
    if(period==='day') return ref;
    if(period==='week') return startWeek(ref);
    if(period==='month') return new Date(ref.getFullYear(),ref.getMonth(),1);
    return new Date(ref.getFullYear(),0,1);
  }
  /* نفس عدد الأيام من بداية الفترة اللي فاتت - مش آخر أيامها */
  function pairWin(period,ref){
    ref=ref||todayD();
    var curStart=periodStart(period,ref);
    var elapsed=Math.round((ref-curStart)/86400000)+1;
    var prevStart;
    if(period==='day') prevStart=addDays(curStart,-1);
    else if(period==='week') prevStart=addDays(curStart,-7);
    else if(period==='month') prevStart=new Date(curStart.getFullYear(),curStart.getMonth()-1,1);
    else prevStart=new Date(curStart.getFullYear()-1,0,1);
    var prevFull=totalDays(period,addDays(prevStart,1));
    var n=Math.max(1,Math.min(elapsed,prevFull));
    return {n:n,curFrom:curStart,curTo:addDays(curStart,n-1),prevFrom:prevStart,prevTo:addDays(prevStart,n-1),elapsed:elapsed};
  }
  function totalDays(period,ref){
    ref=ref||todayD();
    if(period==='day') return 1;
    if(period==='week') return 7;
    if(period==='month') return daysInMonth(ref);
    return (new Date(ref.getFullYear(),11,31)-new Date(ref.getFullYear(),0,1))/86400000+1;
  }
  function baseOf(t){try{return toBase(t.amount,t.currency);}catch(e){return num(t.amount);}}
  function expIn(s,from,to){
    var a=dstr(from),b=dstr(to);
    return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date&&t.date>=a&&t.date<=b;});
  }
  function totalOf(l){return l.reduce(function(a,t){return a+baseOf(t);},0);}
  function byCat(l){var m={};l.forEach(function(t){var c=String(t.category||'أخرى');m[c]=(m[c]||0)+baseOf(t);});return m;}
  function dayLbl(d){return d.getDate()+' '+MONTHS[d.getMonth()];}
  function rangeLbl(a,b){
    if(dstr(a)===dstr(b)) return dayLbl(a);
    if(a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear()) return a.getDate()+'–'+dayLbl(b);
    return dayLbl(a)+' – '+dayLbl(b);
  }

  /* ---------- حدود الصرف: أربع فترات ---------- */
  function limitsCard(s){
    var L=(s.periodLimits||{});
    var tiles=PERIODS.map(function(p){
      var key=p[0],w=win(key),spent=totalOf(expIn(s,w[0],w[1])),lim=num(L[key]);
      var pct=lim>0?spent/lim*100:0,left=lim-spent;
      var cls=pct>=100?'red':pct>=80?'gold':'green';
      var body;
      if(lim>0){
        var elapsed=(Math.round((w[1]-w[0])/86400000)+1);
        var daysLeft;
        if(key==='day') daysLeft=0;
        else if(key==='week') daysLeft=Math.max(0,7-elapsed);
        else if(key==='month') daysLeft=Math.max(0,daysInMonth(w[1])-w[1].getDate());
        else { var _eoy=new Date(w[1].getFullYear(),11,31); daysLeft=Math.max(0,Math.round((_eoy-w[1])/86400000)); }
        var foot=left>=0?('فاضل '+M(left)):('تجاوزت بـ '+M(-left));
        if(key!=='day'&&daysLeft>0&&left>0) foot+=' على '+daysLeft+' يوم';
        body='<div class="plim-v">'+M(spent)+'</div>'
          +'<div class="plim-l">من '+M(lim)+'</div>'
          +'<div class="progress"><i style="width:'+Math.min(100,pct).toFixed(0)+'%;'+(pct>=80?'background:linear-gradient(90deg,#f59e0b,#ef4444)':'')+'"></i></div>'
          +'<div class="plim-f '+(left<0?'negative':'')+'">'+foot+'</div>'
          +'<button class="btn small plim-b" onclick="__mfaSetPeriodLimit(\''+key+'\')">تعديل</button>';
      } else {
        body='<div class="plim-v">'+M(spent)+'</div>'
          +'<div class="plim-l">صرفت في '+p[1]+' · مفيش حد محدد</div>'
          +'<button class="btn small primary plim-b" onclick="__mfaSetPeriodLimit(\''+key+'\')">حدد المبلغ</button>';
      }
      return '<div class="plim-t"><div class="plim-h"><span>'+p[1]+'</span>'+(lim>0?'<span class="pill '+cls+'">'+pct.toFixed(0)+'%</span>':'')+'</div>'+body+'</div>';
    }).join('');
    var monthLim=num(L.month);
    return '<div class="card section"><div class="row between wrap"><div><b>حدود صرف البيت</b><div class="muted tiny">حدد سقف اليوم والأسبوع والشهر والسنة - وده غير ميزانية كل فرد اللي تحت.</div></div>'
      +(monthLim>0?'<button class="btn small" onclick="__mfaFillFromMonth()">املا الباقي من ميزانية الشهر</button>':'')
      +'</div><div class="plim-grid section">'+tiles+'</div>'
      +'<p class="muted tiny" style="margin:2px 0 0">الأسبوع من السبت للجمعة. الأرقام كلها بالعملة الأساسية وبتحسب المصاريف المسجلة بس.</p></div>';
  }

  /* ---------- مقارنة الفترات ---------- */
  function barsHtml(s,period){
    var now=todayD(),rows=[];
    var count=period==='day'?7:period==='week'?6:period==='month'?6:5;
    for(var i=count-1;i>=0;i--){
      var ref=now,lbl='',w;
      if(period==='day'){ ref=addDays(now,-i); w=[ref,ref]; lbl=String(ref.getDate()); }
      else if(period==='week'){ var ws=startWeek(now); ref=addDays(ws,-7*i); w=[ref,addDays(ref,6)]; lbl=ref.getDate()+'/'+(ref.getMonth()+1); }
      else if(period==='month'){ ref=new Date(now.getFullYear(),now.getMonth()-i,1); w=[ref,new Date(ref.getFullYear(),ref.getMonth()+1,0)]; lbl=MONTHS[ref.getMonth()].slice(0,4); }
      else { ref=new Date(now.getFullYear()-i,0,1); w=[ref,new Date(ref.getFullYear(),11,31)]; lbl=String(ref.getFullYear()); }
      rows.push({lbl:lbl,val:totalOf(expIn(s,w[0],w[1])),now:i===0});
    }
    var max=rows.reduce(function(a,r){return Math.max(a,r.val);},0)||1;
    return rows.map(function(r){
      return '<div class="cmp-row'+(r.now?' now':'')+'"><span class="cmp-lbl">'+esc(r.lbl)+'</span><span class="cmp-bar"><i style="width:'+Math.max(2,r.val/max*100).toFixed(0)+'%"></i></span><b class="cmp-val">'+M(r.val)+'</b></div>';
    }).join('');
  }

  function whyHtml(curL,prevL,totalDelta){
    var c=byCat(curL),p=byCat(prevL),keys={};
    Object.keys(c).forEach(function(k){keys[k]=1;});Object.keys(p).forEach(function(k){keys[k]=1;});
    var rows=Object.keys(keys).map(function(k){return {cat:k,cur:num(c[k]),prev:num(p[k]),d:num(c[k])-num(p[k])};});
    if(!rows.length) return '';
    var up=rows.filter(function(r){return r.d>0.5;}).sort(function(a,b){return b.d-a.d;}).slice(0,2);
    var down=rows.filter(function(r){return r.d<-0.5;}).sort(function(a,b){return a.d-b.d;}).slice(0,2);
    function rowHtml(r){ return '<div class="cmp-why"><b>'+esc(r.cat)+'</b><span class="tiny muted">كان '+M(r.prev)+' · بقى '+M(r.cur)+'</span><b class="'+(r.d>0?'negative':'positive')+'">'+(r.d>0?'+':'')+M(r.d)+'</b></div>'; }
    var list='';
    if(up.length) list+='<div class="cmp-why-h">زاد:</div>'+up.map(rowHtml).join('');
    if(down.length) list+='<div class="cmp-why-h">قل:</div>'+down.map(rowHtml).join('');
    if(!list) list='<p class="muted tiny" style="margin:10px 0 0">الفرق موزّع على حاجات صغيرة كتير، مفيش بند واحد هو السبب.</p>';
    var biggest=curL.slice().sort(function(a,b){return baseOf(b)-baseOf(a);})[0];
    var big='';
    if(biggest){
      var prevHas=prevL.some(function(t){return String(t.category||'أخرى')===String(biggest.category||'أخرى');});
      big='<p class="muted tiny" style="margin:8px 0 0">أكبر مصروف لوحده: <b>'+esc(biggest.title||biggest.category||'مصروف')+'</b> '+M(baseOf(biggest))+(prevHas?'':' · ومكانش موجود في الفترة اللي فاتت')+'</p>';
    }
    return list+big;
  }

  function compareCard(s){
    var period=window.__mfaCmp||'month';
    var now=todayD(),P=pairWin(period,now),w=[P.curFrom,P.curTo],pw=[P.prevFrom,P.prevTo];
    var curL=expIn(s,w[0],w[1]),prevL=expIn(s,pw[0],pw[1]);
    var cur=totalOf(curL),prev=totalOf(prevL),diff=cur-prev;
    var noPrev=(prev===0&&cur>0);
    var pct=prev>0?(diff/prev*100):0;
    var name=({day:'النهارده',week:'الأسبوع ده',month:'الشهر ده',year:'السنة دي'})[period];
    var pill=noPrev?'':(diff>0.5?'<span class="pill red">+'+pct.toFixed(0)+'%</span>':diff<-0.5?'<span class="pill green">'+pct.toFixed(0)+'%</span>':'<span class="pill">زي بعضه</span>');
    var sentence;
    if(cur===0&&prev===0) sentence='مفيش مصاريف مسجلة في الفترتين.';
    else if(noPrev) sentence='مفيش مصاريف مسجلة في الفترة اللي فاتت، فمفيش مقارنة — ده أول '+({day:'يوم',week:'أسبوع',month:'شهر',year:'سنة'})[period]+' فيه بيانات.';
    else if(Math.abs(diff)<1) sentence=name+' مصروفه زي الفترة اللي فاتت تقريباً.';
    else if(diff>0) sentence=name+' أعلى من الفترة اللي فاتت بـ '+M(diff)+'.';
    else sentence=name+' أوفر من الفترة اللي فاتت بـ '+M(-diff)+'.';
    var full=totalDays(period,now);
    var note='';
    if(period==='day') note='مقارنة النهارده (لسه شغال) بأمس كامل.';
    else if(P.n<full) note=name.replace(' ده','').replace(' دي','')+' لسه مكمّلش — بنقارن أول '+P.n+' يوم من الفترتين، مش الفترة كاملة.';
    var seg=PERIODS.map(function(p){
      return '<button class="btn small '+(p[0]===period?'primary':'')+'" onclick="__mfaCmpSet(\''+p[0]+'\')">'+p[1]+'</button>';
    }).join('');
    return '<div class="card section"><div><b>مقارنة الفترات</b><div class="muted tiny">قارن يوم بيوم، أسبوع بأسبوع، شهر بشهر، وسنة بسنة - ونقولك الفرق جاي من إيه.</div></div>'
      +'<div class="row wrap section" style="gap:6px">'+seg+'</div>'
      +'<div class="row between wrap" style="margin-top:12px;align-items:flex-end"><div><div class="muted tiny">'+esc(name)+' · '+esc(rangeLbl(w[0],w[1]))+'</div><div class="stat-value" style="margin:2px 0 0">'+M(cur)+'</div></div>'
      +'<div style="text-align:left"><div class="tiny muted">'+esc(rangeLbl(pw[0],pw[1]))+'</div><div style="font-weight:700">'+M(prev)+' '+pill+'</div></div></div>'
      +'<p style="margin:10px 0 0;font-size:13.5px;font-weight:600">'+sentence+'</p>'
      +(note?'<p class="muted tiny" style="margin:4px 0 0">'+note+'</p>':'')
      +(noPrev?'':whyHtml(curL,prevL,diff))
      +'<div class="section"><div class="muted tiny" style="margin-bottom:4px">آخر '+(period==='day'?'٧ أيام':period==='week'?'٦ أسابيع':period==='month'?'٦ شهور':'٥ سنين')+'</div>'+barsHtml(s,period)+'</div></div>';
  }

  window.__mfaBudgetSections=function(s){
    if(!s) return '';
    return limitsCard(s)+compareCard(s);
  };
  window.__mfaCmpSet=function(p){ window.__mfaCmp=p; try{ render(); }catch(e){} };
  window.__mfaSetPeriodLimit=function(key){
    var s=S(); if(!s) return;
    var label=({day:'اليوم',week:'الأسبوع',month:'الشهر',year:'السنة'})[key]||key;
    var cur=num((s.periodLimits||{})[key]);
    try{
      simpleModal('حد صرف '+label,
        '<p class="muted tiny" style="margin:0 0 10px">اكتب أقصى مبلغ تحب تصرفه في '+label+'. سيب الرقم فاضي لو عايز تلغي الحد.</p>'
        +'<label>المبلغ<input id="plimInput" class="field" type="number" inputmode="numeric" min="0" value="'+(cur||'')+'" placeholder="مثال: 500"></label>'
        +'<button id="saveSimple" class="btn primary section">حفظ الحد</button>',
        function(){
          var el=document.getElementById('plimInput');
          var v=Math.max(0,num(el&&el.value));
          s.periodLimits=s.periodLimits||{};
          s.periodLimits[key]=v;
          try{ persist(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(v?('تم حفظ حد '+label+' ✅ '+M(v)):('اتشال حد '+label)); }catch(e){}
        });
    }catch(e){}
  };
  window.__mfaFillFromMonth=function(){
    var s=S(); if(!s) return;
    var m=num((s.periodLimits||{}).month);
    if(m<=0) return;
    s.periodLimits=s.periodLimits||{};
    var filled=[];
    if(!num(s.periodLimits.day)){ s.periodLimits.day=Math.round(m/30); filled.push('اليوم '+M(s.periodLimits.day)); }
    if(!num(s.periodLimits.week)){ s.periodLimits.week=Math.round(m/30*7); filled.push('الأسبوع '+M(s.periodLimits.week)); }
    if(!num(s.periodLimits.year)){ s.periodLimits.year=Math.round(m*12); filled.push('السنة '+M(s.periodLimits.year)); }
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
    try{ toast(filled.length?('امتلأ: '+filled.join(' · ')):'التلاتة التانيين متحددين بالفعل'); }catch(e){}
  };

  /* style */
  var css=document.createElement('style');
  css.textContent='.plim-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    +'.plim-t{border:1px solid var(--line);border-radius:16px;padding:11px 12px;background:var(--panel2);display:flex;flex-direction:column;min-height:128px}'
    +'.plim-h{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:700}'
    +'.plim-v{font-size:18px;font-weight:800;margin:6px 0 0;font-variant-numeric:tabular-nums}'
    +'.plim-l{font-size:11px;color:var(--muted2,#888);margin:1px 0 0}'
    +'.plim-t .progress{height:6px;margin:7px 0 5px}'
    +'.plim-f{font-size:11.5px;font-weight:600}'
    +'.plim-b{margin-top:auto;width:100%;padding-top:7px}'
    +'.cmp-row{display:flex;align-items:center;gap:8px;margin:6px 0}'
    +'.cmp-lbl{font-size:11px;color:var(--muted2,#888);min-width:48px;text-align:right}'
    +'.cmp-bar{flex:1;height:7px;background:var(--line);border-radius:30px;overflow:hidden}'
    +'.cmp-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--blue),var(--cyan));border-radius:30px}'
    +'.cmp-row.now .cmp-bar i{background:linear-gradient(90deg,#f59e0b,#ef4444)}'
    +'.cmp-val{font-size:11.5px;font-variant-numeric:tabular-nums;min-width:66px;text-align:left}'
    +'.cmp-why-h{font-size:12.5px;font-weight:700;margin:12px 0 4px}'
    +'.cmp-why{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:12.5px}'
    +'.cmp-why b:first-child{min-width:70px}';
  try{ document.head.appendChild(css); }catch(e){}

  /* right after the page renders, keep the month picker alive and the sections fresh */
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{
        var el=document.getElementById('budgetMonth');
        if(el&&!el.dataset.cmpWired){ el.dataset.cmpWired='1'; el.onchange=function(){ try{ budgetMonth=el.value||budgetMonth; render(); }catch(e){} }; }
      }catch(e){}
      return out;
    };
  }
  var _b=window.budgets;
  if(typeof _b==='function'){
    window.budgets=function(s){
      var out=_b.apply(this,arguments);
      try{ return window.__mfaBudgetSections(s||S())+out; }catch(e){ return out; }
    };
  }
})();
;

/* ---- block @5084 ---- */
/* ===== 7.9.51: المساعد بيسجل المصروف فعلاً + أرقام متسقة ومسمّاة ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function base(t){try{return toBase(t.amount,t.currency);}catch(e){return num(t.amount);}}
  function mk(){try{return monthKey();}catch(e){return new Date().toISOString().slice(0,7);}}
  function tstr(){try{return today();}catch(e){return new Date().toISOString().slice(0,10);}}
  function normAr(x){
    var s=String(x||'');
    s=s.replace(/[\u0660-\u0669]/g,function(c){return String(c.charCodeAt(0)-0x0660);});
    s=s.replace(/[\u06F0-\u06F9]/g,function(c){return String(c.charCodeAt(0)-0x06F0);});
    s=s.replace(/[\u064B-\u0652\u0670\u0640]/g,'');
    s=s.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
    return s.replace(/\s+/g,' ').trim();
  }
  function meEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}
  function meMember(s){
    var em=meEmail();
    var hit=membersOf(s).filter(function(m){return String(m.email||'').toLowerCase()===em&&em;})[0];
    if(hit) return hit;
    return membersOf(s).filter(function(m){return m.role==='owner';})[0]||membersOf(s)[0]||null;
  }
  function mineToday(s){var d=tstr();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d&&isMine(t);}).reduce(function(a,t){return a+base(t);},0);}
  function mineMonth(s){var m=mk();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m&&isMine(t);}).reduce(function(a,t){return a+base(t);},0);}
  function isMine(t){
    var em=meEmail(), me=meMember(S());
    var by=String(t.by||'').toLowerCase();
    if(em&&by===em) return true;
    if(!by&&me&&String(t.byName||'').trim()&&String(t.byName||'').trim()===String(me.name||'').trim()) return true;
    return false;
  }
  function houseMonth(s){ return num(s&&s.periodLimits&&s.periodLimits.month)||num(s&&s.houseBudget); }
  function daysLeftMonth(){
    var d=new Date(), last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return Math.max(1,last-d.getDate()+1);
  }
  function monthSpent(s){var m=mk();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m;}).reduce(function(a,t){return a+base(t);},0);}
  function todaySpentAll(s){var d=tstr();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d;}).reduce(function(a,t){return a+base(t);},0);}
  function dayCap(s){return num((s&&s.periodLimits||{}).day);}

  /* ---------- 1) المساعد بيسجل المصروف اللي بيكتبه ---------- */
  function writeIntent(text){
    var s=S(); if(!s) return null;
    var raw=String(text||'').trim(); if(!raw) return null;
    var q=normAr(raw);
    if(/(كام|قد ايه|فاضل|باقي|متبقي|هيتبقي|لو صرفت|لو دفعت)/.test(q)) return null;
    var m=q.match(/(\d+(?:[.,]\d+)?)/);
    if(!m) return null;
    var verb=(q.match(/^(صرفت|دفعت|اشتريت|شريت|سجلت|حجزت|قبضت|استلمت)/)||[])[1];
    if(!verb) return null;
    var amt=Number(String(m[1]).replace(',','.'));
    if(!(amt>0)) return null;
    var rest=q.replace(m[1],' ').replace(/^(صرفت|دفعت|اشتريت|شريت|سجلت|حجزت|قبضت|استلمت)/,'').replace(/\s+/g,' ').trim();
    var isIncome=/^(قبضت|استلمت)$/.test(verb);
    /* التصنيف: أول تصنيف موجود عندك بيتطابق، وإلا كلامك زي ما هو */
    var cats={}; (s.transactions||[]).forEach(function(t){ if(t&&t.category) cats[t.category]=1; });
    var cat=null;
    Object.keys(cats).forEach(function(c){ if(!cat&&rest&&normAr(c)&&rest.indexOf(normAr(c))>=0) cat=c; });
    if(!cat){
      var groups=[
        [/اكل|طعام|مطعم|مطاعم|قهوه|فطار|غدا|غداء|عشا|عشاء|سوبر|بقاله|ماركت|خضار|فاكهه|لحم|فراخ|سمك|جبن|مخبز|اكل وشرب/,/طعام|اكل|مطعم|بقاله|سوبر|خضار|فاكهه|جبن/],
        [/مواصلات|بنزين|وقود|تاكسي|اوبر|مترو|اتوبيس|قطر|مشاوير|توك توك/,/مواصلات|بنزين|وقود|تاكسي/],
        [/فواتير|كهربا|كهرباء|غاز|مياه|ميه|نت|انترنت|تليفون|موبايل|اشتراك/,/فواتير|كهربا|مياه|غاز|نت|اشتراك/],
        [/تعليم|مدارس|مدرسه|دروس|كتب|جامعه|حضانه|سنه دراسيه/,/تعليم|مدارس|دروس|جامعه/],
        [/صحه|صحة|علاج|دوا|دواء|صيدليه|دكتور|مستشفي|تحاليل|اسنان/,/صحه|علاج|دوا|صيدليه|مستشفي/],
        [/ملابس|هدوم|جزمه|حزام|شنطه/,/ملابس|هدوم/],
        [/ترفيه|سينما|خروج|فسح|لعبه|لعبة/,/ترفيه|فسح/],
        [/ايجار|إيجار|سكن|شقه|شقة/,/ايجار|سكن/],
        [/تسوق|مشتريات|شرا/,/تسوق|مشتريات/],
        [/راتب|مرتب|دخل|قبض/,/راتب|دخل/]
      ];
      for(var gi=0;gi<groups.length;gi++){
        if(groups[gi][0].test(rest)){
          var hit=Object.keys(cats).filter(function(c){ return groups[gi][1].test(normAr(c)); })[0];
          cat=hit||groups[gi][1].source.split('|')[0];
          break;
        }
      }
    }
    if(!cat) cat=(cats['أخرى']?'أخرى':(cats['عام']?'عام':(isIncome?'دخل':'أخرى')));
    var title=rest||cat;
    var w=(s.wallets||[]).filter(function(x){return x&&!x.isSavings;})[0]||(s.wallets||[])[0];
    if(!w) return 'أضف محفظة الأول عشان أقدر أسجل.';
    var tx={id:(typeof uid==='function'?uid():('t'+Date.now())),type:isIncome?'income':'expense',title:title,category:cat,amount:amt,currency:w.currency||'EGP',walletId:w.id,date:tstr(),note:'مسجل من المساعد: '+raw};
    var me=meMember(s);
    if(me){ tx.byName=String(me.name||''); if(me.email) tx.by=String(me.email); }
    s.transactions=s.transactions||[]; s.transactions.push(tx);
    try{ persist(); }catch(e){}
    if(isIncome){
      return 'تم ✅ سجلت دخل '+M(amt)+' ('+cat+') في محفظة '+String(w.name||'')+'.';
    }
    var todayTot=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===tstr();}).reduce(function(a,t){return a+base(t);},0);
    var line='تم ✅ سجلت '+M(amt)+' على '+cat+' من محفظة '+String(w.name||'')+'.';
    line+='\nمصروف النهاردة بقى '+M(todayTot)+' للبيت كله'+(mineToday(s)?('، ومنه لك '+M(mineToday(s))):'')+'.';
    /* سؤال المصدر زي الفورم بالظبط: بنستخدم اللي اخترته قبل كده، ولو مفيش بنسأل بعد الحفظ */
    var remembered=''; try{ remembered=((db.settings&&db.settings.srcByCat)||{})[cat]||''; }catch(e){}
    try{
      setTimeout(function(){
        var chat=document.getElementById('floatChatPanel');
        var chatOpen=!!(chat&&chat.style.display&&chat.style.display!=='none');
        if(chatOpen) return;                       /* مش بنغطي الشات - بيسأل لما يفتح الحركات */
        if(window.__mfaAskSource) window.__mfaAskSource(tx.id);
        if(remembered){
          var chip=document.querySelector('#mfaAskChips [data-pick="'+remembered+'"]');
          if(chip) chip.click();
        }
      },350);
    }catch(e){}
    if(remembered) line+='\nهيتربط بمصدرك المعتاد في الفئة دي (اختيارك قبل كده).';
    else line+='\nمحددتش مصدر — تقدر تحدده من صفحة الحركات.';
    return line;
  }
  window.__mfaWriteExpense=writeIntent;

  /* ---------- 2) إجابات المساعد: مين صرف أكتر / المسموح تصرفه ---------- */
  function whoSpentAnswer(s){
    var m=mk();
    var list=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m;});
    if(!list.length) return 'مفيش مصاريف مسجلة الشهر ده لسه، فمفيش حد صرف أكتر.';
    var by={};
    list.forEach(function(t){
      var nm=String(t.byName||'').trim();
      if(!nm){ var mem=membersOf(s).filter(function(x){return String(x.email||'').toLowerCase()===String(t.by||'').toLowerCase()&&String(t.by||'');})[0]; nm=mem?String(mem.name||''):''; }
      if(!nm) nm='البيت (من غير اسم)';
      by[nm]=(by[nm]||0)+base(t);
    });
    var keys=Object.keys(by).sort(function(a,b){return by[b]-by[a];});
    var tot=list.reduce(function(a,t){return a+base(t);},0);
    var lines=keys.slice(0,4).map(function(k,i){ return (i+1)+') '+k+' '+M(by[k])+' ('+Math.round(by[k]/tot*100)+'%)'; });
    return 'أكتر واحد صرف الشهر ده: '+keys[0]+' بـ'+M(by[keys[0]])+' من '+M(tot)+'.\n'+lines.join('\n');
  }
  function allowedAnswer(s){
    var me=meMember(s);
    var d=window.__mfaDaily?window.__mfaDaily(s,me||{}):null;
    var hm=houseMonth(s), spentAll=monthSpent(s);
    var dc=dayCap(s), ts=todaySpentAll(s);
    var out='';
    if(dc>0){
      var dl=dc-ts;
      out='مسموحلك تصرف النهاردة '+M(Math.max(0,dl))+' — ده حد اليوم اللي إنت محدده ('+M(dc)+') وصرفت النهاردة '+M(ts)+(dl<0?('، يعني تجاوزت بـ '+M(-dl)):('، فاضل '+M(dl)))+'.';
      if(d&&d.daily!==null) out+='\nوللعلم ميزانيتك الشخصية الشهرية '+M(d.allow)+'، فاضل منها '+M(d.left)+' على '+d.days+' يوم.';
      else if(hm>0) out+='\nوللعلم ميزانية البيت الشهرية '+M(hm)+'، فاضل منها '+M(hm-spentAll)+'.';
      return out;
    }
    if(d&&d.daily!==null){
      out='مسموحلك تصرف النهاردة '+M(d.daily)+'.\nميزانيتك الشخصية الشهرية '+M(d.allow)+'، صرفت منها '+M(d.spent)+'، فاضل '+M(d.left)+' على '+d.days+' يوم.';
    } else if(hm>0){
      var left=hm-spentAll, days=daysLeftMonth();
      out='مفيش ميزانية شخصية متحددة ليك، فبنحسب على ميزانية البيت: '+M(hm)+' في الشهر.\nصرفت البيت '+M(spentAll)+'، فاضل '+M(left)+' على '+days+' يوم'+(left>0?('، يعني حوالي '+M(Math.floor(left/days))+' في اليوم'):'')+'.';
    } else {
      out='مفيش ميزانية متحددة لحد الآن — لا شخصية ولا للبيت. حدد واحدة من صفحة الميزانيات وأنا أحسبلك رقم النهاردة.';
    }
    if(d&&d.daily!==null&&hm>0) out+='\nوللعلم ميزانية البيت الشهرية '+M(hm)+' وصرفت منها '+M(spentAll)+'.';
    return out;
  }
  function budgetAnswer(s){
    var hm=houseMonth(s), spentAll=monthSpent(s), me=meMember(s), left=hm-spentAll;
    var d=window.__mfaDaily?window.__mfaDaily(s,me||{}):null;
    var out='ميزانية الشهر للبيت: '+(hm>0?(M(hm)+' — صرفت '+M(spentAll)+'، فاضل '+M(left)+' على '+daysLeftMonth()+' يوم.'):'لسه مش متحددة.');
    if(d&&d.allow>0) out+='\nميزانيتك الشخصية: '+M(d.allow)+'، صرفت منها '+M(d.spent)+'، فاضل '+M(d.left)+'.';
    else out+='\nمفيش ميزانية شخصية متحددة ليك، فبنحسب على ميزانية البيت.';
    return out;
  }
  function specialAnswer(text){
    var s=S(); if(!s) return null;
    var q=normAr(text);
    if(!q) return null;
    if(/(مين|منو|مين اللي).*(صرف|يصرف|بيصرف)|اكتر واحد صرف|مين صرف اكتر/.test(q)||/^(مين صرف)/.test(q)) return whoSpentAnswer(s);
    if(/المسموح.*(اصرف|تصرف|صرف)|اقدر اصرف كام|اصرف كام النهارده|مسموحلي اصرف/.test(q)) return allowedAnswer(s);
    if(/ميزانيتي|ميزانيه الشهر|ميزانية البيت|فاضل من ميزانيتي|الحد الشهري/.test(q)) return budgetAnswer(s);
    return null;
  }

  /* ---------- 3) «صرفت» رقمين: نقول كل رقم بيشمل إيه ---------- */
  function augment(text,answer){
    if(typeof answer!=='string'||!answer) return answer;
    var s=S(); if(!s) return answer;
    var q=normAr(text);
    if(!/صرفت|مصروف/.test(q)) return answer;
    if(/البيت كله|لوحدك/.test(answer)) return answer;
    var mine=0,total=0,label='';
    if(/النهارده|اليوم/.test(q)){
      var d=tstr();
      var list=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d;});
      total=list.reduce(function(a,t){return a+base(t);},0); mine=mineToday(s); label='النهاردة';
    } else if(/الشهر|شهر/.test(q)){
      total=monthSpent(s); mine=mineMonth(s); label='الشهر ده';
    } else return answer;
    if(!total) return answer;
    return answer+'\n(الرقم ده للبيت كله '+label+': '+M(total)+'. إنت لوحدك صرفت '+M(mine)+'.)';
  }

  /* ---------- 4) «ميزانية» بقت رقم واحد: ميزانية البيت ---------- */
  var _dailyCard=window.__mfaDailyCard;
  if(typeof _dailyCard==='function'){
    window.__mfaDailyCard=function(s){
      var out=_dailyCard.apply(this,arguments);
      try{
        s=s||S(); if(!s) return out;
        var me=meMember(s);
        var dc=dayCap(s);
        if(dc>0){
          var ts=todaySpentAll(s), dl=dc-ts, over=dl<0;
          return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'"><div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">حد اليوم</span></div>'
            +'<div class="mfa-daily-num">'+M(over?0:dl)+'</div>'
            +'<p class="mfa-daily-foot">حد اليوم اللي إنت محدده '+M(dc)+'، وصرفت النهاردة '+M(ts)+' — '+(over?('تجاوزت بـ '+M(-dl)):('فاضل '+M(dl)))+'.'
            +(me&&num(me.allowance)>0?(' ميزانيتك الشخصية الشهرية '+M(num(me.allowance))+' وصرفت منها '+M(num(me.spent))+' فاضل '+M(num(me.allowance)-num(me.spent))+'.'):'')
            +'</p>'
            +'<button class="btn small" onclick="__mfaSetPeriodLimit(\'day\')">عدّل حد اليوم</button></div>';
        }
        if(me&&num(me.allowance)>0) return out;          /* عنده ميزانية شخصية - سيبها زي ما هي */
        var hm=houseMonth(s);
        if(!(hm>0)) return out;                          /* مفيش حاجة نعرضها */
        var spent=monthSpent(s), reserve=(window.__mfaBillsReserve?window.__mfaBillsReserve(s):0), left=hm-spent-reserve, days=daysLeftMonth();
        var daily=Math.max(0,Math.floor(left/days));
        var over=left<0;
        return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'"><div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">ميزانية البيت</span></div>'
          +'<div class="mfa-daily-num">'+M(over?0:daily)+'</div>'
          +'<p class="mfa-daily-foot">محسوبة على ميزانية البيت الشهرية '+M(hm)+': صرفت منها '+M(spent)
          +(reserve>0?('، ومحجوز لالتزامات لسه جايه قبل آخر الشهر '+M(reserve)):'')
          +'، فاضل '+M(left)+' على '+days+' يوم.'
          +(over?' خلصت ميزانية الشهر ✅':'')
          +' مفيش ميزانية شخصية متحددة ليك، ولو حددت واحدة هتبقى هي الرقم اللي فوق.</p>'
          +'<div class="row wrap" style="gap:6px"><button class="btn small" onclick="__mfaSetAllow(\''+esc(String(me.email||me.id)) +'\',\''+esc(String(me.name||'أنت'))+'\')">حدد ميزانيتك الشخصية</button>'
          +'<button class="btn small" onclick="__mfaSetPeriodLimit(\'month\')">عدّل ميزانية الشهر</button></div></div>';
      }catch(e){ return out; }
    };
  }
  /* لما يحدد ميزانية الشهر في الحدود، نخليها هي نفسها ميزانية البيت */
  var _setLimit=window.__mfaSetPeriodLimit;
  if(typeof _setLimit==='function'){
    window.__mfaSetPeriodLimit=function(key){
      var s=S();
      var out=_setLimit.apply(this,arguments);
      try{ if(key==='month'&&s&&s.periodLimits){ s.houseBudget=num(s.periodLimits.month); persist(); } }catch(e){}
      return out;
    };
  }
  var _setHouse=window.__mfaSetHouseBudget;
  if(typeof _setHouse==='function'){
    window.__mfaSetHouseBudget=function(){
      var s=S();
      var out=_setHouse.apply(this,arguments);
      try{ if(s&&num(s.houseBudget)>0){ s.periodLimits=s.periodLimits||{}; s.periodLimits.month=num(s.houseBudget); persist(); } }catch(e){}
      return out;
    };
  }

  /* ---------- التركيب على المساعد ---------- */
  var _sa=window.smartAssistant;
  if(typeof _sa==='function'){
    window.smartAssistant=function(text){
      try{ var w=writeIntent(text); if(w) return w; }catch(e){}
      try{ var sp=specialAnswer(text); if(sp) return sp; }catch(e){}
      var out=_sa.apply(this,arguments);
      try{ return augment(text,out); }catch(e){ return out; }
    };
  }
})();
;

/* ---- block @5349 ---- */
/* ===== 7.9.51: مصروف باسم أي فرد + شرح فلوس البيت + أزرار مش بتغطي الأرقام ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function S(){try{return current();}catch(e){return null;}}
  function meEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}
  function meMember(s){
    var em=meEmail();
    return membersOf(s).filter(function(m){return em&&String(m.email||'').toLowerCase()===em;})[0]
      || membersOf(s).filter(function(m){return m.role==='owner';})[0] || membersOf(s)[0] || null;
  }

  /* ---------- 5) مين صرف؟ في فورم المصروف ---------- */
  window.__mfaWhoList=[];
  window.__mfaWhoPick=null;
  function whoPaint(){
    var s=S(); if(!s) return;
    var box=document.getElementById('mfaWhoBox'); if(!box) return;
    var type=(document.getElementById('txType')||{}).value;
    box.style.display=(type==='expense')?'block':'none';
    if(type!=='expense') return;
    var chips=document.getElementById('mfaWhoChips'); if(!chips) return;
    var me=meMember(s);
    var list=[];
    list.push({name:me?String(me.name||'أنا'):'أنا',email:me?String(me.email||''):'',me:true});
    membersOf(s).forEach(function(m){
      if(me&&String(m.email||'')&&String(m.email||'').toLowerCase()===String(me.email||'').toLowerCase()) return;
      if(me&&!String(m.email||'')&&String(m.name||'')===String(me.name||'')) return;
      list.push({name:String(m.name||'عضو'),email:String(m.email||''),me:false});
    });
    window.__mfaWhoList=list;
    var cur=window.__mfaWhoPick;
    if(!cur) cur=window.__mfaWhoPick=list[0];
    chips.innerHTML=list.map(function(p,i){
      var on=(p.name===cur.name&&p.email===cur.email)?' on':'';
      return '<button type="button" class="mfa-src-chip'+on+'" data-who="'+i+'">'+esc(p.name)+(p.email?'':' · من غير حساب')+'</button>';
    }).join('');
    var note=document.getElementById('mfaWhoNote');
    if(note){
      note.textContent=(cur&&!cur.email)
        ? 'المصروف هيتسجل باسم '+cur.name+' رغم إنه من غير حساب — وهيتحسب في رقمه وفي مصروف البيت.'
        : 'المصروف هيتسجل باسم '+(cur?cur.name:'أنا')+'.';
    }
  }
  window.__mfaWhoPaint=whoPaint;
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-who]'):null;
    if(!b) return;
    var i=Number(b.getAttribute('data-who'))||0;
    window.__mfaWhoPick=window.__mfaWhoList[i]||null;
    whoPaint();
  },false);

  function buildWho(){
    var body=document.getElementById('modalBody'); if(!body) return;
    if(document.getElementById('mfaWhoBox')){ whoPaint(); return; }
    if(!document.getElementById('txType')) return;
    var box=document.createElement('div');
    box.id='mfaWhoBox'; box.className='mfa-src';
    box.innerHTML='<div class="mfa-src-q">مين اللي صرف؟</div><div class="mfa-src-chips" id="mfaWhoChips"></div><div class="mfa-src-note" id="mfaWhoNote"></div>';
    var src=document.getElementById('mfaSrcBox');
    var anchor=document.getElementById('saveTx');
    if(src&&src.parentNode) src.parentNode.insertBefore(box,src);
    else if(anchor&&anchor.parentNode&&anchor.parentNode.parentNode) anchor.parentNode.parentNode.insertBefore(box,anchor.parentNode);
    else body.appendChild(box);
    window.__mfaWhoPick=null;
    var t=document.getElementById('txType');
    if(t){ var prev=t.onchange; t.onchange=function(){ if(typeof prev==='function') prev.apply(this,arguments); whoPaint(); }; }
    whoPaint();
  }

  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var out=_newTx.apply(this,arguments);
      try{
        buildWho();
        var save=document.getElementById('saveTx');
        if(save&&!save.dataset.whoWired){
          save.dataset.whoWired='1';
          var orig=save.onclick;
          save.onclick=function(){
            var s=S(), before=s?(s.transactions||[]).length:0;
            var r=(typeof orig==='function')?orig.apply(this,arguments):null;
            try{
              var s2=S();
              if(s2&&(s2.transactions||[]).length>before&&window.__mfaWhoPick&&(s2.transactions[s2.transactions.length-1].type==='expense')){
                var tx=s2.transactions[s2.transactions.length-1];
                tx.by=window.__mfaWhoPick.email||'';
                tx.byName=window.__mfaWhoPick.name;
                persist();
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }

  /* ---------- 6) ليه فلوس البيت 0 ---------- */
  var _famCard=window.__mfaDailyFamilyCard;
  if(typeof _famCard==='function'){
    window.__mfaDailyFamilyCard=function(s){
      var out=_famCard.apply(this,arguments);
      try{
        out=out.replace('مصروف البيت الشهر ده 0 ج.م في 0 حركة',
          'مصروف البيت الشهر ده 0 ج.م — كل مصروف الشهر ده متسجل باسم فرد، وفلوس البيت بتحسب بس اللي متسجل على البيت نفسه');
      }catch(e){}
      return out;
    };
  }

  /* ---------- 8) أزرار عايمة مش بتغطي الأرقام + الشات صفحة كاملة ---------- */
  var css=document.createElement('style');
  css.textContent='#fabMain,#mfaVoiceBtn{transition:opacity .18s ease,transform .18s ease,visibility .18s ease}'
    +'body.mfa-fab-hide #fabMain{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transform:translateY(16px)!important}'
    +'@media(max-width:700px){#view{padding-bottom:104px}}';
  try{ document.head.appendChild(css); }catch(e){}
  var lastY=0, hidden=false;
  window.addEventListener('scroll',function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var open=document.body.classList.contains('fab-open');
    if(y>lastY+8&&y>90&&!open){ if(!hidden){ document.body.classList.add('mfa-fab-hide'); hidden=true; } }
    else if(y<lastY-8||y<90){ if(hidden){ document.body.classList.remove('mfa-fab-hide'); hidden=false; } }
    lastY=y;
  },{passive:true});

  function fullPage(p){
    if(!p||p.style.display==='none') return;
    if(window.innerWidth>700) return;
    p.style.right='0'; p.style.left='0'; p.style.bottom='0'; p.style.top='0';
    p.style.width='100%'; p.style.height='100%'; p.style.maxWidth='100%'; p.style.maxHeight='100%';
    p.style.borderRadius='0'; p.style.border='0'; p.style.zIndex='10001';
    p.style.display='flex'; p.style.flexDirection='column';
    var box=document.getElementById('floatChatBox'); if(box){ box.style.height='auto'; box.style.flex='1'; box.style.minHeight='0'; }
    var list=document.getElementById('fcList'); if(list){ list.style.maxHeight='none'; list.style.flex='1'; }
  }
  var _tfc=window.toggleFloatChat;
  if(typeof _tfc==='function'){
    window.toggleFloatChat=function(forceClose){
      var r=_tfc.apply(this,arguments);
      try{ fullPage(document.getElementById('floatChatPanel')); }catch(e){}
      return r;
    };
  }
  var _tfa=window.toggleFloatAI;
  if(typeof _tfa==='function'){
    window.toggleFloatAI=function(forceClose){
      var r=_tfa.apply(this,arguments);
      try{ fullPage(document.getElementById('floatAIPanel')); }catch(e){}
      return r;
    };
  }
})();
;

/* ---- block @5509 ---- */
/* ===== 7.9.51: متكرر بيتسجل لوحده + تنبيه نسخة جديدة + تصدير + بحث شغال ===== */
(function(){
  var RUNNING='1';
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function tstr(){try{return today();}catch(e){return new Date().toISOString().slice(0,10);}}
  function base(t){try{return toBase(t.amount,t.currency);}catch(e){return num(t.amount);}}

  /* ---------- 1) المصاريف المتكررة: بتتسجل مرة واحدة في الشهر ---------- */
  window.checkRecurring=function(){
    var s=S(); if(!s) return;
    s.recurring=s.recurring||[];
    var t0=tstr(), added=0, addedInc=0, moved=false;
    s.recurring.forEach(function(r){
      if(!r||r.active===false) return;
      var next=r.nextDate||r.startDate||t0, guard=0;
      while(next&&next<=t0&&guard<60){
        guard++;
        var w=(s.wallets||[]).filter(function(x){return x&&x.id===r.walletId;})[0];
        if(w&&num(r.amount)>0){
          var dup=(s.transactions||[]).some(function(t){ return t&&t.recurringId===r.id&&t.date===next; });
          if(!dup){
            var _inc=(r.kind==='income');
            var _pf=(typeof db!=='undefined'&&db&&db.profile)||{};
            s.transactions.push({id:(typeof uid==='function'?uid():('r'+Date.now())),type:(_inc?'income':'expense'),transfer:false,title:r.title||(_inc?'دخل متكرر':'مصروف متكرر'),
              amount:num(r.amount),currency:r.currency||w.currency||'EGP',walletId:r.walletId,toWalletId:null,
              category:r.category||(_inc?'راتب':'أخرى'),date:next,note:(_inc?'دخل متكرر تلقائي':'مصروف متكرر تلقائي'),recurringId:r.id,by:r.by||String(_pf.email||''),byName:r.byName||String(_pf.name||'')});
            if(_inc) addedInc++; else added++;
          }
        }
        var nx=(typeof advanceRecurring==='function')?advanceRecurring(next,r.freq,r.day):null;
        if(!nx||nx===next) break;
        next=nx; moved=true;
      }
      if(next&&next!==r.nextDate){ r.nextDate=next; moved=true; }
    });
    if(added||addedInc||moved){
      try{ persist(); }catch(e){}
      if(added||addedInc){
        var _bits=[]; if(addedInc) _bits.push(addedInc+' دخل متكرر'); if(added) _bits.push(added+' مصروف متكرر');
        try{ notifyUser('🔁 حركات متكررة','تم تسجيل '+_bits.join(' و')+' تلقائيًا'); }catch(e){}
        try{ toast('تم تسجيل '+_bits.join(' و')+' ✅'); }catch(e){}
      }
    }
  };

  /* تعديل بند متكرر */
  window.__mfaEditRecurring=function(id){
    var s=S(); if(!s) return;
    var r=(s.recurring||[]).filter(function(x){return x.id===id;})[0];
    if(!r) return;
    var wallets=(s.wallets||[]).map(function(w){ return [w.id,(w.potKey?('بوت: '):'')+String(w.name||'')]; });
    var cats=(typeof categoryList==='function'?categoryList():['أخرى']);
    var h='<div class="form-grid">'
      +'<label>اسم المصروف<input id="recTitle" class="field" value="'+esc(r.title||'')+'"></label>'
      +'<label>المبلغ<input id="recAmount" class="field" type="number" value="'+(num(r.amount)||'')+'"></label>'
      +'<label>من محفظة أو بوت<select id="recWallet" class="field">'+wallets.map(function(w){return '<option value="'+esc(w[0])+'"'+(w[0]===r.walletId?' selected':'')+'>'+esc(w[1])+'</option>';}).join('')+'</select></label>'
      +'<label>التصنيف<select id="recCategory" class="field">'+cats.map(function(c){return '<option value="'+esc(c)+'"'+(c===r.category?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></label>'
      +'<label>التكرار<select id="recFreq" class="field"><option value="monthly"'+(r.freq==='monthly'?' selected':'')+'>شهري</option><option value="weekly"'+(r.freq==='weekly'?' selected':'')+'>أسبوعي</option><option value="daily"'+(r.freq==='daily'?' selected':'')+'>يومي</option></select></label>'
      +'<label>يوم الاستحقاق (1-28)<input id="recDay" class="field" type="number" min="1" max="28" value="'+(num(r.day)||1)+'"></label>'
      +'<label>المرة الجاية<input id="recNext" class="field" type="date" value="'+esc(r.nextDate||tstr())+'"></label>'
      +'</div><button id="saveSimple" class="btn primary section">حفظ التعديل</button>';
    try{
      simpleModal('تعديل: '+String(r.title||'مصروف متكرر'),h,function(){
        var t=(document.getElementById('recTitle')||{}).value||'';
        var a=num((document.getElementById('recAmount')||{}).value);
        var w=(document.getElementById('recWallet')||{}).value;
        if(!t.trim()||!(a>0)||!w){ try{ toast('أكمل البيانات'); }catch(e){} return; }
        r.title=t.trim(); r.amount=a; r.walletId=w;
        r.category=(document.getElementById('recCategory')||{}).value||'أخرى';
        r.freq=(document.getElementById('recFreq')||{}).value||'monthly';
        r.day=Math.max(1,Math.min(28,num((document.getElementById('recDay')||{}).value)||1));
        var nx=(document.getElementById('recNext')||{}).value; if(nx) r.nextDate=nx;
        try{ closeModal(); }catch(e){}
        try{ persist(); }catch(e){}
        try{ render(); }catch(e){}
        try{ toast('اتحفظ التعديل ✅'); }catch(e){}
      });
    }catch(e){}
  };

  /* زر تعديل في القايمة */
  var _recSec=window.recurringSection;
  if(typeof _recSec==='function'){
    window.recurringSection=function(s){
      var out=_recSec.apply(this,arguments);
      try{
        out=String(out).replace(/<button class="btn small" data-toggle-recurring="([^"]+)">/g,
          function(m,id){ return '<button class="btn small" data-edit-recurring="'+id+'">تعديل</button>'+m; });
      }catch(e){}
      return out;
    };
  }
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-edit-recurring]'):null;
    if(!b) return;
    window.__mfaEditRecurring(b.getAttribute('data-edit-recurring'));
  },false);

  /* ---------- 2) تنبيه: فيه نسخة جديدة ---------- */
  function bar(ver){
    if(document.getElementById('mfaUpdBar')) return;
    var d=document.createElement('div');
    d.id='mfaUpdBar';
    d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(var(--barh,64px) + env(safe-area-inset-bottom) + 12px);z-index:10050;background:linear-gradient(135deg,#1754c8,#0e9aa7);color:#fff;border-radius:16px;padding:11px 13px;display:flex;align-items:center;gap:10px;box-shadow:0 14px 30px -12px rgba(10,30,60,.6);font-size:13px;font-weight:700';
    d.innerHTML='<span style="flex:1">🚀 فيه نسخة جديدة من التطبيق'+(ver?(' ('+esc(ver)+')'):'')+'</span><button id="mfaUpdBtn" style="background:#fff;color:#1754c8;border:0;border-radius:10px;padding:8px 14px;font-weight:800;font-family:inherit;font-size:13px">تحديث</button>';
    document.body.appendChild(d);
    d.querySelector('#mfaUpdBtn').onclick=function(){
      try{ d.remove(); }catch(e){}
      try{ if(window.__mfaUpdReloading) return; window.__mfaUpdReloading=1; }catch(e){}
      location.reload();
    };
  }
  window.__mfaVersionBar=bar;
  function checkVersion(){
    try{
      fetch('./build.json?cb='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
        var cur=window.__MFA_BUILD_ID||'';
        var b=(j&&j.build)||'';
        if(!b) return;
        if(b!==cur){ bar(b); }
        else { var ex=document.getElementById('mfaUpdBar'); if(ex) ex.remove(); }
      }).catch(function(){});
    }catch(e){}
  }
  try{
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistration().then(function(reg){
        if(!reg) return;
        reg.addEventListener('updatefound',function(){
          var nw=reg.installing;
          if(!nw) return;
          nw.addEventListener('statechange',function(){});
        });
      }).catch(function(){});
    }
  }catch(e){}
  setTimeout(checkVersion,6000);
  setInterval(checkVersion,10*60*1000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) checkVersion(); });

  /* ---------- 3) تصدير البيانات في ملف يفتح على الإكسل ---------- */
  window.__mfaExportAll=function(){
    var s=S(); if(!s) return;
    var rows=[];
    function q(v){ return '"'+String(v==null?'':v).replace(/"/g,'""')+'"'; }
    rows.push(['بيانات My Finance Assistant']);
    rows.push(['المساحة',s.name||'','التاريخ',tstr()]);
    rows.push([]);
    rows.push(['الحركات']);
    rows.push(['التاريخ','النوع','البيان','التصنيف','المبلغ','العملة','المحفظة','اللي صرف','ملاحظة']);
    (s.transactions||[]).slice().sort(function(a,b){return String(a.date||'').localeCompare(String(b.date||''));}).forEach(function(t){
      var w=(s.wallets||[]).filter(function(x){return x.id===t.walletId;})[0];
      rows.push([t.date||'', t.type==='income'?'دخل':t.type==='expense'?'مصروف':'تحويل', t.title||'', t.category||'', num(t.amount), t.currency||'', w?String(w.name||''):'', t.byName||t.by||'', t.note||'']);
    });
    rows.push([]);
    rows.push(['الميزانيات']);
    rows.push(['التصنيف','الحد الشهري']);
    (s.budgets||[]).forEach(function(b){ rows.push([b.category||'',num(b.limit)]); });
    rows.push([]);
    rows.push(['حدود صرف البيت']);
    rows.push(['الفترة','الحد']);
    var L=s.periodLimits||{};
    [['يومي',L.day],['أسبوعي',L.week],['شهري',L.month||s.houseBudget],['سنوي',L.year]].forEach(function(p){ rows.push([p[0],num(p[1])]); });
    rows.push([]);
    rows.push(['المحافظ']);
    rows.push(['الاسم','النوع','العملة','الرصيد الافتتاحي']);
    (s.wallets||[]).forEach(function(w){ rows.push([String(w.name||''),String(w.kind||''),String(w.currency||''),num(w.opening)]); });
    var csv='\ufeff'+rows.map(function(r){ return r.map(q).join(','); }).join('\n');
    var name='my-finance-'+tstr()+'.csv';
    try{ download(new Blob([csv],{type:'text/csv;charset=utf-8'}),name); toast('تم تنزيل الملف ✅ '+name); }
    catch(e){ toast('مش قادر أنزل الملف على المتصفح ده'); }
  };
  var _settings=window.settings;
  if(typeof _settings==='function'){
    window.settings=function(){
      var out=_settings.apply(this,arguments);
      try{
        var card='<div class="card section"><h3>📤 نزّل بياناتك في ملف</h3>'
          +'<p class="muted tiny">ملف واحد فيه كل حركاتك وميزانياتك ومحافظك — بينزل على الموبايل ويفتح على إكسل أو جوجل شيتس.</p>'
          +'<button class="btn primary" onclick="__mfaExportAll()">نزّل الملف (CSV)</button>'
          +'<p class="muted tiny" style="margin-top:6px">الملف بيتنزل في مجلد التنزيلات على تليفونك.</p></div>';
        out=String(out).replace('<div class="card section"><h3>حالة النسخة</h3>',card+'<div class="card section"><h3>حالة النسخة</h3>');
        if(out.indexOf('__mfaExportAll')<0) out=card+out;
      }catch(e){}
      return out;
    };
  }

  /* ---------- 4) البحث في الداشبورد ---------- */
  var _gs=window.globalSearch;
  window.globalSearch=function(q){
    var out=(typeof _gs==='function')?_gs.apply(this,arguments):[];
    try{
      if(!q||String(q).trim().length<2) return out;
      var s=S(); if(!s) return out;
      var lq=String(q).toLowerCase().trim();
      var seen={}; (out||[]).forEach(function(r){ seen[r.type+'|'+r.text]=1; });
      function add(type,text){ if(!seen[type+'|'+text]){ seen[type+'|'+text]=1; out.push({type:type,text:text}); } }
      (s.members||[]).forEach(function(m){
        var n=String(m.name||''), e=String(m.email||'');
        if(n.toLowerCase().indexOf(lq)>=0||e.toLowerCase().indexOf(lq)>=0){
          var spent=(s.transactions||[]).filter(function(t){ return t&&t.type==='expense'&&String(t.byName||'').trim()===n; }).reduce(function(a,t){return a+base(t);},0);
          add('فرد', n+(e?(' - '+e):' من غير حساب')+(spent?(' - صرف '+M(spent)):''));
        }
      });
      (s.wallets||[]).forEach(function(w){
        if(String(w.name||'').toLowerCase().indexOf(lq)>=0){
          var bal=0; try{ bal=walletBalance(s,w); }catch(e){ bal=num(w.opening); }
          add('محفظة', String(w.name||'')+' - الرصيد '+M(bal));
        }
      });
      (s.recurring||[]).forEach(function(r){
        if(String(r.title||'').toLowerCase().indexOf(lq)>=0) add('متكرر', String(r.title||'')+' - '+M(r.amount)+' - '+(r.active===false?'متوقف':'شغال'));
      });
      (s.budgets||[]).forEach(function(b){
        if(String(b.category||'').toLowerCase().indexOf(lq)>=0) add('ميزانية', String(b.category||'')+' - الحد '+M(b.limit));
      });
      var cats={}; (s.transactions||[]).forEach(function(t){ if(t&&t.category) cats[t.category]=1; });
      Object.keys(cats).forEach(function(c){
        if(c.toLowerCase().indexOf(lq)>=0){
          var tot=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&t.category===c;}).reduce(function(a,t){return a+base(t);},0);
          add('تصنيف', c+' - إجمالي المصروف عليه '+M(tot));
        }
      });
    }catch(e){}
    return out;
  };
  var _show=window.showSearch;
  if(typeof _show==='function'){
    window.showSearch=function(q){
      var r=_show.apply(this,arguments);
      try{
        var box=document.getElementById('searchResults');
        if(!box) return r;
        var list=window.globalSearch(q)||[];
        if(!q||String(q).trim().length<2){ return r; }
        var counts={};
        list.forEach(function(x){ counts[x.type]=(counts[x.type]||0)+1; });
        var parts=Object.keys(counts).map(function(k){ return counts[k]+' '+k; });
        var head='<div class="muted tiny" style="margin-bottom:6px">'+(list.length?('لقيت '+list.length+' نتيجة: '+parts.join(' · ')):'مفيش نتائج')+'</div>';
        box.innerHTML=head+(list.length?list.slice(0,40).map(function(x){ return '<div class="item"><span class="pill">'+esc(x.type)+'</span><span>'+esc(x.text)+'</span></div>'; }).join(''):'');
      }catch(e){}
      return r;
    };
  }

  /* أول ما التطبيق يفتح، اسأل لو فيه متكرر مستحق */
  setTimeout(function(){ try{ window.checkRecurring(); }catch(e){} },1500);
})();
;

/* ---- block @5764 ---- */
/* ===== 7.9.51: حفظ ميزانية الفرد + صاحب المصروف المتكرر + إشعار رسائل الشات جوّه التطبيق ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function S(){try{return current();}catch(e){return null;}}
  function myEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function myName(){try{return String((db.profile&&db.profile.name)||'');}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}

  /* ---------- 1) خانة ميزانية الفرد بقت بتحفظ ---------- */
  window.__mfaSetAllow=function(key,name){
    var s=S(); if(!s) return;
    var m=membersOf(s).filter(function(x){ return String(x.email||x.id)===String(key); })[0];
    if(!m){ try{ toast('مش لاقي العضو'); }catch(e){} return; }
    var label=String(name||m.name||'العضو');
    var html='<p class="muted tiny" style="margin:0 0 10px">اكتب المبلغ اللي مسموح لـ'+esc(label)+' يصرفه في الشهر. سيبها فاضية لو عايز تلغي الميزانية.</p>'
      +'<label>الميزانية الشهرية<input id="allowInput" class="field" type="number" inputmode="numeric" min="0" value="'+(num(m.allowance)||'')+'" placeholder="مثال: 8000"></label>'
      +'<button id="saveSimple" class="btn primary section">حفظ الميزانية</button>';
    try{
      simpleModal('ميزانية '+label+' الشهرية',html,function(){
        var el=document.getElementById('allowInput');
        var v=Math.max(0,num(el&&el.value));
        m.allowance=v;
        try{ persist(); }catch(e){}
        try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
        try{ closeModal(); }catch(e){}
        try{ render(); }catch(e){}
        try{ toast(v?('تم حفظ ميزانية '+label+' ✅'):'اتشالت الميزانية'); }catch(e){}
      });
    }catch(e){}
  };

  /* ---------- 7) صاحب المصروف المتكرر ---------- */
  window.__mfaRecWho=null;
  function whoChips(){
    var s=S(); if(!s) return '';
    var list=[{name:'البيت (مش باسم حد)',email:'',house:true}];
    membersOf(s).forEach(function(m){ list.push({name:String(m.name||'عضو'),email:String(m.email||'')}); });
    window.__mfaRecWhoList=list;
    var cur=window.__mfaRecWho||list[0];
    return '<div class="mfa-src" id="mfaRecWhoBox"><div class="mfa-src-q">مين اللي بيدفع البند ده؟</div><div class="mfa-src-chips">'
      + list.map(function(p,i){ return '<button type="button" class="mfa-src-chip'+((cur.name===p.name&&cur.email===p.email)?' on':'')+'" data-recwho="'+i+'">'+esc(p.name)+'</button>'; }).join('')
      + '</div><div class="mfa-src-note">لو اخترت البيت، المصروف بيتحسب على البيت مش على حد.</div></div>';
  }
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-recwho]'):null;
    if(!b) return;
    var i=Number(b.getAttribute('data-recwho'))||0;
    window.__mfaRecWho=window.__mfaRecWhoList[i]||null;
    var box=document.getElementById('mfaRecWhoBox');
    if(box){
      [].forEach.call(box.querySelectorAll('[data-recwho]'),function(c){ c.classList.remove('on'); });
      b.classList.add('on');
    }
  },false);

  var _nr=window.newRecurring;
  if(typeof _nr==='function'){
    window.newRecurring=function(){
      var out=_nr.apply(this,arguments);
      try{
        var save=document.getElementById('saveSimple');
        if(save&&!document.getElementById('mfaRecWhoBox')){
          window.__mfaRecWho=null;
          var holder=document.createElement('div');
          holder.innerHTML=whoChips();
          var box=holder.firstChild;
          save.parentNode.insertBefore(box,save);
          var orig=save.onclick;
          save.onclick=function(){
            var s=S(), before=s?(s.recurring||[]).length:0;
            var r=(typeof orig==='function')?orig.apply(this,arguments):null;
            try{
              var s2=S(); var pick=window.__mfaRecWho||window.__mfaRecWhoList[0];
              if(s2&&(s2.recurring||[]).length>before&&pick){
                var rec=s2.recurring[s2.recurring.length-1];
                rec.by=pick.email||''; rec.byName=pick.name;
                (s2.transactions||[]).forEach(function(t){ if(t&&t.recurringId===rec.id&&!t.byName){ t.by=pick.email||''; t.byName=pick.name; } });
                persist();
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }
  /* وصاحب البند يظهر في شاشة التعديل */
  var _edit=window.__mfaEditRecurring;
  if(typeof _edit==='function'){
    window.__mfaEditRecurring=function(id){
      var s=S();
      var r=(s&&s.recurring||[]).filter(function(x){return x.id===id;})[0];
      var out=_edit.apply(this,arguments);
      try{
        if(r){
          var save=document.getElementById('saveSimple');
          if(save&&!document.getElementById('mfaRecWhoBox')){
            window.__mfaRecWhoList=[{name:'البيت (مش باسم حد)',email:''}].concat(membersOf(s).map(function(m){ return {name:String(m.name||'عضو'),email:String(m.email||'')}; }));
            window.__mfaRecWho=window.__mfaRecWhoList.filter(function(p){ return p.email===String(r.by||'')&&p.name===String(r.byName||''); })[0]||window.__mfaRecWhoList[0];
            var holder=document.createElement('div'); holder.innerHTML=whoChips();
            save.parentNode.insertBefore(holder.firstChild,save);
            var orig=save.onclick;
            save.onclick=function(){
              var res=(typeof orig==='function')?orig.apply(this,arguments):null;
              try{ var pick=window.__mfaRecWho||window.__mfaRecWhoList[0]; r.by=pick.email||''; r.byName=pick.name; persist(); }catch(e){}
              return res;
            };
          }
        }
      }catch(e){}
      return out;
    };
  }

  /* ---------- إشعار رسائل الشات جوّه التطبيق ---------- */
  function keyMe(){ return myEmail()||'me'; }
  function isMine(m){ var em=myEmail(); if(!m) return true; if(em&&String(m.whoEmail||'').toLowerCase()===em) return true; if(!String(m.whoEmail||'')&&myName()&&String(m.who||'')===myName()) return true; return false; }
  function unreadList(s){
    var msgs=(s&&s.familyChat)||[];
    var seen=(s.chatSeen||{})[keyMe()]||'';
    var idx=-1;
    if(seen){ for(var i=0;i<msgs.length;i++){ if(msgs[i]&&msgs[i].id===seen){ idx=i; break; } } }
    return msgs.slice(idx+1).filter(function(m){ return m&&!isMine(m); });
  }
  var _chatCss=document.createElement('style');
  _chatCss.textContent='#floatChatBtn.mfa-unread{background:#e11d48!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 24px -10px rgba(225,29,72,.9)!important}'
    +'#floatChatBtn.mfa-unread svg{stroke:#fff!important}'
    +'.bb-item.mfa-unread{color:#e11d48!important}'
    +'.bb-item.mfa-unread .ico svg{stroke:#e11d48!important}'
    +'.bb-item.mfa-unread .lbl{color:#e11d48!important;font-weight:800}';
  try{ document.head.appendChild(_chatCss); }catch(e){}
  function paintBadge(n){
    try{
      var nav=document.querySelector('#bottomBar .bb-item[data-page="family"]')||document.querySelector('.bb-item[data-page="family"]');
      if(nav) nav.classList.toggle('mfa-unread',n>0);
    }catch(e){}
    try{ if(window.__mfaChatPaint) window.__mfaChatPaint(); }catch(e){}
    try{
      var btn=document.getElementById('floatChatBtn');
      if(!btn) return;
      btn.classList.toggle('mfa-unread',n>0);
      var b=document.getElementById('mfaChatBadge');
      if(!n){ if(b) b.remove(); return; }
      if(!b){
        b=document.createElement('span');
        b.id='mfaChatBadge';
        b.style.cssText='position:absolute;top:-4px;right:-4px;min-width:19px;height:19px;border-radius:99px;background:#e11d48;color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;padding:0 5px;box-shadow:0 2px 6px rgba(0,0,0,.25)';
        if(getComputedStyle(btn).position==='static') btn.style.position='relative';
        btn.appendChild(b);
      }
      b.textContent=String(n);
    }catch(e){}
  }
  function incomingUnread(s){
    var em=myEmail();
    return ((s&&s.familyChat)||[]).filter(function(m){ return m && String(m.whoEmail||'').toLowerCase()!==em; });
  }
  window.__mfaChatSyncBell=function(){
    var s=S(); if(!s) return 0;
    var n=0; try{ n=window.__mfaChatUnread?window.__mfaChatUnread():0; }catch(e){ n=0; }
    paintBadge(n);
    try{
      if(n>0){
        db.notifications=db.notifications||[];
        var have={}; db.notifications.forEach(function(x){ if(x&&x.id) have[x.id]=1; });
        var fresh=incomingUnread(s).filter(function(m){ return m&&m.id&&!have['chat-'+m.id]; }).slice(-5);
        var changed=false;
        fresh.forEach(function(m){
          db.notifications.unshift({id:'chat-'+m.id,title:'💬 رسالة من '+String(m.who||'حد في العيلة'),body:String(m.text||'').slice(0,140),time:m.time||new Date().toLocaleString('en-GB'),read:false});
          changed=true;
        });
        if(changed){ db.notifications=db.notifications.slice(0,50); try{ persist(); }catch(e){} }
      }
    }catch(e){}
    return n;
  };
  function markSeen(){
    try{ if(window.__mfaChatMarkRead) window.__mfaChatMarkRead(); }catch(e){}
    try{
      db.notifications=(db.notifications||[]).filter(function(n){ return !(n&&String(n.id||'').indexOf('chat-')===0); });
      persist();
    }catch(e){}
    paintBadge(0);
  }
  window.__mfaChatMarkSeen=markSeen;
  var _tfc=window.toggleFloatChat;
  if(typeof _tfc==='function'){
    window.toggleFloatChat=function(forceClose){
      var r=_tfc.apply(this,arguments);
      try{
        var p=document.getElementById('floatChatPanel');
        if(p&&p.style.display!=='none') markSeen();
      }catch(e){}
      return r;
    };
  }
  var _goPage=window.goPage;
  if(typeof _goPage==='function'){
    window.goPage=function(p){
      var r=_goPage.apply(this,arguments);
      /* 7.9.51: فتح صفحة العيلة مش معناه إنه قري الشات */

      return r;
    };
  }
  setInterval(function(){ try{ window.__mfaChatSyncBell(); }catch(e){} },5000);
  setTimeout(function(){ try{ window.__mfaChatSyncBell(); }catch(e){} },2500);
})();
;

/* ---- block @5977 ---- */
/* ===== 7.9.51: الجمعية + حالة المزامنة + اختصار الشاشة الرئيسية ===== */
(function(){
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function mk(){try{return monthKey();}catch(e){return new Date().toISOString().slice(0,7);}}
  function uid2(){try{return uid();}catch(e){return 'g'+Date.now()+Math.floor(Math.random()*999);} }
  function addMonths(key,n){
    var p=String(key||mk()).split('-'); var y=Number(p[0])||new Date().getFullYear(), m=(Number(p[1])||1)-1+n;
    var d=new Date(y,m,1);
    return {key:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'), label:MONTHS[d.getMonth()]+' '+d.getFullYear()};
  }

  /* ---------- الجمعية ---------- */
  function rounds(g){
    var out=[];
    for(var i=0;i<num(g.count);i++){
      var mo=addMonths(g.startMonth,i);
      var who=(g.people||[])[i]||'—';
      out.push({n:i+1,key:mo.key,label:mo.label,who:who,paid:!!(g.paid&&g.paid[mo.key])});
    }
    return out;
  }
  function gamCard(s,g){
    var rs=rounds(g), nowKey=mk();
    var current=rs.filter(function(r){return r.key===nowKey;})[0];
    var rows=rs.map(function(r){
      var isNow=(r.key===nowKey);
      return '<div class="cmp-why" style="'+(isNow?'background:rgba(37,99,235,.06)':'')+'"><b>'+esc(r.label)+'</b>'
        +'<span class="tiny muted">يقبض: '+esc(r.who)+'</span>'
        +'<b class="'+(r.paid?'positive':'')+'">'+(r.paid?'اتدفع ✓':(isNow?'دور الشهر ده':''))+'</b></div>';
    }).join('');
    var pot=0; try{ var w=(s.wallets||[]).filter(function(x){return x.potKey==='gam:'+g.id;})[0]; if(w) pot=walletBalance(s,w); }catch(e){}
    var canPay=current&&!current.paid;
    return '<div class="item" style="display:block"><div class="row between wrap"><b>🤝 جمعية '+esc(g.name)+'</b><span class="pill">'+num(g.count)+' أفراد</span></div>'
      +'<small class="muted" style="display:block;margin:4px 0 8px">كل واحد بيدفع '+M(g.amount)+' في الشهر · القبض يوم '+num(g.payDay||1)+' · بدأت '+esc(addMonths(g.startMonth,0).label)+' · اللي في المحفظة '+M(pot)+'</small>'
      +rows
      +'<div class="row wrap" style="gap:6px;margin-top:10px">'
      +(canPay?'<button class="btn small primary" onclick="__mfaGam3eyaPay(\''+g.id+'\')">سجلت دفعتي الشهر ده</button>':'<span class="muted tiny">مفيش دفعة مستحقة الشهر ده</span>')
      +'<button class="btn small" onclick="__mfaNewGam3eya(\''+g.id+'\')">تعديل</button>'
      +'<button class="btn small danger" onclick="__mfaDelGam3eya(\''+g.id+'\')">حذف</button></div></div>';
  }
  window.__mfaGam3eyaCard=function(s){
    s=s||S(); if(!s) return '';
    var list=(s.gam3eya||[]).filter(Boolean);
    var head='<div class="row between wrap"><div><b>🤝 الجمعية</b><div class="muted tiny">كل واحد بيدفع مبلغ كل شهر، وواحد بس بيقبض في الشهر — الدفعات بتتسجل تحويل لمحفظة الجمعية، مش مصروف.</div></div>'
      +'<button class="btn primary" onclick="__mfaNewGam3eya()">＋ جمعية</button></div>';
    if(!list.length) return '<div class="card section">'+head+'<p class="muted tiny" style="margin-top:8px">لسه مفيش جمعية. اعمل واحدة، واكتب أسماء الأفراد بالترتيب اللي هيقبضوا بيه.</p></div>';
    return '<div class="card section">'+head+'<div class="list" style="margin-top:10px">'+list.map(function(g){return gamCard(s,g);}).join('')+'</div></div>';
  };
  window.__mfaNewGam3eya=function(id){
    var s=S(); if(!s) return;
    s.gam3eya=s.gam3eya||[];
    var g=id?s.gam3eya.filter(function(x){return x.id===id;})[0]:null;
    var html='<div class="form-grid">'
      +'<label>اسم الجمعية<input id="gamName" class="field" value="'+esc(g?g.name:'')+'" placeholder="جمعية الشغل / جمعية الحبايب"></label>'
      +'<label>المبلغ الشهري لكل فرد<input id="gamAmount" class="field" type="number" value="'+(g?num(g.amount):'')+'" placeholder="500"></label>'
      +'<label>عدد الأفراد (الشهور)<input id="gamCount" class="field" type="number" min="2" max="36" value="'+(g?num(g.count):6)+'"></label>'
      +'<label>يوم القبض في الشهر (1-28)<input id="gamDay" class="field" type="number" min="1" max="28" value="'+(g?num(g.payDay):5)+'"></label>'
      +'<label>شهر البداية<input id="gamStart" class="field" type="month" value="'+esc(g?g.startMonth:mk())+'"></label>'
      +'</div>'
      +'<label style="display:block;margin-top:10px">أسماء الأفراد بالترتيب (كل اسم في سطر، الأول يقبض أول شهر)<textarea id="gamPeople" class="field" rows="6" placeholder="أحمد\nمنى\nيوسف">'+esc(g?(g.people||[]).join('\n'):'')+'</textarea></label>'
      +'<button id="saveSimple" class="btn primary section">حفظ الجمعية</button>';
    try{
      simpleModal(g?'تعديل الجمعية':'جمعية جديدة',html,function(){
        var name=((document.getElementById('gamName')||{}).value||'').trim();
        var amount=num((document.getElementById('gamAmount')||{}).value);
        var count=Math.max(2,Math.min(36,num((document.getElementById('gamCount')||{}).value)||6));
        var day=Math.max(1,Math.min(28,num((document.getElementById('gamDay')||{}).value)||5));
        var start=(document.getElementById('gamStart')||{}).value||mk();
        var people=String((document.getElementById('gamPeople')||{}).value||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);
        if(!name||!(amount>0)){ try{ toast('اكتب الاسم والمبلغ'); }catch(e){} return; }
        if(!people.length){ try{ toast('اكتب أسماء الأفراد'); }catch(e){} return; }
        if(g){ g.name=name; g.amount=amount; g.count=count; g.payDay=day; g.startMonth=start; g.people=people; }
        else { s.gam3eya.push({id:uid2(),name:name,amount:amount,count:count,payDay:day,startMonth:start,people:people,paid:{},active:true}); }
        try{ closeModal(); }catch(e){}
        try{ persist(); }catch(e){}
        try{ render(); }catch(e){}
        try{ toast('اتحفظت الجمعية ✅'); }catch(e){}
      });
    }catch(e){}
  };
  window.__mfaDelGam3eya=function(id){
    var s=S(); if(!s) return;
    if(!confirm('تحذف الجمعية دي؟ الدفعات اللي اتسجلت هتفضل في الحركات.')) return;
    s.gam3eya=(s.gam3eya||[]).filter(function(x){return x.id!==id;});
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
  };
  window.__mfaGam3eyaPay=function(id){
    var s=S(); if(!s) return;
    var g=(s.gam3eya||[]).filter(function(x){return x.id===id;})[0]; if(!g) return;
    var wallets=(s.wallets||[]).filter(function(w){return w&&!w.potKey;}).map(function(w){return [w.id,String(w.name||'')];});
    if(!wallets.length){ try{ toast('أضف محفظة الأول'); }catch(e){} return; }
    var html='<p class="muted tiny" style="margin:0 0 10px">هيتسجل تحويل '+M(g.amount)+' من محفظتك لمحفظة الجمعية — مش مصروف ومش بيقلل رقم اليوم.</p>'
      +'<label>من محفظة<select id="gamFrom" class="field">'+wallets.map(function(w){return '<option value="'+esc(w[0])+'">'+esc(w[1])+'</option>';}).join('')+'</select></label>'
      +'<button id="saveSimple" class="btn primary section">تأكيد الدفعة</button>';
    try{
      simpleModal('دفعة جمعية '+g.name,html,function(){
        var fromId=(document.getElementById('gamFrom')||{}).value;
        var w=(s.wallets||[]).filter(function(x){return x.id===fromId;})[0];
        if(!w) return;
        var pot=null;
        try{ pot=ensureSavingsWallet(s,'جمعية '+g.name); }catch(e){}
        if(!pot){ try{ toast('مش قادر أعمل محفظة الجمعية'); }catch(e){} return; }
        s.transactions=s.transactions||[];
        s.transactions.push({id:uid2(),type:'transfer',title:'دفعة جمعية '+g.name,category:'جمعية',amount:num(g.amount),currency:w.currency||'EGP',walletId:w.id,toWalletId:pot.id,date:(typeof today==='function'?today():new Date().toISOString().slice(0,10)),note:'دفعة جمعية - تحويل داخلي'});
        g.paid=g.paid||{}; g.paid[mk()]=true;
        try{ closeModal(); }catch(e){}
        try{ persist(); }catch(e){}
        try{ render(); }catch(e){}
        try{ toast('اتسجلت دفعة '+M(g.amount)+' ✅'); }catch(e){}
      });
    }catch(e){}
  };
  var _goals=window.goals;
  if(typeof _goals==='function'){
    window.goals=function(){
      var out=_goals.apply(this,arguments);
      try{ return window.__mfaGam3eyaCard(S())+out; }catch(e){ return out; }
    };
  }
  /* تنبيه القسط قبل ميعاده */
  var _ga=window.getAlerts;
  if(typeof _ga==='function'){
    window.getAlerts=function(s){
      var out=_ga.apply(this,arguments)||[];
      try{
        var list=(s&&s.gam3eya)||[], t=new Date(), day=t.getDate(), k=mk();
        list.forEach(function(g){
          if(!g||g.active===false) return;
          if(g.paid&&g.paid[k]) return;
          var d=num(g.payDay)||1, diff=d-day;
          if(diff>=0&&diff<=3) out.push({type:'warn',text:'💸 جمعية '+g.name+': القسط مستحق يوم '+d+' — '+M(g.amount)});
        });
      }catch(e){}
      return out;
    };
  }

  /* ---------- حالة المزامنة ---------- */
  function chip(kind,text){
    var el=document.getElementById('mfaSyncChip');
    if(!el){
      el=document.createElement('div'); el.id='mfaSyncChip';
      el.style.cssText='position:fixed;left:12px;bottom:calc(var(--barh,64px) + env(safe-area-inset-bottom) + 12px);z-index:10040;font-size:11.5px;font-weight:700;padding:6px 11px;border-radius:99px;display:none;box-shadow:0 8px 18px -12px rgba(0,0,0,.5)';
      document.body.appendChild(el);
    }
    if(!text){ el.style.display='none'; return; }
    el.textContent=text; el.style.display='block';
    try{ if(window.__MFA_setCloudStatus) window.__MFA_setCloudStatus(text, kind==='ok'?'green':kind==='err'?'red':'gold'); }catch(e){}
    if(kind==='ok'){ el.style.background='#0c8f66'; el.style.color='#fff'; }
    else if(kind==='wait'){ el.style.background='#b45309'; el.style.color='#fff'; }
    else if(kind==='err'){ el.style.background='#b91c1c'; el.style.color='#fff'; }
    else { el.style.background='#374151'; el.style.color='#fff'; }
  }
  var hideT=null;
  window.__mfaSyncUpdate=function(pending,err){
    try{
      if(hideT){ clearTimeout(hideT); hideT=null; }
      if(!navigator.onLine){ chip('off','📴 أوفلاين — كل حاجة بتتسجل على جهازك وهتروح لوحدها'); return; }
      if(pending>0){ chip('wait','⏳ بانتظار المزامنة ('+pending+')'); return; }
      if(err){ chip('err','⚠️ المزامنة ما نجحتش — بياناتك محفوظة على جهازك'); return; }
      chip('ok','✓ اتزامن');
      hideT=setTimeout(function(){ if(navigator.onLine&&!(window.__mfaPendingWrites>0)) chip('',''); },2500);
    }catch(e){}
  };
  window.addEventListener('online',function(){ try{ window.__mfaSyncUpdate(window.__mfaPendingWrites||0,null); }catch(e){} });
  window.addEventListener('offline',function(){ try{ window.__mfaSyncUpdate(0,null); }catch(e){} });
  if(!navigator.onLine) setTimeout(function(){ chip('off','📴 أوفلاين — كل حاجة بتتسجل على جهازك وهتروح لوحدها'); },2000);

  /* ---------- اختصار الشاشة الرئيسية ---------- */
  function doShortcut(){
    var q=String(location.search||'');
    try{ history.replaceState({},'',location.pathname); }catch(e){}
    if(q.indexOf('add=expense')>=0){ try{ newTx(); }catch(e){} }
    else if(q.indexOf('open=chat')>=0){ try{ goPage('family'); setTimeout(function(){ try{ toggleFloatChat(); }catch(e){} },300); }catch(e){} }
  }
  (function(){
    var q=String(location.search||'');
    if(q.indexOf('add=expense')<0&&q.indexOf('open=chat')<0) return;
    var tries=0;
    var t=setInterval(function(){
      tries++;
      if(window.__MFA_appShown){ clearInterval(t); doShortcut(); }
      if(tries>60) clearInterval(t);
    },500);
  })();
})();
;

/* ---- block @6171 ---- */
/* ===== 7.9.51: شات زي واتساب - رد / تفاعل / تحويل / نسخ ===== */
(function(){
  var EMOJI=['👍','❤️','😂','😮','😢','🙏'];
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function S(){try{return current();}catch(e){return null;}}
  function myEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function myName(){try{return String((db.profile&&db.profile.name)||'');}catch(e){return '';}}
  function meKey(){return myEmail()||myName()||'me';}
  function msgById(id){
    var s=S(); if(!s) return null;
    return (s.familyChat||[]).filter(function(m){return m&&m.id===id;})[0]||null;
  }
  function isMine(m){ var em=myEmail(); if(!m) return false; if(em&&String(m.whoEmail||'').toLowerCase()===em) return true; if(!String(m.whoEmail||'')&&myName()&&String(m.who||'')===myName()) return true; return false; }

  /* ---------- شكل الفقاعة: رد + محوّل + تفاعلات ---------- */
  var _cb=window.chatBubble;
  if(typeof _cb==='function'){
    window.chatBubble=function(c){
      var out=_cb.apply(this,arguments);
      try{
        if(!c||c.type==='system'||!c.id) return out;
        var html=String(out);
        /* علّم الفقاعة بالـ id */
        var openTag='<div style="display:flex;gap:8px;max-width:88%;';
        if(html.indexOf(openTag)===0){
          html='<div data-cid="'+esc(c.id)+'" style="display:flex;gap:8px;max-width:88%;'+html.slice(openTag.length);
        }
        /* اقتباس الرد + علامة التحويل بعد اسم الكاتب */
        var anchor='</b>';
        var i=html.indexOf('<b style="font-size:12px">');
        if(i>=0){
          var j=html.indexOf(anchor,i);
          if(j>0){
            var ins='';
            if(c.replyTo&&c.replyTo.id){
              ins+='<div style="border-right:3px solid var(--blue);background:rgba(37,99,235,.10);border-radius:8px;padding:5px 8px;margin:5px 0 2px;font-size:11.5px"><b style="font-size:11px">'+esc(c.replyTo.who||'رسالة')+'</b><div style="opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px">'+esc(String(c.replyTo.text||'').slice(0,80))+'</div></div>';
            }
            if(c.forwarded) ins+='<div style="font-size:11px;color:var(--muted2,#888);margin:3px 0 0">↪ محوّل'+(c.fwdFrom?(' من '+esc(c.fwdFrom)):'')+'</div>';
            html=html.slice(0,j+anchor.length)+ins+html.slice(j+anchor.length);
          }
        }
        /* التفاعلات تحت الرسالة */
        var reacts=c.reactions||{};
        var keys=Object.keys(reacts).filter(function(k){return reacts[k];});
        if(keys.length){
          var counts={}; keys.forEach(function(k){ var e=reacts[k]; counts[e]=(counts[e]||0)+1; });
          var chips=Object.keys(counts).map(function(e){ return '<span style="background:var(--panel2);border:1px solid var(--line);border-radius:99px;padding:1px 7px;font-size:11.5px">'+e+(counts[e]>1?(' '+counts[e]):'')+'</span>'; }).join('');
          var tAnchor='<small class="muted" style="font-size:10px;';
          var ti=html.indexOf(tAnchor);
          if(ti>0) html=html.slice(0,ti)+'<div style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap">'+chips+'</div>'+html.slice(ti);
        }
        return html;
      }catch(e){ return out; }
    };
  }

  /* ---------- الضغط الطويل ---------- */
  var pressTimer=null, longPressed=false, pressAt=0;
  function findBubble(el){ while(el&&el!==document.body){ if(el.getAttribute&&el.getAttribute('data-cid')) return el; el=el.parentNode; } return null; }
  document.addEventListener('touchstart',function(e){
    var b=findBubble(e.target);
    if(!b) return;
    longPressed=false;
    clearTimeout(pressTimer);
    pressTimer=setTimeout(function(){ longPressed=true; pressAt=Date.now(); openSheet(b.getAttribute('data-cid')); },450);
  },{passive:true});
  ['touchend','touchmove','touchcancel','scroll'].forEach(function(ev){
    document.addEventListener(ev,function(){ clearTimeout(pressTimer); },{passive:true});
  });
  document.addEventListener('contextmenu',function(e){
    var b=findBubble(e.target);
    if(!b) return;
    e.preventDefault(); openSheet(b.getAttribute('data-cid'));
  });
  document.addEventListener('click',function(e){
    if(longPressed&&(Date.now()-pressAt)<900&&findBubble(e.target)){ try{ e.preventDefault(); e.stopPropagation(); }catch(x){} }
    longPressed=false;
  },true);

  /* ---------- شيت الاختيارات ---------- */
  function closeSheet(){ var el=document.getElementById('mfaMsgSheet'); if(el) el.remove(); }
  function openSheet(id){
    var m=msgById(id); if(!m) return;
    closeSheet();
    var wrap=document.createElement('div');
    wrap.id='mfaMsgSheet';
    wrap.style.cssText='position:fixed;inset:0;z-index:10060;background:rgba(10,20,40,.45);display:flex;align-items:flex-end';
    var mine=isMine(m);
    var rk=meKey();
    var cur=(m.reactions||{})[rk]||'';
    wrap.innerHTML='<div style="width:100%;background:var(--panel);border-radius:20px 20px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.25)">'
      +'<div style="font-size:12px;color:var(--muted2,#888);margin-bottom:8px">'+esc(m.who||'رسالة')+': '+esc(String(m.text||'').slice(0,60))+'</div>'
      +'<div style="display:flex;gap:8px;justify-content:space-between;margin-bottom:12px">'
      + EMOJI.map(function(e){ return '<button data-react="'+e+'" style="flex:1;font-size:22px;background:'+(cur===e?'rgba(37,99,235,.18)':'var(--panel2)')+';border:1px solid var(--line);border-radius:12px;padding:8px 0;cursor:pointer">'+e+'</button>'; }).join('')
      +'</div>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
      +'<button data-act="reply" class="btn">↩ رد</button>'
      +'<button data-act="forward" class="btn">↪ تحويل</button>'
      +'<button data-act="copy" class="btn">📋 نسخ</button>'
      +'<button data-act="close" class="btn">إلغاء</button>'
      +'</div></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click',function(e){
      if(e.target===wrap){ closeSheet(); return; }
      var r=e.target.closest?e.target.closest('[data-react]'):null;
      if(r){ setReaction(m.id,r.getAttribute('data-react')); closeSheet(); return; }
      var a=e.target.closest?e.target.closest('[data-act]'):null;
      if(!a) return;
      var act=a.getAttribute('data-act');
      closeSheet();
      if(act==='reply') startReply(m);
      else if(act==='copy') copyMsg(m);
      else if(act==='forward') forwardSheet(m);
    });
  }

  function setReaction(id,emoji){
    var s=S(), m=msgById(id); if(!s||!m) return;
    m.reactions=m.reactions||{};
    var k=meKey();
    if(m.reactions[k]===emoji) delete m.reactions[k]; else m.reactions[k]=emoji;
    try{ persist(); }catch(e){}
    try{ if(window.firebaseSendFamilyChatMsg) window.firebaseSendFamilyChatMsg(m); }catch(e){}
    try{ render(); }catch(e){}
    try{ if(window.renderFloatChat) window.renderFloatChat(); }catch(e){}
  }
  function copyMsg(m){
    var txt=String(m.text||'');
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ toast('اتنسخت ✅'); },function(){ fallbackCopy(txt); }); }
      else fallbackCopy(txt);
    }catch(e){ fallbackCopy(txt); }
  }
  function fallbackCopy(txt){
    try{
      var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('اتنسخت ✅');
    }catch(e){ toast('مش قادر أنسخ على المتصفح ده'); }
  }

  /* ---------- الرد ---------- */
  window.__mfaReplyTo=null;
  function replyStrip(){
    var el=document.getElementById('mfaReplyStrip');
    var r=window.__mfaReplyTo;
    if(!r){ if(el) el.remove(); return; }
    if(!el){
      el=document.createElement('div'); el.id='mfaReplyStrip';
      el.style.cssText='position:fixed;left:10px;right:10px;bottom:calc(var(--barh,64px) + env(safe-area-inset-bottom) + 76px);z-index:10050;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 10px 24px -16px rgba(0,0,0,.5)';
      document.body.appendChild(el);
    }
    el.innerHTML='<div style="border-right:3px solid var(--blue);padding-right:8px;flex:1;min-width:0"><b style="font-size:11.5px">بترد على '+esc(r.who||'رسالة')+'</b><div style="font-size:11px;color:var(--muted2,#888);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(String(r.text||'').slice(0,80))+'</div></div><button id="mfaReplyCancel" style="background:transparent;border:0;font-size:18px;color:var(--muted2,#888);cursor:pointer">✕</button>';
    el.querySelector('#mfaReplyCancel').onclick=function(){ window.__mfaReplyTo=null; replyStrip(); };
  }
  function startReply(m){
    window.__mfaReplyTo={id:m.id,who:m.who||'رسالة',text:String(m.text||'')};
    replyStrip();
    var inp=document.getElementById('floatChatInput')||document.getElementById('famInput');
    if(inp){ try{ inp.focus(); }catch(e){} }
  }
  /* نلزق الرد وأول وقت للرسالة الجديدة */
  function attachToLastSend(){
    var s=S(); if(!s) return;
    var list=s.familyChat||[];
    var mine=list.filter(function(m){ return m&&isMine(m); });
    var last=mine[mine.length-1];
    if(!last) return;
    if(!last.clientMs) last.clientMs=Date.now();
    if(window.__mfaReplyTo){ last.replyTo={id:window.__mfaReplyTo.id,who:window.__mfaReplyTo.who,text:String(window.__mfaReplyTo.text||'').slice(0,200)}; window.__mfaReplyTo=null; replyStrip(); }
    try{ persist(); }catch(e){}
  }
  ['sendFamilyMsg','floatSendChat'].forEach(function(fn){
    var orig=window[fn];
    if(typeof orig!=='function') return;
    window[fn]=function(){
      var out=orig.apply(this,arguments);
      try{ attachToLastSend(); }catch(e){}
      return out;
    };
  });

  /* ---------- التحويل ---------- */
  function forwardSheet(m){
    var s=S(); if(!s) return;
    var members=(s.members||[]).filter(function(x){ return x && String(x.email||'').toLowerCase()!==myEmail(); });
    closeSheet();
    var wrap=document.createElement('div');
    wrap.id='mfaMsgSheet';
    wrap.style.cssText='position:fixed;inset:0;z-index:10060;background:rgba(10,20,40,.45);display:flex;align-items:flex-end';
    wrap.innerHTML='<div style="width:100%;background:var(--panel);border-radius:20px 20px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom))">'
      +'<div style="font-weight:700;margin-bottom:10px">تحويل الرسالة إلى</div>'
      +'<div style="display:flex;flex-direction:column;gap:8px">'
      +'<button data-fw="family" class="btn primary">شات العيلة</button>'
      + members.map(function(x,i){ return '<button data-fw="'+i+'" class="btn">'+esc(String(x.name||x.email||'عضو'))+' (خاص)</button>'; }).join('')
      +'<button data-fw="cancel" class="btn">إلغاء</button>'
      +'</div></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click',function(e){
      if(e.target===wrap){ closeSheet(); return; }
      var b=e.target.closest?e.target.closest('[data-fw]'):null; if(!b) return;
      var v=b.getAttribute('data-fw');
      closeSheet();
      if(v==='cancel') return;
      if(v==='family') doForwardFamily(m);
      else doForwardMember(m,members[Number(v)]);
    });
  }
  function fwdText(m){ return '↪ محوّل من '+(m.who||'عضو')+':\n'+String(m.text||''); }
  function doForwardFamily(m){
    var s=S(); if(!s) return;
    s.familyChat=s.familyChat||[];
    var msg={id:(typeof uid==='function'?uid():'f'+Date.now()),who:myName()||'أنت',whoEmail:myEmail(),photo:'',text:fwdText(m),time:new Date().toLocaleString('en-GB'),type:'text',forwarded:true,fwdFrom:String(m.who||''),clientMs:Date.now()};
    s.familyChat.push(msg);
    try{ persist(); }catch(e){}
    try{ if(window.firebaseSendFamilyChatMsg) window.firebaseSendFamilyChatMsg(msg); }catch(e){}
    try{ render(); }catch(e){}
    try{ if(window.renderFloatChat) window.renderFloatChat(); }catch(e){}
    toast('اتحوّلت لشات العيلة ✅');
  }
  function doForwardMember(m,mem){
    var s=S(); if(!s||!mem) return;
    var em=String(mem.email||'').toLowerCase();
    s.directMessages=s.directMessages||[];
    var dm=s.directMessages.filter(function(d){ return d && String(d.withEmail||'').toLowerCase()===em; })[0];
    if(!dm){ dm={id:(typeof uid==='function'?uid():'d'+Date.now()),withEmail:em,withName:String(mem.name||mem.email||'عضو'),messages:[]}; s.directMessages.push(dm); }
    dm.messages=dm.messages||[];
    dm.messages.push({id:(typeof uid==='function'?uid():'m'+Date.now()),from:myName()||'أنت',text:fwdText(m),time:new Date().toLocaleString('en-GB'),forwarded:true});
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
    toast('اتحوّلت لـ'+String(mem.name||mem.email||'العضو')+' ✅');
  }
})();
;

/* ---- block @6406 ---- */
/* ===== 7.9.51: البيت في فورم المصروف + صلاحيات الميزانية + أرقام متسقة ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function myEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}
  function amOwner(s){ try{ return !!(window.isOwner&&window.isOwner(s)); }catch(e){ return true; } }

  /* ---- 1) "البيت" كاختيار في مين صرف ---- */
  window.__mfaWhoPaint=function(){
    var s=S(); if(!s) return;
    var box=document.getElementById('mfaWhoBox'); if(!box) return;
    var type=(document.getElementById('txType')||{}).value;
    box.style.display=(type==='expense')?'block':'none';
    if(type!=='expense') return;
    var chips=document.getElementById('mfaWhoChips'); if(!chips) return;
    var me=membersOf(s).filter(function(x){ return myEmail()&&String(x.email||'').toLowerCase()===myEmail(); })[0];
    var list=[{name:'البيت (مش باسم حد)',email:'',house:true}];
    membersOf(s).forEach(function(m){
      list.push({name:String(m.name||'عضو'),email:String(m.email||''),house:false});
    });
    window.__mfaWhoList=list;
    var cur=window.__mfaWhoPick;
    var ok=cur&&list.some(function(p){return p.name===cur.name&&p.email===cur.email;});
    if(!ok){ cur=window.__mfaWhoPick=list[0]; }
    chips.innerHTML=list.map(function(p,i){
      var on=(p.name===cur.name&&p.email===cur.email)?' on':'';
      return '<button type="button" class="mfa-src-chip'+on+'" data-who="'+i+'">'+esc(p.name)+'</button>';
    }).join('');
    var note=document.getElementById('mfaWhoNote');
    if(note){
      note.textContent=cur.house
        ? 'المصروف هيتسجل على البيت، مش على حد — ومش هيقلل رقم حد.'
        : ('المصروف هيتسجل باسم '+cur.name+(cur.email?'':' رغم إنه من غير حساب')+'.');
    }
  };
  /* لما يختار البيت، بنشيل الاسم بعد الحفظ */
  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var out=_newTx.apply(this,arguments);
      try{
        window.__mfaWhoPick=window.__mfaWhoPick||null;
        if(window.__mfaWhoPaint) window.__mfaWhoPaint();
        var save=document.getElementById('saveTx');
        if(save&&!save.dataset.houseWired){
          save.dataset.houseWired='1';
          var orig=save.onclick;
          save.onclick=function(){
            var s=S(), before=s?(s.transactions||[]).length:0;
            var r=(typeof orig==='function')?orig.apply(this,arguments):null;
            try{
              var s2=S();
              if(s2&&(s2.transactions||[]).length>before){
                var tx=s2.transactions[s2.transactions.length-1];
                var pick=window.__mfaWhoPick;
                if(tx.type==='expense'){
                  if(pick&&pick.house){ tx.by=''; tx.byName=''; tx.house=1; tx.source='family'; }
                  else if(pick){ tx.by=pick.email||''; tx.byName=pick.name; delete tx.house; }
                }
                persist();
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }

  /* ---- 4) مين مسموح له يغيّر ميزانية غيره ---- */
  var _setAllow=window.__mfaSetAllow;
  if(typeof _setAllow==='function'){
    window.__mfaSetAllow=function(key,name){
      var s=S(); if(!s) return;
      var m=membersOf(s).filter(function(x){ return String(x.email||x.id)===String(key); })[0];
      var me=membersOf(s).filter(function(x){ return myEmail()&&String(x.email||'').toLowerCase()===myEmail(); })[0];
      var isMe=!!(m&&me&&String(m.email||'')&&String(m.email||'').toLowerCase()===myEmail());
      if(!isMe && !amOwner(s)){ try{ toast('ميزانية كل فرد بيحددها رب الأسرة 🔒'); }catch(e){} return; }
      return _setAllow.apply(this,arguments);
    };
  }
  var _setHouse=window.__mfaSetHouseBudget;
  if(typeof _setHouse==='function'){
    window.__mfaSetHouseBudget=function(){
      var s=S();
      if(s&&!amOwner(s)){ try{ toast('ميزانية البيت بيحددها رب الأسرة 🔒'); }catch(e){} return; }
      return _setHouse.apply(this,arguments);
    };
  }
  var _setLimit=window.__mfaSetPeriodLimit;
  if(typeof _setLimit==='function'){
    window.__mfaSetPeriodLimit=function(key){
      var s=S();
      if(s&&!amOwner(s)){ try{ toast('حدود الصرف بيحددها رب الأسرة 🔒'); }catch(e){} return; }
      return _setLimit.apply(this,arguments);
    };
  }

  /* ---- 2) كارت اليوم: رقم الفرد من الحساب الحقيقي ---- */
  var _daily=window.__mfaDailyCard;
  if(typeof _daily==='function'){
    window.__mfaDailyCard=function(s){
      var out=_daily.apply(this,arguments);
      try{
        s=s||S(); if(!s) return out;
        var me=membersOf(s).filter(function(x){ return myEmail()&&String(x.email||'').toLowerCase()===myEmail(); })[0];
        if(!me||!(num(me.allowance)>0)) return out;
        var d=window.__mfaDaily?window.__mfaDaily(s,me):null;
        if(!d) return out;
        var str=String(out);
        /* لو الكارت فيه رقم صرف غلط، نستبدله بالصح */
        str=str.replace(/ميزانيتك الشخصية الشهرية [\d,\.]+ ج\.م وصرفت منها [\d,\.]+ ج\.م فاضل [\d,\.]+ ج\.م/,
          'ميزانيتك الشخصية الشهرية '+M(d.allow)+' وصرفت منها '+M(d.spent)+' فاضل '+M(d.left));
        return str;
      }catch(e){ return out; }
    };
  }

  /* ---- 7) بوت مش بيتعمل من مجرد العرض ---- */
  var _ps=window.__mfaPotSpent;
  if(typeof _ps==='function'){
    window.__mfaPotSpent=function(s,src){
      try{
        var exists=((s&&s.wallets)||[]).some(function(w){ return w&&w.potKey===src; });
        if(!exists) return 0;
      }catch(e){}
      return _ps.apply(this,arguments);
    };
  }

  /* ---- 5) أرقام الأهداف: اللي محوّش في الهدف ≠ اللي في المحفظة ---- */
  var _gc=window.goalCard;
  if(typeof _gc==='function'){
    window.goalCard=function(g){
      var out=_gc.apply(this,arguments);
      try{
        var s=S(); if(!s) return out;
        var savW=(s.wallets||[]).filter(function(w){ return w.id===g.savingsWalletId; })[0];
        var str=String(out);
        if(!savW){
          str=str.replace(/💰 محفظة الادخار: <b>[^<]*<\/b> - الرصيد: [\d,\.]+ ج\.م/,'💰 محفظة الادخار: <b>لسه ما اتعملتش</b> — اللي محوّشه في الهدف '+M(num(g.saved))+' مش في محفظة لسه');
        }
        return str;
      }catch(e){ return out; }
    };
  }

  /* ---- 6) الرقم السري: نوضّح إنه قفل جهاز مش حساب ---- */
  var _fam=window.family;
  if(typeof _fam==='function'){
    window.family=function(s){
      var out=_fam.apply(this,arguments);
      try{
        var str=String(out);
        if(str.indexOf('mfaPinNote')<0){
          var note='<div class="card section" id="mfaPinNote" style="border-color:#f5c76a"><b>🔒 الرقم السري ده قفل للتطبيق على الجهاز</b>'
            +'<p class="muted tiny" style="margin:6px 0 0">مش حساب منفصل. الأعضاء اللي من غير حساب (زي يوسف ومريم) مالهمش دخول لوحدهم ولا شاشة لوحدهم — ليهم ميزانية، ومصروفاتهم بتتسجل باسمهم، وده كل حاجة.</p></div>';
          var i=str.indexOf('<div class="mfa-split">');
          if(i>0) str=str.slice(0,i)+note+str.slice(i);
          else str=str+note;
        }
        return str;
      }catch(e){ return out; }
    };
  }
})();
;

/* ---- block @6579 ---- */
/* 7.9.51 - camera capture, video calls, honest call state */
(function(){
  // Camera button: copy the captured file into the app's own photo input and let its existing handler run.
  document.addEventListener('change', function(ev){
    var t = ev.target;
    if(!t || !t.getAttribute || !t.getAttribute('data-cam')) return;
    var f = t.files && t.files[0];
    if(!f) return;
    var target = document.getElementById(t.getAttribute('data-cam'));
    try{
      if(target && window.DataTransfer){
        var dt = new DataTransfer();
        dt.items.add(f);
        target.files = dt.files;
        target.dispatchEvent(new Event('change', { bubbles: true }));
      } else if(target){
        try{ toast('متصفحك مش بيدعم الكاميرا هنا - استخدم الصور'); }catch(_){}
      }
    }catch(e){ try{ toast('تعذر إرسال الصورة'); }catch(_){} }
    t.value = '';
  }, true);

  function callTarget(){
    var to = 'family';
    try{ var dmOv = document.getElementById('dmOverlay'); if(dmOv && dmOv.style.display === 'flex' && window.__mfaDM && __mfaDM.email) to = __mfaDM.email; }catch(e){}
    return to;
  }
  function spaceCode(){
    try{ var s = current(); if(s && s.type === 'family' && s.joinCode) return s.joinCode; }catch(e){}
    return '';
  }
  window.startVideoCall = function(){
    var code = spaceCode();
    if(code && window.firebaseStartCall){ window.firebaseStartCall(code, callTarget(), { video: true }); return; }
    if(window.__MFA_showCallOverlay) window.__MFA_showCallOverlay(true, false);
    if(window.__MFA_callStatus) window.__MFA_callStatus('مكالمة الفيديو بتحتاج تكون في مساحة عيلة ومعاك حساب. صور وفويس شغالين عادي.');
  };

  var vidWrap = function(){ return document.getElementById('mfaVidWrap'); };
  window.__MFA_showCallOverlay = function(show, video){
    var ov = document.getElementById('voiceCallOverlay');
    if(ov) ov.style.display = show ? 'flex' : 'none';
    if(!show){ var inc = document.getElementById('incomingCallOverlay'); if(inc) inc.style.display = 'none'; }
    var w = vidWrap();
    if(w) w.style.display = (show && video) ? 'block' : 'none';
    var net = document.getElementById('callNet');
    if(net) net.textContent = show ? 'جاري الاتصال...' : '';
    var rv = document.getElementById('remoteVideo');
    if(!show && rv){ rv.style.display = 'none'; try{ rv.srcObject = null; }catch(e){} }
  };
  window.__MFA_callVideoOn = function(){ var w = vidWrap(); if(w) w.style.display = 'block'; };
  window.__MFA_localStreamReady = function(stream, video){
    var lv = document.getElementById('localVideo');
    if(lv && stream){ lv.srcObject = stream; try{ lv.play().catch(function(){}); }catch(e){} }
    if(video) window.__MFA_callVideoOn();
  };
  window.__MFA_callNet = function(state){
    var net = document.getElementById('callNet');
    var st = document.getElementById('callStatus');
    if(state === 'connected'){
      if(net) net.textContent = 'الصوت واصل بين الجهازين ✅';
      if(st) st.textContent = 'متصل 🎙';
    } else if(state === 'checking' || state === 'new'){
      if(net) net.textContent = 'بيدور على طريق بين الجهازين...';
    } else if(state === 'disconnected'){
      if(net) net.textContent = 'الاتصال اتقطع - بحاول أرجع تاني...';
    } else if(state === 'failed'){
      if(net) net.textContent = 'مش قادر أوصل للطرف التاني. الشبكتين مش سامحين للاتصال المباشر (زي شبكة شركة أو بيانات موبايل مقفولة). المكالمة محتاجة سيرفر تحويل مدفوع، وهو مش مفعّل هنا.';
      if(st) st.textContent = 'المكالمة مش متوصلة';
    }
  };
  window.toggleCallCam = function(){
    try{
      var lv = document.getElementById('localVideo');
      var st = lv && lv.srcObject;
      if(!st){ try{ toast('مفيش كاميرا في المكالمة دي'); }catch(_){} return; }
      var vt = st.getVideoTracks()[0];
      if(!vt) return;
      vt.enabled = !vt.enabled;
      try{ toast(vt.enabled ? 'الكاميرا شغالة' : 'الكاميرا مقفولة'); }catch(_){}
    }catch(e){}
  };

  // incoming call: show video wording when it is a video call
  var prevIncoming = window.__MFA_showIncomingCall;
  window.__MFA_showIncomingCall = function(call){
    if(prevIncoming) prevIncoming(call);
    try{
      var el = document.getElementById('incomingFrom');
      if(el) el.textContent = (call.fromName || 'عضو من العائلة') + (call.video ? ' بيتصل بيك فيديو 📹' : ' بيتصل بيك');
      var t = document.querySelector('#incomingCallOverlay h2');
      if(t) t.textContent = call.video ? 'مكالمة فيديو واردة' : 'مكالمة واردة';
    }catch(e){}
  };
  var prevEnd = window.endVoiceCall;
  window.endVoiceCall = function(){
    try{ if(prevEnd) prevEnd(); }catch(e){}
    try{
      var ov = document.getElementById('incomingCallOverlay'); if(ov) ov.style.display = 'none';
      var w = vidWrap(); if(w) w.style.display = 'none';
      var rv = document.getElementById('remoteVideo'); if(rv){ rv.srcObject = null; rv.style.display = 'none'; }
      var lv = document.getElementById('localVideo'); if(lv){ lv.srcObject = null; }
    }catch(e){}
  };
})();
;

/* ---- block @6687 ---- */
/* v1 - private chat: camera, voice call, video call, and DM messages travel inside the family document */
(function(){
  function tgt(){ try{ return window.__mfaDMTarget || null; }catch(e){ return null; } }

  // call target: private chat wins over the family chat
  var _voice = window.startVoiceCall;
  window.startVoiceCall = function(){
    var t = tgt();
    try{
      var s = current();
      if(t && t.email && s && s.type === 'family' && s.joinCode && window.firebaseStartCall){
        window.firebaseStartCall(s.joinCode, t.email, { video: false });
        return;
      }
    }catch(e){}
    if(typeof _voice === 'function') return _voice.apply(this, arguments);
  };
  var _video = window.startVideoCall;
  window.startVideoCall = function(){
    var t = tgt();
    try{
      var s = current();
      if(t && t.email && s && s.type === 'family' && s.joinCode && window.firebaseStartCall){
        window.firebaseStartCall(s.joinCode, t.email, { video: true });
        return;
      }
    }catch(e){}
    if(typeof _video === 'function') return _video.apply(this, arguments);
  };

  // the private thread lives in the space, and the space is what the family document carries
  function afterSend(){
    try{ if(window.persist) window.persist(); }catch(e){}
    try{ if(window.firebaseSyncFamilySpace) window.firebaseSyncFamilySpace(); }catch(e){}
  }
  ['__mfaDMSend','__mfaDMPhoto','__mfaDMVoice'].forEach(function(fn){
    var orig = window[fn];
    if(typeof orig !== 'function') return;
    window[fn] = function(){ var r = orig.apply(this, arguments); setTimeout(afterSend, 30); return r; };
  });

  // re-render the private chat when the family document brings new messages
  var _apply = window.__MFA_applyFamilySpace;
  if(typeof _apply === 'function'){
    window.__MFA_applyFamilySpace = function(){
      var r = _apply.apply(this, arguments);
      try{ if(tgt() && window.__mfaDMRender) window.__mfaDMRender(); }catch(e){}
      return r;
    };
  }

  // the direct-message collection is denied by the published rules; the space carries it instead

  // camera + call buttons inside the private chat compose bar
  var _panel = window.__mfaDMOpen;
  window.__mfaDMOpen = function(){
    var r = _panel.apply(this, arguments);
    try{
      var box = document.querySelector('#dmFloat .dm-compose');
      if(box && !document.getElementById('dmFloatCam')){
        var cam = document.createElement('label');
        cam.className = 'dm-ic'; cam.id = 'dmFloatCam'; cam.title = 'كاميرا';
        cam.innerHTML = '📸<input data-cam="dmFloatPhoto" type="file" accept="image/*" capture="environment" hidden>';
        var ph = document.getElementById('dmFloatPhoto');
        if(ph && ph.parentNode) ph.parentNode.parentNode.insertBefore(cam, ph.parentNode.nextSibling);
        var vc = document.createElement('button');
        vc.type = 'button'; vc.className = 'dm-ic'; vc.title = 'مكالمة صوتية'; vc.textContent = '📞';
        vc.onclick = function(){ window.startVoiceCall(); };
        var vid = document.createElement('button');
        vid.type = 'button'; vid.className = 'dm-ic'; vid.title = 'مكالمة فيديو'; vid.textContent = '📹';
        vid.onclick = function(){ window.startVideoCall(); };
        var send = box.querySelector('.dm-send');
        if(send){ box.insertBefore(vc, send); box.insertBefore(vid, send); }
        else { box.appendChild(vc); box.appendChild(vid); }
      }
    }catch(e){}
    return r;
  };
})();
;

/* ---- block @6768 ---- */
/* v1 - every device in a family keeps a live subscription to the family document,
   so a message written by any member (family chat or private chat) arrives here. */
(function(){
  function code(){
    try{ var s=current(); if(s && s.type==='family' && s.joinCode) return s.joinCode; }catch(e){}
    return '';
  }
  function ensure(){
    var c=code(); if(!c) return;
    try{ if(window.firebaseWatchFamily) window.firebaseWatchFamily(c); }catch(e){}
  }
  window.__mfaEnsureFamilyWatch=ensure;
  setInterval(ensure, 15000);
  setTimeout(ensure, 2500);
  var _open=window.__mfaDMOpen;
  if(typeof _open==='function'){ window.__mfaDMOpen=function(){ ensure(); var r=_open.apply(this,arguments); setTimeout(function(){ try{ if(window.__mfaDMRender) window.__mfaDMRender(); }catch(e){} },1200); return r; }; }
  var _send=window.__mfaDMSend;
  if(typeof _send==='function'){ window.__mfaDMSend=function(){ var r=_send.apply(this,arguments); setTimeout(function(){ try{ if(window.persist) window.persist(); }catch(e){} ensure(); },60); return r; }; }
})();
;

/* ---- block @6789 ---- */
/* v1 - «المتنافسون»: family worship competition. All religious text is fetched from published sources
   (alquran.cloud for Quran + tafsir الميسر, hisnmuslim.com for adhkar, fawazahmed0/hadith-api for hadith). */
(function(){
  var META=['المتنافسون','نافس عيلتك في الطاعات — نقاط بس، مفيش فلوس'];
  var DATA=null, QURAN=null, curSurah=1, curTafsir='ar.muyassar';

  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function today(){ try{ return today2(); }catch(e){ return new Date().toISOString().slice(0,10); } }
  function today2(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mkey(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }

  var PTS={ pray:10, late:1, nafl:4, naflMax:12, fast:20, adhkar:5, tasbih:5, quran:1, hadith:1, recite:5, quiz:1 };

  function store(create){
    var s=sp(); if(!s) return null;
    if(!s.worship){ if(!create) return { d:{} }; s.worship={}; }
    var em=me()||'me';
    if(!s.worship[em]){ if(!create) return { d:{} }; s.worship[em]={ d:{} }; }
    s.worship[em].d=s.worship[em].d||{};
    return s.worship[em];
  }
  function day(create){
    var w=store(create); if(!w) return null;
    if(!w.d) w.d={};
    var t=today();
    if(!w.d[t]){ if(!create) return {p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0}; w.d[t]={p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0}; }
    return w.d[t];
  }
  function dayPts(d){
    if(!d) return 0;
    var _pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var _in=0,_late=0;
    (d.p||[]).forEach(function(v,i){ if(!v) return; if(_pt[i]===1||_pt[i]===undefined) _in++; else _late++; });
    var p=_in*PTS.pray+_late*PTS.late;
    var n=Math.min((Number(d.n)||0)*PTS.nafl, PTS.naflMax);
    var f=d.f?PTS.fast:0;
    var a=(d.am?PTS.adhkar:0)+(d.ae?PTS.adhkar:0);
    var t=(Number(d.tz)||0)>=100?PTS.tasbih:0;
    var wq=(d.wq||[]).length;          /* ربع اتخلص النهاردة = نقطة */
    var wj=(d.wj||[]).length;          /* جزء كامل = +2 */
    var q=d.q?PTS.quran:0;
    var hd=d.h?PTS.hadith:0;      /* قراءة حديث */
    var qz=d.quiz?PTS.quiz:0;     /* سؤال اليوم: إجابة صح */
    return p+n+f+a+t+q+wq+wj*2+hd+qz;
  }
  function monthPts(rec){
    if(!rec||!rec.d) return 0;
    var mk=mkey(), total=0;
    Object.keys(rec.d).forEach(function(k){ if(k.indexOf(mk)===0) total+=dayPts(rec.d[k]); });
    return total;
  }

  function save(){ try{ persist(); }catch(e){} }

  function members(){
    var s=sp(); if(!s) return [];
    var list=(s.members||[]).map(function(m){ return {name:m.name||'عضو', email:String(m.email||'').toLowerCase()}; });
    var my=me(), mine=(s.members||[]).filter(function(m){ return String(m.email||'').toLowerCase()===my; })[0];
    if(!mine && my) list.push({name:(db.profile&&db.profile.name)||'أنت', email:my});
    return list;
  }
  function rank(){
    var s=sp(); if(!s||!s.worship) return [];
    return Object.keys(s.worship).map(function(em){
      var m=members().filter(function(x){ return x.email===em; })[0];
      return {name:(m&&m.name)||em.split('@')[0], email:em, pts:monthPts(s.worship[em])};
    }).sort(function(a,b){ return b.pts-a.pts; });
  }

  /* v1 - الترتيب الشهر ده في أول الصفحة: مين في المقدمة، الفرق، وأقرب طريق يقفّل الفرق.
     النقاط زي ما هي، مفيش أي تغيير في الجدول — بنقرا منه بس. */
  window.__munaStandingHtml=function(){
    try{
      var sorted=rank().slice().sort(function(a,b){ return b.pts-a.pts; });
      var meEm=me();
      var idx=-1; sorted.forEach(function(x,i){ if(x.email===meEm) idx=i; });
      var mine=idx>=0?sorted[idx]:{name:(db.profile&&db.profile.name)||'أنت',pts:0};
      var h='<div class="card section" id="munaStanding" style="border-color:#e6c877"><h3>🏆 مين كسب الشهر ده</h3>';
      if(!sorted.length || sorted[0].pts===0){
        h+='<p class="muted" style="line-height:1.9;margin:0">مفيش نقاط متسجلة الشهر ده لسه. أول واحد يسجل صلاة في وقتها ('+PTS.pray+' نقطة) يبقى في المقدمة.</p>';
        return h+'</div>';
      }
      var lead=sorted[0], second=sorted[1];
      h+='<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-size:22px">'+esc2(lead.name)+'</b><span class="muted tiny">في المقدمة بـ '+lead.pts+' نقطة</span></div>';
      if(second) h+='<div class="muted tiny" style="margin-top:4px">الفرق عن اللي بعده ('+esc2(second.name)+'): <b>'+(lead.pts-second.pts)+'</b> نقطة</div>';
      if(idx>0){
        var above=sorted[idx-1], gap=Math.max(0,above.pts-mine.pts);
        h+='<div style="margin-top:8px;line-height:1.9">انت رقم '+(idx+1)+' بـ <b>'+mine.pts+'</b> نقطة، وفاضل <b>'+gap+'</b> نقطة تلحق '+esc2(above.name)+'.</div>';
        if(gap>0){
          var np=Math.ceil(gap/Math.max(1,PTS.pray));
          var route=np+' صلاة في وقتها (+'+(np*PTS.pray)+')';
          if(PTS.quran>0){ var nq=Math.ceil(gap/PTS.quran); if(nq*PTS.quran<=np*PTS.pray) route='قراءة ورد قرآن '+nq+' مرة (+'+(nq*PTS.quran)+')'; }
          h+='<div class="muted tiny" style="margin-top:6px">أقرب طريق تقفّل الفرق: '+route+'</div>';
        }
      } else {
        h+='<div style="margin-top:8px">انت في المقدمة بـ <b>'+mine.pts+'</b> نقطة. حافظ على الفرق.</div>';
      }
      var max=Math.max(1,lead.pts);
      h+='<div class="section">'+sorted.slice(0,5).map(function(x,i){
        return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><b style="min-width:16px">'+(i+1)+'</b>'
          +'<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc2(x.name)+'</span>'
          +'<span class="muted tiny" style="min-width:34px;text-align:left">'+x.pts+'</span>'
          +'<div style="flex:0 0 84px;height:8px;background:#0a2420;border-radius:99px;overflow:hidden"><div style="height:100%;width:'+Math.round(100*x.pts/max)+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div></div>';
      }).join('')+'</div>';
      return h+'</div>';
    }catch(e){ return ''; }
  };

  /* ---------- marks ---------- */
  /* v1 - نسخة من يوم المستخدم قبل أي تسجيل، عشان «تراجع» يرجّع الحالة زي ما كانت بالظبط */
  window.__munaSnap=function(){ try{ var d=day(true); return d?JSON.parse(JSON.stringify(d)):null; }catch(e){ return null; } };
  window.__munaRestore=function(snap){ if(!snap) return; try{ var d=day(true); if(!d) return; Object.keys(snap).forEach(function(k){ d[k]=snap[k]; }); save(); paint(); }catch(e){} };
  window.munaPray=function(i){
    var d=day(true); if(!d) return;
    d.p=d.p||[0,0,0,0,0]; d.pt=d.pt||[0,0,0,0,0];
    var oldP=Number(d.p[i])||0, oldPt=Number(d.pt[i])||0;
    function revert(){ var d2=day(true); if(!d2) return; d2.p=d2.p||[0,0,0,0,0]; d2.pt=d2.pt||[0,0,0,0,0]; d2.p[i]=oldP; d2.pt[i]=oldPt; save(); paint(); }
    function done(inTime,note){
      d.p[i]=1; d.pt[i]=inTime?1:0; save(); paint();
      if(note){ try{ toast(note); }catch(e){} }
      window.__munaUndo('صلاة '+PRAYERS[i], revert);
    }
    if(oldP){ d.p[i]=0; d.pt[i]=0; save(); paint(); window.__munaUndo('صلاة '+PRAYERS[i]+' (اتشالت)', revert); return; }
    var w=null; try{ if(window.__munaPrayerWindow) w=window.__munaPrayerWindow(i); }catch(e){ w=null; }
    if(w===true){ done(true,''); return; }
    if(w===false){ done(false,'اتسجلت بعد وقتها — +1 نقطة'); return; }
    /* المواقيت مش متاحة: مش هنقرر بداله — نسأله */
    if(window.__mfaSheet){
      window.__mfaSheet('صلاة '+PRAYERS[i],
        '<div style="line-height:2">المواقيت مش متاحة دلوقتي، فمش هنحسبها من عندنا: صلاة '+PRAYERS[i]+' كانت في وقتها؟</div>'
        +'<div class="row" style="gap:8px;margin-top:12px"><button id="prayIn" class="btn primary" style="flex:1">آه، في وقتها</button>'
        +'<button id="prayOut" class="btn" style="flex:1">لأ، بعد وقتها</button></div>'
        +'<div class="src">لو مش متأكد، اختار «في وقتها» وعدّلها بعدين — مفيش نقطة بتضيع من غير ما تعرف.</div>');
      var d1=document.getElementById('mfaSheet');
      if(d1){
        d1.querySelector('#prayIn').onclick=function(){ d1.remove(); done(true,''); };
        d1.querySelector('#prayOut').onclick=function(){ d1.remove(); done(false,'اتسجلت بعد وقتها — +1 نقطة'); };
        return;
      }
    }
    done(true,'المواقيت مش متاحة — سجلناها في وقتها');
  };
  window.munaNafl=function(){
    var d=day(true); if(!d) return;
    var oldN=Number(d.n)||0;
    d.n=oldN+1; if(d.n>3) d.n=0; save(); paint();
    window.__munaUndo('نافلة ('+(Number(d.n)||0)+'/3)', function(){ var d2=day(true); if(!d2) return; d2.n=oldN; save(); paint(); });
  };
  window.munaNaflMinus=function(){
    var d=day(true); if(!d) return;
    var oldN2=Number(d.n)||0;
    d.n=Math.max(0,oldN2-1); save(); paint();
    window.__munaUndo('نافلة ('+(Number(d.n)||0)+'/3)', function(){ var d2=day(true); if(!d2) return; d2.n=oldN2; save(); paint(); });
  };
  window.munaFast=function(){ var d=day(true); if(!d) return; d.f=d.f?0:1; save(); paint(); };
  window.munaAdhkar=function(which){ var d=day(true); if(!d) return; if(which==='m') d.am=d.am?0:1; else d.ae=d.ae?0:1; save(); paint(); };
  window.munaQuranRead=function(){ var d=day(true); if(!d) return; var old=Number(d.q)||0; d.q=d.q?0:1; save(); paint();
    window.__munaUndo(d.q?'ورد قرآن':'شيل علامة ورد القرآن', function(){ var d2=day(true); if(!d2) return; d2.q=old; save(); paint(); }); };
  window.munaHadithRead=function(){ var d=day(true); if(!d) return; var old=Number(d.h)||0; d.h=d.h?0:1; save(); paint();
    window.__munaUndo(d.h?'قراءة حديث':'شيل علامة الحديث', function(){ var d2=day(true); if(!d2) return; d2.h=old; save(); paint(); }); };
  /* v1 - تراجع: أي تسجيل بيطلع معاه «تراجع» بيسحب نفس الحركة ونقاطها */
  window.__munaUndo=function(label,fn){
    try{
      var old=document.getElementById('munaUndoBar'); if(old) old.remove();
      var b=document.createElement('div'); b.id='munaUndoBar';
      b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(var(--barh,64px) + env(safe-area-inset-bottom) + 12px);z-index:10080;background:#0f172a;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px #0006';
      b.innerHTML='<span style="flex:1;font-size:13px">اتسجل: '+label+'</span><button id="munaUndoBtn" style="background:#e6c877;color:#0f172a;border:0;border-radius:10px;padding:7px 12px;font-weight:800">تراجع</button>';
      document.body.appendChild(b);
      b.querySelector('#munaUndoBtn').onclick=function(){ try{ fn(); }catch(e){} b.remove(); };
      setTimeout(function(){ try{ b.remove(); }catch(e){} },7000);
    }catch(e){}
  };
  window.munaTzPick=function(k){ var d=day(true); if(!d) return; d.tzx=k; save(); paint(); };
  /* الضغطات السريعة على «سبّح +» بتتجمع في العدّاد ده وتتفرّغ على البيانات بعد شوية،
     فمفيش ضغطة بتضيع لو وصل تحديث من السحابة في نص الطريق */
  var TZBUF={s:0,h:0,a:0}, TZTIMER=null;
  function tzFlush(){
    if(!(Number(TZBUF.s)||Number(TZBUF.h)||Number(TZBUF.a))) return;
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    ['s','h','a'].forEach(function(k){
      var v=Number(TZBUF[k])||0; if(!v) return;
      d.tzb[k]=(Number(d.tzb[k])||0)+v;
      d.tz=(Number(d.tz)||0)+v;
      TZBUF[k]=0;
    });
    save();
  }
  window.__munaTzFlush=function(){ try{ tzFlush(); }catch(e){} };
  try{
    document.addEventListener('visibilitychange', function(){ if(document.hidden) { try{ tzFlush(); }catch(e){} } });
    window.addEventListener('pagehide', function(){ try{ tzFlush(); }catch(e){} });
  }catch(e){}
window.munaTasbih=function(){
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    var k=d.tzx||'s';
    TZBUF[k]=(Number(TZBUF[k])||0)+1;
    var shown=(Number(d.tzb[k])||0)+Number(TZBUF[k]||0);
    var el=document.getElementById('munaTzCount'); if(el) el.textContent=shown;
    var chipEl=document.querySelectorAll('.tz-chip')[['s','h','a'].indexOf(k)];
    if(chipEl){ var cb=chipEl.querySelector('b'); if(cb) cb.textContent=shown; }
    var bar=document.getElementById('munaTzBar'); if(bar) bar.style.width=Math.min(100,(shown%100))+'%';
    if(TZTIMER) clearTimeout(TZTIMER);
    TZTIMER=setTimeout(function(){ try{ tzFlush(); }catch(e){} }, 700);
    if(shown%100===0){ try{ toast('كمّلت 100 '+({s:'سبحان الله',h:'الحمد لله',a:'الله أكبر'}[k])+' ✅ +'+PTS.tasbih+' نقطة'); }catch(e){} tzFlush(); paint(); }
    window.__munaUndo('تسبيحة '+({s:'سبحان الله',h:'الحمد لله',a:'الله أكبر'}[k]),function(){
      var d2=day(true); if(!d2) return;
      tzFlush();
      d2.tzb=d2.tzb||{s:0,h:0,a:0};
      d2.tzb[k]=Math.max(0,(Number(d2.tzb[k])||0)-1);
      d2.tz=Math.max(0,(Number(d2.tz)||0)-1);
      save(); paint();
    });
  };
  window.munaTasbihMinus=function(){
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    var k=d.tzx||'s';
    if((Number(d.tzb[k])||0)<=0) return;
    d.tzb[k]=(Number(d.tzb[k])||0)-1;
    d.tz=Math.max(0,(Number(d.tz)||0)-1);
    save(); paint();
  };
  window.munaTzReset=function(){ var d=day(true); if(!d) return; d.tzb=d.tzb||{s:0,h:0,a:0}; d.tzb[d.tzx||'s']=0; save(); paint(); };
  window.munaTzResetAll=function(){ var d=day(true); if(!d) return; d.tzb={s:0,h:0,a:0}; d.tz=0; save(); paint(); };

  /* ---------- adhkar progress ---------- */
  function adhKey(){ return 'mfa_adh_'+me()+'_'+today(); }
  function adhState(){ try{ return JSON.parse(localStorage.getItem(adhKey())||'{}'); }catch(e){ return {}; } }
  function adhSet(o){ try{ localStorage.setItem(adhKey(),JSON.stringify(o)); }catch(e){} }
  window.munaAdhTap=function(i){
    var st=adhState(); st[i]=(Number(st[i])||0)+1; adhSet(st);
    var el=document.getElementById('munaAdhC_'+i); var it=DATA&&DATA.adhkar[i];
    if(el) el.textContent=(st[i]||0)+' / '+((it&&it.r)||1);
    if(it && st[i]>=((it.r)||1)){ try{ toast('خلصت الذكر ده ✅'); }catch(e){} }
  };
  window.munaAdhReset=function(){ adhSet({}); paint(); };

  /* ---------- quran ---------- */
  window.munaLoadSurah=function(n){
    curSurah=Number(n)||1;
    var box=document.getElementById('munaQuranBox');
    if(box) box.innerHTML='<div class="muted tiny">بيجيب السورة من alquran.cloud…</div>';
    var url='https://api.alquran.cloud/v1/surah/'+curSurah+'/editions/quran-uthmani,'+curTafsir;
    fetch(url).then(function(r){ return r.json(); }).then(function(j){
      QURAN=j;
      paintQuran();
    }).catch(function(){
      if(box) box.innerHTML='<div class="muted tiny">مش قادر أوصل للمصدر دلوقتي. جرّب تاني والنت شغال.</div>';
    });
  };
  function paintQuran(){
    var box=document.getElementById('munaQuranBox'); if(!box||!QURAN||!QURAN.data) return;
    var text=QURAN.data[0], taf=QURAN.data[1]||{ayahs:[]};
    var html='<div style="font-size:13px" class="muted">'+esc2(text.name||'')+' — '+esc2(text.englishName||'')+'</div>';
    html+=(text.ayahs||[]).map(function(a,i){
      var t=(taf.ayahs||[])[i]||{};
      return '<div class="card" style="padding:10px;margin:8px 0;background:transparent">'
        +'<div style="font-size:19px;line-height:2;direction:rtl">'+esc2(a.text||'')+' <span class="pill">'+a.numberInSurah+'</span></div>'
        +'<div class="muted tiny" style="margin-top:6px;line-height:1.9">'+esc2(t.text||'')+'</div></div>';
    }).join('');
    html+='<div class="muted tiny">المصدر: alquran.cloud — نص المصحف (quran-uthmani) والتفسير «الميسر» (ar.muyassar، مجمع الملك فهد). مفيش حرف مكتوب هنا من عندي.</div>';
    box.innerHTML=html;
  }
  window.munaTafsir=function(id){ curTafsir=id; window.munaLoadSurah(curSurah); };

  /* ---------- hadith ---------- */
  /* فهرس بس: رقم الحديث + أول كلمات المتن بعد الإسناد. البيانات المحمّلة فيها الكتاب والرقم والنص
     بس، مفيش حقل باب/كتاب بالعربي، فبنستخدم المتن نفسه؛ ولو الحديث من غير علامة متن واضحة بيفضل
     الإسناد زي ما هو (٥ من ١٧٥) والرقم بيفرّقه. */
  function normAr(w){
    return String(w).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[،.,:؛;"“”{}()\[\]]/g,'');
  }
  var BADN={'حدثنا':1,'حدثني':1,'اخبرنا':1,'اخبرني':1,'انبانا':1,'عن':1,'قال':1,'ابن':1,'سمعت':1};
  function startsIsnad(toks){
    if(!toks||!toks.length) return true;
    var f=normAr(toks[0]);
    return !!BADN[f] || f.indexOf('حدث')===0 || f.indexOf('اخبر')===0;
  }
  function matnCue(t){
    var toks=String(t||'').split(/\s+/).filter(Boolean), n=toks.map(normAr), start=null, i;
    for(i=0;i<n.length-1;i++){
      if(n[i]==='قال' && n[i+1].indexOf('رسول')===0) start=i+2;
      else if(n[i]==='عن' && n[i+1].indexOf('النبي')===0) start=i+2;
    }
    if(start===null){
      for(i=0;i<toks.length;i++){ if(toks[i].indexOf('"')>=0||toks[i].indexOf('“')>=0){ start=i; break; } }
    }
    if(start===null||startsIsnad(toks.slice(start,start+2))){
      var last=null; for(i=0;i<n.length;i++){ if(n[i]==='قال'||n[i]==='يقول') last=i; }
      if(last!==null&&last+1<toks.length) start=last+1;
    }
    if(start===null||startsIsnad(toks.slice(start,start+2))){
      var lq=null; for(i=0;i<n.length;i++){ if(n[i].indexOf('ان')===0) lq=i; }
      if(lq!==null) start=lq;
    }
    if(start===null) start=0;
    while(start<toks.length && !/[\u0621-\u064A]/.test(toks[start])) start++;
    return toks.slice(start,start+8).join(' ');
  }
  window.munaHadithSearch=function(q){
    var box=document.getElementById('munaHadithBox'); if(!box||!DATA) return;
    q=String(q||'').trim();
    var qn=normAr(q);
    var list=DATA.hadith.filter(function(h){ return !q || String(h.t).indexOf(q)>=0 || (qn && normAr(h.t).indexOf(qn)>=0); }).slice(0,80);
    box.innerHTML=list.length?list.map(function(h,ix){
      var words=matnCue(h.t);
      return '<div class="hadithRow" data-ix="'+ix+'" style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer">'
        +'<b style="flex:0 0 auto;font-size:13px;opacity:.75;min-width:34px">'+esc2(h.n)+'</b>'
        +'<span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px">'+esc2(words)+'…</span>'
        +'<span style="flex:0 0 auto;font-size:12px;opacity:.65">'+esc2(h.b||'')+'</span>'
        +'</div>';
    }).join('')+'<div class="muted tiny" style="margin-top:8px">اضغط على أي حديث يفتح نصه كامل. المصدر: مجموعة hadith-api (fawazahmed0) — نص صحيح البخاري وصحيح مسلم بأرقام الأحاديث.</div>'
    :'<div class="muted tiny">مفيش حديث فيه الكلمة دي في اللي محمّل.</div>';
    window.__munaHadithList=list;
  };
  window.__munaHadithOpen=function(ix){
    var list=window.__munaHadithList||[]; var h=list[Number(ix)];
    if(!h||!window.__mfaSheet) return;
    var html='<div style="line-height:2.1;font-size:18px">'+esc2(h.t)+'</div>'
      +'<div class="src">'+esc2(h.b||'')+' · حديث رقم '+esc2(h.n)+'</div>'
      +'<div class="src">المصدر: مجموعة hadith-api (fawazahmed0) — نص صحيح البخاري وصحيح مسلم بأرقام الأحاديث، والنص زي ما هو منشور.</div>';
    window.__mfaSheet('حديث '+h.n, html);
  };

  /* ---------- zakat ---------- */
  window.munaZakat=function(){
    var cash=Number((document.getElementById('munaZCash')||{}).value)||0;
    var goldG=Number((document.getElementById('munaZGold')||{}).value)||0;
    var goldRate=Number((db.settings&&db.settings.gold21)||0);
    var goldVal=goldG*goldRate;
    var nisab=85*goldRate;
    var total=cash+goldVal;
    var out=document.getElementById('munaZOut'); if(!out) return;
    if(!goldRate){ out.innerHTML='<div class="muted tiny">سعر الذهب مش متسجل في الإعدادات، ومحتاجه لحساب النصاب (85 جرام). سجّله من الإعدادات الأول.</div>'; return; }
    if(total<nisab){
      out.innerHTML='<div class="muted tiny">مجموعك '+Math.round(total).toLocaleString('en-GB')+' ج، والنصاب '+Math.round(nisab).toLocaleString('en-GB')+' ج (85 جرام × '+Math.round(goldRate).toLocaleString('en-GB')+'). يعني لسه تحت النصاب، مفيش زكاة.</div>';
      return;
    }
    out.innerHTML='<div style="font-size:20px;font-weight:800">الزكاة: '+Math.round(total*0.025).toLocaleString('en-GB')+' ج</div><div class="muted tiny">٢٫٥٪ من '+Math.round(total).toLocaleString('en-GB')+' ج، والنصاب '+Math.round(nisab).toLocaleString('en-GB')+' ج. الحساب تقديري على اللي كتبته انت.</div>';
  };

  /* ---------- paint ---------- */
  var PRAYERS=['الفجر','الظهر','العصر','المغرب','العشاء'];
  function paint(){
    if(window.__munaPainting){ return; }
    try{ if(window.__munaTzFlush) window.__munaTzFlush(); }catch(e){}
    window.__munaPainting=1;
    try{
    var view=document.getElementById('view'); if(!view) return;
    var d=day(false)||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0};
    var mine=monthPts((store(false)||{}));
    var rk=rank();
    var rankPos=rk.findIndex(function(x){ return x.email===me(); })+1;

    var html='<div class="card" id="munaPtsCard" style="background:linear-gradient(135deg,#1754c8,#0e9aa7);color:#fff">'
      +'<div class="row between"><div><div style="font-size:13px;opacity:.9">نقاطك الشهر ده</div><div style="font-size:34px;font-weight:800">'+mine+'</div></div>'
      +'<div style="text-align:left"><div style="font-size:13px;opacity:.9">ترتيبك</div><div style="font-size:24px;font-weight:800">'+(rankPos||'—')+'</div></div></div>'
      +'<div class="muted tiny" style="color:#fff;opacity:.85;margin-top:6px">نقاط بس — مفيش تحويل لفلوس في النسخة دي.</div></div>';

    if(rk.length>1){
      html+='<div class="card section"><h3>🏆 ترتيب العيلة</h3><div class="list">'+rk.map(function(x,i){
        return '<div class="item"><div class="item-main"><b>'+(i+1)+'. '+esc2(x.name)+'</b></div><span class="pill">'+x.pts+' نقطة</span></div>';
      }).join('')+'</div></div>';
    }

    html+='<div class="card section"><h3>النهاردة</h3>'
      +'<div class="row wrap" style="gap:6px">'+PRAYERS.map(function(p,i){
          var on=(d.p||[])[i];
          return '<button class="btn small" onclick="munaPray('+i+')" style="'+(on?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(on?'✅ ':'')+p+'</button>';
        }).join('')+'</div>'
      +'<div class="row wrap section" style="gap:6px">'
      +'<button class="btn small" onclick="munaNafl()">🕌 نوافل: '+(d.n||0)+'/3</button>'
      +'<button class="btn small" onclick="munaNaflMinus()" title="ناقص واحدة">−</button>'
      +'<button class="btn small" onclick="munaFast()" style="'+(d.f?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.f?'✅ صايم':'🤍 صيام')+'</button>'
      +'<button class="btn small" onclick="munaAdhkar(\'m\')" style="'+(d.am?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.am?'✅':'🌅')+' أذكار الصبح</button>'
      +'<button class="btn small" onclick="munaAdhkar(\'e\')" style="'+(d.ae?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.ae?'✅':'🌙')+' أذكار المسا</button>'
      +'<button class="btn small" onclick="munaQuranRead()" style="'+(d.q?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.q?'✅':'📖')+' ورد قرآن</button>'
      +'<button class="btn small" onclick="munaHadithRead()" style="'+(d.h?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.h?'✅':'📚')+' قرأت حديث</button>'
      +'</div>'
      +((function(){ try{ var late=(d.p||[]).filter(function(v,i){ return v && d.pt && d.pt[i]===0; }).length; return late?('<div class="muted tiny" style="margin-top:6px;color:#e6c877">'+late+' صلاة اتسجلت بعد وقتها — كل واحدة بتتحسب '+PTS.late+' نقطة بدل '+PTS.pray+'.</div>'):''; }catch(e){ return ''; } })())
      +'<div class="muted tiny" style="margin-top:10px">نقاط النهاردة: <b>'+dayPts(d)+'</b>'+(window.__munaStreakPts?(' · سلسلة: '+window.__munaStreakPts()+' نقطة'):'')+'</div></div>';

    html+='<div class="card section"><h3>📿 المسبحة</h3>'
      +'<div class="row wrap" style="gap:6px;justify-content:center">'+[['s','سبحان الله'],['h','الحمد لله'],['a','الله أكبر']].map(function(x){
          var on=(d.tzx||'s')===x[0];
          return '<button class="tz-chip'+(on?' on':'')+'" onclick="munaTzPick(\''+x[0]+'\')" style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;padding:8px 10px;border-radius:12px;border:1px solid '+(on?'#e6c877':'#1d4a42')+';background:'+(on?'#123f38':'#0a2420')+';color:'+(on?'#f0d9a8':'#eaf5f1')+';font-size:13px;font-weight:700">'+x[1]+'<b style="font-size:17px">'+((d.tzb&&d.tzb[x[0]])||0)+'</b></button>';
        }).join('')+'</div>'
      +'<div style="text-align:center;margin-top:10px"><div id="munaTzCount" style="font-size:44px;font-weight:800">'+((d.tzb&&d.tzb[d.tzx||'s'])||0)+'</div>'
      +'<div style="height:6px;background:#0a2420;border-radius:99px;overflow:hidden;margin:8px 0"><div id="munaTzBar" style="height:100%;width:'+Math.min(100,((d.tzb&&d.tzb[d.tzx||'s'])||0)%100)+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div>'
      +'<div class="row" style="gap:8px"><button class="btn" style="flex:0 0 64px;font-size:20px" onclick="munaTasbihMinus()">−</button>'
      +'<button class="btn primary" style="flex:1;padding:18px;font-size:20px" onclick="munaTasbih()">سبّح +</button></div>'
      +'<div class="row" style="gap:8px;margin-top:8px"><button class="btn small" style="flex:1" onclick="munaTzReset()">تصفير الذكر ده</button>'
      +'<button class="btn small" style="flex:1" onclick="munaTzResetAll()">تصفير الكل</button></div>'
      +'<div class="muted tiny">كل 100 تسبيحة = '+PTS.tasbih+' نقطة · كل ذكر ليه عدّاده لوحده</div></div></div>';

    html+='<div class="card section"><h3>🎯 قواعد النقاط</h3><div class="list">'
      +'<div class="item"><span>فرض في وقته</span><span class="pill">'+PTS.pray+'</span></div>'
      +'<div class="item"><span>فرض بعد وقته (يتسجل)</span><span class="pill">'+PTS.late+'</span></div>'
      +'<div class="item"><span>نافلة (بحد أقصى 3 في اليوم)</span><span class="pill">'+PTS.nafl+' لكل واحدة</span></div>'
      +'<div class="item"><span>صيام يوم</span><span class="pill">'+PTS.fast+'</span></div>'
      +'<div class="item"><span>أذكار الصبح</span><span class="pill">'+PTS.adhkar+'</span></div>'
      +'<div class="item"><span>أذكار المسا</span><span class="pill">'+PTS.adhkar+'</span></div>'
      +'<div class="item"><span>قراءة ورد قرآن</span><span class="pill">'+PTS.quran+'</span></div>'
      +'<div class="item"><span>قراءة حديث</span><span class="pill">'+PTS.hadith+'</span></div>'
      +'<div class="item"><span>سؤال اليوم (إجابة صح)</span><span class="pill">'+PTS.quiz+'</span></div>'
      +'<div class="item"><span>تسميع قرآن أو حديث (بعد موافقة المشرف)</span><span class="pill">'+PTS.recite+'</span></div>'
      +'<div class="item"><span>100 تسبيحة</span><span class="pill">'+PTS.tasbih+'</span></div>'
      +'</div><div class="muted tiny">النقاط بتتحسب من اللي انت معلّمه بنفسك، وبتتخزن في مساحة العيلة عشان الكل يشوف الترتيب.</div></div>';

    html+='<div class="card section"><h3>🌅🌙 أذكار الصبح والمسا</h3>'
      +'<div class="row wrap"><button class="btn small" onclick="__duaOpen()">🤲 أدعية من حصن المسلم</button><button class="btn small" onclick="munaShowAdh(\'all\')">اعرض الأذكار</button><button class="btn small" onclick="munaAdhReset()">تصفير العدّادات</button></div>'
      +'<div id="munaAdhBox" class="section"></div></div>';

    html+='<div class="card section"><h3>📖 القرآن والتفسير</h3>'
      +'<div class="muted tiny">المصحف بيتقرا صفحة صفحة، ولما تضغط على آية يفتح تفسيرها في شيت لوحده. مفيش تفسير مفتوح تحت النص.</div>'
      +'<div class="row" style="margin-top:8px"><button class="btn primary" style="width:100%" onclick="__mushafOpen()">📖 اقرأ المصحف</button></div></div>';

    html+='<div class="card section"><h3>📚 أحاديث</h3>'
      +'<div class="row"><input id="munaHadithQ" class="field" placeholder="دوّر في الأحاديث..." oninput="munaHadithSearch(this.value)"></div>'
      +'<div id="munaHadithBox" class="section"></div></div>';

    html+='<div class="card section"><h3>💰 حاسبة الزكاة</h3>'
      +'<label>كاش ومدخرات (ج)<input id="munaZCash" class="field" type="number" inputmode="decimal" placeholder="0"></label>'
      +'<label>ذهب بالجرام (عيار 21)<input id="munaZGold" class="field" type="number" inputmode="decimal" placeholder="0"></label>'
      +'<button class="btn primary section" onclick="munaZakat()">احسب</button>'
      +'<div id="munaZOut" class="section"></div>'
      +'<div class="muted tiny">النصاب 85 جرام ذهب بسعر الجرام اللي في إعداداتك، والزكاة ٢٫٥٪. ده تقدير مبدئي مش فتوى.</div></div>';

    try{ var _pt=document.getElementById('pageTitle'); if(_pt) _pt.textContent='المتنافسون'; var _ps=document.getElementById('pageSub'); if(_ps) _ps.textContent='نافس عيلتك في الطاعات'; }catch(e){}
    try{ if(window.__munaHeroHtml) html=window.__munaHeroHtml()+html; }catch(e){}
    try{ if(window.__munaRestoreCardHtml) html=window.__munaRestoreCardHtml()+html; }catch(e){}
    try{ if(window.__munaStandingHtml) html=window.__munaStandingHtml()+html; }catch(e){}
    try{ if(window.__munaTimesCardHtml) html+=window.__munaTimesCardHtml(); }catch(e){}
    try{ if(window.__munaMoneyCardHtml) html+=window.__munaMoneyCardHtml(); }catch(e){}
    try{ if(window.__munaReciteCardHtml) html+=window.__munaReciteCardHtml(); }catch(e){}
    try{ if(window.__munaKhatmaCardHtml) html+=window.__munaKhatmaCardHtml(); }catch(e){}
    try{ if(window.__munaQuizCardHtml) html+=window.__munaQuizCardHtml(); }catch(e){}
    try{ if(window.__munaSeasonCardHtml) html+=window.__munaSeasonCardHtml(); }catch(e){}
    try{ if(window.__munaBooksCardHtml) html+=window.__munaBooksCardHtml(); }catch(e){}
    try{ if(window.__munaDuaCardHtml) html+=window.__munaDuaCardHtml(); }catch(e){}
    try{ if(window.__munaNawawiCardHtml) html+=window.__munaNawawiCardHtml(); }catch(e){}
    view.innerHTML=html;
    try{ if(window.__munaTimesAfterPaint) window.__munaTimesAfterPaint(); }catch(e){}
    try{ if(window.__munaQuizAfterPaint) window.__munaQuizAfterPaint(); }catch(e){}
    try{ if(window.__munaBooksAfterPaint) window.__munaBooksAfterPaint(); }catch(e){}
    loadData(function(){ try{ window.munaHadithSearch(''); }catch(e){} if(window.__munaData && !window.__munaDataPainted){ window.__munaDataPainted=1; try{ paint(); }catch(e){} } });
    } finally { window.__munaPainting=0; try{ var _v0=document.getElementById('view'); var _s0=document.getElementById('munaStanding'); if(_v0&&_s0&&_v0.firstElementChild!==_s0){ _v0.insertBefore(_s0,_v0.firstElementChild); } }catch(e){} }
  }

  window.munaShowAdh=function(){
    var box=document.getElementById('munaAdhBox'); if(!box) return;
    if(!DATA){ box.innerHTML='<div class="muted tiny">بيجيب الأذكار…</div>'; loadData(function(){ window.munaShowAdh(); }); return; }
    var st=adhState();
    box.innerHTML=DATA.adhkar.map(function(it,i){
      return '<div class="card" style="padding:10px;margin:8px 0;background:transparent">'
        +'<div style="line-height:2">'+esc2(it.t)+'</div>'
        +'<div class="row between section"><small class="muted" id="munaAdhC_'+i+'">'+(st[i]||0)+' / '+(it.r||1)+'</small>'
        +'<button class="btn small" onclick="munaAdhTap('+i+')">زد +</button></div></div>';
    }).join('')+'<div class="muted tiny">المصدر: حصن المسلم (hisnmuslim.com) — أذكار الصباح والمساء زي ما هي منشورة.</div>';
  };

  window.__munaLoadData=function(cb){ return loadData(cb); };
  function loadData(cb){
    if(DATA){ if(cb) cb(); return; }
    fetch('./munafisun.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ DATA=j; window.__munaData=j; if(cb) cb(); }).catch(function(){ if(cb) cb(); });
  }

  function ensureMeta(){ try{ if(window.meta && !window.meta.munafisun) window.meta.munafisun=META; }catch(e){} }
  function ensureNav(){
    try{
      /* 7.9.104: «المتنافسون» اتنقل من الشريط السفلي لشيت «المزيد» */
      var sheet=document.getElementById('moreSheet'); if(!sheet || document.getElementById('munaMoreBtn')) return;
      var b=document.createElement('button'); b.id='munaMoreBtn'; b.type='button'; b.className='more-full';
      b.innerHTML='<span aria-hidden="true">🕌</span>المتنافسون';
      b.onclick=function(){ try{ if(typeof window.goPage==='function') window.goPage('munafisun'); }catch(e){} try{ if(typeof toggleMoreSheet==='function') toggleMoreSheet(false); }catch(e){} };
      sheet.insertBefore(b, sheet.querySelector('.more-full')||null);
    }catch(e){}
  }
  ensureMeta(); ensureNav();
  var _render=window.render;
  if(typeof _render==='function'){
    window.render=function(){
      try{ _render.apply(this,arguments); }catch(e){ console.warn('render',e); }
      try{ ensureMeta(); ensureNav(); if(window.page==='munafisun' && !document.getElementById('munaPtsCard')){ paint(); } }catch(e){}
    };
  }
  window.__munaPaint=paint;
})();
;

/* ---- block @7283 ---- */
/* v1 - «المتنافسون»: money terms as settings. The app only computes; nothing is charged or paid. */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function todayStr(){ var d=new Date(); return mk()+'-'+String(d.getDate()).padStart(2,'0'); }
  function n(x){ return Number(x)||0; }
  function egp(x){ return Math.round(n(x)).toLocaleString('en-GB'); }

  var DEF={ pv:1, cap:300, minPts:0, finePrayer:1, fineWird:1, dir:'deduct' };
  function cfg(create){
    var s=sp(); if(!s) return DEF;
    if(!s.worshipCfg){ if(!create) return DEF; s.worshipCfg={}; }
    var c=s.worshipCfg;
    Object.keys(DEF).forEach(function(k){ if(c[k]===undefined) c[k]=DEF[k]; });
    return c;
  }
  var PTS={ pray:10, late:1, nafl:4, naflMax:12, fast:20, adhkar:5, tasbih:5, quran:1, hadith:1, recite:5, quiz:1 };
  function dayPts(d){
    if(!d) return 0;
    var _pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var _in=0,_late=0;
    (d.p||[]).forEach(function(v,i){ if(!v) return; if(_pt[i]===1||_pt[i]===undefined) _in++; else _late++; });
    var p=_in*PTS.pray+_late*PTS.late;
    var nafl=Math.min(n(d.n)*PTS.nafl, PTS.naflMax);
    return p+nafl+(d.f?PTS.fast:0)+((d.am?PTS.adhkar:0)+(d.ae?PTS.adhkar:0))+(n(d.tz)>=100?PTS.tasbih:0)+(d.q?PTS.quran:0)+(d.h?PTS.hadith:0)+(n(d.r)*PTS.recite)+(d.quiz?PTS.quiz:0);
  }
  function monthOf(rec){
    var out={pts:0,prayers:0,wirdDays:0,days:0,first:''};
    if(!rec||!rec.d) return out;
    var m=mk(), keys=Object.keys(rec.d).filter(function(k){ return k.indexOf(m)===0; }).sort();
    keys.forEach(function(k){
      var d=rec.d[k]; out.pts+=dayPts(d);
      out.prayers+=(d.p||[]).filter(Boolean).length;
      if(d.q) out.wirdDays++;
      out.days++;
      if(!out.first) out.first=k;
    });
    return out;
  }
  function elapsedDays(first){
    var t=new Date();
    var start=first?new Date(first+'T00:00:00'):new Date(t.getFullYear(),t.getMonth(),t.getDate());
    var days=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-start)/86400000)+1;
    return Math.max(1,days);
  }
  function rows(){
    var s=sp(); if(!s) return [];
    var c=cfg(false), list=[];
    var ems=Object.keys(s.worship||{});
    if(!ems.length && me()) ems=[me()];
    ems.forEach(function(em){
      var rec=s.worship[em]||{};
      var m=monthOf(rec);
      var days=elapsedDays(m.first);
      var missedPrayers=Math.max(0, days*5-m.prayers);
      var missedWird=Math.max(0, days-m.wirdDays);
      var gross=m.pts*n(c.pv);
      var earned=Math.min(gross, n(c.cap));
      var capped=gross>n(c.cap);
      var fines=missedPrayers*n(c.finePrayer)+missedWird*n(c.fineWird);
      var net=c.dir==='deduct' ? earned-fines : earned;
      var mem=(s.members||[]).filter(function(x){ return String(x.email||'').toLowerCase()===em; })[0];
      list.push({email:em, name:(mem&&mem.name)||(em?em.split('@')[0]:'أنت'), pts:m.pts, days:days,
                 earned:earned, capped:capped, gross:gross, missedPrayers:missedPrayers, missedWird:missedWird,
                 fines:fines, net:net, belowMin: n(c.minPts)>0 && m.pts<n(c.minPts)});
    });
    return list.sort(function(a,b){ return b.pts-a.pts; });
  }

  window.munaSaveCfg=function(){
    var c=cfg(true); if(!c) return;
    c.pv=n((document.getElementById('munaCfgPv')||{}).value);
    c.cap=n((document.getElementById('munaCfgCap')||{}).value);
    c.minPts=n((document.getElementById('munaCfgMin')||{}).value);
    c.finePrayer=n((document.getElementById('munaCfgFP')||{}).value);
    c.fineWird=n((document.getElementById('munaCfgFW')||{}).value);
    var sel=document.getElementById('munaCfgDir'); if(sel) c.dir=sel.value;
    try{ persist(); }catch(e){}
    try{ toast('اتحفظت شروط الحساب ✅'); }catch(e){}
    try{ if(window.render) window.render(); }catch(e){}
  };

  function card(){
    var c=cfg(false), R=rows();
    var totalEarned=R.reduce(function(a,x){ return a+n(x.earned); },0);
    var totalFines=R.reduce(function(a,x){ return a+n(x.fines); },0);
    var html='<div class="card section" id="munaMoneyCard"><h3>💵 حساب الشهر (بالجنيه)</h3>'
      +'<div class="muted tiny">التطبيق بيحسب بس — مفيش أي دفع حقيقي ولا كارت ولا خصم من حساب. انت اللي بتسدد بينكم.</div>'
      +'<div class="row wrap section" style="gap:6px">'
      +'<label style="flex:1;min-width:140px">قيمة النقطة (ج)<input id="munaCfgPv" class="field" type="number" inputmode="decimal" value="'+c.pv+'"></label>'
      +'<label style="flex:1;min-width:140px">سقف الفرد في الشهر (ج)<input id="munaCfgCap" class="field" type="number" inputmode="decimal" value="'+c.cap+'"></label>'
      +'<label style="flex:1;min-width:140px">الحد الأدنى (نقطة)<input id="munaCfgMin" class="field" type="number" inputmode="numeric" value="'+c.minPts+'"></label>'
      +'<label style="flex:1;min-width:140px">غرامة الصلاة الفايتة (ج)<input id="munaCfgFP" class="field" type="number" inputmode="decimal" value="'+c.finePrayer+'"></label>'
      +'<label style="flex:1;min-width:140px">غرامة الورد (ج)<input id="munaCfgFW" class="field" type="number" inputmode="decimal" value="'+c.fineWird+'"></label>'
      +'<label style="flex:1;min-width:200px">الغرامة تتحسب إزاي<select id="munaCfgDir" class="field">'
      +'<option value="deduct"'+(c.dir==='deduct'?' selected':'')+'>تتخصم من مستحق الشخص</option>'
      +'<option value="record"'+(c.dir==='record'?' selected':'')+'>تتسجل على العيلة بس</option>'
      +'</select></label>'
      +'<button class="btn primary" onclick="munaSaveCfg()">حفظ الشروط</button></div>';

    if(!R.length){
      html+='<div class="muted tiny">لسه مفيش تسجيلات الشهر ده.</div></div>';
      return html;
    }
    html+='<div class="list">'+R.map(function(x){
      return '<div class="item" style="align-items:flex-start"><div class="item-main">'
        +'<b>'+esc2(x.name)+'</b>'
        +'<small>'+x.pts+' نقطة · '+x.earned+' ج'+(x.capped?' (وصل للسقف، كان هياخد '+x.gross+' ج)':'')+'</small>'
        +'<small>فايت '+x.missedPrayers+' صلاة و '+x.missedWird+' ورد · غرامات '+x.fines+' ج'+(x.belowMin?' · تحت الحد الأدنى':'')+'</small>'
        +(c.dir==='deduct'?'<small><b>الصافي: '+x.net+' ج</b></small>':'<small>الصافي قبل الغرامة: '+x.earned+' ج</small>')
        +'</div></div>';
    }).join('')+'</div>';
    html+='<div class="muted tiny section">مجموع المكافآت '+egp(totalEarned)+' ج · مجموع الغرامات '+egp(totalFines)+' ج · '
      +(c.dir==='deduct'?'الغرامات بتتخصم من مستحق كل واحد.':'الغرامات متسجلة على العيلة بس ومش بتتخصم من حد.')
      +' · السقف '+c.cap+' ج للفرد في الشهر.</div></div>';
    return html;
  }

  // paint the money card after the page paints, and make sure the page title exists before render reads it
  function meta(){ try{ window.meta=window.meta||{}; if(!window.meta.munafisun) window.meta.munafisun=['المتنافسون','نافس عيلتك في الطاعات']; }catch(e){} }
  window.__munaMoneyCardHtml=function(){ try{ return card(); }catch(e){ return ''; } };
  meta();
})();
;

/* ---- block @7410 ---- */
/* v1 - «المتنافسون»: recitation (تسميع) requests approved by a family supervisor.
   The app never judges a recitation. A person approves, and only then do the 5 points land. */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function myName(){ try{ return (db.profile&&db.profile.name)||'عضو'; }catch(e){ return 'عضو'; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function isSupervisor(){
    try{
      var s=sp(); if(!s) return false;
      var m=(s.members||[]).filter(function(x){ return String(x.email||'').toLowerCase()===me(); })[0];
      if(m && (m.role==='owner'||m.role==='admin')) return true;
      if(window.isOwner) return !!window.isOwner(s);
    }catch(e){}
    return false;
  }

  window.munaAskRecite=function(kind){
    var s=sp(); if(!s) return;
    s.worshipReq=s.worshipReq||[];
    var ref=(document.getElementById('munaRecRef')||{}).value||'';
    if(!String(ref).trim()){ try{ toast('اكتب اسم السورة أو رقم الحديث'); }catch(e){} return; }
    s.worshipReq.push({id:(window.uid?uid():('r'+Date.now())), email:me(), name:myName(), kind:kind, ref:String(ref).trim(), status:'pending', at:todayStr()});
    try{ persist(); }catch(e){}
    try{ toast('اتبعت للمشرف يراجعه ✅'); }catch(e){}
    try{ window.render(); }catch(e){}
  };
  window.munaAnswerRecite=function(id,ok){
    var s=sp(); if(!s||!s.worshipReq) return;
    if(!isSupervisor()){ try{ toast('الموافقة للمشرف بس'); }catch(e){} return; }
    var r=s.worshipReq.filter(function(x){ return x.id===id; })[0]; if(!r) return;
    r.status=ok?'approved':'rejected';
    if(ok){
      var em=r.email||'me';
      s.worship=s.worship||{};
      s.worship[em]=s.worship[em]||{d:{}};
      var t=todayStr();
      s.worship[em].d[t]=s.worship[em].d[t]||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0,h:0,r:0};
      s.worship[em].d[t].r=(Number(s.worship[em].d[t].r)||0)+1;
    }
    try{ persist(); }catch(e){}
    try{ toast(ok?'اتقبل التسميع، والنقاط نزلت ✅':'اترفض التسميع'); }catch(e){}
    try{ window.render(); }catch(e){}
  };

  function card(){
    var s=sp(); if(!s) return '';
    var req=(s.worshipReq||[]).filter(function(x){ return x.status==='pending'; });
    var sup=isSupervisor();
    var html='<div class="card section" id="munaReciteCard"><h3>🧠 تسميع (٥ نقاط)</h3>'
      +'<div class="muted tiny">التطبيق مش بيصحح التسميع بنفسه. انت بتكتب هتسمّع إيه، والمشرف في العيلة هو اللي يوافق، وبعد موافقته بتنزل النقاط.</div>'
      +'<div class="row section"><input id="munaRecRef" class="field" placeholder="اسم السورة أو رقم الحديث"></div>'
      +'<div class="row wrap" style="gap:6px"><button class="btn small" onclick="munaAskRecite(\'quran\')">📖 قرآنه</button><button class="btn small" onclick="munaAskRecite(\'hadith\')">📚 حديثه</button></div>';
    if(req.length){
      html+='<div class="section"><div class="muted tiny">طلبات مستنية ('+req.length+')</div><div class="list">'+req.map(function(r){
        return '<div class="item"><div class="item-main"><b>'+esc2(r.name)+'</b><small>'+(r.kind==='quran'?'قرآن':'حديث')+' · '+esc2(r.ref)+' · '+esc2(r.at)+'</small></div>'
          +(sup?'<button class="btn primary small" onclick="munaAnswerRecite(\''+r.id+'\',true)">✅ موافقة</button><button class="btn danger small" onclick="munaAnswerRecite(\''+r.id+'\',false)">❌ رفض</button>':'<span class="pill">مستني المشرف</span>')
          +'</div>';
      }).join('')+'</div></div>';
    } else {
      html+='<div class="muted tiny section">مفيش طلبات تسميع مستنية.</div>';
    }
    html+='<div class="muted tiny">الصوت مش بيتسجل جوه التطبيق في النسخة دي: تسجيل الصوت محتاج تخزين مدفوع، ومساحة العيلة مستند واحد مايستحملش صوت.</div></div>';
    return html;
  }

  window.__munaReciteCardHtml=function(){ try{ return card(); }catch(e){ return ''; } };
})();
;

/* ---- block @7481 ---- */
/* v1 - keep the المتنافسون page painted no matter who calls render */
(function(){
  function fix(){
    try{
      if(!window.__munaWant) return;
      var v=document.getElementById('view'); if(!v) return;
      var pt=document.getElementById('pageTitle'); if(pt && pt.textContent!=='المتنافسون') pt.textContent='المتنافسون';
      var ps=document.getElementById('pageSub'); if(ps) ps.textContent='نافس عيلتك في الطاعات';
      if(!document.getElementById('munaPtsCard') && window.__munaPaint) window.__munaPaint();
    }catch(e){ console.warn('muna fix',e); }
  }
  var _gp=window.goPage;
  if(typeof _gp==='function'){
    window.goPage=function(pg){ window.__munaWant=(pg==='munafisun'); try{ var r=_gp.apply(this,arguments); }catch(e){ console.warn(e); } setTimeout(function(){ if(window.__munaWant) fix(); else unmark(); },80); return r; };
  }
  function unmark(){
    try{
      var v=document.getElementById('view'); if(v) v.classList.remove('muna-page');
      document.body.classList.remove('muna-on');
    }catch(e){}
  }
  function tick(){
    try{
      if(!window.__munaWant){ unmark(); return; }
      var v=document.getElementById('view'); if(!v) return;
      v.classList.add('muna-page');
      var pt=document.getElementById('pageTitle'); if(pt && pt.textContent!=='المتنافسون') pt.textContent='المتنافسون';
      var ps=document.getElementById('pageSub'); if(ps) ps.textContent='نافس عيلتك في الطاعات';
      document.body.classList.add('muna-on');
      try{ var _s1=document.getElementById('munaStanding'); if(_s1 && v.firstElementChild!==_s1) v.insertBefore(_s1, v.firstElementChild); }catch(e){}
      if(!document.getElementById('munaPtsCard') && window.__munaPaint) window.__munaPaint();
    }catch(e){ console.warn('muna tick',e); }
  }
  setInterval(tick, 700);
  document.addEventListener('click', function(ev){
    try{
      var el=ev.target&&ev.target.closest?ev.target.closest('[data-page],[data-go],[data-bnav]'):null;
      if(!el) return;
      var target=el.getAttribute('data-page')||el.getAttribute('data-go')||el.getAttribute('data-bnav')||'';
      window.__munaWant=(target==='munafisun');
      setTimeout(tick, 120);
    }catch(e){}
  }, true);
  document.addEventListener('click', function(){ setTimeout(fix, 120); }, true);
})();
;

/* ---- block @7534 ---- */
/* v1 - private chat: long-press sheet (react / reply / forward / copy) and an emoji row in the composer */
(function(){
  var EMOJI=['👍','❤️','😂','🙏','😮','😢'];
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function thread(email){
    var s=null; try{ s=current(); }catch(e){ return null; }
    s.directMessages=s.directMessages||[];
    var em=String(email||'').toLowerCase();
    var th=s.directMessages.filter(function(t){ return String(t.withEmail||'').toLowerCase()===em; })[0];
    if(!th){ th={id:(window.uid?uid():('d'+Date.now())), withEmail:em, withName:(window.__mfaDMTarget||{}).name||'عضو', messages:[]}; s.directMessages.push(th); }
    th.messages=th.messages||[];
    return th;
  }
  function save(){ try{ persist(); }catch(e){} }

  function sheet(msgIndex){
    close();
    var th=thread((window.__mfaDMTarget||{}).email); if(!th) return;
    var m=th.messages[msgIndex]; if(!m) return;
    var d=document.createElement('div');
    d.id='dmSheet';
    d.style.cssText='position:fixed;inset:0;z-index:10060;background:#00000099;display:flex;align-items:flex-end;justify-content:center';
    d.innerHTML='<div style="width:min(420px,100%);background:var(--panel);border-radius:20px 20px 0 0;padding:14px">'
      +'<div class="row" style="gap:8px;justify-content:center;font-size:26px;margin-bottom:10px">'
      +EMOJI.map(function(e,i){ return '<button data-r="'+i+'" style="background:transparent;border:0;font-size:26px;cursor:pointer">'+e+'</button>'; }).join('')
      +'</div>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="reply">↩️ رد على الرسالة</button>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="copy">📋 نسخ</button>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="fwd">↪️ تحويل لشات العيلة</button>'
      +'<button class="btn" style="width:100%" data-a="close">إلغاء</button>'
      +'</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function(ev){
      var t=ev.target;
      if(t===d){ close(); return; }
      var ri=t.getAttribute&&t.getAttribute('data-r');
      if(ri!==null && ri!==undefined){ setReaction(th,m,EMOJI[Number(ri)]); close(); return; }
      var a=t.getAttribute&&t.getAttribute('data-a');
      if(a==='reply'){ window.__mfaDMReply={who:m.who,text:m.text||''}; close(); render(); }
      else if(a==='copy'){ try{ navigator.clipboard.writeText(m.text||''); toast('اتنقلت ✅'); }catch(e){} close(); }
      else if(a==='fwd'){ forward(m); close(); }
      else if(a==='close'){ close(); }
    });
  }
  function close(){ var d=document.getElementById('dmSheet'); if(d) d.remove(); }
  function setReaction(th,m,emoji){
    m.reactions=m.reactions||{};
    var k=me()||'me';
    if(m.reactions[k]===emoji) delete m.reactions[k]; else m.reactions[k]=emoji;
    save(); render();
  }
  function forward(m){
    try{
      var s=current();
      s.familyChat=s.familyChat||[];
      s.familyChat.push({id:(window.uid?uid():('f'+Date.now())), who:(db.profile&&db.profile.name)||'أنت', whoEmail:(db.profile&&db.profile.email)||'',
        text:(m.text||''), time:new Date().toLocaleString('en-GB'), type:'text', forwarded:true, fwdFrom:(m.who||'')});
      save(); toast('اتحوّلت لشات العيلة ✅');
    }catch(e){}
  }

  // render with reactions, reply strip and long-press hooks
  var _render=window.__mfaDMRender;
  /* ===== مسح الرسائل زي الواتس: امسح عندي / امسح للطرفين / امسح الشات ===== */
  function __dmMap(){ db.dmHidden=db.dmHidden||{}; return db.dmHidden; }
  function __dmHidden(cid,mid){ try{ return (__dmMap()[cid]||[]).indexOf(String(mid))>=0; }catch(e){ return false; } }
  function __dmHide(cid,mid){ var m=__dmMap(); var a=m[cid]=m[cid]||[]; if(a.indexOf(String(mid))<0) a.push(String(mid)); }
  function __dmMs(x){
    try{ if(x&&x.clientMs) return +x.clientMs;
      var p=String(x&&x.time||'').split(', '); var d=(p[0]||'').split('/'); var t=(p[1]||'00:00:00').split(':');
      if(d.length===3) return new Date(+d[2], (+d[1]||1)-1, +d[0], +(t[0]||0), +(t[1]||0), +(t[2]||0)).getTime();
    }catch(e){}
    return 0;
  }
  function __dmAsk(idx){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var msg=(th.messages||[])[idx]; if(!msg) return;
    var mine=String(msg.whoEmail||'').toLowerCase()===me();
    var when=__dmMs(msg);
    var fresh=!when || (Date.now()-when) < 60*3600*1000;
    var h='<p class="muted tiny">'+esc2(String(msg.text||('نوع الرسالة: '+(msg.type||'text'))).slice(0,70))+'</p><div class="row wrap" style="gap:8px">'
      +'<button class="btn" onclick="__dmDelete('+idx+',\'me\')">امسح عندي</button>'
      +((mine&&fresh)?'<button class="btn danger" onclick="__dmDelete('+idx+',\'all\')">امسح للطرفين</button>':'')
      +'</div>'
      +((mine&&!fresh)?'<p class="muted tiny">الرسالة قديمة عن 60 ساعة، فمينفعش تمسحها للطرفين — تقدر تمسحها عندك بس.</p>':'')
      +((!mine)?'<p class="muted tiny">الرسالة دي من الطرف التاني، فتقدر تمسحها عندك بس.</p>':'');
    simpleModal('مسح الرسالة', h, function(){});
  }
  window.__dmDelete=function(idx,mode){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var msg=(th.messages||[])[idx]; if(!msg) return;
    var cid=window.__dmCid(t);
    if(mode==='me'){
      __dmHide(cid,msg.id); save(); try{ closeModal(); }catch(e){}
      window.__mfaDMRender(); try{ toast('اتمسحت عندك بس ✅'); }catch(e){}
      return;
    }
    if(typeof window.firebaseDeleteDirectMsg!=='function'){ try{ toast('محتاج نت عشان تمسحها للطرفين'); }catch(e){} return; }
    window.firebaseDeleteDirectMsg(String(msg.id)).then(function(r){
      if(r!=='sent'){ try{ toast('مش قادر أمسحها للطرفين — جرّب تاني'); }catch(e){} return; }
      msg.type='text'; msg.text='تم حذف هذه الرسالة'; msg.photoUrl=''; msg.audioUrl=''; msg.deleted=true;
      save(); try{ closeModal(); }catch(e){}
      window.__mfaDMRender(); try{ toast('اتمسحت للطرفين ✅'); }catch(e){}
    });
  };
  function sheet(idx){ __dmAsk(idx); }
  window.__mfaClearDirectAsk=function(){
    if(!window.__mfaDMTarget) return;
    simpleModal('مسح الشات كله','<p class="muted tiny">المحادثة هتختفي من عندك انت بس، والطرف التاني هيفضل شايفها زي ما هي.</p><div class="row wrap" style="gap:8px"><button class="btn danger" onclick="__mfaClearDirectDo()">امسح الشات عندي</button></div>',function(){});
  };
  window.__mfaClearDirectDo=function(){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var cid=window.__dmCid(t);
    (th.messages||[]).forEach(function(x){ if(x&&x.id) __dmHide(cid,x.id); });
    save(); try{ closeModal(); }catch(e){}
    window.__mfaDMRender(); try{ toast('اتمسح الشات عندك 🗑️'); }catch(e){}
  };

  window.__mfaDMRender=function(){
    var t=window.__mfaDMTarget; if(!t) return;
    var box=document.getElementById('dmFloatBox'); if(!box) return;
    var th=thread(t.email); if(!th) return;
    var msgs=th.messages.slice().filter(function(m){ return !__dmHidden(window.__dmCid(t), m&&m.id); }).sort(function(a,b){ return String(a.time||'').localeCompare(String(b.time||'')); });
    box.innerHTML=msgs.length?msgs.map(function(m,idx){
      var mine=String(m.whoEmail||'').toLowerCase()===me();
      var inner='';
      if(m.type==='photo'&&(m.photoUrl||m.photo)) inner='<img src="'+esc2(/^(https:\/\/|data:image\/|blob:)/i.test(String(m.photoUrl||m.photo||'').trim())?String(m.photoUrl||m.photo).trim():'')+'" style="max-width:100%;border-radius:10px;display:block" alt="">';
      else if(m.type==='voice'&&m.audioUrl) inner='<audio controls src="'+esc2(m.audioUrl)+'" style="max-width:190px"></audio>';
      else inner='<div>'+esc2(m.text||'')+'</div>';
      var re=m.reactions||{}; var keys=Object.keys(re);
      var react=keys.length?'<div style="margin-top:4px;font-size:14px">'+keys.map(function(k){ return re[k]; }).join(' ')+'</div>':'';
      var rep=m.replyTo?'<div style="border-right:3px solid #ffffff88;padding-right:6px;margin-bottom:4px;opacity:.85;font-size:11.5px">'+esc2(m.replyTo.who||'')+': '+esc2(String(m.replyTo.text||'').slice(0,60))+'</div>':'';
      return '<div class="dm-b'+(mine?' mine':'')+'" data-dmi="'+idx+'">'+rep+inner+react+'<small>'+esc2(m.time||'')+'</small></div>';
    }).join(''):'<div class="dm-empty">لسه مفيش رسائل بينكم — ابدأ بأول رسالة 🤫</div>';
    box.scrollTop=box.scrollHeight;
    // reply strip
    var comp=document.querySelector('#dmFloat .dm-compose');
    var old=document.getElementById('dmReplyStrip'); if(old) old.remove();
    if(comp && window.__mfaDMReply){
      var r=document.createElement('div'); r.id='dmReplyStrip';
      r.style.cssText='display:flex;gap:6px;align-items:center;background:var(--panel2);border-radius:10px;padding:6px 8px;margin-bottom:6px;font-size:12px';
      r.innerHTML='<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">↩️ '+esc2(window.__mfaDMReply.who||'')+': '+esc2(String(window.__mfaDMReply.text||'').slice(0,50))+'</span><button style="border:0;background:transparent;font-size:16px;cursor:pointer" id="dmReplyX">✕</button>';
      comp.parentNode.insertBefore(r, comp);
      r.querySelector('#dmReplyX').onclick=function(){ window.__mfaDMReply=null; window.__mfaDMRender(); };
    }
    // emoji row + long press
    if(comp && !document.getElementById('dmEmojiRow')){
      var row=document.createElement('div'); row.id='dmEmojiRow';
      row.style.cssText='display:flex;gap:4px;padding:4px 8px;overflow:auto';
      row.innerHTML=EMOJI.map(function(e){ return '<button data-e="'+e+'" style="border:0;background:transparent;font-size:20px;cursor:pointer">'+e+'</button>'; }).join('');
      comp.parentNode.insertBefore(row, comp);
      row.addEventListener('click', function(ev){
        var e=ev.target.getAttribute&&ev.target.getAttribute('data-e'); if(!e) return;
        var inp=document.getElementById('dmFloatInput'); if(!inp) return;
        inp.value=(inp.value||'')+e; inp.focus();
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('.dm-b'), function(el){
      var idx=Number(el.getAttribute('data-dmi'));
      var timer=null;
      var start=function(){ clearTimeout(timer); timer=setTimeout(function(){ sheet(idx); }, 450); };
      var stop=function(){ clearTimeout(timer); };
      el.addEventListener('touchstart', start, {passive:true});
      el.addEventListener('touchend', stop);
      el.addEventListener('touchmove', stop);
      el.addEventListener('mousedown', start);
      el.addEventListener('mouseup', stop);
      el.addEventListener('contextmenu', function(ev){ ev.preventDefault(); sheet(idx); });
    });
  };

  // attach replyTo when sending
  var _send=window.__mfaDMSend;
  if(typeof _send==='function'){
    window.__mfaDMSend=function(){
      var t=window.__mfaDMTarget;
      var inp=document.getElementById('dmFloatInput');
      var txt=(inp&&inp.value||'').trim();
      var r=window.__mfaDMReply;
      var res=_send.apply(this,arguments);
      if(t && txt && r){
        try{
          var th=thread(t.email);
          var last=th.messages[th.messages.length-1];
          if(last && !last.replyTo){ last.replyTo={who:r.who,text:r.text}; }
          window.__mfaDMReply=null;
          save(); window.__mfaDMRender();
        }catch(e){}
      }
      return res;
    };
  }
})();
;

/* ---- block @7733 ---- */
/* v1 - المتنافسون: الأربعون النووية (التفسير المتواصل اتشال؛ التفسير بقى من جوه المصحف عند الضغط على الآية) */
(function(){
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }


  window.munaNawawiOpen=function(n){
    var box=document.getElementById('munaNawawiBox'); if(!box) return;
    var DATA=window.__munaData;
    if(!DATA||!DATA.nawawi40){
      box.innerHTML='<div class="muted tiny">بيجيب الحديث…</div>';
      if(window.__munaLoadData) window.__munaLoadData(function(){ window.munaNawawiOpen(n); });
      else box.innerHTML='<div class="muted tiny">مش قادر أجيب الأحاديث دلوقتي. جرّب تاني.</div>';
      return;
    }
    var it=DATA.nawawi40.filter(function(h){ return Number(h.n)===Number(n); })[0];
    if(!it){ box.innerHTML='<div class="muted tiny">مفيش حديث بالرقم ده.</div>'; return; }
    box.innerHTML='<div class="muted tiny">الحديث '+esc2(it.n)+' اتفتح في شيت.</div>';
    var html='<div style="line-height:2.1;font-size:18px">'+esc2(it.a)+'</div>'
      +'<div class="src">المصدر: '+esc2(window.__munaArSrc?window.__munaArSrc(it.s):(it.s||''))+(it.r?(' · راويه: '+esc2(window.__munaArRaw?window.__munaArRaw(it.r):it.r)):'')+'</div>'
      +'<div id="nawSharah" style="margin-top:12px"></div>'
      +'<button class="btn" id="nawSharahBtn" style="width:100%;margin-top:10px">📖 اقرأ الشرح</button>';
    if(window.__mfaSheet) window.__mfaSheet('الحديث '+it.n+' — الأربعون النووية', html);
    var d=document.getElementById('mfaSheet');
    var b2=d&&d.querySelector('#nawSharahBtn');
    if(b2) b2.onclick=function(){
      var area=d.querySelector('#nawSharah');
      if(area){ area.innerHTML='<div style="color:#9fc4ba">بيجيب الشرح…</div>'; }
      try{ if(window.__munaNawawiSharh) window.__munaNawawiSharh(it.n, area); }catch(e){}
    };
  };
  window.__munaNawawiCardHtml=function(){
    var DATA=window.__munaData;
    if(!DATA||!DATA.nawawi40) return '<div class="card section" id="munaNawawiCard"><h3>📜 الأربعون النووية</h3><div class="muted tiny">بيجيب الأحاديث…</div></div>';
    var list=DATA.nawawi40;
    return '<div class="card section" id="munaNawawiCard"><h3>📜 الأربعون النووية</h3>'
      +'<div class="muted tiny">الأحاديث بأرقامها زي ما هي في المصدر، والنص العربي كما هو منشور. اضغط على رقم الحديث، وتحت الحديث هتلاقي زر «اقرأ الشرح» لشرح ابن دقيق العيد.</div>'
      +'<div class="row wrap" style="gap:4px;margin:8px 0">'+list.map(function(h){
          return '<button class="btn small" onclick="munaNawawiOpen('+h.n+')">'+h.n+'</button>';
        }).join('')+'</div>'
      +'<div id="munaNawawiBox"><div class="muted tiny">اختار رقم الحديث.</div></div></div>';
  };
})();
;

/* ---- block @7805 ---- */
/* v1 - المتنافسون: own visual identity, prayer times from location, day streak */
(function(){
  var PRAYERS=['الفجر','الظهر','العصر','المغرب','العشاء'];
  var KEYS=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  var PATTERN="data:image/svg+xml;utf8,"+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">'+
    '<g fill="none" stroke="%23e6c877" stroke-width="1">'+
    '<path d="M32 2 L62 32 L32 62 L2 32 Z"/>'+
    '<circle cx="32" cy="32" r="12"/>'+
    '<path d="M32 14 L44 26 L44 38 L32 50 L20 38 L20 26 Z"/>'+
    '</g></svg>');

  var FAMILY_SVG='<svg viewBox="0 0 220 110" width="100%" height="86" aria-hidden="true">'
    +'<defs><radialGradient id="mg" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#e6c877" stop-opacity=".5"/><stop offset="70%" stop-color="#e6c877" stop-opacity=".12"/><stop offset="100%" stop-color="#e6c877" stop-opacity="0"/></radialGradient></defs>'
    +'<ellipse cx="110" cy="46" rx="104" ry="52" fill="url(#mg)"/>'
    +'<g fill="#06201c">'
    +'<circle cx="110" cy="34" r="13"/>'
    +'<path d="M96 48 q14 -8 28 0 l4 30 q-18 6 -36 0 z"/>'
    +'<circle cx="70" cy="42" r="11"/>'
    +'<path d="M58 54 q12 -7 24 0 l3 26 q-15 5 -30 0 z"/>'
    +'<circle cx="150" cy="42" r="11"/>'
    +'<path d="M138 54 q12 -7 24 0 l3 26 q-15 5 -30 0 z"/>'
    +'<circle cx="92" cy="62" r="8"/>'
    +'<path d="M84 70 q8 -5 16 0 l2 20 q-10 3 -20 0 z"/>'
    +'<circle cx="128" cy="62" r="8"/>'
    +'<path d="M120 70 q8 -5 16 0 l2 20 q-10 3 -20 0 z"/>'
    +'</g>'
    +'<path d="M18 96 q92 -18 184 0" stroke="#e6c877" stroke-opacity=".35" fill="none" stroke-width="1.5"/>'
    +'</svg>';

  function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function myRec(){
    var s=sp(); if(!s||!s.worship) return {};
    return (s.worship[me()]||{}).d||{};
  }
  function streak(){
    var d=myRec(), n=0, cur=new Date();
    for(var i=0;i<400;i++){
      var k=cur.getFullYear()+'-'+String(cur.getMonth()+1).padStart(2,'0')+'-'+String(cur.getDate()).padStart(2,'0');
      var rec=d[k];
      var any=rec && ((rec.p||[]).filter(Boolean).length>0 || rec.q || rec.f || rec.am || rec.ae);
      if(any){ n++; cur.setDate(cur.getDate()-1); } else break;
    }
    return n;
  }
  function streakPts(){ var s=streak(); return Math.min(10, Math.max(0, s-1)); }

  // prayer times
  var times=null;
  function coords(cb){
    try{
      var s=sp(); var loc=(s&&s.location)||(db.settings&&db.settings.location);
      if(loc&&loc.lat&&loc.lon) return cb(loc.lat,loc.lon,'موقعك المحفوظ');
    }catch(e){}
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(function(p){ cb(p.coords.latitude,p.coords.longitude,'موقعك دلوقتي'); },
        function(){ cb(30.0444,31.2357,'القاهرة (المكان الافتراضي)'); },{timeout:8000,maximumAge:600000});
    } else cb(30.0444,31.2357,'القاهرة (المكان الافتراضي)');
  }
  function loadTimes(){
    coords(function(lat,lon,label){
      var d=new Date(), ds=String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear();
      fetch('https://api.aladhan.com/v1/timings/'+ds+'?latitude='+lat+'&longitude='+lon+'&method=5')
        .then(function(r){ return r.json(); })
        .then(function(j){ times={t:(j.data&&j.data.timings)||{}, label:label, meta:((j.data&&j.data.meta)||{}).method||{}}; paintTimes(); })
        .catch(function(){ var b=document.getElementById('munaTimesBox'); if(b) b.innerHTML='<div class="muted tiny">مش قادر أجيب المواقيت دلوقتي. جرّب تاني والنت شغال.</div>'; });
    });
  }
  function mins(hhmm){ var p=String(hhmm||'').split(':'); return (Number(p[0])||0)*60+(Number(p[1])||0); }
  function nowMins(){ var d=new Date(); return d.getHours()*60+d.getMinutes(); }
  function paintTimes(){
    var box=document.getElementById('munaTimesBox'); if(!box||!times) return;
    var d=myRec()[todayStr()]||{p:[0,0,0,0,0]};
    var nm=nowMins(), nextIdx=-1;
    for(var i=0;i<KEYS.length;i++){ if(mins(times.t[KEYS[i]])>nm){ nextIdx=i; break; } }
    var html='<div class="list">';
    KEYS.forEach(function(k,i){
      var t=times.t[k]||'—';
      var done=(d.p||[])[i];
      var passed=mins(t)<nm;
      var nudge=passed&&!done;
      html+='<div class="item"><div class="item-main"><b>'+PRAYERS[i]+'</b>'
        +'<small>'+(nextIdx===i?'الجاية':'')+(nudge?' · عدّت وانت لسه مسجلتهاش':'')+'</small></div>'
        +'<span class="pill">'+esc2(t)+'</span>'
        +(nudge?'<button class="btn small" onclick="munaPray('+i+')">سجّلها</button>':'')
        +'</div>';
    });
    html+='</div><div class="muted tiny">المواقيت من api.aladhan.com — طريقة '+(times.meta.name||'الهيئة المصرية العامة للمساحة')+' · '+esc2(times.label)+'. الأذان نفسه مش بيتشغل تلقائي في النسخة دي.</div>';
    box.innerHTML=html;
  }
  window.munaReloadTimes=function(){ loadTimes(); };
  window.__munaPrayerWindow=function(i){
    try{
      if(!times || !times.t) return null;
      var start=mins(times.t[KEYS[i]]);
      var end=(i<KEYS.length-1)?mins(times.t[KEYS[i+1]]):(24*60);
      if(isNaN(start)) return true;
      var now=nowMins();
      if(i===KEYS.length-1 && now<start) return true; /* after midnight counts as the same night */
      return now>=start && now<end;
    }catch(e){ return true; }
  };

  window.__munaStreakPts=streakPts;
  window.__munaHeroHtml=function(){
    var s=streak(), pts=streakPts();
    return '<div class="muna-hero"><div class="pat" style="background-image:url(&quot;'+PATTERN+'&quot;)"></div>'
      +'<div class="body"><h2>المتنافسون</h2><p>عيلة واحدة، وهدف واحد: نكون أحسن الشهر ده.</p>'
      +'<div style="margin:8px 0 4px">'+FAMILY_SVG+'</div>'
      +'<div class="stat"><div><b>'+s+'</b><span>يوم متواصل</span></div><div><b>'+pts+'</b><span>نقاط السلسلة</span></div></div>'
      +'<p style="margin-top:8px">السلسلة: كل يوم تسجل فيه عبادة بيزيد يوم. النقاط +1 لكل يوم متواصل بعد الأول، بحد أقصى 10 في الشهر.</p>'
      +'</div></div>';
  };
  window.__munaTimesCardHtml=function(){
    return '<div class="card section" id="munaTimesCard"><h3>🕌 مواقيت الصلاة</h3>'
      +'<div id="munaTimesBox"><div class="muted tiny">بيجيب المواقيت…</div></div>'
      +'<button class="btn small section" onclick="munaReloadTimes()">🔄 تحديث المواقيت</button></div>';
  };
  window.__munaTimesAfterPaint=function(){ if(times) paintTimes(); else loadTimes(); };

  // mark the page for its own look
  var _sync=window.firebaseSyncFamilySpace;
  if(typeof _sync==='function'){
    window.firebaseSyncFamilySpace=function(){
      try{ var s=current(); if(!s || !s.members || !s.members.length || !s.id){ console.warn('muna: skip family sync on an unloaded space'); return; } }catch(e){}
      return _sync.apply(this,arguments);
    };
  }
  var _gp=window.goPage;
  if(typeof _gp==='function'){
    window.goPage=function(pg){
      try{
        var v=document.getElementById('view');
        if(v){ if(pg==='munafisun') v.classList.add('muna-page'); else v.classList.remove('muna-page'); }
      }catch(e){}
      var _r=_gp.apply(this,arguments);
      try{
        if(pg==='munafisun'){
          if(window.__munaPaint) window.__munaPaint();
          var v2=document.getElementById('view');
          if(v2 && window.__munaStandingHtml){
            var _st=document.getElementById('munaStanding');
            if(!_st){
              var _d=document.createElement('div'); _d.innerHTML=window.__munaStandingHtml();
              var _c=_d.firstElementChild;
              if(_c) v2.insertBefore(_c, v2.firstChild);
            } else if(v2.firstElementChild!==_st){
              try{ v2.insertBefore(_st, v2.firstElementChild); }catch(e){}
            }
          }
        }
      }catch(e){}
      return _r;
    };
  }
})();
;

/* ---- block @7966 ---- */
/* v1 - المتنافسون: family khatma, question of the day, seasonal challenges */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function myName(){ try{ return (db.profile&&db.profile.name)||'أنت'; }catch(e){ return 'أنت'; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function todayStr(){ var d=new Date(); return mk()+'-'+String(d.getDate()).padStart(2,'0'); }
  function save(){ try{ persist(); }catch(e){} }

  /* ---------- family khatma ---------- */
  function khatma(){
    var s=sp(); if(!s) return null;
    if(!s.members || !s.members.length || !s.id) return null; /* space not loaded yet: never invent data */
    if(!s.khatma || s.khatma.month!==mk()){
      var mem=(s.members&&s.members.length)?s.members:[{name:myName(),email:me()}];
      var n=mem.length||1, per=Math.ceil(604/n), parts=[];
      mem.forEach(function(m,i){
        var from=i*per+1, to=Math.min(604,(i+1)*per);
        parts.push({email:String(m.email||'').toLowerCase(), name:m.name||'عضو', from:from, to:to, done:false});
      });
      s.khatma={month:mk(), total:604, parts:parts};
    }
    return s.khatma;
  }
  window.munaKhatmaToggle=function(email){
    var k=khatma(); if(!k) return;
    save();
    var p=k.parts.filter(function(x){ return x.email===String(email||'').toLowerCase(); })[0];
    if(!p) return;
    if(p.email!==me()){ try{ toast('ده جزء حد تاني'); }catch(e){} return; }
    p.done=!p.done; save();
    try{ window.__munaPaint&&window.__munaPaint(); }catch(e){}
  };
  window.__munaKhatmaCardHtml=function(){
    var k=khatma(); if(!k) return '';
    var donePages=k.parts.reduce(function(a,p){ return a+(p.done?(p.to-p.from+1):0); },0);
    var pct=Math.round(donePages/k.total*100);
    return '<div class="card section" id="munaKhatmaCard"><h3>📗 ختمة العيلة</h3>'
      +'<div class="muted tiny">القرآن كله (604 صفحة) مقسوم على أعضاء العيلة بالتساوي. كل واحد بيعلّم لما يخلص جزئه، والختمة بتتقفل لما الكل يخلص.</div>'
      +'<div style="height:8px;background:#0a2420;border-radius:99px;overflow:hidden;margin:8px 0"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div>'
      +'<div class="muted tiny">'+donePages+' من '+k.total+' صفحة ('+pct+'%)</div>'
      +'<div class="list section">'+k.parts.map(function(p){
          var pages=p.to-p.from+1;
          return '<div class="item"><div class="item-main"><b>'+esc2(p.name)+(p.done?' ✅':'')+'</b><small>من صفحة '+p.from+' لـ '+p.to+' ('+pages+' صفحة)</small></div>'
            +(p.email===me()?('<button class="btn small" onclick="munaKhatmaToggle(\''+p.email+'\')">'+(p.done?'رجّع':'خلّصت جزئي')+'</button>'):'<span class="pill">'+(p.done?'خلص':'جاري')+'</span>')
            +'</div>';
        }).join('')+'</div>'
      +'<div class="muted tiny">التقسيم بيتجدد أول كل شهر. مفيش نقاط على الختمة في النسخة دي، عشان مايبقاش فيه حافز للسرعة على حساب التدبر.</div></div>';
  };

  /* ---------- question of the day ---------- */
  var QS=[{s:2,a:255},{s:18,a:10},{s:24,a:35},{s:39,a:53},{s:55,a:13},{s:67,a:2},{s:94,a:5}];
  function qkey(){ return 'mfa_q_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')+'_'+todayStr(); }
  function qState(){ try{ return JSON.parse(localStorage.getItem(qkey())||'{}'); }catch(e){ return {}; } }
  function dayIdx(){ var d=new Date(); var start=new Date(d.getFullYear(),0,0); return Math.floor((d-start)/86400000); }
  function curQ(){ return QS[dayIdx()%QS.length]; }
  window.munaAnswer=function(choice){
    var st=qState(); if(st.answered) return;
    var q=curQ();
    st.answered=choice; st.correct=(Number(choice)===q.s);
    try{ localStorage.setItem(qkey(), JSON.stringify(st)); }catch(e){}
    if(st.correct){
      try{
        var s=sp(); s.worship=s.worship||{}; s.worship[me()]=s.worship[me()]||{d:{}};
        var t=todayStr(); s.worship[me()].d[t]=s.worship[me()].d[t]||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0,h:0,r:0};
        s.worship[me()].d[t].quiz=1; save();
      }catch(e){}
    }
    try{ window.__munaPaint&&window.__munaPaint(); }catch(e){}
  };
  /* أسماء السور من نفس ملف المصحف المحمّل، مش أرقام */
  var SURA_NAMES=null, NAMES_LOADING=false;
  function ensureSuraNames(cb){
    if(SURA_NAMES){ if(cb)cb(); return; }
    if(NAMES_LOADING) return;
    NAMES_LOADING=true;
    fetch('quran.json',{cache:'force-cache'}).then(function(r){ return r.json(); }).then(function(j){
      var m={}; (j.surahs||[]).forEach(function(x){ m[x.n]=x.plain; }); SURA_NAMES=m; NAMES_LOADING=false; if(cb)cb();
    }).catch(function(){ NAMES_LOADING=false; });
  }
  function suraLabel(n){ return (SURA_NAMES&&SURA_NAMES[Number(n)]) ? ('سورة '+SURA_NAMES[Number(n)]) : ('سورة '+n); }
  window.__munaQuizCardHtml=function(){
    var q=curQ(), st=qState();
    ensureSuraNames(function(){ try{ window.__munaPaint&&window.__munaPaint(); }catch(e){} });
    var opts=[q.s,(q.s%114)+1,((q.s+37)%114)+1,((q.s+70)%114)+1].filter(function(v,i,a){ return a.indexOf(v)===i; });
    if(opts.length<4) opts.push(((q.s+11)%114)+1);
    return '<div class="card section" id="munaQuizCard"><h3>❓ سؤال اليوم</h3>'
      +'<div class="muted tiny">اقرأ الآية وتفسيرها من المصدر، وبعدين جاوب. الإجابة الصح = نقطة واحدة في اليوم.</div>'
      +'<div id="munaQuizBox"><div class="muted tiny">بيجيب الآية…</div></div>'
      +(st.answered?('<div class="muted tiny section">'+(st.correct?'✅ إجابة صح، والنقطة اتحسبت.':'❌ الإجابة كانت '+suraLabel(q.s)+'. بكرة سؤال جديد.'))+'</div>'
        :('<div class="row wrap section" style="gap:6px">'+opts.map(function(o){ return '<button class="btn small" onclick="munaAnswer('+o+')">'+suraLabel(o)+'</button>'; }).join('')+'</div>'))
      +'</div>';
  };
  window.__munaQuizAfterPaint=function(){
    var box=document.getElementById('munaQuizBox'); if(!box) return;
    var q=curQ();
    fetch('https://api.alquran.cloud/v1/ayah/'+q.s+':'+q.a+'/editions/quran-uthmani,ar.muyassar').then(function(r){ return r.json(); }).then(function(j){
      var t=(j.data&&j.data[0])||{}, f=(j.data&&j.data[1])||{};
      box.innerHTML='<div style="line-height:2;margin:6px 0">'+esc2(t.text||'')+'</div>'
        +'<div class="muted tiny" style="line-height:1.9">'+esc2(f.text||'')+'</div>'
        +'<div class="muted tiny">المصدر: alquran.cloud — النص والتفسير الميسر.</div>';
    }).catch(function(){ box.innerHTML='<div class="muted tiny">مش قادر أجيب الآية دلوقتي.</div>'; });
  };

  /* ---------- seasonal challenges ---------- */
  window.__munaSeasonCardHtml=function(){
    var d=new Date(), dow=d.getDay();
    var items=[];
    items.push({t:'صيام الاثنين والخميس', on:(dow===1||dow===4), note:(dow===1||dow===4)?'النهاردة يوم صيام':'بعد بكرة/الأسبوع الجاي'});
    return '<div class="card section" id="munaSeasonCard"><h3>🌙 تحديات الموسم</h3>'
      +'<div id="munaSeasonBox">'
      +items.map(function(x){ return '<div class="item"><div class="item-main"><b>'+esc2(x.t)+'</b><small>'+esc2(x.note)+'</small></div><span class="pill">'+(x.on?'النهاردة':'قادم')+'</span></div>'; }).join('')
      +'</div><div class="muted tiny">بيتحدد من تاريخ اليوم. رمضان وعشر ذي الحجة بيتحددوا من التقويم الهجري اللي بيجيبه api.aladhan.com، ولسه بيتظبطوا في التحديث الجاي.</div></div>';
  };
})();
;

/* ---- block @8084 ---- */
/* v1 - المتنافسون: reading section shell (books -> chapters -> lessons). No book content until a source is approved. */
(function(){
  var BOOKS=[]; /* filled only from an approved source; nothing written here */
  var KEY='mfa_book_pos';
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function pos(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{b:0,c:0,l:0}; }catch(e){ return {b:0,c:0,l:0}; } }
  function setPos(p){ try{ localStorage.setItem(KEY, JSON.stringify(p)); }catch(e){} }
  window.munaBookOpen=function(bi,ci,li){
    var b=BOOKS[bi]; if(!b) return;
    var c=b.chapters[ci]||b.chapters[0];
    var l=c.lessons[li]||c.lessons[0];
    setPos({b:bi,c:ci,l:li});
    paint(bi,ci,li);
  };
  window.munaBookStep=function(d){
    var p=pos(), b=BOOKS[p.b]; if(!b) return;
    var c=b.chapters[p.c], l=p.l+d;
    if(l<0){ if(p.c>0){ p.c--; c=b.chapters[p.c]; l=c.lessons.length-1; } else l=0; }
    else if(l>=c.lessons.length){ if(p.c<b.chapters.length-1){ p.c++; l=0; } else l=c.lessons.length-1; }
    window.munaBookOpen(p.b,p.c,l);
  };
  function paint(bi,ci,li){
    var box=document.getElementById('munaBookBox'); if(!box) return;
    var b=BOOKS[bi], c=b.chapters[ci], l=c.lessons[li];
    box.innerHTML='<div class="muna-book"><h4>'+esc2(c.title)+' — '+esc2(l.title)+'</h4>'
      +'<p>'+esc2(l.text||'')+'</p>'
      +'<div class="muted tiny">المصدر: '+esc2(SRC)+' · صفحة '+esc2(l.page||'')+'</div></div>';
  }
  var SRC='الفقه الميسر في ضوء الكتاب والسنة — مجمع الملك فهد لطباعة المصحف الشريف، ١٤٢٤هـ';
  window.munaBooksLoad=function(){
    var box=document.getElementById('munaBooksCard');
    if(box) box.innerHTML='<h3>📚 قراءة كتب</h3><div class="muted tiny">بيحمّل الكتاب… (ميجا، مرة واحدة)</div>';
    fetch('./fihq.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      BOOKS=j; try{ if(window.__munaPaint) window.__munaPaint(); }catch(e){}
      try{ if(window.__fihqWant&&window.__fihqSheet) window.__fihqSheet(); }catch(e){}
    }).catch(function(){ if(box) box.innerHTML='<h3>📚 قراءة كتب</h3><div class="muted tiny">مش قادر أحمّل الكتاب دلوقتي. جرّب تاني والنت شغال.</div>'; });
  };
  /* v1 - الكتاب بيتقرا جوّه شيت كامل: كتب ← أبواب ← درس، ورجوع خطوة خطوة */
  var FS={bi:null,ci:null,li:null};
  function fsRender(){
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var bd=d.querySelector('.bd'); if(!bd) return;
    var body='';
    if(FS.bi===null){
      body='<div class="muted tiny" style="margin-bottom:8px">اختار الكتاب</div>'
        +BOOKS.map(function(x,i){ return '<div class="sl" data-bi="'+i+'" style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b style="flex:1">'+esc2(x.title)+'</b><span class="muted tiny">'+x.chapters.length+' باب</span></div>'; }).join('');
    } else if(FS.ci===null){
      var b=BOOKS[FS.bi];
      body='<button class="btn small" id="fsBack" style="margin-bottom:8px">‹ الكتب</button>'
        +'<div class="muted tiny" style="margin-bottom:6px">'+esc2(b.title)+'</div>'
        +b.chapters.map(function(c,i){ return '<div class="sl" data-ci="'+i+'" style="padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer">'+esc2(c.title)+' <span class="muted tiny">('+c.lessons.length+' درس)</span></div>'; }).join('');
    } else {
      var b2=BOOKS[FS.bi], c2=b2.chapters[FS.ci], l2=c2.lessons[FS.li]||c2.lessons[0];
      body='<button class="btn small" id="fsBack" style="margin-bottom:8px">‹ '+esc2(c2.title).slice(0,26)+'</button>'
        +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;color:#f0d9a8;margin-bottom:6px">'+esc2(l2.title)+'</div>'
        +'<div style="line-height:2.05;font-size:17px">'+esc2(String(l2.text||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '))+'</div>'
        +'<div class="src">المصدر: '+esc2(SRC)+' · صفحة '+esc2(l2.page||'')+'</div>'
        +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn" id="fsPrev" style="flex:1">◀ السابق</button><button class="btn" id="fsNext" style="flex:1">التالي ▶</button></div>';
    }
    bd.innerHTML=body;
    bd.scrollTop=0;
    [].forEach.call(bd.querySelectorAll('[data-bi]'),function(e){ e.onclick=function(){ FS.bi=Number(e.getAttribute('data-bi')); FS.ci=null; FS.li=null; fsRender(); }; });
    [].forEach.call(bd.querySelectorAll('[data-ci]'),function(e){ e.onclick=function(){ FS.ci=Number(e.getAttribute('data-ci')); FS.li=0; fsRender(); }; });
    var bk=bd.querySelector('#fsBack');
    if(bk) bk.onclick=function(){ if(FS.ci!==null&&FS.li!==null&&FS.bi!==null){ if(FS.li!==null){ FS.li=null; } if(FS.li===null&&FS.ci!==null){ FS.ci=null; } } fsRender(); };
    var pv=bd.querySelector('#fsPrev'), nx=bd.querySelector('#fsNext');
    if(pv) pv.onclick=function(){ window.munaBookStep(-1); fsOpenPos(); };
    if(nx) nx.onclick=function(){ window.munaBookStep(1); fsOpenPos(); };
  }
  function fsOpenPos(){ var p=pos(); FS.bi=p.b; FS.ci=p.c; FS.li=p.l; fsRender(); }
  window.__fihqSheet=function(){
    if(!BOOKS.length){
      window.__fihqWant=true;
      if(window.__mfaSheet) window.__mfaSheet('الفقه الميسر', '<div class="muted tiny" id="fihqWait">بيجيب الكتاب… (مرة واحدة، حوالي ميجا)</div>');
      window.munaBooksLoad();
      return;
    }
    window.__fihqWant=false;
    if(window.__mfaSheet) window.__mfaSheet('الفقه الميسر', '<div class="muted tiny">بيحمّل…</div>');
    FS.bi=null; FS.ci=null; FS.li=null; fsRender();
  };
  window.munaBookPick=function(bi){ window.munaBookOpen(bi,0,0); };
  window.__munaBooksCardHtml=function(){
    if(!BOOKS.length){
      return '<div class="card section" id="munaBooksCard"><h3>📚 قراءة كتب</h3>'
        +'<div class="muted tiny">كتاب الفقه الميسر في ضوء الكتاب والسنة، مقسوم كتب وأبواب ودروس، بيتقرا درس درس، ويفتح من المكان اللي وقفت عنده.</div>'
        +'<button class="btn primary section" onclick="__fihqSheet()">افتح الكتاب جوّه التطبيق</button>'
        +'<div class="muted tiny section">لو الكتاب مش ظاهر بعد التحميل، اضغط تحديث.</div></div>';
    }
    var p=pos(), b=BOOKS[p.b]||BOOKS[0];
    return '<div class="card section" id="munaBooksCard"><h3>📚 '+esc2(b.title)+'</h3>'
      +'<div class="row wrap" style="gap:4px;margin-bottom:6px">'+BOOKS.map(function(x,i){ return '<button class="btn small" onclick="munaBookPick('+i+')" style="'+(i===p.b?'background:#c8a24a;color:#0a2b26;font-weight:800':'')+'">'+esc2(x.title.slice(0,18))+'</button>'; }).join('')+'</div>'
      +'<div class="row wrap" style="gap:4px">'+b.chapters.map(function(c,i){ return '<button class="btn small" onclick="munaBookOpen('+p.b+','+i+',0)">'+esc2(c.title.slice(0,22))+'</button>'; }).join('')+'</div>'
      +'<div class="row section" style="gap:6px"><button class="btn small" onclick="munaBookStep(-1)">◀ السابق</button><button class="btn small" onclick="munaBookStep(1)">التالي ▶</button></div>'
      +'<div id="munaBookBox"></div></div>';
  };
  window.__munaBooksAfterPaint=function(){ if(BOOKS.length){ var p=pos(); paint(p.b,p.c,p.l); } };
})();
;

/* ---- block @8184 ---- */
/* v1 - الأربعون النووية: شرح ابن دقيق العيد، مقسوم على الأحاديث، تحت كل حديث في زر «اقرأ الشرح» */
(function(){
  var DATA=null, loading=false;
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function load(cb){
    if(DATA){ cb(); return; }
    if(loading) return;
    loading=true;
    fetch('./sharh40.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ DATA=j; loading=false; cb(); })
      .catch(function(){ loading=false; var b=document.getElementById('munaSharhBox'); if(b) b.innerHTML='<div class="muted tiny">مش قادر أجيب الشرح دلوقتي.</div>'; });
  }
  function render(n){
    var box=document.getElementById('munaSharhBox'); if(!box) return;
    var it=(DATA||[]).filter(function(x){ return Number(x.n)===Number(n); })[0];
    if(!it){ box.innerHTML='<div class="muted tiny">مفيش شرح للرقم ده في المصدر.</div>'; return; }
    var body=esc2(it.text).replace(/\n/g,'<br>');
    box.innerHTML='<div style="line-height:2;margin-top:8px">'+body+'</div>'
      +'<div class="muted tiny">المصدر: شرح الأربعين النووية — ابن دقيق العيد (ت ٧٠٢هـ)، طبعة مؤسسة الريان ٢٠٠٣م، صفحة '+it.pages[0]+'–'+it.pages[1]+'. النص زي ما هو منشور، ومفيش حرف مكتوب هنا.</div>';
  }
  window.__munaNawawiSharh=function(n,area){
    if(!area) area=document.getElementById('munaSharhBox');
    if(!area) return;
    area.innerHTML='<div class="muted tiny">بيجيب الشرح…</div>';
    load(function(){
      var it=(DATA||[]).filter(function(x){ return Number(x.n)===Number(n); })[0];
      if(!it){ area.innerHTML='<div class="muted tiny">مفيش شرح للرقم ده في المصدر.</div>'; return; }
      area.innerHTML='<div style="line-height:2">'+esc2(it.text).replace(/\n/g,'<br>')+'</div>'
        +'<div class="muted tiny">المصدر: شرح الأربعين النووية — ابن دقيق العيد (ت ٧٠٢هـ)، طبعة مؤسسة الريان ٢٠٠٣م</div>';
    });
  };
  window.munaSharhToggle=function(n){
    var box=document.getElementById('munaSharhBox'); if(!box) return;
    if(box.getAttribute('data-open')===String(n)){ box.innerHTML=''; box.removeAttribute('data-open'); return; }
    box.setAttribute('data-open',String(n));
    box.innerHTML='<div class="muted tiny">بيجيب الشرح…</div>';
    load(function(){ render(n); });
  };
  // append the شرح area under the Nawawi hadith when it opens
  var _open=null; /* v2: الشرح بقى جوّه الشيت، مش تحت الكارت */
  if(_open){
    window.munaNawawiOpen=function(n){
      var r=_open.apply(this,arguments);
      try{
        var box=document.getElementById('munaNawawiBox');
        if(box && !document.getElementById('munaSharhArea')){
          var d=document.createElement('div'); d.id='munaSharhArea';
          d.innerHTML='<button class="btn small section" onclick="munaSharhToggle('+n+')">📖 اقرأ الشرح</button><div id="munaSharhBox"></div>';
          box.appendChild(d);
        } else if(box){
          var b2=box.querySelector('#munaSharhArea button');
          if(b2) b2.setAttribute('onclick','munaSharhToggle('+n+')');
          var sb=document.getElementById('munaSharhBox'); if(sb){ sb.innerHTML=''; sb.removeAttribute('data-open'); }
        }
      }catch(e){}
      return r;
    };
  }
})();
;

/* ---- block @8244 ---- */
/* v1 - recovery: show a per-user backup from users/{uid}.data and let him restore it by hand.
   It only appears when the current family space is empty and the backup is not, and it never writes on its own. */
(function(){
  var BK=null, loading=false;
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function isEmptySpace(s){
    if(!s) return true;
    var tx=(s.transactions||[]).length, w=(s.wallets||[]).length, chat=(s.familyChat||[]).length;
    return (tx===0 && w===0 && chat===0);
  }
  window.__mfaLoadBackup=function(cb){
    if(BK){ cb&&cb(); return; }
    if(loading) return;
    loading=true;
    try{
      var uid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||'';
      if(!uid || !window.firebase || !firebase.firestore){ loading=false; cb&&cb(); return; }
      firebase.firestore().collection('users').doc(uid).get().then(function(snap){
        var d=snap&&snap.exists?snap.data():null;
        BK=(d&&d.data)||null; loading=false; cb&&cb();
      }).catch(function(){ loading=false; cb&&cb(); });
    }catch(e){ loading=false; cb&&cb(); }
  };
  function backupSpace(){
    if(!BK||!BK.spaces) return null;
    var cur=sp();
    return BK.spaces.filter(function(x){ return x && x.type==='family' && cur && x.joinCode===cur.joinCode; })[0]
        || BK.spaces.filter(function(x){ return x && x.type==='family'; })[0] || null;
  }
  window.__mfaRestorePreview=function(){
    var b=backupSpace(); if(!b) return 'مفيش نسخة احتياطية فيها مساحة عيلة.';
    return 'النسخة الاحتياطية فيها: '+(b.transactions||[]).length+' حركة، '+(b.wallets||[]).length+' محفظة، '
      +((b.familyChat||[]).length)+' رسالة، '+(b.members||[]).length+' عضو.';
  };
  window.__mfaRestoreBackup=function(){
    var b=backupSpace(); if(!b){ try{ toast('مفيش نسخة احتياطية'); }catch(e){} return; }
    var cur=sp(); if(!cur){ try{ toast('مفيش مساحة مفتوحة'); }catch(e){} return; }
    if(!isEmptySpace(cur)){ try{ toast('المساحة الحالية مش فاضية — مش هكتب فوقها'); }catch(e){} return; }
    try{
      var d=window.__MFA_getDB();
      var idx=d.spaces.indexOf(cur);
      if(idx<0) return;
      d.spaces[idx]=b;
      window.__MFA_setDB(d);
      try{ persist(); }catch(e){}
      try{ toast('اترجع من النسخة الاحتياطية ✅'); }catch(e){}
      try{ render(); }catch(e){}
    }catch(e){ try{ toast('تعذر الرجوع: '+e.message); }catch(_){} }
  };
  window.__munaRestoreCardHtml=function(){
    var cur=sp();
    if(!isEmptySpace(cur)) return '';
    if(!BK){ window.__mfaLoadBackup(function(){ try{ if(BK && isEmptySpace(sp())) window.render&&window.render(); }catch(e){} }); }
    if(!BK) return '';
    var b=backupSpace(); if(!b) return '';
    var n=(b.transactions||[]).length; if(!n) return '';
    return '<div class="card section" id="munaRestoreCard" style="border:2px solid #e6c877">'
      +'<h3>♻️ فيه نسخة احتياطية بحسابك</h3>'
      +'<div class="muted tiny">المساحة اللي مفتوحة دلوقتي فاضية، وفي نسخة محفوظة على حسابك فيها '+n+' حركة و'+(b.wallets||[]).length+' محفظة و'+(b.members||[]).length+' عضو.</div>'
      +'<div class="muted tiny section" id="munaRestoreInfo">'+esc2(window.__mfaRestorePreview())+'</div>'
      +'<button class="btn primary" onclick="if(confirm(\'هيترجع كل اللي في النسخة الاحتياطية للمساحة الفاضية دي. متأكد؟\')) window.__mfaRestoreBackup()">رجّع البيانات من النسخة الاحتياطية</button>'
      +'<div class="muted tiny section">مش بيرجع لوحده، وبيرجع بس لو المساحة الحالية فاضية خالص.</div></div>';
  };
})();
;

/* ---- block @8311 ---- */
/* v1 - membership lock: a signed-in account that is not a member of the family sees nothing of it,
   on every page, not just the ones that already had a permission check. */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function uid(){ try{ return (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; }catch(e){ return ''; } }
  function amMember(s){
    if(!s) return true;
    if(s.type!=='family') return true;
    var u=uid();
    if(s.ownerUid && u && String(s.ownerUid)===String(u)) return true;
    var list=(s.members||[]).filter(function(m){ return m && m.email; });
    if(!list.length) return true;
    var em=me();
    if(!em) return true;
    return list.some(function(m){ return String(m.email||'').toLowerCase()===em; });
  }
  function lockCard(){
    return '<div class="card section" style="text-align:center;padding:26px">'
      +'<div style="font-size:40px">🔒</div>'
      +'<h2 style="margin:6px 0">المساحة دي مش مساحتك</h2>'
      +'<p class="muted" style="line-height:1.9">الحساب اللي داخل بيه مش عضو في عيلة المساحة دي، فمفيش أي أرقام أو أعضاء أو كود دعوة هتظهر هنا.</p>'
      +'<p class="muted tiny">لو انت من العيلة، اطلب من رب الأسرة يبعتلك كود الدعوة وتقدّم طلب انضمام من صفحة العيلة، وبعد ما يقبلك هتشوف كل حاجة.</p>'
      +'</div>';
  }
  function guard(){
    var s=sp();
    if(amMember(s)) return false;
    var v=document.getElementById('view');
    if(v) v.innerHTML=lockCard();
    var t=document.getElementById('pageTitle'); if(t) t.textContent='مساحة مقفولة';
    var sub=document.getElementById('pageSub'); if(sub) sub.textContent='';
    try{ document.body.classList.remove('muna-on'); var vv=document.getElementById('view'); if(vv) vv.classList.remove('muna-page'); }catch(e){}
    return true;
  }
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var r;
      try{ r=_r.apply(this,arguments); }catch(e){ console.warn('render',e); }
      try{ guard(); }catch(e){}
      return r;
    };
  }
  setInterval(function(){ try{ guard(); }catch(e){} }, 1500);
})();
;

/* ---- block @8359 ---- */
/* v1 - deleting a transaction: one clear confirmation, an undo, and nothing else in the way */
(function(){
  function S(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function close(){ var d=document.getElementById('mfaDelBd'); if(d) d.remove(); }
  window.__mfaDeleteTx=function(id){
    var s=S(); if(!s) return;
    var t=(s.transactions||[]).filter(function(x){ return x && x.id===id; })[0];
    if(!t){ try{ toast('الحركة مش موجودة'); }catch(e){} return; }
    close();
    var bd=document.createElement('div');
    bd.id='mfaDelBd';
    bd.style.cssText='position:fixed;inset:0;z-index:10070;background:#00000099;display:flex;align-items:flex-end;justify-content:center';
    bd.innerHTML='<div style="width:min(420px,100%);background:var(--panel);border-radius:20px 20px 0 0;padding:16px">'
      +'<b>تحذف الحركة دي؟</b>'
      +'<p class="muted tiny" style="margin:6px 0 12px">'+esc2(t.title||'حركة')+' · '+esc2(String(t.amount||0))+' · '+esc2(t.date||'')+'</p>'
      +'<div class="row" style="gap:8px"><button class="btn danger" id="mfaDelYes" style="flex:1">احذف</button>'
      +'<button class="btn" id="mfaDelNo" style="flex:1">إلغاء</button></div>'
      +'<p class="muted tiny" style="margin-top:10px">بعد الحذف هيطلعلك «تراجع» لو غيرت رأيك.</p></div>';
    document.body.appendChild(bd);
    bd.querySelector('#mfaDelNo').onclick=close;
    bd.querySelector('#mfaDelYes').onclick=function(){
      close();
      try{
        var s2=S();
        var removed=(s2.transactions||[]).filter(function(x){ return x && x.id===id; })[0];
        try{ if(window.pushUndo) pushUndo('الحركة'); }catch(e){}
        s2.transactions=(s2.transactions||[]).filter(function(x){ return x.id!==id; });
        if(removed && removed.billId){ var b=(s2.bills||[]).filter(function(x){ return x.id===removed.billId; })[0]; if(b) b.paidMonth=''; }
        if(removed && removed.liabilityId){ var l=(s2.liabilities||[]).filter(function(x){ return x.id===removed.liabilityId; })[0]; if(l) l.balance=Number(l.balance||0)+Number(removed.amount||0); }
        try{ persist(); }catch(e){}
        try{ render(); }catch(e){}
        try{
          var bar=document.createElement('div');
          bar.id='mfaUndoBar';
          bar.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(var(--barh,64px) + 12px);z-index:10071;background:#0f172a;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center';
          bar.innerHTML='<span style="flex:1;font-size:13px">اتحذفت الحركة</span><button id="mfaUndoBtn" style="background:#e6c877;color:#0f172a;border:0;border-radius:10px;padding:7px 12px;font-weight:800">تراجع</button>';
          document.body.appendChild(bar);
          bar.querySelector('#mfaUndoBtn').onclick=function(){
            try{
              var s3=S(); s3.transactions=(s3.transactions||[]).concat([removed]);
              if(removed && removed.billId){ var b2=(s3.bills||[]).filter(function(x){ return x.id===removed.billId; })[0]; if(b2) b2.paidMonth=''; }
              persist(); render();
            }catch(e){}
            bar.remove();
          };
          setTimeout(function(){ try{ bar.remove(); }catch(e){} }, 9000);
        }catch(e){}
      }catch(e){ try{ toast('تعذر الحذف: '+e.message); }catch(_){} }
    };
  };
  // take over the delete buttons after the app wires them
  var _wv=window.wireView;
  if(typeof _wv==='function'){
    window.wireView=function(){
      var r=_wv.apply(this,arguments);
      try{
        [].forEach.call(document.querySelectorAll('[data-delete-tx]'),function(b){
          b.onclick=function(ev){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(e){} window.__mfaDeleteTx(b.getAttribute('data-delete-tx')); };
        });
      }catch(e){}
      return r;
    };
  }
})();
;

/* ---- block @8426 ---- */
/* v1 - المصحف: قراءة بالسورة أو بالصفحة، تفسير عند الضغط، علامة ومكان محفوظ، حجم خط، وصوت */
(function(){
  var MSH={data:null,loading:false,mode:'surah',cur:1,page:1,juz:1,hizb:1,fs:24,ff:0,mem:false,rev:{},tj:false,tjCache:{},taf:{},book:null,picker:false,pickMode:''};
  var TAFS=[['ar.muyassar','تفسير الميسر','King Fahad Quran Complex'],
            ['ar.jalalayn','تفسير الجلالين','Jalal ad-Din al-Mahalli and Jalal ad-Din as-Suyuti'],
            ['ar.qurtubi','تفسير القرطبي','Tafseer Al Qurtubi'],
            ['ar.miqbas','تنوير المقباس من تفسير بن عباس','Tafseer Tanwir al-Miqbas'],
            ['ar.waseet','التفسير الوسيط','Tafseer Al-Waseet'],
            ['ar.baghawi','تفسير البغوي','Tafseer Al-Baghawi']];
  function tafId(){ try{ var v=localStorage.getItem('mfa_tafid_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); if(v&&TAFS.some(function(x){return x[0]===v;})) return v; }catch(e){}
    try{ var st=window.__MFA_getDB&&window.__MFA_getDB(); var t=st&&st.settings&&st.settings.tafsir; if(t&&TAFS.some(function(x){return x[0]===t;})) return t; }catch(e){}
    return 'ar.muyassar'; }
  function setTafId(id){ try{ localStorage.setItem('mfa_tafid_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),id); }catch(e){} try{ var st=window.__MFA_getDB&&window.__MFA_getDB(); if(st&&st.settings){ st.settings.tafsir=id; if(window.__MFA_cloudSave) window.__MFA_cloudSave(st); } }catch(e){} }
  function tafName(id){ var e=TAFS.filter(function(x){return x[0]===id;})[0]; return e?e[1]:id; }
  function tafSrc(id){ var e=TAFS.filter(function(x){return x[0]===id;})[0]; return 'المصدر: alquran.cloud — '+((e&&e[1])||id)+' ('+id+'، '+((e&&e[2])||'')+')'; }
  window.__tafShow=function(sn,an,id){
    id=id||tafId();
    var chips=TAFS.map(function(x){ return '<button data-tid="'+x[0]+'" style="background:'+(x[0]===id?'#e6c877':'#123f38')+';color:'+(x[0]===id?'#08211d':'#eaf5f1')+';border:1px solid '+(x[0]===id?'#e6c877':'#1d4a42')+';border-radius:10px;padding:6px 10px;font-size:12px;font-weight:700;margin:0 4px 6px 0">'+x[1]+'</button>'; }).join('');
    var head='تفسير الآية '+ar(an)+' — سورة '+e2((surahOf(sn)||{}).plain||'');
    var kk=keyOf(sn,an);
    var acts='<div style="display:flex;gap:6px;margin-bottom:10px">'
      +'<button class="btn small" data-act="book" style="flex:1">'+(LST.book.indexOf(kk)>=0?'⭐ في العلامات':'☆ علامة')+'</button>'
      +'<button class="btn small" data-act="fav" style="flex:1">'+(LST.fav.indexOf(kk)>=0?'❤️ في المفضلة':'🤍 مفضلة')+'</button>'
      +'<button class="btn small" data-act="note" style="flex:1">📝 تدبر</button>'
      +'<button class="btn small" data-act="card" style="flex:0 0 auto;white-space:nowrap" title="بطاقة صورة للآية">🖼️ بطاقة</button></div>';
    var body='<div style="margin-bottom:10px">'+chips+'</div>'+acts+'<div id="tafBody" style="font-size:18px;line-height:2;color:#9fc4ba">بيجيب التفسير…</div><div class="src" id="tafSrc"></div>';
    window.__mfaSheet(head, body);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    [].forEach.call(d.querySelectorAll('[data-tid]'),function(b){ b.onclick=function(){ window.__tafShow(sn,an,b.getAttribute('data-tid')); }; });
    [].forEach.call(d.querySelectorAll('[data-act]'),function(b){
      b.onclick=function(){ var a=b.getAttribute('data-act');
        if(a==='note'){ window.__mshNote(sn,an); return; }
        if(a==='card'){ window.__mshCard&&window.__mshCard(sn,an); return; }
        window.__mshStar(a,sn,an); window.__tafShow(sn,an,id);
      };
    });
    var tb=d.querySelector('#tafBody'), ts=d.querySelector('#tafSrc');
    fetch('https://api.alquran.cloud/v1/ayah/'+sn+':'+an+'/'+id).then(function(r){ return r.json(); }).then(function(j){
      var t=(j&&j.data&&j.data.text)||'';
      if(!t){ if(tb) tb.textContent='التفسير ده مش راجع للآية دي.'; return; }
      if(tb){ tb.style.color='#eaf5f1'; tb.textContent=t; }
      if(ts) ts.textContent=tafSrc(id);
      setTafId(id);
    }).catch(function(){ if(tb) tb.textContent='التفسير مش حمل، جرّب تاني.'; });
  };
  try{ var st=JSON.parse(localStorage.getItem('mfa_msh_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'))||'{}'); if(st&&st.mode){ MSH.mode=st.mode; MSH.cur=st.cur||1; MSH.page=st.page||1; MSH.juz=st.juz||1; MSH.hizb=st.hizb||1; MSH.fs=st.fs||24; MSH.ff=st.ff||0; MSH.mem=!!st.mem; MSH.tj=!!st.tj; MSH.book=st.book||null; } }catch(e){}
  function persistMsh(){ try{ localStorage.setItem('mfa_msh_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify({mode:MSH.mode,cur:MSH.cur,page:MSH.page,juz:MSH.juz,hizb:MSH.hizb,fs:MSH.fs,ff:MSH.ff,mem:!!MSH.mem,tj:!!MSH.tj,book:MSH.book})); }catch(e){} }
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function ar(n){ return String(n).replace(/[0-9]/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }

  window.__mushafOptions=function(){
    if(!MSH.data) return '<option value="1">الفاتحة</option>';
    return MSH.data.surahs.map(function(x){ return '<option value="'+x.n+'">'+ar(x.n)+' · '+e2(x.plain)+'</option>'; }).join('');
  };

  function css(){
    if(document.getElementById('mshCss')) return;
    var st=document.createElement('style'); st.id='mshCss';
    st.textContent=''
    +'#mshWrap{position:fixed;inset:0;z-index:10090;background:#08211d;color:#eaf5f1;display:flex;flex-direction:column;font-family:inherit}'
    +'#mshWrap .bar{display:flex;align-items:center;gap:6px;padding:10px 12px;background:#0f2f2a;border-bottom:1px solid #1d4a42}'
    +'#mshWrap .bar .ttl{flex:1;text-align:center;font-weight:800;color:#f0d9a8}'
    +'#mshWrap .bar button{background:#123f38;color:#eaf5f1;border:1px solid #1d4a42;border-radius:10px;padding:6px 10px;font-size:13px;font-weight:700}'
    +'#mshWrap .body{flex:1;overflow:auto;padding:12px 14px 90px;-webkit-overflow-scrolling:touch}'
    +'#mshWrap .row2{display:flex;gap:6px;padding:8px 12px;background:#0a2b26;border-bottom:1px solid #1d4a42;overflow:auto}'
    +'#mshWrap .row2 button{background:#123f38;color:#eaf5f1;border:1px solid #1d4a42;border-radius:10px;padding:7px 10px;font-size:13px;white-space:nowrap}'
    +'#mshWrap .row2 button.on{background:#e6c877;color:#08211d;font-weight:800;border-color:#e6c877}'
    +'#mshWrap .sh{text-align:center;margin:4px 0 12px}'
    +'#mshWrap .sh .nm{font-family:"Noto Naskh Arabic","Amiri",Georgia,serif;font-size:26px;color:#f0d9a8}'
    +'#mshWrap .sh .mt{font-size:12px;color:#9fc4ba;margin-top:2px}'
    +'#mshWrap .ay{padding:10px 2px;border-bottom:1px solid #14453d;cursor:pointer}'
    +'#mshWrap .ay .tx{font-family:var(--mshfont,"Noto Naskh Arabic","Amiri",Georgia,serif);line-height:2.4;color:#f5fbf9;font-size:var(--mshfs,24px)}'
    +'#mshWrap .ay .no{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;border-radius:99px;background:#123f38;color:#f0d9a8;border:1px solid #2b6a5e;font-size:12px;margin:0 4px;vertical-align:middle}'
    +'#mshWrap .tf{background:#0a2420;border:1px solid #1d4a42;border-radius:12px;padding:10px;margin-top:8px;color:#dcefe8;font-size:14px;line-height:1.95}'
    +'#mshWrap .src{font-size:11px;color:#9fc4ba;margin-top:6px}'
    +'#mshWrap .nav{display:flex;gap:8px;padding:10px 0 0}'
    +'#mshWrap .nav button{flex:1;background:#123f38;color:#eaf5f1;border:1px solid #1d4a42;border-radius:12px;padding:12px;font-weight:800}'
    +'#mshWrap .srch{width:100%;box-sizing:border-box;background:#0a2420;color:#eaf5f1;border:1px solid #1d4a42;border-radius:12px;padding:10px;font-size:15px;margin-bottom:8px}'
    +'#mshWrap .sl{display:flex;align-items:center;gap:10px;padding:11px 6px;border-bottom:1px solid #14453d;cursor:pointer}'
    +'#mshWrap .sl .n{min-width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:#123f38;border:1px solid #2b6a5e;border-radius:99px;color:#f0d9a8;font-size:12px}'
    +'#mshWrap .sl .nm{flex:1;font-weight:700;font-family:"Noto Naskh Arabic","Amiri",Georgia,serif;font-size:19px}'
    +'#mshWrap .sl .mt{font-size:11px;color:#9fc4ba}'
    +'#mshWrap audio{width:100%;margin-top:8px;filter:invert(.92) hue-rotate(180deg)}';
    document.head.appendChild(st);
  }

  function wrap(){ return document.getElementById('mshWrap'); }
  window.__msh=MSH;

  window.__mushafOpen=function(){
    css();
    if(wrap()){ wrap().style.display='flex'; }
    else{
      var d=document.createElement('div'); d.id='mshWrap';
      d.innerHTML='<div class="bar"><button id="mshBack">✕</button><div class="ttl">المصحف</div>'
        +'<button id="mshMinus">أ−</button><button id="mshPlus">أ+</button><button id="mshList">☰ السور</button></div>'
        +'<div class="row2"><button id="mshM1">بالسورة</button><button id="mshM2">بالصفحة</button><button id="mshM3">بالجزء</button><button id="mshM4">بالحزب</button>'
        +'<button id="mshFF">خط</button><button id="mshMem">حفظ</button><button id="mshTj">تجويد</button><button id="mshBook">☆ علامة</button><button id="mshWird">الورد</button><button id="mshLists">علاماتي</button><button id="mshSearch">بحث</button><button id="mshIdx">الفهرس</button></div>'
        +'<div class="body" id="mshBody"></div>';
      document.body.appendChild(d);
      d.querySelector('#mshBack').onclick=function(){ d.style.display='none'; };
      d.querySelector('#mshPlus').onclick=function(){ MSH.fs=Math.min(40,(MSH.fs||24)+2); persistMsh(); paintRead(); };
      d.querySelector('#mshMinus').onclick=function(){ MSH.fs=Math.max(16,(MSH.fs||24)-2); persistMsh(); paintRead(); };
      d.querySelector('#mshList').onclick=function(){ MSH.picker=!MSH.picker; paintRead(); };
      d.querySelector('#mshM1').onclick=function(){ MSH.mode='surah'; persistMsh(); paintRead(); };
      d.querySelector('#mshM2').onclick=function(){ MSH.mode='page'; persistMsh(); paintRead(); };
      d.querySelector('#mshM3').onclick=function(){ MSH.mode='juz'; MSH.picker=true; MSH.pickMode='juz'; paintRead(); };
      d.querySelector('#mshM4').onclick=function(){ MSH.mode='hizb'; MSH.picker=true; MSH.pickMode='hizb'; paintRead(); };
      d.querySelector('#mshFF').onclick=function(){ MSH.ff=((MSH.ff||0)+1)%3; persistMsh(); paintRead(); };
      d.querySelector('#mshMem').onclick=function(){ MSH.mem=!MSH.mem; MSH.rev={}; persistMsh(); paintRead(); };
      d.querySelector('#mshTj').onclick=function(){ MSH.tj=!MSH.tj; persistMsh(); paintRead(); if(MSH.tj&&MSH.mode==='surah') loadTajweed(MSH.cur); };
      d.querySelector('#mshLists').onclick=function(){ if(window.__mshLists) window.__mshLists(); };
      d.querySelector('#mshSearch').onclick=function(){ if(window.__mshSearch) window.__mshSearch(); };
      d.querySelector('#mshIdx').onclick=function(){ if(window.__mshIndex) window.__mshIndex(); };
      d.querySelector('#mshWird').onclick=function(){
        var st=window.__munaWirdState&&window.__munaWirdState(); if(!st) return;
        var r=qRange(st.next); if(!r) return;
        MSH.mode='page'; MSH.page=r.lastPage; MSH.cur=r.first.s; persistMsh(); paintRead();
        try{ toast('الربع '+st.next+' من ٢٤٠ · الجزء '+st.juz); }catch(e){}
      };
      d.querySelector('#mshBook').onclick=function(){
        if(MSH.mode==='surah'){ MSH.book={mode:'surah',n:MSH.cur}; } else { MSH.book={mode:'page',n:MSH.page}; }
        persistMsh(); paintRead();
        try{ toast('اتحفظت العلامة ✅'); }catch(e){}
      };
    }
    if(MSH.data){ paintRead(); return; }
    var b=document.getElementById('mshBody'); if(b) b.innerHTML='<div style="text-align:center;color:#9fc4ba;padding:24px">بيجيب المصحف…</div>';
    if(MSH.loading) return; MSH.loading=true;
    fetch('quran.json',{cache:'force-cache'}).then(function(r){ return r.json(); }).then(function(j){
      MSH.data=stripBasmala(j); MSH.loading=false; paintRead();
    }).catch(function(){ MSH.loading=false;
      var b2=document.getElementById('mshBody');
      if(b2) b2.innerHTML='<div style="text-align:center;color:#ffb4bd;padding:24px">المصحف مش حمل. اتأكد من النت وجرب تاني.</div>';
    });
  };

  /* v1 - ورد الأرباع: ٢٤٠ ربع بالترتيب من الفاتحة للناس، والنقطة بس عند آخر صفحة في الربع */
  function qRange(q){
    if(!MSH.data) return null;
    var first=null,last=null,lastPage=0,juz=1;
    MSH.data.surahs.forEach(function(s2){ s2.ayat.forEach(function(a2){
      if(a2[4]===q){ if(!first) first={s:s2.n,a:a2[2],p:a2[1]}; last={s:s2.n,a:a2[2],p:a2[1]}; lastPage=Math.max(lastPage,a2[1]); juz=a2[3]; }
    }); });
    return first?{first:first,last:last,lastPage:lastPage,juz:juz}:null;
  }
  function wirdDone(){ try{ var s=window.__MFA_getCurrentSpace&&window.__MFA_getCurrentSpace(); return (s&&s.munaWird&&s.munaWird.done)||[]; }catch(e){ return []; } }
  function nextQuarter(){ var done=wirdDone(); for(var q=1;q<=240;q++){ if(done.indexOf(q)<0) return q; } return 240; }
  window.__munaWirdState=function(){
    var done=wirdDone(); var nq=nextQuarter(); var r=qRange(nq)||{juz:1};
    return {done:done.length,next:nq,juz:r.juz,page:r.lastPage};
  };
  window.__munaQuarterDone=function(q){
    try{
      var s=window.__MFA_getCurrentSpace(); if(!s) return;
      s.munaWird=s.munaWird||{done:[]};
      if(s.munaWird.done.indexOf(q)<0) s.munaWird.done.push(q);
      var d=(typeof day==='function')?day(true):null;
      if(d){ d.wq=d.wq||[]; if(d.wq.indexOf(q)<0) d.wq.push(q); }
      var r=qRange(q); var juz=r?r.juz:1;
      var inJuz=s.munaWird.done.filter(function(x){ return x>=(juz-1)*8+1 && x<=juz*8; }).length;
      if(inJuz>=8&&d){ d.wj=d.wj||[]; if(d.wj.indexOf(juz)<0) d.wj.push(juz); }
      if(typeof save==='function') save();
      try{ toast('خلصت الربع '+q+' ✅ +1 نقطة'+(inJuz>=8?(' · الجزء '+juz+' كامل +2'):'')); }catch(e){}
      try{ if(typeof paint==='function') paint(); }catch(e){}
      var nx=nextQuarter(); var nr=qRange(nx);
      if(nr){ MSH.mode='page'; MSH.page=nr.lastPage; MSH.cur=nr.first.s; persistMsh(); paintRead(); }
    }catch(e){}
  };
  /* v1 - علاماتي: علامات ومفضلة وتدبر، خاصة بيه لوحده في users/{uid} */
  var LST={book:[],fav:[],notes:{}};
  try{ var raw=localStorage.getItem('mfa_msh_lists_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); if(raw){ var o=JSON.parse(raw); if(o&&o.book) LST=o; } }catch(e){}
  function lstSave(){
    try{ localStorage.setItem('mfa_msh_lists_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify(LST)); }catch(e){}
    try{
      if(window.firebasePrivateSet){
        window.firebasePrivateSet('mushaf',LST);
      }
    }catch(e){}
  }
  function lstLoadCloud(){
    try{
      if(!window.firebasePrivateGet) return;
      window.firebasePrivateGet().then(function(pv){
        if(pv&&pv.mushaf&&(pv.mushaf.book||pv.mushaf.fav||pv.mushaf.notes)){
          if(pv.mushaf.book&&pv.mushaf.book.length>LST.book.length) LST.book=pv.mushaf.book;
          if(pv.mushaf.fav&&pv.mushaf.fav.length>LST.fav.length) LST.fav=pv.mushaf.fav;
          if(pv.mushaf.notes&&Object.keys(pv.mushaf.notes).length>Object.keys(LST.notes||{}).length) LST.notes=pv.mushaf.notes;
          lstSave();
        }
      }).catch(function(){});
    }catch(e){}
  }
  function keyOf(sn,an){ return sn+':'+an; }
  window.__mshStar=function(kind,sn,an){
    var k=keyOf(sn,an);
    var arr=(kind==='fav')?LST.fav:LST.book;
    var i=arr.indexOf(k);
    if(i>=0){ arr.splice(i,1); } else { arr.push(k); }
    lstSave();
    try{ toast(i>=0?'اتشالت':'اتحفظت ✅'); }catch(e){}
    if(window.__mshListsPaint) window.__mshListsPaint();
  };
  window.__mshNote=function(sn,an){
    var k=keyOf(sn,an);
    var cur=(LST.notes&&LST.notes[k])||'';
    var body='<div style="line-height:2">اكتب اللي فهمته أو وقفت عنده في الآية دي. ده ليك لوحدك، مش بيظهر لحد.</div>'
      +'<textarea id="mshNoteBox" class="srch" style="min-height:120px;margin-top:8px" placeholder="تدبّرك للآية…">'+e2(cur)+'</textarea>'
      +'<button class="btn primary" id="mshNoteSave" style="width:100%;margin-top:8px">احفظ التدبر</button>';
    if(window.__mfaSheet) window.__mfaSheet('تدبر الآية '+ar(an), body);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var b=d.querySelector('#mshNoteSave');
    if(b) b.onclick=function(){
      var v=(d.querySelector('#mshNoteBox')||{}).value||'';
      LST.notes=LST.notes||{};
      if(v.trim()) LST.notes[k]=v.trim(); else delete LST.notes[k];
      lstSave(); d.remove();
      try{ toast('التدبر اتحفظ ✅'); }catch(e){}
      if(window.__mshListsPaint) window.__mshListsPaint();
    };
  };
  function stripAr(t){ return String(t||'').replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[\u0622\u0623\u0625\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647'); }
  window.__mshSearch=function(){
    var body='<input class="srch" id="mshSq" placeholder="دوّر في المصحف… (كلمة)" oninput="__mshDoSearch(this.value)"><div id="mshSres" class="muted tiny">اكتب كلمة من غير تشكيل.</div>';
    if(window.__mfaSheet) window.__mfaSheet('بحث في المصحف', body);
    var d=document.getElementById('mfaSheet'); var q=d&&d.querySelector('#mshSq'); if(q) setTimeout(function(){ q.focus(); },200);
  };
  window.__mshDoSearch=function(q){
    var box=document.getElementById('mshSres'); if(!box||!MSH.data) return;
    var s0=stripAr(q).trim();
    if(s0.length<2){ box.innerHTML='اكتب حرفين على الأقل.'; return; }
    var out=[];
    MSH.data.surahs.forEach(function(s){ s.ayat.forEach(function(a){ if(out.length<60 && stripAr(a[0]).indexOf(s0)>=0) out.push({s:s,a:a}); }); });
    box.innerHTML=out.length?out.map(function(r){
      return '<div class="sl" data-jump="'+r.s.n+':'+r.a[2]+'" style="padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b>'+e2(r.s.plain)+' · آية '+ar(r.a[2])+'</b><div class="muted tiny" style="margin-top:4px">'+e2(r.a[0]).slice(0,90)+'…</div></div>';
    }).join('')+'<div class="src">بحث في نص المصحف المحمّل (quran-uthmani، alquran.cloud)، من غير تشكيل.</div>'
    :'<div class="muted tiny">مفيش نتيجة للكلمة دي.</div>';
    var d=document.getElementById('mfaSheet'); if(!d) return;
    [].forEach.call(box.querySelectorAll('[data-jump]'),function(el){
      el.onclick=function(){ var p=el.getAttribute('data-jump').split(':'); MSH.mode='surah'; MSH.cur=Number(p[0]); persistMsh(); paintRead(); d.remove(); };
    });
  };
  window.__mshIndex=function(){
    var rows=MSH.data.surahs.map(function(s){
      var firstPage=s.ayat[0]?s.ayat[0][1]:1, juz=s.ayat[0]?s.ayat[0][3]:1;
      return '<div class="sl" data-go="'+s.n+'" style="display:flex;gap:8px;align-items:center;padding:9px 4px;border-bottom:1px solid #14453d;cursor:pointer">'
        +'<span class="n" style="min-width:32px;text-align:center;color:#f0d9a8">'+ar(s.n)+'</span>'
        +'<b style="flex:1">'+e2(s.plain)+'</b>'
        +'<span class="muted tiny">'+s.type+' · '+ar(s.count)+' آية · ص '+ar(firstPage)+' · ج '+ar(juz)+'</span></div>';
    }).join('');
    if(window.__mfaSheet) window.__mfaSheet('فهرس المصحف', rows+'<div class="src">صفحات المصحف ١–٦٠٤ كما في مصحف المدينة (quran-uthmani، alquran.cloud).</div>');
    var d=document.getElementById('mfaSheet'); if(!d) return;
    [].forEach.call(d.querySelectorAll('[data-go]'),function(el){
      el.onclick=function(){ MSH.mode='surah'; MSH.cur=Number(el.getAttribute('data-go')); persistMsh(); paintRead(); d.remove(); };
    });
  };
  window.__mshLists=function(){
    var rows='';
    function line(k){ var p=k.split(':'), sn=Number(p[0]), an=Number(p[1]); var s0=surahOf(sn)||{};
      return '<div class="sl" data-open="'+k+'" style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b style="flex:1">'+e2(s0.plain||'')+' · آية '+ar(an)+'</b></div>'; }
    rows+='<div style="color:#f0d9a8;font-weight:800;margin:6px 0">⭐ العلامات</div>'+(LST.book.length?LST.book.map(line).join(''):'<div class="muted tiny">مفيش علامات لسه</div>');
    rows+='<div style="color:#f0d9a8;font-weight:800;margin:14px 0 6px">❤️ المفضلة</div>'+(LST.fav.length?LST.fav.map(line).join(''):'<div class="muted tiny">مفيش مفضلة لسه</div>');
    var nk=Object.keys(LST.notes||{});
    rows+='<div style="color:#f0d9a8;font-weight:800;margin:14px 0 6px">📝 تدبراتي</div>'+(nk.length?nk.map(function(k){
      return '<div class="sl" data-open="'+k+'" style="padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b>'+e2((surahOf(Number(k.split(':')[0]))||{}).plain||'')+' · آية '+ar(Number(k.split(':')[1]))+'</b><div class="muted tiny" style="margin-top:4px">'+e2(LST.notes[k]).slice(0,90)+'</div></div>';
    }).join(''):'<div class="muted tiny">مفيش تدبرات لسه</div>');
    rows+='<div class="src">كل ده محفوظ في حسابك انت لوحدك (users/{uid})، مش في مساحة العيلة.</div>';
    if(window.__mfaSheet) window.__mfaSheet('علاماتي', rows);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    [].forEach.call(d.querySelectorAll('[data-open]'),function(el){
      el.onclick=function(){
        var k=el.getAttribute('data-open'), p=k.split(':');
        MSH.mode='surah'; MSH.cur=Number(p[0]); persistMsh(); paintRead();
        d.remove();
      };
    });
  };
  /* v1 - التجويد: ألوان alquran.cloud نفسها من دليلهم المنشور، مش من عندنا */
  var TJ={'h':'#AAAAAA','s':'#AAAAAA','l':'#AAAAAA','n':'#537FFF','p':'#4050FF','m':'#000EBC','q':'#DD0008','o':'#2144C1','c':'#D500B7','f':'#9400A8','w':'#58B800','i':'#26BFFD','a':'#169777','u':'#169200','d':'#A1A1A1','b':'#A1A1A1','g':'#FF7E1E'};
  function tjHTML(t){
    return e2(t).replace(/\[([a-z])(?::\d+)?\[/g,function(m,c){ return '<span style="color:'+(TJ[c]||'#eaf5f1')+'">'; }).replace(/\]/g,'</span>');
  }
  function loadTajweed(n){
    if(MSH.tjCache[n]) return;
    fetch('https://api.alquran.cloud/v1/surah/'+n+'/quran-tajweed').then(function(r){ return r.json(); }).then(function(j){
      var arr=((j&&j.data&&j.data.ayahs)||[]).map(function(a){ return a.text; });
      if(!arr.length) return;
      if(n!==1&&n!==9&&arr[0]){ try{ var ref0=normTxt(MSH.data.surahs[0].ayat[0][0]); arr[0]=stripBasmalaStr(arr[0],ref0,ref0.split(' ').length); }catch(e){} }
      MSH.tjCache[n]=arr;
      if(MSH.mode==='surah'&&MSH.cur===n) paintRead();
    }).catch(function(){});
  }
  function surahOf(n){ return MSH.data.surahs.filter(function(x){ return x.n===n; })[0]; }

  /* v1 - البسملة: alquran.cloud بيحطّها جوه أول آية من كل سورة (ما عدا الفاتحة والتوبة).
     بنفصلها عن نص الآية عند التحميل، وبنعرضها عنوان للسورة، فمش بتتحسب آية ولا بتتعدّ في الورد
     ولا بتطلع في البحث ولا في البطاقة. النص نفسه من المصدر، مش مكتوب بإيدينا. */
  function normTxt(t){
    return String(t||'').replace(/^\uFEFF/,'').replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'').replace(/\s+/g,' ').trim();
  }
  function stripBasmalaStr(t, ref, words){
    try{
      var plain=String(t).replace(/\[[a-z](:\d+)?\[/g,'').replace(/\]/g,'');
      if(normTxt(plain).indexOf(ref)!==0) return t;
      var rest=String(t).split(/\s+/).slice(words).join(' ').replace(/^[\]\)\s]+/,'').trim();
      return rest||t;
    }catch(e){ return t; }
  }
  function basmalaText(){ try{ return String(MSH.data.surahs[0].ayat[0][0]||'').replace(/^\uFEFF/,'').trim(); }catch(e){ return ''; } }
  function stripBasmala(j){
    try{
      if(!j||!j.surahs) return j;
      var ref=normTxt(j.surahs[0]&&j.surahs[0].ayat&&j.surahs[0].ayat[0]&&j.surahs[0].ayat[0][0]);
      var words=ref?ref.split(' ').length:4;
      j.surahs.forEach(function(s){
        s.hasBasmala=(s.n!==1&&s.n!==9);
        if(s.n===1||s.n===9) return;
        var a=s.ayat&&s.ayat[0]; if(!a||!a[0]) return;
        var t=String(a[0]).replace(/^\uFEFF/,'').trim();
        if(normTxt(t).indexOf(ref)!==0) return;
        var rest=t.split(/\s+/).slice(words).join(' ').trim();
        if(rest) a[0]=rest;
      });
    }catch(e){}
    return j;
  }
  window.__mshCleanQuran=stripBasmala;
  window.__mshAyah=function(sn,an){
    try{
      var s=surahOf(Number(sn)); if(!s) return null;
      var a=(s.ayat||[]).filter(function(x){ return x[2]===Number(an); })[0]; if(!a) return null;
      return {text:String(a[0]).replace(/^\uFEFF/,'').trim(), surah:s.plain, n:s.n, ayah:Number(an)};
    }catch(e){ return null; }
  };

  function ayahHTML(s, a, showSurah, raw){
    var key=s.n+':'+a[2];
    var tf=MSH.taf[key];
    var bsm='';
    if(a[2]===1&&s.n!==1&&s.n!==9){ var bt=basmalaText(); if(bt) bsm='<div class="bsm" style="text-align:center;font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:24px;line-height:1.9;color:#f0d9a8;margin:2px 0 12px">'+bt+'</div>'; }
    return bsm+'<div class="ay" data-s="'+s.n+'" data-a="'+a[2]+'">'
      +(showSurah?('<div style="font-size:12px;color:#9fc4ba;margin-bottom:2px">'+e2(s.plain)+' '+ar(s.n)+'</div>'):'')
      +'<div class="tx"'+(MSH.mem&&!MSH.rev[key]?' style="filter:blur(7px);opacity:.55"':'')+'>'+(raw?a[0]:e2(a[0]))+'<span class="no">'+ar(a[2])+'</span></div>'
      +(tf?('<div class="tf">'+e2(tf)+'<div class="src">المصدر: alquran.cloud — تفسير «الميسر» (ar.muyassar، مجمع الملك فهد)</div></div>'):'')
      +'</div>';
  }

  function paintRead(){
    if(!MSH.data) return;
    var b=document.getElementById('mshBody'); if(!b) return;
    var w=document.getElementById('mshWrap');
    if(w){ w.style.setProperty('--mshfs',(MSH.fs||24)+'px');
      var m1=w.querySelector('#mshM1'), m2=w.querySelector('#mshM2'), bk=w.querySelector('#mshBook');
      if(m1){ m1.className=MSH.mode==='surah'?'on':''; m2.className=MSH.mode==='page'?'on':''; }
      var m3=w.querySelector('#mshM3'), m4=w.querySelector('#mshM4');
      if(m3) m3.className=MSH.mode==='juz'?'on':''; if(m4) m4.className=MSH.mode==='hizb'?'on':'';
      var mm=w.querySelector('#mshMem'); if(mm) mm.className=MSH.mem?'on':'';
      var mt2=w.querySelector('#mshTj'); if(mt2) mt2.className=MSH.tj?'on':'';
      var mt=w.querySelector('#mshTj'); if(mt) mt.className=MSH.tj?'on':'';
      var faces=['"Noto Naskh Arabic","Amiri",Georgia,serif','"Amiri","Noto Naskh Arabic",serif','Georgia,"Times New Roman",serif'];
      b.style.setProperty('--mshfont',faces[MSH.ff||0]);
      if(bk){ var isB=MSH.book&&((MSH.book.mode==='surah'&&MSH.mode==='surah'&&MSH.book.n===MSH.cur)||(MSH.book.mode==='page'&&MSH.mode==='page'&&MSH.book.n===MSH.page)); bk.textContent=isB?'★ علامة':'☆ علامة'; }
    }
    var html='';
    if(MSH.picker&&(MSH.mode==='juz'||MSH.mode==='hizb')){
      var nMax=MSH.mode==='juz'?30:60;
      var lbl=MSH.mode==='juz'?'الجزء':'الحزب';
      html+='<div class="muted tiny" style="margin-bottom:6px">اختار '+lbl+'</div>';
      for(var k=1;k<=nMax;k++){
        html+='<div class="sl" data-jz="'+k+'"><div class="n">'+ar(k)+'</div><div><div class="nm">'+lbl+' '+ar(k)+'</div></div></div>';
      }
      b.innerHTML=html;
      [].forEach.call(b.querySelectorAll('[data-jz]'),function(el){
        el.onclick=function(){
          var k2=Number(el.getAttribute('data-jz'));
          if(MSH.mode==='juz') MSH.juz=k2; else MSH.hizb=k2;
          MSH.picker=false; persistMsh(); paintRead(); b.scrollTop=0;
        };
      });
      return;
    }
    if(MSH.picker){
      html+='<input class="srch" id="mshQ" placeholder="دوّر باسم السورة… (الكهف، يس)" oninput="__mshFilter(this.value)">';
      html+='<div id="mshListBox">'+MSH.data.surahs.map(function(x){
        return '<div class="sl" data-n="'+x.n+'"><div class="n">'+ar(x.n)+'</div><div><div class="nm">'+e2(x.plain)+'</div>'
          +'<div class="mt">'+x.type+' · '+ar(x.count)+' آية</div></div></div>';
      }).join('')+'</div>';
      b.innerHTML=html;
      bindList(b);
      return;
    }
    if(MSH.mode==='surah'){
      var s=surahOf(MSH.cur)||MSH.data.surahs[0];
      html+='<div class="sh"><div class="nm">سورة '+e2(s.plain)+'</div><div class="mt">'+s.type+' · '+ar(s.count)+' آية · سورة '+ar(s.n)+' من ١١٤</div></div>';
      var tjArr=MSH.tj?MSH.tjCache[s.n]:null;
      if(MSH.tj&&!tjArr) loadTajweed(s.n);
      html+=s.ayat.map(function(a,ix){
        if(tjArr&&tjArr[ix]) return ayahHTML(s,[tjHTML(tjArr[ix]),a[1],a[2]],false,true);
        return ayahHTML(s,a,false);
      }).join('');
      if(MSH.tj) html+='<div class="src">ألوان التجويد من نسخة «القرآن الكريم المجود (ملون)» على alquran.cloud، والألوان زي ما هي في دليلهم: أحمر قلقلة، أزرق مد، أخضر إدغام، بنفسجي إخفاء، برتقالي غنة، رمادي همزة وصل/ساكن.</div>';
      html+='<audio controls preload="none" src="https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/'+s.n+'.mp3"></audio>'
        +'<div class="src">الصوت: تلاوة مشاري العفاسي (cdn.islamic.network، مرتل ١٢٨). النص: alquran.cloud — مصحف المدينة (quran-uthmani).</div>';
      html+='<div class="nav"><button id="mshPrev">‹ السورة اللي قبل</button><button id="mshNext">السورة اللي بعد ›</button></div>';
      b.innerHTML=html;
      var pv=b.querySelector('#mshPrev'), nx=b.querySelector('#mshNext');
      if(pv) pv.onclick=function(){ MSH.cur=MSH.cur>1?MSH.cur-1:114; persistMsh(); paintRead(); b.scrollTop=0; };
      if(nx) nx.onclick=function(){ MSH.cur=MSH.cur<114?MSH.cur+1:1; persistMsh(); paintRead(); b.scrollTop=0; };
    } else if(MSH.mode==='juz'||MSH.mode==='hizb'){
      var isJ=MSH.mode==='juz';
      var idx=Math.min(isJ?30:60,Math.max(1,isJ?(MSH.juz||1):(MSH.hizb||1)));
      var rows2=[];
      MSH.data.surahs.forEach(function(s2){ s2.ayat.forEach(function(a2){ if(isJ?a2[3]===idx:Math.ceil(a2[4]/4)===idx) rows2.push({s:s2,a:a2}); }); });
      html+='<div class="sh"><div class="nm">'+(isJ?'الجزء ':'الحزب ')+ar(idx)+' من '+ar(isJ?30:60)+'</div><div class="mt">'+(rows2.length?('من '+e2(rows2[0].s.plain)+' '+ar(rows2[0].s.n)+' إلى '+e2(rows2[rows2.length-1].s.plain)+' '+ar(rows2[rows2.length-1].s.n)):'')+'</div></div>';
      var lastJ=null;
      rows2.forEach(function(r2){
        if(r2.s.n!==lastJ){ html+='<div style="margin:10px 0 2px;color:#f0d9a8;font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px">سورة '+e2(r2.s.plain)+' <span style="font-size:12px;color:#9fc4ba">'+ar(r2.s.n)+'</span></div>'; lastJ=r2.s.n; }
        html+=ayahHTML(r2.s,r2.a,false);
      });
      html+='<div class="nav"><button id="mshPrev">‹ اللي قبل</button><button id="mshNext">اللي بعد ›</button></div>';
      b.innerHTML=html;
      var pvJ=b.querySelector('#mshPrev'), nxJ=b.querySelector('#mshNext');
      if(pvJ) pvJ.onclick=function(){ if(isJ) MSH.juz=Math.max(1,idx-1); else MSH.hizb=Math.max(1,idx-1); persistMsh(); paintRead(); b.scrollTop=0; };
      if(nxJ) nxJ.onclick=function(){ if(isJ) MSH.juz=Math.min(30,idx+1); else MSH.hizb=Math.min(60,idx+1); persistMsh(); paintRead(); b.scrollTop=0; };
    } else {
      var pg=Math.min(604,Math.max(1,MSH.page||1));
      var rows=[];
      MSH.data.surahs.forEach(function(s){
        s.ayat.forEach(function(a){ if(a[1]===pg) rows.push({s:s,a:a}); });
      });
      var head=rows.length?('صفحة '+ar(pg)+' من ٦٠٤'):('صفحة '+ar(pg));
      html+='<div class="sh"><div class="nm">'+head+'</div><div class="mt">'+(rows.length?('أول الصفحة: '+e2(rows[0].s.plain)+' '+ar(rows[0].s.n)):'مفيش آيات في الصفحة دي')+'</div></div>';
      var last=null;
      rows.forEach(function(r){
        if(r.s.n!==last){ html+='<div style="margin:10px 0 2px;color:#f0d9a8;font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px">سورة '+e2(r.s.plain)+' <span style="font-size:12px;color:#9fc4ba">'+ar(r.s.n)+'</span></div>'; last=r.s.n; }
        html+=ayahHTML(r.s,r.a,false);
      });
      var qsHere={}; rows.forEach(function(r3){ qsHere[r3.a[4]]=1; });
      var qList=Object.keys(qsHere).map(Number);
      var st=window.__munaWirdState?window.__munaWirdState():null;
      qList.forEach(function(q){
        var qr=qRange(q); if(!qr) return;
        var isLast=(pg===qr.lastPage);
        var doneYet=(wirdDone().indexOf(q)>=0);
        html+='<div class="src">الربع '+ar(q)+' من ٢٤٠ · الجزء '+ar(qr.juz)+(st?(' · خلصت '+ar(st.done)+' ربع'):'')+'</div>';
        if(isLast&&!doneYet) html+='<button class="btn primary mshQDone" data-q="'+q+'" style="width:100%;margin-top:8px;padding:14px">خلصت الربع '+ar(q)+' (+1 نقطة)</button>';
        else if(doneYet) html+='<div class="muted tiny" style="margin-top:6px">الربع ده متسجل خلاص ✅</div>';
      });
      html+='<div class="nav"><button id="mshPrev">‹ الصفحة اللي قبل</button><button id="mshNext">الصفحة اللي بعد ›</button></div>';
      b.innerHTML=html;
      var pv2=b.querySelector('#mshPrev'), nx2=b.querySelector('#mshNext');
      if(pv2) pv2.onclick=function(){ MSH.page=Math.max(1,pg-1); persistMsh(); paintRead(); b.scrollTop=0; };
      if(nx2) nx2.onclick=function(){ MSH.page=Math.min(604,pg+1); persistMsh(); paintRead(); b.scrollTop=0; };
    }
    [].forEach.call(b.querySelectorAll('.mshQDone'),function(btn){
      btn.onclick=function(){ var q=Number(btn.getAttribute('data-q')); if(window.__munaQuarterDone) window.__munaQuarterDone(q); };
    });
    [].forEach.call(b.querySelectorAll('.ay'),function(el){
      el.onclick=function(){
        var sn=Number(el.getAttribute('data-s')), an=Number(el.getAttribute('data-a'));
        var k=sn+':'+an;
        if(MSH.mem&&!MSH.rev[k]){ MSH.rev[k]=1; paintRead(); return; }
        if(window.__tafShow){ window.__tafShow(sn,an); return; }
      };
    });
  }

  window.__mshFilter=function(q){
    q=String(q||'').trim();
    var box=document.getElementById('mshListBox'); if(!box||!MSH.data) return;
    var list=MSH.data.surahs.filter(function(x){ return !q || x.plain.indexOf(q)>=0 || String(x.n)===q; });
    box.innerHTML=list.length?list.map(function(x){
      return '<div class="sl" data-n="'+x.n+'"><div class="n">'+ar(x.n)+'</div><div><div class="nm">'+e2(x.plain)+'</div>'
        +'<div class="mt">'+x.type+' · '+ar(x.count)+' آية</div></div></div>';
    }).join(''):'<div style="padding:16px;color:#9fc4ba">مفيش سورة بالاسم ده</div>';
    bindList(box);
  };
  function bindList(box){
    [].forEach.call(box.querySelectorAll('.sl'),function(el){
      el.onclick=function(){
        MSH.mode='surah'; MSH.cur=Number(el.getAttribute('data-n')); MSH.picker=false; persistMsh(); paintRead();
        var b=document.getElementById('mshBody'); if(b) b.scrollTop=0;
      };
    });
  }

})();
;

/* ---- block @8923 ---- */
(function(){
  function openChat(){
    var p=document.getElementById('floatChatPanel');
    var pv=p&&p.offsetParent!==null&&getComputedStyle(p).display!=='none';
    var famTab=document.querySelector('.famTabs button[data-famtab="chat"]');
    var famOn=famTab&&famTab.classList.contains('on');
    return !!(pv||famOn);
  }
  setInterval(function(){
    try{ document.body.classList.toggle('mfa-chat-open',openChat()); }catch(e){}
  },800);
})();
;

/* ---- block @8937 ---- */
/* v1 - تحديث تلقائي: الصفحة المفتوحة بتنزّل آخر نسخة لوحدها */
window.__MFA_VERSION='7.9.104'; window.__MFA_BUILD_ID='202701021900';
(function(){
  var KEY='mfa_reloaded_for';
  function check(){
    try{
      fetch('build.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
        if(!j||!j.build) return;
        if(String(j.build)===String(window.__MFA_BUILD_ID)) return;
        if(sessionStorage.getItem(KEY)===String(j.build)) return;   /* reload once per build, never loop */
        sessionStorage.setItem(KEY,String(j.build));
        try{ if(window.toast) toast('في نسخة جديدة — بنحمّلها ✅'); }catch(e){}
        setTimeout(function(){ try{ location.reload(); }catch(e){} },600);
      }).catch(function(){});
    }catch(e){}
  }
  setTimeout(check,8000);
  setInterval(check,45000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) check(); });
})();
;

/* ---- block @8959 ---- */
/* v1 - الشيت الكامل: أي نص طويل يفتح فوق الصفحة، بصفحته الخاصة وزرار رجوع */
(function(){
  var st=document.createElement('style');
  st.textContent='#mfaSheet{position:fixed;left:0;right:0;top:0;bottom:auto;max-height:100vh;z-index:10100;background:#08211d;color:#eaf5f1;display:flex;flex-direction:column;border-radius:0 0 18px 18px;box-shadow:0 18px 40px -20px #000}'
   +'#mfaSheet .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0f2f2a;border-bottom:1px solid #1d4a42;position:sticky;top:0}'
   +'#mfaSheet .hd .t{flex:1;text-align:center;font-weight:800;color:#f0d9a8}'
   +'#mfaSheet .hd button{background:#123f38;color:#eaf5f1;border:1px solid #1d4a42;border-radius:10px;padding:7px 12px;font-weight:700}'
   +'#mfaSheet .bd{flex:1 1 auto;overflow:auto;padding:14px 14px 22px;-webkit-overflow-scrolling:touch;line-height:2;font-size:17px}'
   +'#mfaSheet .bd .src{color:#9fc4ba;font-size:12px;margin-top:12px}'
   +'#mfaSheet .bd .card{background:#0a2420 !important;border:1px solid #1d4a42 !important;color:#eaf5f1 !important}';
  document.head.appendChild(st);
  window.__mfaSheet=function(title,html){
    var old=document.getElementById('mfaSheet'); if(old) old.remove();
    var d=document.createElement('div'); d.id='mfaSheet';
    d.innerHTML='<div class="hd"><button id="mfaSheetBack">✕ رجوع</button><div class="t">'+(title||'')+'</div><span style="width:74px"></span></div>'
      +'<div class="bd">'+html+'</div>';
    document.body.appendChild(d);
    d.querySelector('#mfaSheetBack').onclick=function(){ d.remove(); };
    d.querySelector('.bd').scrollTop=0;
  };
  /* a hadith row opens its full text in the sheet */
  document.addEventListener('click',function(ev){
    var box=document.getElementById('munaHadithBox'); if(!box) return;
    var row=ev.target&&ev.target.closest?ev.target.closest('#munaHadithBox .hadithRow'):null;
    if(!row||!box.contains(row)) return;
    try{ if(window.__munaHadithOpen) window.__munaHadithOpen(row.getAttribute('data-ix')); }catch(e){}
  },true);
})();
;

/* ---- block @8989 ---- */
/* v1 - شريط تحت بيتحرك مع الصفحة اللي مفتوحة فعلاً */
(function(){
  var bound=false;
  function bindTab(){
    try{
      var items=document.querySelectorAll('#bottomBar .bb-item');
      for(var i=0;i<items.length;i++){
        var t=(items[i].textContent||'');
        if(t.indexOf('المتنافس')<0) continue;
        if(items[i].dataset.munaWired) { bound=true; continue; }
        items[i].dataset.munaWired='1';
        items[i].onclick=function(ev){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(e){}
          try{ if(typeof window.goPage==='function'){ window.goPage('munafisun'); } }catch(e){}
          setTimeout(sync,60); setTimeout(sync,400);
          return false; };
        bound=true;
      }
    }catch(e){}
  }
  function sync(){
    try{
      var v=document.getElementById('view');
      var onMuna=!!(v&&(v.classList.contains('muna-page')||document.body.classList.contains('muna-on')));
      var items=document.querySelectorAll('#bottomBar .bb-item');
      if(!items.length) return;
      if(onMuna){
        for(var i=0;i<items.length;i++){
          var t=(items[i].textContent||'');
          var isMuna=t.indexOf('المتنافس')>=0;
          items[i].classList.toggle('on',isMuna);
          items[i].classList.toggle('active',isMuna);
        }
      }
    }catch(e){}
  }
  setInterval(function(){ bindTab(); sync(); },700);
})();
;

/* ---- block @9028 ---- */
/* v1 - أدعية من حصن المسلم (hisnmuslim.com): بتفتح في شيت، والنص زي ما هو منشور */
(function(){
  var D=null,loading=false;
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function load(cb){
    if(D){ cb(); return; }
    if(loading) return;
    loading=true;
    fetch('dua.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ D=j; loading=false; cb(); })
      .catch(function(){ loading=false; var d=document.getElementById('mfaSheet'); if(d){ var b=d.querySelector('.bd'); if(b) b.innerHTML='<div style="color:#ffb4bd">مش قادر أجيب الأدعية دلوقتي.</div>'; } });
  }
  window.__duaOpen=function(){
    if(window.__mfaSheet) window.__mfaSheet('حصن المسلم', '<div style="color:#9fc4ba">بيجيب…</div>');
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var b=d.querySelector('.bd'); if(!b) return;
    b.innerHTML='<div class="row wrap" style="gap:6px;margin-bottom:10px">'
      +'<button class="btn small" id="tabDua">🤲 الأدعية</button>'
      +'<button class="btn small" id="tabAdhkar">🌤️ أذكار الصباح والمساء</button>'
      +'<button class="btn small" id="tabNames">✨ أسماء الله الحسنى</button></div><div id="duaPane"></div>';
    b.querySelector('#tabDua').onclick=function(){ window.__duaList(); };
    b.querySelector('#tabAdhkar').onclick=function(){ window.__mfaAdhkarOpen(); };
    b.querySelector('#tabNames').onclick=function(){ window.__mfaNamesOpen(); };
    window.__duaList();
  };
  window.__duaList=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأدعية…</div>';
    load(function(){
      pane.innerHTML=D.map(function(x){ return '<div class="sl" data-du="'+x.n+'" style="display:flex;gap:8px;align-items:center;padding:11px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b style="flex:1">'+e2(x.title)+'</b><span style="opacity:.6">'+x.items.length+'</span><span>›</span></div>'; }).join('')
        +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني (hisnmuslim.com). النص منشور كما هو.</div>';
      [].forEach.call(pane.querySelectorAll('[data-du]'),function(el){
        el.onclick=function(){
          var n=Number(el.getAttribute('data-du'));
          var it=D.filter(function(x){ return x.n===n; })[0]; if(!it) return;
          var body='<button class="btn small" id="duBack" style="margin-bottom:10px">‹ الأدعية</button>'
            +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;color:#f0d9a8;margin-bottom:8px">'+e2(it.title)+'</div>'
            +it.items.map(function(t){ return '<div style="line-height:2.1;margin-bottom:12px">'+e2(t)+'</div>'; }).join('')
            +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني (hisnmuslim.com).</div>';
          pane.innerHTML=body;
          var bk=pane.querySelector('#duBack'); if(bk) bk.onclick=function(){ window.__duaList(); };
        };
      });
    });
  };
  /* أذكار الصباح والمساء من حصن المسلم بنصها المنشور، وعداد لكل ذكر بيتحفظ على الجهاز */
  window.__mfaAdhkarOpen=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأذكار…</div>';
    var day=(typeof today==='function')?today():new Date().toISOString().slice(0,10);
    function map(){ try{ return JSON.parse(localStorage.getItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'))||'{}'); }catch(e){ return {}; } }
    function cnt(id){ var o=map(), r=o[id]; if(!r||r.d!==day) return 0; return Number(r.n)||0; }
    function setCnt(id,n){ var o=map(); o[id]={d:day,n:n}; try{ localStorage.setItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify(o)); }catch(e){} }
    fetch('adhkar.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      var items=j.items||[];
      var done=items.filter(function(it){ return cnt(it.id)>=it.repeat; }).length;
      pane.innerHTML='<div class="row between wrap" style="margin-bottom:8px"><span class="muted tiny" id="dhDone">خلصت '+done+' من '+items.length+'</span>'
        +'<button class="btn small" id="dhReset">ابدأ من جديد</button></div>'
        + items.map(function(it){
          var c=cnt(it.id), fin=c>=it.repeat;
          return '<div class="card section" data-dh="'+it.id+'" style="margin-bottom:10px;'+(fin?'border-color:#48d6a0':'')+'">'
            +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:18px;line-height:2.15;color:#f0d9a8">'+e2(it.text)+'</div>'
            +'<div class="row between wrap" style="margin-top:8px;align-items:center">'
            +'<span class="muted tiny">التكرار: '+it.repeat+' مرة</span>'
            +'<span class="row" style="gap:6px;align-items:center"><b data-cnt="'+it.id+'">'+c+'</b><span class="muted tiny">/ '+it.repeat+'</span>'
            +'<button class="btn small primary" data-inc="'+it.id+'" data-max="'+it.repeat+'">عدّ</button></span></div></div>';
        }).join('')
        +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني، باب أذكار الصباح والمساء (hisnmuslim.com). النص منشور كما هو. العداد بيتحفظ على الجهاز ده لوحده مربوط بحسابك — مش بيتزامن بين الأجهزة.</div>';
      [].forEach.call(pane.querySelectorAll('[data-inc]'),function(btn){
        btn.onclick=function(){
          var id=btn.getAttribute('data-inc'), max=Number(btn.getAttribute('data-max'))||1;
          var c=Math.min(max, cnt(id)+1); setCnt(id,c);
          var el=pane.querySelector('[data-cnt="'+id+'"]'); if(el) el.textContent=c;
          var hd=pane.querySelector('#dhDone');
          if(hd){ var dn=items.filter(function(it){ return cnt(it.id)>=it.repeat; }).length; hd.textContent='خلصت '+dn+' من '+items.length; }
          if(c>=max){ var card=pane.querySelector('[data-dh="'+id+'"]'); if(card) card.style.borderColor='#48d6a0'; btn.disabled=true; try{ toast('خلصت الذكر ده ✅'); }catch(e){} }
        };
      });
      var rs=pane.querySelector('#dhReset'); if(rs) rs.onclick=function(){ try{ localStorage.removeItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); }catch(e){} window.__mfaAdhkarOpen(); };
    }).catch(function(){ pane.innerHTML='<div style="color:#e88">مش قادر أجيب الأذكار — جرّب تاني.</div>'; });
  };
  /* أسماء الله الحسنى: الاسم ومعناه المختصر، وعلامة «قريت» بتتحفظ على الجهاز */
  window.__mfaNamesOpen=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأسماء…</div>';
    function seen(){ try{ return JSON.parse(localStorage.getItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'))||'{}'); }catch(e){ return {}; } }
    function mark(id,on){ var o=seen(); if(on) o[id]=1; else delete o[id]; try{ localStorage.setItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify(o)); }catch(e){} }
    fetch('names.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      /* سطر واحد قابل للرجوع: «اللَّه» مش ضمن الـ99 المعروضة — احذف .slice(1) ويرجع */
      var items=(j.items||[]).slice(1);
      function paint(){
        var o=seen(), n=items.filter(function(x){ return o[x.id]; }).length;
        pane.innerHTML='<div class="row between wrap" style="margin-bottom:8px"><span class="muted tiny">قريت '+n+' من '+items.length+'</span>'
          +'<button class="btn small" id="nmReset">ابدأ من جديد</button></div>'
          + items.map(function(x){
            var done=!!o[x.id];
            return '<div class="card section" style="margin-bottom:8px;'+(done?'border-color:#48d6a0':'')+'">'
              +'<div class="row between wrap" style="gap:8px;align-items:center">'
              +'<b style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:20px;color:#f0d9a8">'+e2(x.name)+'</b>'
              +'<button class="btn small'+(done?'':' primary')+'" data-nm="'+x.id+'">'+(done?'تمّ ✅':'قريت')+'</button></div>'
              +'<div class="muted" style="margin-top:6px;line-height:1.9">'+e2(x.meaning)+'</div></div>';
          }).join('')
          +'<div class="src">المصدر: '+e2(j.source||'')+' — '+e2(j.attribution||'')+' ('+e2(j.license||'')+'). المعروض هنا ٩٩ اسمًا من غير اسم «الله» — المصدر بينشر ١٠٠ — والأسماء ومعانيها اللي ظاهرة زي ما هي في المصدر.</div>';
        [].forEach.call(pane.querySelectorAll('[data-nm]'),function(btn){
          btn.onclick=function(){ var id=btn.getAttribute('data-nm'); mark(id, !seen()[id]); paint(); };
        });
        var rs=pane.querySelector('#nmReset'); if(rs) rs.onclick=function(){ try{ localStorage.removeItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); }catch(e){} paint(); };
      }
      paint();
    }).catch(function(){ pane.innerHTML='<div style="color:#e88">مش قادر أجيب الأسماء — جرّب تاني.</div>'; });
  };
  window.__munaDuaCardHtml='<div class="card section" id="munaDuaCard"><h3>🤲 أدعية من حصن المسلم</h3>'
    +'<div class="muted tiny">أدعية الهم والدين والسفر واللباس وغيرها، بنصها المنشور ومصدرها.</div>'
    +'<button class="btn primary section" style="width:100%" onclick="__duaOpen()">افتح الأدعية</button></div>';
  setInterval(function(){
    try{
      var v=document.getElementById('view');
      if(!v||!(v.classList.contains('muna-page')||document.body.classList.contains('muna-on'))) return;
      if(document.getElementById('munaDuaCard')) return;
      var cards=v.querySelectorAll('.card');
      if(!cards.length) return;
      var anchor=null;
      for(var i=0;i<cards.length;i++){ if((cards[i].innerText||'').indexOf('أذكار')>=0){ anchor=cards[i]; break; } }
      var c=document.createElement('div'); c.className='card section'; c.id='munaDuaCard';
      c.innerHTML='<h3>🤲 أدعية من حصن المسلم</h3><div class="muted tiny">أدعية اليوم والهم والدين والسفر وغيرها، بنصها المنشور ومصدرها.</div>'
        +'<button class="btn primary section" style="width:100%" onclick="__duaOpen()">افتح الأدعية</button>';
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(c, anchor.nextSibling);
      else v.appendChild(c);
    }catch(e){}
  },900);
})();
;

/* ---- block @9160 ---- */
/* v1 - ترتيب الأقسام السبعة + بلوك الإنجاز والتشجيع فوق كل حاجة */
(function(){
  var ORDER=[
    ['صلاة',['مواقيت الصلاة','النهاردة']],
    ['قرآن',['القرآن والتفسير','قراءة التفسير','ختمة العيلة','تسميع']],
    ['حديث',['أحاديث','الأربعون النووية']],
    ['فقه',['قراءة كتب']],
    ['أذكار وأسماء الله الحسنى',['أذكار الصباح والمسا','أدعية من حصن المسلم']],
    ['تسبيح',['المسبحة']],
    ['الحاسبة',['حاسبة الزكاة']],
    ['كمان',['سؤال اليوم','تحديات الموسم']]
  ];
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function ar(n){ return String(n).replace(/[0-9]/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }

  function dayRec(){ try{ var s=window.__MFA_getCurrentSpace&&window.__MFA_getCurrentSpace(); if(!s) return null;
    var em=(window.__MFA_getProfileEmail&&window.__MFA_getProfileEmail())||'me';
    var w=s.worship&&(s.worship[em]||s.worship[Object.keys(s.worship||{})[0]]);
    if(!w||!w.d) return null;
    var t=new Date(); var k=t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2);
    return w.d[k]||null; }catch(e){ return null; } }

  function achievementHTML(){
    var d=dayRec()||{};
    var pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var inT=0; (d.p||[]).forEach(function(v,i){ if(v&&(pt[i]===1||pt[i]===undefined)) inT++; });
    var targets=[
      ['الصلوات في وقتها',inT,5,''],
      ['ورد القرآن (ربع)',(d.wq||[]).length?1:0,1,''],
      ['تسبيح',Math.min(100,Number(d.tz)||0),100,''],
      ['قراءة قرآن',d.q?1:0,1,''],
      ['قراءة حديث',d.h?1:0,1,'']
    ];
    var all=targets.every(function(t){ return t[1]>=t[2]; });
    var rows=targets.map(function(t){
      var pct=Math.round(100*Math.min(1,t[1]/t[2]));
      return '<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:12px;color:#b9d7ce"><span>'+t[0]+'</span><span>'+ar(t[1])+' / '+ar(t[2])+'</span></div>'
        +'<div style="height:7px;background:#0a2420;border-radius:99px;overflow:hidden;margin-top:3px"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div></div>';
    }).join('');
    var streak=0; try{ streak=window.__munaStreakPts?0:0; }catch(e){}
    return '<div class="card section" id="munaAchCard" style="border-color:#2b6a5e"><h3>🏆 إنجاز النهاردة</h3>'
      +(all?'<div style="background:#123f38;border:1px solid #e6c877;border-radius:12px;padding:10px;margin-bottom:8px;color:#f0d9a8;font-weight:800">خلصت كل أهداف النهاردة ✅ بارك الله فيك</div>':'')
      +rows+'</div>';
  }

  /* آية التشجيع: النص من المصحف المحمّل نفسه، والمرجع من بياناته، وبتتغير كل يوم بشكل ثابت */
  var QD=null;
  function ayahOfDay(){
    try{
      var m=(window.__msh&&window.__msh.data)?window.__msh.data:QD;
      if(!m){ if(!QD){ fetch('quran.json',{cache:'force-cache'}).then(function(r){ return r.json(); }).then(function(j){ QD=(window.__mshCleanQuran?window.__mshCleanQuran(j):j); }).catch(function(){}); } return ''; }
      var pool=[];
      m.surahs.forEach(function(s){
        s.ayat.forEach(function(a){
          var t=a[0]||'';
          if(t.length>200) return;
          if(t.indexOf('الصلاة')>=0||t.indexOf('ٱلصَّلَوٰة')>=0||t.indexOf('ٱذْكُرُوا۟')>=0||t.indexOf('ٱلْقُرْءَان')>=0) pool.push({s:s.n,sn:s.plain,a:a[2],t:t});
        });
      });
      if(!pool.length) return '';
      var now=new Date(); var day=Math.floor((now-new Date(now.getFullYear(),0,0))/86400000)+now.getFullYear()*0;
      var pick=pool[day%pool.length];
      return '<div class="card section" id="munaEncCard" style="border-color:#2b6a5e"><h3>✨ تشجيع النهاردة</h3>'
        +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;line-height:2.1;color:#f3fbf8">'+e2(pick.t)+'</div>'
        +'<div class="muted tiny" style="margin-top:6px">سورة '+e2(pick.sn)+' · آية '+ar(pick.a)+' — النص من مصحف المدينة (quran-uthmani) على alquran.cloud</div></div>';
    }catch(e){ return ''; }
  }

  function reorder(){
    try{
      var v=document.getElementById('view');
      if(!v||!(v.classList.contains('muna-page')||document.body.classList.contains('muna-on'))) return;
      var cards=[].slice.call(v.children).filter(function(el){ return el.classList&&el.classList.contains('card'); });
      if(!cards.length) return;
      var groups={}, rest=[];
      ORDER.forEach(function(g){ groups[g[0]]=[]; });
      cards.forEach(function(c){
        if(c.id==='munaStanding') return; /* البطاقة بتتحط فوق كل حاجة في آخر الدالة */
        var t=(c.innerText||'').split('\n')[0];
        var hit=null;
        ORDER.forEach(function(g){ g[1].forEach(function(k){ if(!hit&&t.indexOf(k)>=0) hit=g[0]; }); });
        if(hit) groups[hit].push(c); else rest.push(c);
      });
      /* بلوك الإنجاز والتشجيع فوق الكل */
      if(!document.getElementById('munaAchCard')){
        var top=document.createElement('div'); top.innerHTML=achievementHTML()+ayahOfDay();
        var nodes=[].slice.call(top.children);
        for(var k=nodes.length-1;k>=0;k--) v.insertBefore(nodes[k], v.firstChild);
      }
      ORDER.forEach(function(g){
        var head=document.getElementById('munaSec_'+g[0]);
        if(!head){ head=document.createElement('div'); head.id='munaSec_'+g[0];
          head.style.cssText='margin:14px 2px 6px;color:#f0d9a8;font-family:"Noto Naskh Arabic",Georgia,serif;font-size:19px;font-weight:800';
          head.textContent=g[0]; }
        if(!head.parentNode) v.appendChild(head);
        groups[g[0]].forEach(function(c){ v.appendChild(head); v.appendChild(c); });
      });
      rest.forEach(function(c){ v.appendChild(c); });
      var _st=document.getElementById('munaStanding');
      if(_st && v.firstElementChild!==_st){ try{ v.insertBefore(_st, v.firstElementChild); }catch(e){} }
    }catch(e){}
  }
  setInterval(reorder,700);
  document.addEventListener('click',function(){ setTimeout(reorder,400); },true);
})();
;

/* ---- block @9286 ---- */
/* v2 - صندوق الكتابة: الحقل وزر الإرسال في سطر واحد، وباقي الأزرار في سطر تحته */
(function(){
  var IDS=['famInput','dmFloatInput','floatChatInput','dmInput'];
  function grow(el){ try{ if(el.tagName!=='TEXTAREA'){ return; } el.style.height='auto'; el.style.height=Math.min(120,Math.max(44,el.scrollHeight))+'px'; }catch(e){} }
  function isSend(ch){ var t=(ch.textContent||'').trim(); return t.indexOf('إرسال')>=0||t.indexOf('ارسال')>=0||ch.dataset&&ch.dataset.mfaSend==='1'; }
  function tidy(el){
    try{
      var row=el.parentElement; if(!row) return;
      if(row.dataset.mfaTidy==='2'){
        el.style.flex='1 1 auto'; el.style.minWidth='0';
        return;
      }
      var kids=[].slice.call(row.children);
      var send=null, icons=[];
      kids.forEach(function(ch){ if(ch===el) return; if(!send && isSend(ch)) send=ch; else icons.push(ch); });
      row.style.cssText='display:block;width:100%;padding:6px;margin:0;box-sizing:border-box;';
      var top=document.createElement('div');
      top.style.cssText='display:flex;gap:6px;align-items:center;width:100%;box-sizing:border-box;';
      var bot=document.createElement('div');
      bot.style.cssText='display:flex;gap:6px;align-items:center;width:100%;margin-top:6px;overflow-x:auto;box-sizing:border-box;';
      row.appendChild(top); row.appendChild(bot);
      top.appendChild(el);
      if(send){ send.dataset.mfaSend='1'; top.appendChild(send); }
      icons.forEach(function(i){ bot.appendChild(i); });
      el.style.cssText+=';flex:1 1 auto;min-width:0;width:auto;max-width:100%;box-sizing:border-box;';
      if(send){ send.style.flex='0 0 auto'; send.style.minWidth='68px'; send.style.maxWidth='none'; send.style.whiteSpace='nowrap'; }
      [].forEach.call(bot.children,function(b){ b.style.flex='0 0 auto'; b.style.minWidth='0'; b.style.maxWidth='none'; b.style.padding='7px 11px'; b.style.margin='0'; });
      row.dataset.mfaTidy='2';
    }catch(e){}
  }
  function wire(el){
    if(!el||el.dataset.mfaComposer==='2') return;
    el.dataset.mfaComposer='2';
    tidy(el);
    el.addEventListener('input',function(){ grow(el); });
    el.addEventListener('focus',function(){ setTimeout(function(){ try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){} },250); });
  }
  function scan(){ IDS.forEach(function(id){ wire(document.getElementById(id)); }); }
  scan(); setInterval(scan,700);
  document.addEventListener('input',function(ev){
    var t=ev.target; if(t&&t.id&&IDS.indexOf(t.id)>=0) grow(t);
  },true);
})();
;

/* ---- block @9331 ---- */
/* v1 - صلاحيات العضو: شيت من صفحة العائلة ← الأعضاء، بيتحفظ في العضو نفسه */
(function(){
  var AREAS=[
    ['transactions','الحركات المالية'],['wallets','المحافظ'],['budgets','الميزانيات'],
    ['bills','الفواتير'],['goals','الأهداف'],['reports','التقارير'],['family','صفحة العائلة'],
    ['munafisun','المتنافسون'],['chat','الشات']
  ];
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function findMember(key){
    try{ var s=window.__MFA_getCurrentSpace&&window.__MFA_getCurrentSpace(); if(!s) return null;
      return (s.members||[]).filter(function(m){ return String(m.email||m.id||'')===String(key); })[0]||null; }catch(e){ return null; }
  }
  window.__mfaPermSheet=function(key,name){
    var m=findMember(key);
    if(!m){ try{ toast('مش لاقي العضو'); }catch(e){} return; }
    m.permissions=m.permissions||{};
    var rows=AREAS.map(function(a){
      var on=(Object.keys(m.permissions).length? !!m.permissions[a[0]] : true);
      return '<label style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #14453d">'
        +'<input type="checkbox" data-area="'+a[0]+'" '+(on?'checked':'')+' style="width:20px;height:20px">'
        +'<span style="flex:1">'+a[1]+'</span></label>';
    }).join('');
    var body='<div style="line-height:2">اختار اللي '+e2(name||'العضو')+' يقدر يفتحه. اللي مش مفعّل هيشوف «المساحة دي مش مساحتك» في الصفحة دي.</div>'
      +'<div style="margin-top:8px">'+rows+'</div>'
      +'<button class="btn primary" id="permSave" style="width:100%;margin-top:12px">احفظ الصلاحيات</button>'
      +'<div class="src">رب الأسرة بس هو اللي يعدّل الصلاحيات، والتغيير بيوصل لكل الأجهزة مع مساحة العيلة.</div>';
    if(window.__mfaSheet) window.__mfaSheet('صلاحيات '+e2(name||''), body);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var sv=d.querySelector('#permSave');
    if(sv) sv.onclick=function(){
      var boxes=d.querySelectorAll('[data-area]');
      m.permissions=m.permissions||{};
      [].forEach.call(boxes,function(b){ m.permissions[b.getAttribute('data-area')]=b.checked?1:0; });
      try{ if(window.save) save(); }catch(e){}
      try{ toast('الصلاحيات اتحفظت ✅'); }catch(e){}
      d.remove();
      try{ if(window.render) render(); }catch(e){}
    };
  };
  document.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-permmem]'):null;
    if(!b) return;
    ev.preventDefault(); ev.stopPropagation();
    window.__mfaPermSheet(b.getAttribute('data-permmem'), b.getAttribute('data-permname'));
  },true);
})();
;

/* ---- block @9379 ---- */
/* v1 - استوديو البطاقة: آية من نص المصحف اللي في التطبيق، على خلفية، وتنزل صورة PNG.
   النص بيتاخد من quran.json بعد ما البسملة اتفصلت، ومفيش ولا حرف بنكتبه من عندنا. */
(function(){
  var BG=[
    {a:'#0b2545', b:'#134e4a', ink:'#f5e6c8', sub:'#c9d6e3', src:'#8fb0a8', line:'#c9a227'},
    {a:'#f8f3e7', b:'#efe6d2', ink:'#1f2d33', sub:'#5b6b75', src:'#8a9aa5', line:'#c9a227'},
    {a:'#0f172a', b:'#1e293b', ink:'#f8fafc', sub:'#cbd5e1', src:'#94a3b8', line:'#c9a227'}
  ];
  function draw(cv,o){
    var W=1080,H=1350,x=cv.getContext('2d');
    cv.width=W; cv.height=H;
    var b=BG[o.bg]||BG[0];
    var g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,b.a); g.addColorStop(1,b.b);
    x.fillStyle=g; x.fillRect(0,0,W,H);
    x.strokeStyle=b.line; x.lineWidth=4; x.strokeRect(56,56,W-112,H-112);
    x.textAlign='center'; x.direction='rtl';
    var maxW=W-240, maxLines=9, maxH=H-560;
    function wrap(fs2){
      x.font=fs2+'px "Noto Naskh Arabic","Amiri",Georgia,serif';
      var words=String(o.text||'').split(/\s+/), lines=[], cur='', widest=0;
      words.forEach(function(w){
        var t=cur?cur+' '+w:w;
        if(cur&&x.measureText(t).width>maxW){ lines.push(cur); cur=w; }
        else cur=t;
      });
      if(cur) lines.push(cur);
      lines.forEach(function(l){ widest=Math.max(widest,x.measureText(l).width); });
      return {lines:lines,widest:widest};
    }
    /* الكلمة مبتتقصّش أبداً: لو سطر أعرض من الإطار أو النص طويل، بنصغّر الخط درجة درجة */
    var fs=o.fs, lay=wrap(fs);
    while((lay.widest>maxW||lay.lines.length*Math.round(fs*1.95)>maxH||lay.lines.length>maxLines) && fs>30){
      fs-=4; lay=wrap(fs);
    }
    var lines=lay.lines;
    x.font=fs+'px "Noto Naskh Arabic","Amiri",Georgia,serif';
    x.fillStyle=b.ink;
    var lh=Math.round(fs*1.95), total=lines.length*lh;
    var y=Math.max(230,Math.round((H-total)/2));
    lines.forEach(function(l){ x.fillText(l,W/2,y); y+=lh; });
    x.font='38px "Noto Naskh Arabic",Georgia,serif'; x.fillStyle=b.sub;
    x.fillText(o.ref,W/2,H-200);
    x.font='24px "Noto Naskh Arabic",Georgia,serif'; x.fillStyle=b.src;
    x.fillText('النص: alquran.cloud — مصحف المدينة (quran-uthmani)',W/2,H-140);
  }
  window.__mshCard=function(sn,an){
    var a=window.__mshAyah&&window.__mshAyah(sn,an);
    if(!a||!a.text){ try{ window.toast&&toast('نص الآية مش محمّل، افتح المصحف وجرب تاني'); }catch(e){} return; }
    var st={bg:0, fs:64};
    var ref='سورة '+a.surah+' · آية '+String(a.ayah).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});
    var html='<div style="text-align:center"><img id="cardPrev" alt="" style="width:100%;max-width:320px;border-radius:14px;border:1px solid #1d4a42"></div>'
      +'<div style="display:flex;gap:8px;justify-content:center;margin:12px 0 6px">'
      +'<button class="btn small" data-bg="0" style="flex:1">داكن</button>'
      +'<button class="btn small" data-bg="1" style="flex:1">ورقي</button>'
      +'<button class="btn small" data-bg="2" style="flex:1">ليلي</button></div>'
      +'<div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">'
      +'<button class="btn small" data-fs="48" style="flex:1">خط أصغر</button>'
      +'<button class="btn small" data-fs="64" style="flex:1">وسط</button>'
      +'<button class="btn small" data-fs="82" style="flex:1">أكبر</button></div>'
      +'<button class="btn primary" id="cardDl" style="width:100%">⬇️ نزّل الصورة</button>'
      +'<div class="src">الصورة بتتولد على الجهاز من غير نت. النص من نفس مصحف التطبيق (alquran.cloud — quran-uthmani)، ومفيش نص بيتكتب من عندنا. لو التحميل مشتغلش على جهازك، اضغط على الصورة طويل واحفظها.</div>';
    window.__mfaSheet('بطاقة الآية', html);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var cv=document.createElement('canvas');
    function paint(){ draw(cv,{text:a.text,ref:ref,bg:st.bg,fs:st.fs}); var img=d.querySelector('#cardPrev'); if(img) img.src=cv.toDataURL('image/png'); }
    paint();
    [].forEach.call(d.querySelectorAll('[data-bg]'),function(b){ b.onclick=function(){ st.bg=Number(b.getAttribute('data-bg')); paint(); }; });
    [].forEach.call(d.querySelectorAll('[data-fs]'),function(b){ b.onclick=function(){ st.fs=Number(b.getAttribute('data-fs')); paint(); }; });
    var dl=d.querySelector('#cardDl');
    if(dl) dl.onclick=function(){
      try{
        var url=cv.toDataURL('image/png');
        var a2=document.createElement('a');
        a2.href=url; a2.download='ayah-'+a.n+'-'+a.ayah+'.png';
        document.body.appendChild(a2); a2.click(); a2.remove();
        try{ window.toast&&toast('البطاقة جاهزة ✅'); }catch(e){}
      }catch(e){ try{ window.toast&&toast('التحميل مشتغلش على الجهاز ده — اضغط على الصورة طويل واحفظها'); }catch(e2){} }
    };
  };
})();
;

/* ---- block @9468 ---- */
(function(){
  var t=null;
  function on(){ document.body.classList.add('mfa-typing'); if(t)clearTimeout(t); }
  function off(){ if(t)clearTimeout(t); t=null; document.body.classList.remove('mfa-typing'); }
  document.addEventListener('focusin',function(e){
    var el=e.target;
    if(el&&/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)&&el.type!=='checkbox'&&el.type!=='radio'&&el.type!=='file'){ on(); try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(_e){} }
  },true);
  document.addEventListener('focusout',function(){ off(); },true);
})();
;

/* ---- block @9481 ---- */
/* 7.9.52: الفاصلة في المبلغ (1,500) ما تفضّيش الخانة وما ترفضش الحركة */
(function(){
  function clean(v){ return String(v==null?'':v).replace(/[,،٬ \s]/g,''); }
  document.addEventListener('keydown', function(e){
    if(e.key===',' || e.key==='،' || e.key==='٬'){
      var t=e.target; if(t && String(t.type||'').toLowerCase()==='number'){ e.preventDefault(); }
    }
  }, true);
  document.addEventListener('paste', function(e){
    var t=e.target; if(!t || String(t.type||'').toLowerCase()!=='number') return;
    var cd=e.clipboardData||window.clipboardData; var txt=cd?cd.getData('text'):'';
    if(txt==null || clean(txt)===String(txt)) return;
    e.preventDefault(); t.value=clean(txt);
    try{ t.dispatchEvent(new Event('input',{bubbles:true})); }catch(_e){}
    try{ t.dispatchEvent(new Event('change',{bubbles:true})); }catch(_e){}
  }, true);
})();
;

/* ---- block @9501 ---- */
/* رقم البيلد ظاهر جوه التطبيق: لو التغيير مش باين، الرقم ده بيقول على أي نسخة انت */
(function(){
  function paint(){ try{ var el=document.getElementById('mfaBuildId'); if(el && !el.textContent){ el.textContent='الإصدار: '+String(window.__MFA_BUILD_ID||''); } }catch(e){} }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paint); else paint();
  setTimeout(paint,1500); setTimeout(paint,4000);
})();
;

/* ---- block @9513 ---- */
/* كل خانة أرقام في التطبيق بتقبل الفاصلة: 1,500 تتحول 1500 قبل الحفظ */
(function(){
  function isNumField(t){
    if(!t||t.tagName!=='INPUT') return false;
    if(String(t.type||'').toLowerCase()==='number') return true;
    if(String(t.getAttribute('inputmode')||'').toLowerCase().indexOf('decimal')>=0) return true;
    if(String(t.getAttribute('inputmode')||'').toLowerCase()==='numeric') return true;
    return /amount|amt|price|value|cost|salary|budget|limit|balance|opening|target|paid|total|rate|grams|months|day|year/i.test((t.id||'')+' '+(t.name||''));
  }
  function clean(v){ return String(v==null?'':v).replace(/[,،٬\u066c\u00a0\s]/g,''); }
  document.addEventListener('input', function(e){
    var t=e.target; if(!isNumField(t)) return;
    var v=t.value; if(v==null) return;
    if(v.indexOf(',')<0 && v.indexOf('،')<0 && v.indexOf('٬')<0) return;
    var c=clean(v);
    try{ t.value=c; }catch(_e){}
    if(String(t.type||'').toLowerCase()==='number'){ try{ t.value=String(c).replace(/[^\d.\-]/g,''); }catch(_e2){} }
    try{ var L=String(t.value).length; t.setSelectionRange(L,L); }catch(_e3){}
  }, true);
  document.addEventListener('paste', function(e){
    var t=e.target; if(!isNumField(t)) return;
    var cd=e.clipboardData||window.clipboardData; var txt=cd?cd.getData('text'):'';
    if(txt==null || clean(txt)===String(txt)) return;
    e.preventDefault();
    var c=clean(txt);
    try{ t.value=c; }catch(_e){}
    try{ t.dispatchEvent(new Event('input',{bubbles:true})); }catch(_e){}
    try{ t.dispatchEvent(new Event('change',{bubbles:true})); }catch(_e){}
  }, true);
})();
;

/* ---- block @9545 ---- */
/* أسماء المصادر والرواة بالعربي: البيانات فيها تهجئة لاتينية، والواجهة عربية */
(function(){
  var SRC={'al-Bukhārī':'البخاري','Muslim':'مسلم','Abū Dāwūd':'أبو داود','Tirmidhī':'الترمذي',
    'Ibn Mājah':'ابن ماجه','al-Bayhaqī':'البيهقي','al-Dārqutnī':'الدارقطني','al-Nasāʾī':'النسائي',
    'al-Nawawī in Kitāb al-Ḥujjah':'النووي في كتاب الحجة'};
  var RAW={'ʿUmar bin al-Khaṭṭāb':'عمر بن الخطاب','Abū Dharr al-Ghifārī':'أبو ذر الغفاري','Abū Dharr':'أبو ذر',
    'Muʿādh bin Jabal':'معاذ بن جبل','Abū Hurayrah':'أبو هريرة','Abū Saʿīd al-Khudrī':'أبو سعيد الخدري',
    'Anas bin Mālik':'أنس بن مالك','Jurthūm bin Nāshir':'جرثوم بن ناشر','Jābir bin ʿAbd Allāh':'جابر بن عبد الله',
    'Sahl bin Saʿd':'سهل بن سعد','Shaddād bin ʾAws':'شداد بن أوس','Sufyān bin ʿAbd Allāh':'سفيان بن عبد الله',
    'Tamīm al-Dārī':'تميم الداري','al-Nawwās bin al-Samʿān':'النواس بن سمعان','al-Nuʿmān bin Bashīr':'النعمان بن بشير',
    'al-ʿIrbāḍ bin Sāriyah':'العرباض بن سارية','al-Ḥasan bin ʿAlī bin Abī Ṭālib':'الحسن بن علي بن أبي طالب',
    'al-Ḥārith bin ʿĀṣim':'الحارث بن عاصم','ʿAbd Allāh bin Masʿūd':'عبد الله بن مسعود',
    'ʿAbd Allāh bin ʿAbbās':'عبد الله بن عباس','ʿAbd Allāh bin ʿAmr bin al-ʿĀṣ':'عبد الله بن عمرو بن العاص',
    'ʿAbd Allāh bin ʿUmar':'عبد الله بن عمر','ʿUqbah bin ʾAmr':'عقبة بن عمرو','ʿĀʾishah':'عائشة'};
  function map(v,m){ return String(v==null?'':v).split(',').map(function(x){ x=x.trim(); return m[x]||x; }).filter(Boolean).join(' و'); }
  window.__munaArSrc=function(v){ return map(v,SRC); };
  window.__munaArRaw=function(v){ return map(v,RAW); };
})();
;

/* ---- block @9565 ---- */
/* v1 - حدود التصنيفات الشهرية: تقدّم ظاهر وقت التسجيل وفي الرئيسية، وتنبيه بيفهم بس مش بيمنع.
   الحدود نفسها موجودة من زمان في صفحة الميزانيات (s.budgets) — الكود ده بيقرأ منها ومش بيعمل نسخة تانية. */
(function(){
  function base(){ try{ return db.settings.baseCurrency||'EGP'; }catch(e){ return 'EGP'; } }
  function cur(){ try{ return current(); }catch(e){ return null; } }
  function mny(v){ try{ return money(v,base()); }catch(e){ return String(Math.round(v)); } }
  function esc3(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function norm(x){ return String(x==null?'':x).trim().toLowerCase(); }
  function spend(s,cat,month){
    var t=0;
    (s.transactions||[]).forEach(function(x){
      if(!x||x.type!=='expense'||x.transfer) return;
      if(norm(x.category)!==norm(cat)) return;
      if(String(x.date||'').slice(0,7)!==month) return;
      try{ t+=toBase(Number(x.amount)||0,x.currency); }catch(e){ t+=Number(x.amount)||0; }
    });
    return t;
  }
  function budgetFor(s,cat){
    var m=mk(), best=null;
    (s.budgets||[]).forEach(function(b){
      if(!b||norm(b.category)!==norm(cat)) return;
      var st=String(b.startMonth||'').slice(0,7);
      if(st && st>m) return;                 /* الحد بيسري من الشهر اللي اتعمل فيه، مش على اللي فات */
      if(!best || Number(b.limit)<Number(best.limit)) best=b;   /* لو فيه أكتر من ميزانية لنفس التصنيف: التنبيه على الأقل، عشان ميتعارضش مع اللي صفحة الميزانيات بتوريه */
    });
    return best;
  }
  window.__mfaCatState=function(cat){
    var s=cur(); if(!s||!cat) return null;
    var b=budgetFor(s,cat); if(!b) return null;
    var lim=Number(b.limit)||0; if(!(lim>0)) return null;
    var m=mk(), used=spend(s,cat,m), pct=used/lim*100;
    return {cat:b.category, used:used, limit:lim, pct:pct, left:lim-used, over:used>lim, near:(used<=lim && pct>=80), month:m};
  };
  window.__mfaCatLimitWarn=function(cat){
    var st=window.__mfaCatState(cat); if(!st) return '';
    if(st.over) return '⚠️ عدّيت حد «'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    if(st.near) return '🔔 قربت من حد «'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    return '';
  };
  function line(st,extra){
    if(!st) return '';
    var used=st.used+(extra>0?extra:0), pct=st.limit?used/st.limit*100:0;
    var txt='«'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    if(extra>0) txt+=' · لو سجلت '+mny(extra)+' يبقى '+mny(used)+' ('+Math.round(pct)+'%)';
    if(used>st.limit) txt+=' — هتعدّي الحد';
    else if(pct>=80) txt+=' — هتقرب من الحد';
    return txt;
  }
  function paintQuick(){
    var el=document.getElementById('qCatNote'); if(!el) return;
    var c=document.getElementById('qCat'); if(!c) return;
    var a=document.getElementById('qAmt');
    var amt=a?(parseFloat(String(a.value||'').replace(/[,،]/g,''))||0):0;
    var st=window.__mfaCatState((c.value||'').trim());
    if(!st){ el.textContent=''; el.className='tiny muted'; return; }
    var used=st.used+(amt>0?amt:0), pct=st.limit?used/st.limit*100:0;
    el.textContent=line(st,amt);
    el.className='tiny '+((used>st.limit)?'negative':(pct>=80?'':'muted'));
    el.style.marginTop='8px';
  }
  function paintTx(){
    var el=document.getElementById('txCatNote'); if(!el) return;
    var sel=document.getElementById('txCategory'); var nw=document.getElementById('txCategoryNew');
    var cat=((nw&&nw.value.trim())||(sel&&sel.value)||'').trim();
    var a=document.getElementById('txAmount');
    var amt=a?(parseFloat(String(a.value||'').replace(/[,،]/g,''))||0):0;
    var st=window.__mfaCatState(cat);
    if(!st){ el.textContent=''; el.className='tiny muted'; return; }
    var used=st.used+(amt>0?amt:0), pct=st.limit?used/st.limit*100:0;
    el.textContent=line(st,amt);
    el.className='tiny '+((used>st.limit)?'negative':(pct>=80?'':'muted'));
  }
  document.addEventListener('input', function(e){
    var t=e.target; if(!t||!t.id) return;
    if(t.id==='qAmt'||t.id==='qCat') { try{ paintQuick(); }catch(_e){} }
    if(t.id==='txAmount'||t.id==='txCategory'||t.id==='txCategoryNew') { try{ paintTx(); }catch(_e){} }
  }, true);
  window.__mfaCatLimitsPaint=function(){ try{ paintQuick(); }catch(e){} try{ paintTx(); }catch(e){} };
  window.__mfaCatLimitsCard=function(s){
    try{
      var m=mk(), rows=[], totLim=0, totUsed=0;
      (s.budgets||[]).forEach(function(b){
        if(!b||!(Number(b.limit)>0)) return;
        var st0=String(b.startMonth||'').slice(0,7); if(st0 && st0>m) return;
        var used=spend(s,b.category,m), lim=Number(b.limit)||0;
        totLim+=lim; totUsed+=used;
        var pct=lim?used/lim*100:0;
        rows.push('<div style="margin-top:10px">'
          +'<div class="row between"><b>'+esc3(b.category)+'</b><span class="pill '+(pct>=100?'red':pct>=80?'gold':'green')+'">'+Math.round(pct)+'%</span></div>'
          +'<div class="progress"><i style="width:'+Math.min(100,pct)+'%;'+(pct>=80?'background:var(--red)':'')+'"></i></div>'
          +'<div class="row between"><small class="muted">'+mny(used)+' من '+mny(lim)+'</small><small class="'+(used>lim?'negative':'muted')+'">'+(used>lim?('عدّيت بـ '+mny(used-lim)):('فاضل '+mny(lim-used)))+'</small></div>'
          +'</div>');
      });
      if(!rows.length) return '';
      var tp=totLim?totUsed/totLim*100:0;
      return '<div class="card section" id="mfaCatLimitsCard"><h3>🎯 حدود التصنيفات الشهر ده</h3>'
        +'<div class="row between"><small class="muted">إجمالي المصروف '+mny(totUsed)+' من '+mny(totLim)+'</small><span class="pill '+(tp>=100?'red':tp>=80?'gold':'green')+'">'+Math.round(tp)+'%</span></div>'
        +'<div class="progress"><i style="width:'+Math.min(100,tp)+'%;'+(tp>=80?'background:var(--red)':'')+'"></i></div>'
        +rows.join('')
        +'<button class="btn small section" onclick="go(\'budgets\')">افتح الميزانيات</button></div>';
    }catch(e){ return ''; }
  };
})();
;

/* ---- block @9708 ---- */
/* v1 - المساحة النشطة باينة فوق كل صفحة، ومفاتيح التخزين بقت لكل حساب، والنسخ الاحتياطية القديمة بتتمسح */
(function(){
  function acct(){ try{ return window.__mfaAcctKey?window.__mfaAcctKey():'guest'; }catch(e){ return 'guest'; } }
  function space(){
    try{
      var dbx=window.__MFA_getDB&&window.__MFA_getDB(); if(!dbx) return null;
      var s=(dbx.spaces||[]).filter(function(x){ return x&&x.id===dbx.activeSpace; })[0]||(dbx.spaces||[])[0];
      return s?{id:s.id,name:s.name||'',type:s.type||'personal'}:null;
    }catch(e){ return null; }
  }
  function personalId(){
    try{
      var dbx=window.__MFA_getDB&&window.__MFA_getDB(); if(!dbx) return null;
      var p=(dbx.spaces||[]).filter(function(x){ return x&&x.type==='personal'; })[0];
      return p?p.id:null;
    }catch(e){ return null; }
  }
  window.__mfaBackToPersonal=function(){
    try{
      var dbx=window.__MFA_getDB(); var pid=personalId();
      if(dbx&&pid){ dbx.activeSpace=pid; dbx.activeSpaceByUser=true; if(window.persist) persist(); if(window.go) go('dashboard'); }
    }catch(e){}
  };
  function strip(){
    try{
      var v=document.getElementById('view'); if(!v) return;
      var sp=space(), ex=document.getElementById('mfaSpaceStrip');
      var need = sp && sp.type!=='personal' && sp.id!=='personal';
      if(!need){ if(ex) ex.remove(); return; }
      var html='<span>انت في مساحة «'+String(sp.name||'').replace(/</g,'&lt;')+'» — الأرقام اللي تحت بتاعة المساحة دي، مش مساحتك الشخصية</span><button type="button" onclick="__mfaBackToPersonal()">ارجع لمساحتي</button>';
      if(ex){ if(ex.innerHTML!==html) ex.innerHTML=html; }
      else{ var d=document.createElement('div'); d.id='mfaSpaceStrip'; d.innerHTML=html; v.insertBefore(d,v.firstChild); }
    }catch(e){}
  }
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){ var x; try{ x=_r.apply(this,arguments); }catch(e){} try{ strip(); }catch(e){} return x; };
  }
  setInterval(function(){ try{ strip(); }catch(e){} }, 900);

  /* مفتاح كل حساب لوحده */
  window.__mfaUK=function(k){ return k+'_'+acct(); };

  /* خانة التاريخ: بنكتب جنبها التاريخ بالعربي عشان ترتيب يوم/شهر/سنة يبقى واضح */
  function fmtOne(v){
    try{ if(window.fmtDate) return window.fmtDate(v); }catch(e){}
    var p=String(v||'').split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):String(v||'');
  }
  function echoDates(){
    try{
      var ins=document.querySelectorAll('input[type="date"]');
      for(var i=0;i<ins.length;i++){
        var inp=ins[i], nx=inp.nextElementSibling;
        if(!nx || !nx.className || String(nx.className).indexOf('mfa-date-echo')<0){
          nx=document.createElement('small'); nx.className='mfa-date-echo muted tiny';
          inp.parentNode.insertBefore(nx, inp.nextSibling);
        }
        var v=inp.value;
        var txt = v ? ('= '+fmtOne(v)) : 'الترتيب: يوم / شهر / سنة';
        if(nx.textContent!==txt) nx.textContent=txt;
        nx.style.display='block';
        nx.style.marginTop='4px';
      }
    }catch(e){}
  }
  document.addEventListener('input', function(e){ var t=e.target; if(t&&t.type==='date') setTimeout(echoDates,0); }, true);
  document.addEventListener('change', function(e){ var t=e.target; if(t&&t.type==='date') setTimeout(echoDates,0); }, true);
  setInterval(function(){ try{ echoDates(); }catch(e){} }, 1200);

  /* نسخة حساب تاني مش تفضل مقروءة للحساب الحالي */
  window.__mfaPurgeForeignBackups=function(){
    try{
      var mine=acct(), kill=[];
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i)||'';
        if(k.indexOf('_backup')<0) continue;
        if(k.indexOf(mine)>=0 && mine!=='guest') continue;
        kill.push(k);
      }
      kill.forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
      return kill.length;
    }catch(e){ return 0; }
  };
  try{ setTimeout(function(){ window.__mfaPurgeForeignBackups(); }, 2500); }catch(e){}
  var _show=window.__MFA_showApp;
  if(typeof _show==='function'){
    window.__MFA_showApp=function(){ try{ window.__mfaPurgeForeignBackups(); }catch(e){} var r=_show.apply(this,arguments); try{ if(!localStorage.getItem('mfa_onboarded')){ setTimeout(function(){ modal('👋 أهلاً بيك','<p>My Finance Assistant يساعدك على إدارة فلوس عائلتك.</p><p class="muted tiny">1) أضف رصيدك الابتدائي في المحافظ. 2) سجّل حركاتك. 3) ضع ميزانيات. 4) ادعُ عيلتك.</p><button class="btn primary" onclick="localStorage.setItem(\'mfa_onboarded\',\'1\');closeModal()">ابدأ</button>'); },600); } }catch(e){} return r; };
  }
})();
;

/* ---- block @9799 ---- */
/* ===== extras: سجل التعديلات + قائمة مشتريات + تقرير شهري + تذكير النسخ الاحتياطي + حالة المزامنة ===== */
(function(){
  'use strict';
  var G = (typeof window !== 'undefined') ? window : globalThis;
  var HAS_DOM = (typeof document !== 'undefined' && !!document.addEventListener);

  function S(){ try{ return current(); }catch(e){ return null; } }
  function rid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function myName(){ try{ return (db.profile && (db.profile.name || db.profile.email)) || 'أنا'; }catch(e){ return 'أنا'; } }
  function E(x){
    try{ return esc(x); }catch(e){
      return String(x == null ? '' : x).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; });
    }
  }
  function M(a, c){ try{ return money(a, c); }catch(e){ return String(Math.round(a * 100) / 100); } }
  function B(a, c){ try{ return toBase(a, c); }catch(e){ return Number(a) || 0; } }
  function two(n){ return ('0' + n).slice(-2); }

  /* ---------- 1) سجل التعديلات ---------- */
  var COLLS = {
    transactions: { n: 'حركة',    t: function(x){ return (x.title || x.category || '') + ' ' + M(x.amount, x.currency); } },
    wallets:      { n: 'محفظة',   t: function(x){ return x.name; } },
    budgets:      { n: 'ميزانية', t: function(x){ return x.category || x.name; } },
    bills:        { n: 'فاتورة',  t: function(x){ return x.name || x.title; } },
    goals:        { n: 'هدف',     t: function(x){ return x.name; } },
    assets:       { n: 'أصل',     t: function(x){ return x.name; } },
    liabilities:  { n: 'دين',     t: function(x){ return x.name; } },
    recurring:    { n: 'حركة متكررة', t: function(x){ return x.title || x.name; } },
    shopping:     { n: 'مشتريات', t: function(x){ return x.text; } }
  };
  var snaps = {};
  function snapOf(s){
    var o = {};
    Object.keys(COLLS).forEach(function(k){
      var m = {};
      (s[k] || []).forEach(function(x){ if(x && x.id) m[x.id] = JSON.stringify(x); });
      o[k] = m;
    });
    return o;
  }
  function parse(j){ try{ return JSON.parse(j); }catch(e){ return {}; } }
  function scan(){
    var s = S(); if(!s || !s.id) return;
    var cur = snapOf(s), prev = snaps[s.id];
    snaps[s.id] = cur;
    if(!prev) return;
    var out = [];
    Object.keys(COLLS).forEach(function(k){
      var a = prev[k] || {}, b = cur[k] || {}, c = COLLS[k];
      Object.keys(b).forEach(function(id){
        if(!(id in a)) out.push({ k: k, a: 'add',  x: c.t(parse(b[id])) });
        else if(a[id] !== b[id]) out.push({ k: k, a: 'edit', x: c.t(parse(b[id])) });
      });
      Object.keys(a).forEach(function(id){ if(!(id in b)) out.push({ k: k, a: 'del', x: c.t(parse(a[id])) }); });
    });
    if(!out.length || out.length > 25) return;       // كتير أوي = مزامنة/استعادة، مش تعديل يدوي
    var who = myName(), t = Date.now();
    s.auditLog = s.auditLog || [];
    out.forEach(function(e){ s.auditLog.push({ id: rid(), t: t, who: who, k: e.k, a: e.a, x: String(e.x || '').slice(0, 80) }); });
    if(s.auditLog.length > 300) s.auditLog = s.auditLog.slice(-300);
  }

  /* ---------- 3) التقرير الشهري ---------- */
  function prevKey(){
    var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
    return d.getFullYear() + '-' + two(d.getMonth() + 1);
  }
  function monthReport(s, key){
    var r = window.MfaInsights.monthReport(s, key, (db.settings && db.settings.rates) || {}, (db.settings && db.settings.baseCurrency) || 'EGP');
    if(!r) return null;
    var p = key.split('-');
    var lines = ['📊 تقرير شهر ' + p[1] + '/' + p[0],
      '💰 الدخل: ' + M(r.income), '💸 المصروف: ' + M(r.expense), '📈 الصافي: ' + M(r.net)];
    if(r.top.length) lines.push('🏷️ أعلى المصروفات: ' + r.top.map(function(c){ return c.category + ' (' + M(c.amount) + ')'; }).join('، '));
    if(r.biggest) lines.push('🔝 أكبر مصروف: ' + r.biggest.title + ' (' + M(r.biggest.amount) + ')');
    if(r.overBudgets.length) lines.push('⚠️ ميزانيات اتخطّت حدّها: ' + r.overBudgets.map(function(b){ return b.category + ' (' + M(b.spent) + ' من ' + M(b.limit) + ')'; }).join('، '));
    return { key: key, lines: lines, text: lines.join('\n') };
  }
  function postReportToChat(s, r){
    s.familyChat = s.familyChat || [];
    s.familyChat.push({ id: rid(), who: 'النظام', whoEmail: '', text: r.lines.join(' • '),
      time: new Date().toLocaleString('en-GB'), type: 'system' });
  }
  function auto(){
    try{
      var s = S(); if(!s || !db.profile || !db.profile.email || s.status === 'pending') return;
      var pk = prevKey();
      if(s.type === 'family'){
        if(!isOwner(s) || s.lastMonthlyReport === pk) return;
        var r = monthReport(s, pk);
        s.lastMonthlyReport = pk;
        if(r) postReportToChat(s, r);
        persist();
      } else {
        var k = 'mfa_mr_' + s.id;
        if(localStorage.getItem(k) === pk) return;
        localStorage.setItem(k, pk);
        if(monthReport(s, pk)) toast('📊 تقرير الشهر اللي فات جاهز — من القايمة ← تقرير الشهر');
      }
    }catch(e){}
  }

  /* ---------- 4) تذكير النسخ الاحتياطي ---------- */
  var WEEK = 7 * 24 * 3600 * 1000;
  function lastBackup(){ try{ return Number(localStorage.getItem('mfa_last_backup')) || 0; }catch(e){ return 0; } }
  function hasData(){ try{ return (db.spaces || []).some(function(s){ return s && (s.transactions || []).length > 0; }); }catch(e){ return false; } }
  function hideBanner(){ var b = HAS_DOM && document.getElementById('mfaXbk'); if(b) b.style.display = 'none'; }
  function backupCheck(){
    try{
      if(!HAS_DOM || !db.profile || !db.profile.email || !hasData()) return;
      var last = lastBackup();
      if(!last){ localStorage.setItem('mfa_last_backup', String(Date.now())); return; }   // مهلة أسبوع أول مرة
      if(Date.now() - last < WEEK) return;
      if(localStorage.getItem('mfa_backup_snooze') === new Date().toISOString().slice(0, 10)) return;
      var b = document.getElementById('mfaXbk');
      if(!b){
        b = document.createElement('div'); b.id = 'mfaXbk';
        b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:76px;z-index:99980;background:var(--panel,#16203a);color:var(--text,#fff);border:1px solid var(--line,#2a3550);border-radius:14px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);direction:rtl;font-size:14px';
        b.innerHTML = '<div style="margin-bottom:8px">🛟 عدّى أسبوع من آخر نسخة احتياطية. نزّل نسخة دلوقتي عشان بياناتك تبقى في أمان.</div>' +
          '<button type="button" data-bk="now" style="border:0;border-radius:10px;padding:8px 14px;margin-left:8px;cursor:pointer">📥 نزّل نسخة</button>' +
          '<button type="button" data-bk="later" style="border:0;border-radius:10px;padding:8px 14px;cursor:pointer">بعدين</button>';
        b.addEventListener('click', function(e){
          var a = e.target && e.target.getAttribute && e.target.getAttribute('data-bk');
          if(a === 'now'){ try{ exportBackup(); }catch(_){} hideBanner(); }
          else if(a === 'later'){ try{ localStorage.setItem('mfa_backup_snooze', new Date().toISOString().slice(0, 10)); }catch(_){} hideBanner(); }
        });
        document.body.appendChild(b);
      }
      b.style.display = 'block';
    }catch(e){}
  }
  if(typeof G.exportBackup === 'function'){
    var _eb = G.exportBackup;
    G.exportBackup = function(){
      var r = _eb.apply(this, arguments);
      try{ localStorage.setItem('mfa_last_backup', String(Date.now())); hideBanner(); }catch(e){}
      return r;
    };
  }

  /* ---------- 5) حالة المزامنة وحجم مساحة العيلة ---------- */
  var FS_LIMIT = 1048576, FS_SAFE = 1000000;
  function famBytes(s){
    try{
      var p = JSON.parse(JSON.stringify(s));
      p.familyChat = (s.familyChat || []).slice(-60); delete p.chat;
      if(s.archiveEnabled && G.__MFA_arch){ p.transactions = G.__MFA_arch.group(p.transactions, G.__MFA_arch.cutoff(Date.now(), 12)).recent; }
      return new Blob([JSON.stringify(p)]).size;
    }catch(e){ return 0; }
  }
  function lastSyncAt(){ var a = Number(G.__MFA_lastSync) || 0; try{ a = a || Number(localStorage.getItem('mfa_last_sync')) || 0; }catch(e){} return a; }
  function ago(t){
    if(!t) return 'لسه ما حصلتش مزامنة على الجهاز ده';
    var m = Math.round((Date.now() - t) / 60000);
    if(m < 1) return 'من أقل من دقيقة';
    if(m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.round(m / 60); if(h < 48) return 'من ' + h + ' ساعة';
    return 'من ' + Math.round(h / 24) + ' يوم';
  }
  function sizeWarn(){
    try{
      var s = S(); if(!s || s.type !== 'family' || s.status === 'pending') return;
      var b = famBytes(s), pct = Math.round(b / FS_LIMIT * 100);
      if(pct < 67) return;
      var day = new Date().toISOString().slice(0, 10);
      if(localStorage.getItem('mfa_size_warn') === day) return;
      localStorage.setItem('mfa_size_warn', day);
      toast('⚠️ مساحة العيلة وصلت ' + pct + '% من حد المزامنة — افتح "حالة المزامنة" من القايمة');
    }catch(e){}
  }

  /* ---------- 6) الأرشفة: الحركات الأقدم من 12 شهر في مستندات شهرية ---------- */
  G.__MFA_archFetched = G.__MFA_archFetched || {};
  var arcLast = {}, arcBusy = {};
  function targetOf(code){
    try{ return (db.spaces || []).find(function(x){ return x.joinCode === code; }) || S(); }catch(e){ return S(); }
  }
  function archBanner(show){
    if(!HAS_DOM) return;
    var b = document.getElementById('mfaXar');
    if(!show){ if(b) b.style.display = 'none'; return; }
    if(!b){
      b = document.createElement('div'); b.id = 'mfaXar';
      b.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99985;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:12px;padding:8px 12px;font-size:12.5px;font-weight:700;direction:rtl';
      b.textContent = '⏳ بنحمّل أرشيف الحركات القديمة... الأرصدة والتقارير مؤقتة لحد ما يخلص.';
      document.body.appendChild(b);
    }
    b.style.display = 'block';
  }
  // Old transactions that live only on this device must survive an incoming (trimmed) cloud copy.
  function keepLocalOld(space, code){
    if(!space || !space.archiveEnabled || !space.archiveCutoff) return;
    var t = targetOf(code); if(!t) return;
    var have = {}; space.transactions = space.transactions || [];
    space.transactions.forEach(function(x){ if(x && x.id) have[x.id] = 1; });
    (t.transactions || []).forEach(function(x){
      if(x && x.id && !have[x.id] && String(x.date || '') < space.archiveCutoff){ space.transactions.push(x); have[x.id] = 1; }
    });
  }
  function archiveSync(code){
    var A = G.__MFA_arch;
    if(!A || typeof G.firebaseArchiveFetch !== 'function') return Promise.resolve(false);
    if(arcBusy[code]) return arcBusy[code];
    arcBusy[code] = G.firebaseArchiveFetch(code).then(function(docs){
      var s = targetOf(code); if(!s) return false;
      var seen = G.__MFA_archSeen(code), changed = false;
      docs.forEach(function(d){
        var local = A.monthOf(s.transactions, d.month);
        var res = A.mergeMonth(local, d.txs, seen[d.month]);
        if(A.canon(local) !== A.canon(res)){
          s.transactions = (s.transactions || []).filter(function(t){ return !(t && String(t.date || '').slice(0, 7) === d.month); }).concat(res);
          changed = true;
        }
        if(A.hash(A.canon(res)) === A.hash(A.canon(d.txs))) seen[d.month] = A.hash(A.canon(d.txs));
      });
      G.__MFA_archSetSeen(code, seen);
      G.__MFA_archFetched[code] = true; arcLast[code] = Date.now();
      archBanner(false);
      if(changed){ try{ var cur = S(); if(cur && cur.id) snaps[cur.id] = snapOf(cur); }catch(e){} persist(); }
      return true;
    }).catch(function(e){
      try{ console.warn('[archive]', e); }catch(_){}
      arcLast[code] = Date.now() - 540000;       // try again in about a minute
      return false;
    }).then(function(r){ delete arcBusy[code]; return r; });
    return arcBusy[code];
  }
  function archiveSoon(space, code){
    if(!space || !space.archiveEnabled || !code) return;
    if(!G.__MFA_archFetched[code]) archBanner(true);
    if(arcBusy[code]) return;
    if(!arcLast[code] || Date.now() - arcLast[code] > 600000) archiveSync(code);
  }
  function enableArchive(){
    var s = S();
    if(!s || s.type !== 'family' || !isOwner(s)) return toast('الأرشفة بيفعّلها مالك العيلة بس');
    if(!confirm('تفعيل الأرشفة؟\n\n• الحركات الأقدم من 12 شهر هتتنقل لمستندات منفصلة في السحابة وتفضل ظاهرة في التطبيق زي ما هي.\n• القرار ده مش بيرجع.\n• لازم تكون حدّثت التطبيق على كل أجهزة العيلة الأول.\n• هننزّل نسخة احتياطية تلقائيًا قبل ما نبدأ.\n\nتكمل؟')) return;
    try{ exportBackup(); }catch(e){}
    var code = s.joinCode;
    archiveSync(code).then(function(ok){
      if(!ok) return toast('تعذر تحميل الأرشيف دلوقتي — جرّب تاني بعد شوية');
      s.archiveEnabled = true; persist();
      try{ G.firebaseSyncFamilySpace && G.firebaseSyncFamilySpace(); }catch(e){}
      toast('🗄️ اتفعّلت الأرشفة'); setTimeout(refresh, 4000);
    });
  }

  /* ---------- الواجهة (لوحة كاملة الشاشة) ---------- */
  var kind = null;
  var VERB = { add: '➕ أضاف', edit: '✏️ عدّل', del: '🗑️ حذف' };
  function box(){
    var p = document.getElementById('mfaXp'); if(p) return p;
    p = document.createElement('div'); p.id = 'mfaXp';
    p.style.cssText = 'position:fixed;inset:0;z-index:99990;background:var(--bg,var(--panel,#0b1220));color:var(--text,#fff);display:none;flex-direction:column;direction:rtl';
    p.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line,#2a3550)"><b id="mfaXt" style="flex:1;font-size:17px"></b><button id="mfaXc" type="button" style="border:0;border-radius:10px;padding:8px 14px;font-size:15px;cursor:pointer">✕ إغلاق</button></div><div id="mfaXb" style="flex:1;overflow:auto;padding:14px;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))"></div>';
    document.body.appendChild(p);
    p.querySelector('#mfaXc').onclick = close;
    p.addEventListener('click', onClick);
    p.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target && e.target.id === 'mfaXin'){ e.preventDefault(); addItem(); } });
    return p;
  }
  function open(k){ kind = k; box().style.display = 'flex'; draw(); try{ document.getElementById('mfaXb').scrollTop = 0; }catch(e){} }
  function close(){ kind = null; var p = document.getElementById('mfaXp'); if(p) p.style.display = 'none'; }
  function refresh(){
    if(!kind) return;
    var a = document.activeElement;
    if(a && a.tagName === 'INPUT' && a.closest && a.closest('#mfaXp')) return;
    draw();
  }
  var rowCss = 'display:flex;align-items:center;gap:8px;padding:10px 4px;border-bottom:1px solid var(--line,#2a3550)';
  var btnCss = 'border:0;border-radius:10px;padding:8px 12px;font-size:14px;cursor:pointer';
  function draw(){
    var p = box(), b = p.querySelector('#mfaXb'), t = p.querySelector('#mfaXt'), s = S();
    if(!s){ b.innerHTML = ''; return; }
    if(kind === 'audit'){
      t.textContent = '📜 سجل التعديلات';
      var log = (s.auditLog || []).slice().reverse().slice(0, 150);
      b.innerHTML = log.length ? log.map(function(e){
        var c = COLLS[e.k] || { n: '' };
        return '<div style="' + rowCss + ';flex-direction:column;align-items:flex-start;gap:2px">' +
          '<div><b>' + E(e.who) + '</b> ' + (VERB[e.a] || '') + ' ' + E(c.n) + ': ' + E(e.x) + '</div>' +
          '<small style="opacity:.65">' + E(new Date(e.t).toLocaleString('en-GB')) + '</small></div>';
      }).join('') : '<p style="opacity:.7">مفيش تعديلات متسجلة لسه. أي إضافة أو تعديل أو حذف هتظهر هنا باسم اللي عملها.</p>';
    } else if(kind === 'shop'){
      t.textContent = '🛒 قائمة المشتريات';
      var items = s.shopping || [];
      var h = '<div style="display:flex;gap:8px;margin-bottom:10px"><input id="mfaXin" type="text" maxlength="80" placeholder="اكتب الحاجة المطلوبة..." style="flex:1;padding:10px;border-radius:10px;font-size:15px"><button type="button" data-act="add" style="' + btnCss + '">➕ إضافة</button></div>';
      h += items.length ? items.map(function(it){
        return '<div style="' + rowCss + '"><input type="checkbox" data-act="tg" data-id="' + E(it.id) + '"' + (it.done ? ' checked' : '') + ' style="width:20px;height:20px">' +
          '<span style="flex:1;' + (it.done ? 'text-decoration:line-through;opacity:.55' : '') + '">' + E(it.text) + (it.by ? ' <small style="opacity:.6">— ' + E(it.by) + '</small>' : '') + '</span>' +
          '<button type="button" data-act="pay" data-id="' + E(it.id) + '" style="' + btnCss + '" title="سجّل كمصروف">💸</button>' +
          '<button type="button" data-act="rm" data-id="' + E(it.id) + '" style="' + btnCss + '" title="حذف">🗑️</button></div>';
      }).join('') : '<p style="opacity:.7">القائمة فاضية. أضف اللي محتاج تشتريه، وكل أفراد العيلة هيشوفوه.</p>';
      if(items.some(function(i){ return i.done; })) h += '<div style="margin-top:12px"><button type="button" data-act="clear" style="' + btnCss + '">🧹 مسح المخلّص</button></div>';
      b.innerHTML = h;
    } else if(kind === 'sync'){
      t.textContent = '🔄 حالة المزامنة';
      var fam = s.type === 'family', bytes = famBytes(s), pct = Math.min(100, Math.round(bytes / FS_LIMIT * 100));
      var n = (s.transactions || []).length, avg = n ? Math.max(120, Math.round(bytes / Math.max(n, 1))) : 231;
      var left = Math.max(0, Math.floor((FS_SAFE - bytes) / 231));
      var col = pct >= 85 ? '#ef4444' : pct >= 60 ? '#f59e0b' : '#22c55e';
      var h3 = '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px;line-height:1.9">' +
        '<div>📍 المساحة: <b>' + E(s.name || '') + '</b> (' + (fam ? 'عيلة' : 'شخصية') + ')</div>' +
        '<div>🕒 آخر مزامنة ناجحة: <b>' + E(fam ? ago(lastSyncAt()) : 'المساحة الشخصية بتتحفظ على حسابك تلقائيًا') + '</b></div>' +
        '<div>📦 الحجم: <b>' + Math.round(bytes / 1024) + ' كيلوبايت</b> من 1024 (' + pct + '%)</div>' +
        '<div style="height:12px;border-radius:8px;background:var(--line,#2a3550);overflow:hidden;margin:6px 0"><div style="height:100%;width:' + pct + '%;background:' + col + '"></div></div>' +
        '<div>🧾 عدد الحركات: <b>' + n + '</b>' + (fam ? ' — تقريبًا تقدر تسجّل <b>' + left + '</b> حركة كمان' : '') + '</div></div>';
      if(fam && pct >= 85) h3 += '<p style="color:#ef4444"><b>⚠️ قربت من الحد.</b> نزّل نسخة احتياطية دلوقتي، وبلّغ المطوّر يفعّل أرشفة السنين القديمة قبل ما المزامنة توقف.</p>';
      else if(fam && pct >= 60) h3 += '<p style="color:#f59e0b">الحجم بدأ يكبر. خلّي بالك وخد نسخة احتياطية دورية.</p>';
      else if(fam) h3 += '<p style="opacity:.75">الحجم تمام.</p>';
      if(fam){
        var A = G.__MFA_arch, cut = A ? A.cutoff(Date.now(), 12) : '';
        var oldN = (s.transactions || []).filter(function(x){ return x && String(x.date || '') < cut; }).length;
        h3 += '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin:12px 0;line-height:1.9"><b>🗄️ أرشفة الحركات القديمة</b><br>';
        if(s.archiveEnabled){
          h3 += 'مفعّلة. الحركات الأقدم من <b>' + E(cut) + '</b> (' + oldN + ' حركة عندك) محفوظة في الأرشيف بدل مستند العيلة، وبتفضل ظاهرة في التطبيق. ' +
                (G.__MFA_archFetched[s.joinCode] ? '✅ الأرشيف متحمّل على الجهاز.' : '⏳ الأرشيف بيتحمّل...');
        } else if(isOwner(s)){
          h3 += '<span style="opacity:.8">لما الحجم يكبر، تقدر تنقل الحركات الأقدم من 12 شهر لمستندات منفصلة من غير ما يضيع منها حاجة. مش بترجع، وبتحتاج إن كل أجهزة العيلة تكون محدّثة.</span><br>' +
                '<button type="button" data-act="arch" style="' + btnCss + ';margin-top:6px">🗄️ فعّل الأرشفة</button>';
        } else {
          h3 += '<span style="opacity:.8">مش مفعّلة. مالك العيلة هو اللي يقدر يفعّلها.</span>';
        }
        h3 += '</div>';
      }
      h3 += '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (fam ? '<button type="button" data-act="syncnow" style="' + btnCss + '">🔄 زامن دلوقتي</button>' : '') +
        '<button type="button" data-act="bk" style="' + btnCss + '">📥 نسخة احتياطية</button></div>';
      b.innerHTML = h3;
    } else if(kind === 'report'){
      t.textContent = '📊 تقرير الشهر';
      var pk = prevKey(), r = monthReport(s, pk), cm = monthReport(s, new Date().toISOString().slice(0, 7));
      var h2 = '';
      [r, cm].forEach(function(x, i){
        h2 += '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px"><b>' + (i ? 'الشهر الحالي (لحد دلوقتي)' : 'الشهر اللي فات') + '</b>' +
          (x ? '<div style="white-space:pre-wrap;margin-top:8px;line-height:1.9">' + E(x.text) + '</div>' : '<p style="opacity:.7">مفيش حركات في الشهر ده.</p>') + '</div>';
      });
      if(s.type === 'family' && r) h2 += '<button type="button" data-act="send" style="' + btnCss + '">📨 ابعت تقرير الشهر اللي فات لشات العيلة</button>';
      b.innerHTML = h2;
    }
  }
  function addItem(){
    var s = S(), inp = document.getElementById('mfaXin'); if(!s || !inp) return;
    var v = String(inp.value || '').trim(); if(!v) return;
    s.shopping = s.shopping || [];
    s.shopping.push({ id: rid(), text: v.slice(0, 80), done: false, by: myName(), t: Date.now() });
    inp.value = ''; persist(); draw();
    var n = document.getElementById('mfaXin'); if(n) n.focus();
  }
  function payItem(id){
    var s = S(); if(!s) return;
    var it = (s.shopping || []).find(function(x){ return x.id === id; }); if(!it) return;
    var amt = Number(String(prompt('المبلغ اللي اتصرف على "' + it.text + '":', '') || '').replace(/[^\d.]/g, ''));
    if(!(amt > 0)) return;
    var w = (s.wallets || []).find(function(x){ return !(x.isSavings || x.kind === 'savings'); }) || (s.wallets || [])[0];
    if(!w) return toast('مفيش محفظة تسجّل عليها المصروف');
    s.transactions.push({ id: rid(), type: 'expense', title: it.text, amount: amt, currency: w.currency || 'EGP',
      walletId: w.id, category: 'أخرى', date: new Date().toISOString().slice(0, 10), note: 'من قائمة المشتريات',
      by: String((db.profile && db.profile.email) || '').toLowerCase(), byName: myName() });
    it.done = true; persist(); draw(); toast('اتسجّل كمصروف ✅');
  }
  function onClick(e){
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if(!el) return;
    var a = el.getAttribute('data-act'), id = el.getAttribute('data-id'), s = S(); if(!s) return;
    if(a === 'add') return addItem();
    if(a === 'tg'){ var it = (s.shopping || []).find(function(x){ return x.id === id; }); if(it){ it.done = !!el.checked; persist(); draw(); } return; }
    if(a === 'rm'){ s.shopping = (s.shopping || []).filter(function(x){ return x.id !== id; }); persist(); draw(); return; }
    if(a === 'clear'){ s.shopping = (s.shopping || []).filter(function(x){ return !x.done; }); persist(); draw(); return; }
    if(a === 'pay') return payItem(id);
    if(a === 'syncnow'){ try{ G.firebaseSyncFamilySpace && G.firebaseSyncFamilySpace(); toast('بحاول أزامن...'); setTimeout(refresh, 3000); }catch(_){} return; }
    if(a === 'arch') return enableArchive();
    if(a === 'bk'){ try{ exportBackup(); }catch(_){} return; }
    if(a === 'send'){ var r = monthReport(s, prevKey()); if(r){ postReportToChat(s, r); s.lastMonthlyReport = r.key; persist(); toast('اتبعت لشات العيلة ✅'); } return; }
  }

  /* ---------- ربط القوايم ---------- */
  var ITEMS = [['audit', '📜', 'سجل التعديلات'], ['shop', '🛒', 'قائمة المشتريات'], ['report', '📊', 'تقرير الشهر'], ['sync', '🔄', 'حالة المزامنة']];
  function inject(){
    if(!HAS_DOM) return;
    [['.more-grid', 0], ['.top-dropdown-grid', 0], ['#sideNav', 1]].forEach(function(spec){
      var host = document.querySelector(spec[0]);
      if(!host || host.querySelector('[data-mfax]')) return;
      ITEMS.forEach(function(it){
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mfax', it[0]);
        b.innerHTML = spec[1] ? '<span class="ico">' + it[1] + '</span>' + it[2] : it[1] + ' ' + it[2];
        host.appendChild(b);
      });
    });
  }

  /* ---------- تركيب كل ده على التطبيق ---------- */
  var _p = persist;
  persist = function(){
    try{ scan(); }catch(e){}
    var r = _p.apply(this, arguments);
    try{ if(HAS_DOM) refresh(); }catch(e){}
    return r;
  };
  if(typeof G.__MFA_applyFamilySpace === 'function'){
    var _a = G.__MFA_applyFamilySpace;
    G.__MFA_applyFamilySpace = function(space, code){
      try{ keepLocalOld(space, code); }catch(e){}
      var r = _a.apply(this, arguments);
      try{ archiveSoon(space, code); }catch(e){}
      try{ var s = S(); if(s && s.id) snaps[s.id] = snapOf(s); }catch(e){}
      try{ if(HAS_DOM) refresh(); }catch(e){}
      return r;
    };
  }
  try{ var s0 = S(); if(s0 && s0.id) snaps[s0.id] = snapOf(s0); }catch(e){}

  if(HAS_DOM){
    document.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-mfax]') : null; if(!b) return;
      e.preventDefault(); e.stopPropagation();
      try{ toggleMoreSheet(false); }catch(_){}
      try{ toggleTopMenu(false); }catch(_){}
      open(b.getAttribute('data-mfax'));
    }, true);
    inject(); setInterval(inject, 4000);
    setTimeout(auto, 25000); setInterval(auto, 300000);
    setTimeout(backupCheck, 12000); setInterval(backupCheck, 600000);
    setTimeout(sizeWarn, 30000); setInterval(sizeWarn, 1800000);
  }
  G.__mfaX = { archiveSync: archiveSync, keepLocalOld: keepLocalOld, enableArchive: enableArchive, famBytes: famBytes, ago: ago, scan: scan, monthReport: monthReport, prevKey: prevKey, snapOf: snapOf, snaps: snaps, auto: auto };
})();
;


/* ---- block @fixes-7.9.87 ---- */
/* ===== 7.9.87: رقم الإصدار قبل الدخول + سياسة الخصوصية + تغيير كلمة المرور + تحديث النسخة ===== */
(function(){
  'use strict';

  /* 1) رقم الإصدار ظاهر على شاشة الدخول */
  function paintAuthBuild(){
    try{
      var el=document.getElementById('authBuildNote');
      if(!el) return;
      el.textContent='الإصدار '+String(window.__MFA_VERSION||'')+' · '+String(window.__MFA_BUILD_ID||'');
    }catch(e){}
  }
  paintAuthBuild();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paintAuthBuild);
  setTimeout(paintAuthBuild,800); setTimeout(paintAuthBuild,3000);

  /* 2) سياسة الخصوصية والبيانات */
  window.__MFA_showPrivacy = function(){
    var html=''
      +'<div style="line-height:1.95;font-size:14px">'
      +'<p><b>بياناتك بتتخزن فين</b><br>كل حركاتك وميزانياتك ومحافظك وأهدافك وأصولك وشات العيلة بتتخزن في حسابك على Firebase Firestore (خدمة تخزين من جوجل)، ونسخة على المتصفح عشان التطبيق يفتح من غير نت.</p>'
      +'<p><b>مين يقدر يشوفها</b><br>أنت، وأي فرد تدعوه لمساحة العيلة. الشات الخاص بينك وبين فرد بيظهر للاتنين بس. مفيش حد تالت بيشوف بياناتك.</p>'
      +'<p><b>كلمة المرور</b><br>كلمة المرور بتتحفظ عند Firebase Auth مش في التطبيق، ومش بنقدر نشوفها. استخدم كلمة مرور قوية ومتشاركهاش.</p>'
      +'<p><b>خدمات خارجية</b><br>التطبيق بينده على: Firebase (تخزين ودخول)، خطوط جوجل (شكل الخط)، وDaleelak (أسعار الذهب والعملات). الخدمات دي بتشوف عنوان الإنترنت بتاعك زي أي موقع بتفتحه.</p>'
      +'<p><b>مفيش بيع للبيانات</b><br>مفيش مشاركة أو بيع لأي بياناتك مع أي جهة لأي غرض تجاري.</p>'
      +'<p><b>حذف البيانات</b><br>من الإعدادات: «حذف الحساب نهائيًا» بيمسح حسابك وبياناتك السحابية. «امسح بياناتي السحابية» بيمسح البيانات وبيسيب الحساب.</p>'
      +'<p class="muted tiny">ملاحظة: التطبيق مش بنك ومش بيحفظ فلوس؛ هو دفتر حسابات ومساحة للعيلة. أي حد يعرف بريدك وكلمة مرورك يقدر يدخل، فخلي كلمة المرور لنفسك.</p>'
      +'</div>';
    try{ if(window.modal) return modal('🔒 سياسة الخصوصية والبيانات', html); }catch(e){}
    alert('سياسة الخصوصية والبيانات: بياناتك بتتخزن على Firebase Firestore ونسخة على المتصفح، ويشوفها أنت وأفراد عيلتك المدعوون بس. كلمة المرور عند Firebase مش عند التطبيق.');
  };

  /* 3) تغيير كلمة المرور من جوه التطبيق */
  window.__MFA_changePassModal = function(){
    if(!window.__MFA_appShown){ try{ toast('ادخل الأول'); }catch(e){} return; }
    var html=''
      +'<div class="form-grid">'
      +'<label>كلمة المرور الحالية<input id="cpOld" class="field" type="password" dir="ltr" autocomplete="current-password"></label>'
      +'<label>كلمة المرور الجديدة (٦ أحرف على الأقل)<input id="cpNew" class="field" type="password" dir="ltr" autocomplete="new-password"></label>'
      +'<label>تأكيد كلمة المرور الجديدة<input id="cpNew2" class="field" type="password" dir="ltr" autocomplete="new-password"></label>'
      +'</div>'
      +'<p id="cpMsg" class="muted tiny" style="margin:10px 0"></p>'
      +'<button class="btn primary" id="cpSave">حفظ كلمة المرور</button>'
      +'<p class="muted tiny" style="margin-top:10px">لو نسيت كلمة المرور الحالية، اخرج واستخدم «نسيت كلمة المرور؟» في شاشة الدخول — هيبعتلك رابط على بريدك.</p>';
    try{ modal('🔑 تغيير كلمة المرور', html); }catch(e){ return; }
    var btn=document.getElementById('cpSave');
    if(!btn) return;
    btn.addEventListener('click', function(){
      var o=(document.getElementById('cpOld')||{}).value||'';
      var n=(document.getElementById('cpNew')||{}).value||'';
      var n2=(document.getElementById('cpNew2')||{}).value||'';
      var msg=document.getElementById('cpMsg');
      function say(t,cls){ if(msg){ msg.textContent=t; msg.className=cls||'muted tiny'; } }
      if(!o){ return say('اكتب كلمة المرور الحالية','negative'); }
      if(n.length<6){ return say('كلمة المرور الجديدة لازم ٦ أحرف على الأقل','negative'); }
      if(n!==n2){ return say('التأكيد مش مطابق لكلمة المرور الجديدة','negative'); }
      if(!window.__MFA_updatePassword){ return say('مش قادر أوصل لخدمة الدخول دلوقتي — جرّب بعد شوية','negative'); }
      btn.disabled=true; say('بنجرب كلمة المرور الحالية...');
      window.__MFA_updatePassword(o,n).then(function(){
        say('تم تغيير كلمة المرور ✅ استخدم الجديدة من المرة الجاية','positive');
        btn.textContent='تم ✅';
        setTimeout(function(){ try{ closeModal(); }catch(e){} },1600);
      }).catch(function(e){
        btn.disabled=false;
        var c=(e&&e.code)||'';
        var t=c==='auth/wrong-password'||c==='auth/invalid-credential'?'كلمة المرور الحالية غلط'
             :c==='auth/weak-password'?'كلمة المرور الجديدة ضعيفة — ٦ أحرف على الأقل'
             :c==='auth/too-many-requests'?'محاولات كتير — استنى شوية وجرب تاني'
             :c==='auth/requires-recent-login'?'لازم تسجل خروج وتدخل تاني قبل التغيير'
             :c==='auth/network-request-failed'?'النت وقع — جرّب تاني'
             :'تعذر تغيير كلمة المرور'+(c?(' ('+c+')'):'');
        say(t,'negative');
      });
    });
  };

  /* 4) تحديث النسخة: الـservice worker الجديد بياخد السيطرة → إعادة تحميل واحدة بس */
  try{
    if('serviceWorker' in navigator && navigator.serviceWorker){
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function(){
        if(!hadController) return;               /* أول تثبيت: مفيش إعادة تحميل */
        var k='mfa_sw_reload_'+String(window.__MFA_BUILD_ID||'');
        try{ if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,'1'); }catch(e){}
        try{ location.reload(); }catch(e){}
      });
    }
  }catch(e){}
})();


/* ---- block @google-7.9.88 ---- */
/* زرار «الدخول بجوجل» بيظهر بس لو المزوّد متفعّل في الكود (GOOGLE_SIGNIN_ENABLED) */
(function(){
  'use strict';
  if(!window.__MFA_GOOGLE_ENABLED) return;
  function show(){
    try{ var w=document.getElementById('googleWrap'); if(w && w.style.display==='none') w.style.display='block'; }catch(e){}
  }
  show();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', show);
  setTimeout(show, 500); setTimeout(show, 2000);
  window.__MFA_googleSignIn = function(){
    var msg=document.getElementById('authMsg');
    try{
      if(window.firebaseSignIn){ window.firebaseSignIn(); return; }
    }catch(e){}
    if(msg){ msg.textContent='مش قادر أفتح جوجل دلوقتي — ادخل بالبريد وكلمة المرور'; msg.className='negative'; }
  };
})();

/* ---- IOU ledger (دفتر ديون بين أفراد العائلة) ---- */
function iouCard(s){
  try{
    var list = s.ioUs || [];
    var open = list.filter(function(x){ return !x.settled; });
    var html = open.map(function(x){
      return '<div class="item"><div class="item-main"><b>'+esc(x.from||'')+' → '+esc(x.to||'')+'</b><small>'+money(x.amount||0)+' · '+esc(x.note||'')+'</small></div><button class="btn small" onclick="window.__MFA_settleIOU && window.__MFA_settleIOU(\''+x.id+'\')">✅ تسوية</button></div>';
    }).join('') || '<small class="muted">مفيش ديون مفتوحة.</small>';
    var settled = list.filter(function(x){ return x.settled; }).length;
    return '<div class="card section"><h3>📒 دفتر الديون (IOU) — '+open.length+' مفتوح · '+settled+' مسوّى</h3>'+html+
      '<div class="form-grid" style="margin-top:10px"><label>من<input class="field" id="iouFrom" placeholder="اسم الدائن"></label><label>إلى<input class="field" id="iouTo" placeholder="اسم المدين"></label><label>المبلغ<input class="field" type="number" id="iouAmt"></label><label>ملاحظة<input class="field" id="iouNote"></label></div>'+
      '<button class="btn primary section" onclick="window.__MFA_addIOU && window.__MFA_addIOU()">＋ إضافة دين</button></div>';
  }catch(e){ return ''; }
}
window.__MFA_addIOU = function(){
  var s = current();
  if(!s) return;
  var from = ($('iouFrom')||{}).value||''; var to = ($('iouTo')||{}).value||''; var amt = Number(($('iouAmt')||{}).value)||0; var note = ($('iouNote')||{}).value||'';
  if(!from||!to||!(amt>0)){ toast('أكمل الحقول (من/إلى/مبلغ)'); return; }
  s.ioUs = s.ioUs || [];
  s.ioUs.push({id:'iou_'+Date.now(), from:from, to:to, amount:amt, note:note, settled:false, date:new Date().toISOString().slice(0,10)});
  persist(); toast('تمت إضافة الدين ✅');
};
window.__MFA_settleIOU = function(id){
  var s = current();
  if(!s||!s.ioUs) return;
  var it = s.ioUs.filter(function(x){ return x.id===id; })[0];
  if(it){ it.settled=true; it.settledAt=new Date().toISOString().slice(0,10); }
  persist(); toast('تمت التسوية ✅');
};
