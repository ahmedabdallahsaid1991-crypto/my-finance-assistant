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
  window.__mfaRestoreBackupAsk=async function(){
    if(await mfaConfirm('هيترجع كل اللي في النسخة الاحتياطية للمساحة الفاضية دي. متأكد؟',{title:'استعادة النسخة الاحتياطية',ok:'رجّع البيانات'})) window.__mfaRestoreBackup();
  };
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
      +'<button class="btn primary" onclick="window.__mfaRestoreBackupAsk&&window.__mfaRestoreBackupAsk()">رجّع البيانات من النسخة الاحتياطية</button>'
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
