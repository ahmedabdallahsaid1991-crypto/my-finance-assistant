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
