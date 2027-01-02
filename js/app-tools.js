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
  window.__mfaDelGam3eya=async function(id){
    var s=S(); if(!s) return;
    if(!(await mfaConfirm('تحذف الجمعية دي؟ الدفعات اللي اتسجلت هتفضل في الحركات.',{title:'حذف الجمعية',ok:'احذف',danger:true}))) return;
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
