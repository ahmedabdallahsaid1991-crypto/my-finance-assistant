/* ---- block @696 ---- */
/* ===== 7.9.31: expandable floating button + personal status + members tab ===== */
(function(){
  var SUGGEST=['مبسوط النهارده 😊','الحمد لله 🙏','مركز على أهدافي 🎯','بوفّر للبيت 🏠','مشغول شوية ⏳','قربت أوصل لهدفي 💪'];

  /* ---- floating speed dial ---- */
  window.__mfaFabToggle=function(force){
    var open=(force===undefined)?!document.body.classList.contains('fab-open'):!!force;
    document.body.classList.toggle('fab-open',open);
    var m=document.getElementById('fabMain'); if(m) m.setAttribute('aria-expanded',open?'true':'false');
    if(open&&window.toggleMoreSheet) window.toggleMoreSheet(false);
  };
  window.__mfaFabClose=function(){ window.__mfaFabToggle(false); };
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.keyCode===27) window.__mfaFabClose(); });
  window.addEventListener('scroll',function(){ if(document.body.classList.contains('fab-open')) window.__mfaFabClose(); },true);

  /* ---- identity: avatar initial + personal status under the name ---- */
  window.__mfaIdentity=function(){
    try{
      var st=String((db.profile&&db.profile.status)||'').trim();
      var t=document.getElementById('mfaStatusText'); if(t) t.textContent=st||'اكتب حالتك';
      var b=document.getElementById('mfaStatusBtn'); if(b) b.classList.toggle('empty',!st);
      var fb=document.getElementById('topProfileFallback');
      if(fb){ var n=String((db.profile&&db.profile.name)||'مستخدم').trim(); fb.textContent=n.charAt(0)||'م'; }
    }catch(e){}
  };

  /* ---- status sheet ---- */
  window.__mfaStatusOpen=function(){
    var w=document.getElementById('mfaStatusSheet');
    if(!w){
      w=document.createElement('div'); w.id='mfaStatusSheet'; w.className='mfa-sheet-wrap';
      w.innerHTML='<div class="mfa-sheet-bd" onclick="__mfaStatusClose()"></div>'
        +'<div class="mfa-sheet" role="dialog" aria-label="حالتك"><div class="dropdown-grip"></div>'
        +'<h3>حالتك</h3><p class="muted tiny" style="margin:0 0 10px">الحالة دي بتظهر جنب اسمك لكل اللي في عيلتك.</p>'
        +'<input id="mfaStatusInput" class="field" maxlength="80" placeholder="اكتب حاجة عنك...">'
        +'<div class="mfa-chips">'+SUGGEST.map(function(x){return '<button type="button" onclick="__mfaStatusPick(this)">'+x+'</button>';}).join('')+'</div>'
        +'<div class="row" style="gap:8px;margin-top:14px"><button class="btn primary" style="flex:1" onclick="__mfaStatusSave()">حفظ</button><button class="btn" onclick="__mfaStatusClose()">إلغاء</button></div>'
        +'<div style="margin-top:10px"><button class="btn small danger" onclick="__mfaStatusSave(\'\')">مسح الحالة</button></div></div>';
      document.body.appendChild(w);
    }
    var inp=document.getElementById('mfaStatusInput');
    if(inp){ try{ inp.value=String((db.profile&&db.profile.status)||''); }catch(e){} }
    w.classList.add('open');
    setTimeout(function(){ try{ inp&&inp.focus(); }catch(e){} },120);
  };
  window.__mfaStatusClose=function(){ var w=document.getElementById('mfaStatusSheet'); if(w) w.classList.remove('open'); };
  window.__mfaStatusPick=function(btn){ var i=document.getElementById('mfaStatusInput'); if(i&&btn){ i.value=btn.textContent; i.focus(); } };
  window.__mfaStatusSave=function(txt){
    var v=(typeof txt==='string')?txt:String(((document.getElementById('mfaStatusInput')||{}).value)||'');
    v=v.replace(/\s+/g,' ').trim().slice(0,80);
    try{
      db.profile=db.profile||{}; db.profile.status=v;
      var em=String(db.profile.email||'').toLowerCase();
      (db.spaces||[]).forEach(function(sp){
        var me=null; try{ me=myMember(sp); }catch(e){}
        if(me){ me.status=v; return; }
        if(!em) return;
        (sp.members||[]).forEach(function(m){ if(String(m.email||'').toLowerCase()===em) m.status=v; });
      });
      persist();
    }catch(e){}
    try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
    window.__mfaIdentity();
    window.__mfaStatusClose();
    try{ if(window.__mfaMembersRefresh) window.__mfaMembersRefresh(); }catch(e){}
    try{ toast(v?'تم تحديث حالتك ✅':'تم مسح حالتك'); }catch(e){}
  };

  /* ---- members tab on the family page ---- */
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function memRow(m){
    var name=String(m.name||'عضو').trim(), init=name.charAt(0)||'ع';
    var owner=m.role==='owner';
    var role=owner?'رب الأسرة':(m.role==='admin'?'مدير':'عضو');
    var st=String(m.status||'').trim();
    var sub=st||String(m.email||'من غير بريد');
    return '<div class="mem-row"><span class="mem-av'+(owner?' owner':'')+'">'+esc2(init)+'</span>'
      +'<div class="mem-main"><div class="mem-name"><span style="overflow:hidden;text-overflow:ellipsis">'+esc2(name)+'</span><span class="mem-role'+(owner?' owner':'')+'">'+role+'</span></div>'
      +'<div class="mem-sub'+(st?'':' muted')+'">'+esc2(sub)+'</div></div>'
      +(m.email?'<button class="btn small" data-dm="'+esc2(m.email)+'" data-dmname="'+esc2(name)+'">💬</button>':'')
      +'</div>';
  }
  window.__mfaMembersHTML=function(){
    var out='', fam=[], cur=null;
    try{ fam=(db.spaces||[]).filter(function(x){return x.type==='family';}); cur=(db.spaces||[]).filter(function(x){return x.id===db.activeSpace;})[0]||null; }catch(e){}
    if(!fam.length){
      return '<div class="card" style="text-align:center;padding:22px"><h3 style="margin:0 0 8px">لسه مفيش مساحة عيلة</h3><p class="muted tiny">اعمل مساحة عيلة، وبعدين ضيف الناس اللي انت عايزهم فيها.</p><button class="btn primary" onclick="createFamilySpace()" style="margin-top:10px">＋ كوّن عيلتي</button></div>';
    }
    fam.forEach(function(sp){
      var ms=sp.members||[];
      var canAdd=false; try{ canAdd=isOwner(sp)||(myPerms(sp)||{}).members; }catch(e){}
      out+='<div class="card"><div class="row between wrap" style="gap:8px;align-items:flex-start"><div style="min-width:0"><h3 style="margin:0">'+esc2(sp.name||'العائلة')+'</h3>'
        +'<p class="muted tiny" style="margin:4px 0 0">'+ms.length+' '+(ms.length===1?'عضو':'أعضاء')+(cur&&cur.id===sp.id?' · المساحة الحالية':'')+'</p></div>'
        +(canAdd?'<button class="btn small primary" data-addmember="1">＋ إضافة عضو</button>':'')+'</div>'
        +'<div class="mem-list">'+(ms.length?ms.map(memRow).join(''):'<p class="muted tiny">مفيش أعضاء غيرك لسه.</p>')+'</div>'
        +'<div class="row wrap" style="gap:8px;margin-top:12px">'+(sp.type==='family'?'<button class="btn small" data-copycode="1">📋 كود الدعوة: '+esc2(sp.joinCode||'')+'</button>':'')
        +(cur&&cur.id!==sp.id?'<button class="btn small" onclick="switchToFamilySpace()">افتح المساحة</button>':'')+'</div></div>';
    });
    out+='<p class="muted tiny" style="text-align:center;margin-top:12px">الحالة بتتزامن مع مساحة العيلة، فكل الأعضاء بيشوفوها.</p>';
    return out;
  };
  window.__mfaMembersRefresh=function(){
    var mem=document.getElementById('famMembers');
    if(mem&&mem.style.display!=='none'&&window.__mfaFamSwitch) window.__mfaFamSwitch('members');
  };
  function wireMembers(){
    var mem=document.getElementById('famMembers'); if(!mem) return;
    mem.querySelectorAll('[data-addmember]').forEach(function(b){ b.onclick=function(){ try{ addMember(); }catch(e){} }; });
    mem.querySelectorAll('[data-copycode]').forEach(function(b){ b.onclick=function(){ try{ copyJoinCode(); }catch(e){} }; });
    mem.querySelectorAll('[data-dm]').forEach(function(b){ b.onclick=function(){ try{ openDM(b.getAttribute('data-dm'),b.getAttribute('data-dmname')); }catch(e){} }; });
  }
  function tabsHTML(){
    var n=0; try{ (db.spaces||[]).forEach(function(x){ if(x.type==='family') n+=(x.members||[]).length; }); }catch(e){}
    var tab=window.__mfaFamTab||'all';
    return '<div class="famTabs">'
      +'<button type="button" data-famtab="all" onclick="__mfaFamSwitch(\'all\')" class="'+(tab==='all'?'active':'')+'">المساحة والشات</button>'
      +'<button type="button" data-famtab="members" onclick="__mfaFamSwitch(\'members\')" class="'+(tab==='members'?'active':'')+'">الأعضاء'+(n?' ('+n+')':'')+'</button>'
      +'</div>';
  }
  window.__mfaFamSwitch=function(tab){
    window.__mfaFamTab=tab;
    var all=document.getElementById('famAll'), mem=document.getElementById('famMembers');
    if(!all||!mem) return;
    if(tab==='members'){ mem.innerHTML=window.__mfaMembersHTML(); wireMembers(); }
    all.style.display=(tab==='members')?'none':'';
    mem.style.display=(tab==='members')?'':'none';
    var t=document.querySelectorAll('#view .famTabs button');
    for(var i=0;i<t.length;i++){ t[i].classList.toggle('active',t[i].getAttribute('data-famtab')===tab); }
  };
  function isFamilySpace(){ try{ var c=(db.spaces||[]).filter(function(x){return x.id===db.activeSpace;})[0]; return !!(c&&c.type==='family'); }catch(e){ return false; } }
  window.__mfaFamTabs=function(){
    var v=document.getElementById('view'); if(!v) return;
    if(v.querySelector('.famTabs')) return;
    if(!v.querySelector('[onclick*="copyJoinCode"]')&&!v.querySelector('#joinCodeInput')) return;
    var all=document.createElement('div'); all.id='famAll';
    while(v.firstChild) all.appendChild(v.firstChild);
    var mem=document.createElement('div'); mem.id='famMembers'; mem.style.display='none';
    var tabs=document.createElement('div'); tabs.innerHTML=tabsHTML();
    v.appendChild(tabs.firstChild); v.appendChild(all); v.appendChild(mem);
    window.__mfaFamSwitch(window.__mfaFamTab||'all');
  };

  /* ---- keep everything in sync with the app's own renders ---- */
  function afterRender(){
    try{ window.__mfaIdentity(); }catch(e){}
    try{ window.__mfaFamTabs(); }catch(e){}
  }
  function wrapRender(){
    try{
      if(typeof window.render!=='function'||window.render.__mfaWrapped) return;
      var orig=window.render;
      var w=function(){ var out=orig.apply(this,arguments); try{ afterRender(); }catch(e){} return out; };
      w.__mfaWrapped=1; window.render=w;
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ wrapRender(); afterRender(); });
  else { wrapRender(); afterRender(); }
  window.addEventListener('load',function(){ wrapRender(); afterRender(); setTimeout(afterRender,500); setTimeout(afterRender,1500); });
  document.addEventListener('change',function(e){ if(e.target&&e.target.id==='spaceSelect') setTimeout(afterRender,80); });
})();
;

/* ---- block @858 ---- */
(function(){
  var REST=['wallets','bills','goals','assets','reports','planner','assistant','prices','settings'];
  function syncMore(){
    try{
      var mb=document.getElementById('moreBtn'); if(!mb) return;
      var a=document.querySelector('#sideNav [data-page].active');
      var cur=a?a.getAttribute('data-page'):'';
      mb.classList.toggle('active',REST.indexOf(cur)>=0);
    }catch(e){}
  }
  window.__mfaSyncBottomBar=syncMore;
  var v=document.getElementById('view');
  if(v&&window.MutationObserver){ new MutationObserver(syncMore).observe(v,{childList:true}); }
  syncMore(); setTimeout(syncMore,400); setTimeout(syncMore,1500);
})();
function toggleMoreSheet(force){
  var s=document.getElementById('moreSheet'), b=document.getElementById('moreBackdrop');
  if(!s) return;
  var open = (typeof force==='boolean') ? force : !s.classList.contains('open');
  s.classList.toggle('open',open);
  if(b) b.classList.toggle('open',open);
  document.body.classList.toggle('more-open',open);
}
;

/* ---- block @884 ---- */
const KEY='myfinanceassistant56_html_local_v1';
const USER_KEY='myfinance35_user_v1';;


const txFilters={from:'',to:'',type:'all',wallet:'all',category:'all',query:''};
let txView='list';
const $=id=>document.getElementById(id);
/* theme-color meta kept in sync with the light/dark switch (fixes ReferenceError) */
function syncThemeColor(){try{var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.setAttribute('name','theme-color');document.head.appendChild(m);}m.setAttribute('content',document.body.classList.contains('light')?'#f8fafc':'#0b1220');}catch(e){}}

const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const monthKey=()=>today().slice(0,7);
const money=(v,c=(db?.settings?.baseCurrency||'EGP'))=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(Number(v)||0)+' '+(c==='EGP'?'ج.م':c);
/* الحسابات النقية في js/mfa-finance.js — الدوال دي بتنده عليها بالأسعار الحالية */
const _rates=()=>db?.settings?.rates||{};
const rateToEGP=c=>window.MfaFinance.rate(_rates(),c);
const convertCurrency=(amount,from,to=(db?.settings?.baseCurrency||'EGP'))=>window.MfaFinance.convert(amount,from,to,_rates());
const toBase=(amount,currency)=>convertCurrency(amount,currency);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function makeJoinCode(){let chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',out='';for(let i=0;i<6;i++)out+=chars[Math.floor(Math.random()*chars.length)];return out;}
const freshSpace=(name='مساحتي الشخصية',type='personal')=>({id:uid(),name,type,joinCode:makeJoinCode(),members:[{id:uid(),name:((typeof db!=='undefined'&&db&&db.profile&&db.profile.name&&db.profile.name!=='مستخدم')?db.profile.name:'المالك'),email:((typeof db!=='undefined'&&db&&db.profile&&String(db.profile.email||'').toLowerCase())||''),firebaseUid:((typeof window!=='undefined'&&window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''),role:'owner',permissions:{accounts:true,transactions:true,budgets:true,goals:true,assets:true,liabilities:true,reports:true,members:true}}],wallets:[{id:uid(),name:'المحفظة النقدية',kind:'cash',currency:'EGP',opening:0}],transactions:[],budgets:[],bills:[],goals:[],assets:[],liabilities:[],chat:[],statuses:[],groups:[],ioUs:[]});
function seed(){let s=freshSpace();s.id='personal';s.name='مساحتي الشخصية';let f=freshSpace('عائلتي','family');return {version:1,activeSpace:'personal',spaces:[s,f],settings:{theme:'light',language:'ar',baseCurrency:'EGP',rates:{USD:50,EUR:54,SAR:13.3,AED:13.6,GBP:64},gold21:4300,silverGram:55},profile:{name:'مستخدم',email:''},notifications:[]}}
let db;try{db=JSON.parse(localStorage.getItem(KEY))||seed();if(!db||!Array.isArray(db.spaces)||!db.spaces.length)db=seed();db.settings=db.settings||seed().settings;db.settings.rates={...seed().settings.rates,...(db.settings.rates||{})};db.profile=db.profile||{name:'مستخدم',email:''};db.directChats=db.directChats||[];if(!db.spaces.some(x=>x.type==='family')){let f=freshSpace('عائلتي','family');f.members=[{id:uid(),name:db.profile.name||'رب الأسرة',email:db.profile.email||'',role:'owner',permissions:{accounts:true,transactions:true,budgets:true,goals:true,assets:true,liabilities:true,reports:true,members:true}}];db.spaces.push(f);}
db.spaces.forEach(s=>{if(!s.joinCode)s.joinCode=makeJoinCode();if(Array.isArray(s.wallets))s.wallets.forEach(w=>{if(w.opening==null)w.opening=0;if(!w.kind)w.kind='cash';if(!w.currency)w.currency='EGP';});if(!Array.isArray(s.wallets)||!s.wallets.length)s.wallets=[{id:'main-wallet',name:'المحفظة النقدية',kind:'cash',currency:'EGP',opening:0}];for(const k of ['members','wallets','transactions','budgets','bills','goals','assets','liabilities','chat','familyChat','statuses','groups'])if(!Array.isArray(s[k]))s[k]=[]})}catch(e){db=seed()}
window.__MFA_cloudConflictPrompt=function(){
  try{
    simpleModal('في بيانات على السحابة','<p class="muted tiny">النسخة اللي على السحابة فيها حركات أو محافظ، والنسخة اللي على الجهاز فاضية. مش هنكتب فوق بياناتك. تحب نرجّع اللي في السحابة؟</p><div class="row wrap" style="gap:8px"><button class="btn primary" onclick="__mfaCloudRestore()">رجّع بياناتي من السحابة</button><button class="btn" onclick="closeModal()">سيبها زي ما هي</button></div>',function(){});
  }catch(e){}
};
window.__mfaCloudRestore=function(){
  try{ closeModal(); }catch(e){}
  try{ toast('بنجيب بياناتك من السحابة...'); }catch(e){}
  try{
    var u=firebase.auth().currentUser; if(!u) return;
    firebase.firestore().collection('users').doc(u.uid).get().then(function(sn){
      var d=(sn&&sn.exists&&sn.data()&&sn.data().data)||null;
      if(!d){ try{ toast('مفيش نسخة على السحابة'); }catch(e){} return; }
      window.__MFA_cloudConflict=null;
      if(window.__MFA_setDB) window.__MFA_setDB(d);
      try{ toast('تم استرجاع بياناتك ✅'); }catch(e){}
      try{ var st=document.getElementById('cloudStatus'); if(st){ st.textContent='تم استرجاع بياناتك من السحابة ✅'; st.className='pill green'; } }catch(e){}
    }).catch(function(e){ try{ toast('مش قادر أجيب النسخة ('+((e&&e.code)||'error')+')'); }catch(_e){} });
  }catch(e){}
};
window.__MFA_resetLocalData=function(reason){
  try{
    try{ localStorage.setItem(KEY+'_backup_other_'+Date.now(), JSON.stringify(db)); }catch(e){}
    /* لازم نصفّر db قبل seed() وإلا المساحة الجديدة هتاخد اسم وبريد الحساب القديم */
    db=null;
    var f=seed(); f.ownerUid=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||'';
    db=f;
    try{ localStorage.setItem(KEY, JSON.stringify(db)); }catch(e){}
    try{ if(window.__MFA_setDB) window.__MFA_setDB(db); }catch(e){}
    try{ render(); }catch(e){}
    try{ console.info('[MFA] local data of another account set aside ('+(reason||'')+')'); }catch(e){}
    return true;
  }catch(e){ return false; }
};
function current(){return db.spaces.find(s=>s.id===db.activeSpace)||db.spaces[0]}
function persist(){
  /* وقت آخر تعديل محلي — بنقارن بيه قبل ما نسيب السحابة تكتب فوق اللي على الجهاز */
  try{ db.updatedAt=Date.now(); var _spT=current(); if(_spT) _spT.updatedAt=db.updatedAt; }catch(e){}
  var _u=window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid();
  /* ممنوع نختم uid على بيانات حساب تاني */
  try{ var _pe0=String((db.profile&&db.profile.email)||'').toLowerCase(); var _ae0='';
    try{ _ae0=String((firebase.auth().currentUser||{}).email||'').toLowerCase(); }catch(e){}
    if(_u && (!_pe0 || !_ae0 || _pe0===_ae0)) db.ownerUid=_u;
  }catch(e){ if(_u) db.ownerUid=_u; }
  /* v1 - أي حركة بتتسجل من غير صاحب، بنكتب صاحب المساحة الحالية عليها (سريع، فويس، متكرر، استيراد) */
  try{
    var _em=String((db.profile&&db.profile.email)||'').toLowerCase();
    var _nm=String((db.profile&&db.profile.name)||'').trim();
    var _sp=current();
    (_sp&&_sp.transactions||[]).forEach(function(t){
      if(!t||t.transfer) return;
      if(!t.by && _em) t.by=_em;
      if(!t.byName && _nm) t.byName=_nm;
    });
  }catch(e){}
  var saved=false;
  try{ localStorage.setItem(KEY,JSON.stringify(db)); saved=true; }
  catch(e){
    /* مساحة التخزين خلصت: بنحاول تاني من غير الصور وبعدين نقول الحقيقة */
    try{
      var slim=JSON.parse(JSON.stringify(db));
      (slim.spaces||[]).forEach(function(sp){
        (sp.familyChat||[]).forEach(function(m){ if(m&&m.photoUrl) m.photoUrl=''; });
      });
      if(slim.profile) slim.profile.photo='';
      if(slim.settings) slim.settings.bgImage='';
      localStorage.setItem(KEY,JSON.stringify(slim));
      saved=true;
      toast('المساحة على الجهاز اتملت — شلت الصور القديمة عشان البيانات تتحفظ. الصور هتتنزّل تاني من السحابة.');
    }catch(e2){
      console.error('My Finance Assistant persistence error',e2);
      toast('مش قادر أحفظ على الجهاز. البيانات اتبعتت للسحابة، ونزّل نسخة احتياطية من الإعدادات لو الحالة فضلت.');
    }
  }
  try{ render(); }catch(e){ console.error('render error',e); }
  try{ if(window.__MFA_cloudSave) window.__MFA_cloudSave(db); }catch(e){}
  try{
    if(window.__MFA_applyingFamily){ window.__MFA_applyingFamily=false; }
    else if(window.firebaseSyncFamilySpace){ window.firebaseSyncFamilySpace(); }
  }catch(e){}
}
var __toastTimer=0;function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(__toastTimer);__toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)}
function sum(arr,fn){return arr.reduce((a,x)=>a+(Number(fn(x))||0),0)}
function txTotals(s=current(),period='all'){return window.MfaFinance.totals(s.transactions,{period:period,rates:_rates(),base:db?.settings?.baseCurrency||'EGP',today:today(),month:monthKey()})}
function walletBalance(s,w){return window.MfaFinance.walletBalance(s,w)}
function totalBase(s){return window.MfaFinance.totalBase(s,db.settings.rates||{},db.settings.baseCurrency||'EGP')}
function fmtDate(d){if(!d)return '—';try{return new Date(d+'T00:00:00').toLocaleDateString('en-GB')}catch{return d}}
let page='dashboard';
let budgetMonth=monthKey();
const meta={munafisun:['المتنافسون','نافس عيلتك في الطاعات'],dashboard:['لوحة التحكم','ملخص وضعك المالي في مكان واحد'],transactions:['الحركات المالية','كل عمليات الدخل والمصروفات والتحويلات'],wallets:['الحسابات والمحافظ','إدارة الأرصدة والعملات والتحويلات'],budgets:['الميزانيات','خطط الإنفاق وحدود المصروفات'],bills:['الالتزامات والفواتير','مواعيد الاستحقاق والمدفوعات المتكررة'],goals:['أهداف الادخار','خطط الوصول إلى أهدافك المالية'],assets:['💰 ثروتي وممتلكاتي','كل فلوسك وممتلكاتك وديونك في مكان واحد - صافي ثروتك'],reports:['التقارير والتحليلات','قراءة الدخل والمصروفات والادخار'],planner:['التخطيط المالي','حاسبات الادخار والقرارات المالية'],assistant:['المساعد المالي','مساعد حسابي محلي يعتمد على بيانات المساحة'],family:['العائلة','الأعضاء والصلاحيات وشات العائلة'],prices:['💰 الأسعار الحية','أسعار الذهب والفضة والعملات والسبائك من السوق المصري'],settings:['الإعدادات والنسخ الاحتياطي','اللغة والمظهر والبيانات']};
function go(p){page=p;render();} function goPage(p){ go(p); try{ window.scrollTo(0,0); }catch(e){} }
function toggleTopMenu(force){var open=typeof force==='boolean'?force:!document.body.classList.contains('topmenu-open');document.body.classList.toggle('topmenu-open',open);var bd=$('topMenuBackdrop');if(bd)bd.style.display=open?'block':'none';}
function applyFontSize(){document.body.classList.remove('font-lg','font-xl');var f=db.settings&&db.settings.fontSize;if(f==='lg')document.body.classList.add('font-lg');if(f==='xl')document.body.classList.add('font-xl');}
// ---- Family permissions (ENFORCED - not just stored) ----
function myMember(s){ s=s||current(); var em=String((db.profile.email||'')).toLowerCase(); var arr=(s&&s.members)||[];
  var me= em ? arr.filter(function(m){ return String((m&&m.email)||'').toLowerCase()===em; })[0] : null;
  if(!me && em){ var own=arr.filter(function(m){ return m && m.role==='owner' && !String(m.email||'').trim(); })[0];
    if(own){ own.email=em; if(db.profile.name) own.name=db.profile.name; delete own.noAccount; me=own; } }
  return me||null; }
function isOwner(s){ s=s||current(); if(s.type!=='family') return true; var me=myMember(s); return !!(me && me.role==='owner'); }
function myPerms(s){ s=s||current(); if(s.type!=='family') return {all:true}; var me=myMember(s); if(me && me.role==='owner') return {all:true}; if(me) return me.permissions||{}; return {}; }
var PAGE_PERM = {dashboard:null, transactions:'transactions', wallets:'accounts', budgets:'budgets', bills:'transactions', goals:'goals', assets:'assets', reports:'reports', planner:'reports', assistant:null, family:null, prices:null, settings:null};
function canViewPage(p, s){ s=s||current(); if(s.type!=='family') return true; if(isOwner(s)) return true; var key=PAGE_PERM[p]; if(!key) return true; return !!(myPerms(s)[key]); }
function lockedPageHTML(p){ var names={transactions:'الحركات',wallets:'الحسابات والمحافظ',budgets:'الميزانيات',bills:'الالتزامات والفواتير',goals:'أهداف الادخار',assets:'الثروة والممتلكات',reports:'التقارير',planner:'التخطيط المالي'}; return '<div class="card section" style="text-align:center;padding:30px"><div style="font-size:48px">🔒</div><h2>الصفحة دي مقفولة</h2><p class="muted">ماعندكش صلاحية تشوف '+(names[p]||'الصفحة دي')+' في مساحة العائلة دي.</p><p class="muted tiny">اطلب من رب الأسرة يفعّل صلاحيتك من صفحة العائلة ← الأعضاء ← الصلاحيات.</p><button class="btn primary" onclick="go(\'dashboard\')">ارجع للرئيسية</button></div>'; }
// ---- UNDO after delete (snapshot-based) ----
var __undoStack=[];
function pushUndo(label){ try{ __undoStack.push({label:label, snap: JSON.stringify(db)}); if(__undoStack.length>5) __undoStack.shift(); showUndoBar(label); }catch(e){} }
function showUndoBar(label){ var bar=document.getElementById('undoBar'); if(!bar){ bar=document.createElement('div'); bar.id='undoBar'; bar.style.cssText='position:fixed;bottom:88px;left:50%;transform:translateX(-50%);z-index:9999;background:#111827;color:#fff;padding:10px 14px;border-radius:14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:14px'; document.body.appendChild(bar);} bar.innerHTML='<span>تم حذف '+label+' — </span><button id="undoBtn" style="background:var(--blue);color:#fff;border:0;padding:6px 14px;border-radius:10px;font-weight:700">تراجع ↩</button>'; document.getElementById('undoBtn').onclick=function(){ undoLast(); }; clearTimeout(bar._t); bar._t=setTimeout(function(){ if(bar.parentNode) bar.remove(); }, 8000); }
function undoLast(){ var u=__undoStack.pop(); if(!u) return; try{ db=JSON.parse(u.snap); }catch(e){ return; } var bar=document.getElementById('undoBar'); if(bar) bar.remove(); persist(); render(); toast('تم التراجع ✅ رجّعنا '+u.label); }
// ---- Photos to Firebase Storage (fallback: base64) ----
function dataURLToBlob(d){ var parts=d.split(','), mime=(parts[0].match(/:(.*?);/)||[])[1]||'image/jpeg', bstr=atob(parts[1]), n=bstr.length, u8=new Uint8Array(n); while(n--)u8[n]=bstr.charCodeAt(n); return new Blob([u8],{type:mime}); }
function savePhotoToCloud(file, cb){ compressImage(file, function(base64){ if(window.__MFA_uploadPhotoBlob){ try{ window.__MFA_uploadPhotoBlob(dataURLToBlob(base64)).then(function(url){ cb(url||base64); }).catch(function(){ cb(base64); }); return; }catch(e){} } cb(base64); }); }
function render(){
  try{ applyBg(); applyFontSize(); }catch(e){}
  try{ var _nb=$('notifBadge'); if(_nb){ var _n=(db.notifications||[]).filter(function(x){return !x.read;}).length; _nb.textContent=_n; _nb.style.display=_n?'grid':'none'; } }catch(e){}
  try{ var _nbtn=$('notifBtn'); if(_nbtn && !_nbtn.dataset.wired){ _nbtn.dataset.wired='1'; _nbtn.onclick=openNotifPanel; } }catch(e){}
  try{ var _td=$('topDropdown'); if(_td && !_td.dataset.wired){ _td.dataset.wired='1'; var _sy=0; _td.addEventListener('touchstart',function(e){ _sy=e.touches[0].clientY; },{passive:true}); _td.addEventListener('touchend',function(e){ if(e.changedTouches[0].clientY-_sy>70) toggleTopMenu(false); },{passive:true}); } }catch(e){}
  try{ var _bg=$('bgImageInput'); if(_bg && !_bg.dataset.wired){ _bg.dataset.wired='1'; _bg.onchange=function(){ var f=_bg.files&&_bg.files[0]; if(!f) return; var r=new FileReader(); r.onload=function(){ var img=new Image(); img.onload=function(){ var cv=document.createElement('canvas'); var sc=Math.min(1,1280/img.width); cv.width=img.width*sc; cv.height=img.height*sc; cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); db.settings=db.settings||{}; db.settings.bgImage=cv.toDataURL('image/jpeg',0.6); persist(); toast('اتحطت صورة الخلفية ✅'); }; img.src=r.result; }; r.readAsDataURL(f); }; } }catch(e){}
  try{ var _bgr=$('bgRemoveBtn'); if(_bgr && !_bgr.dataset.wired){ _bgr.dataset.wired='1'; _bgr.onclick=function(){ db.settings.bgImage=''; persist(); toast('اتشالت صورة الخلفية'); }; } }catch(e){}
  try{ var _sg=$('sideGold21'); if(_sg){ _sg.textContent=(db.settings.gold21||0).toLocaleString('en-GB')+' ج'; var _su=$('sideUsdRate'); if(_su) _su.textContent='دولار: '+(db.settings.rates.USD||0)+' ج'; var _st=$('sideRatesTime'); if(_st) _st.textContent=db.settings.ratesUpdatedAt?'آخر تحديث: '+new Date(db.settings.ratesUpdatedAt).toLocaleString('en-GB'):'أسعار يدوية'; } }catch(e){}
  if(!window.__mfaAlarmTimer){ window.__mfaAlarmTimer=setInterval(checkAlarms, 60000); setTimeout(checkAlarms, 5000); }
  if(!window.__mfaRatesAuto){ window.__mfaRatesAuto=true; var _last=db.settings.ratesUpdatedAt||0; if(Date.now()-_last>6*3600*1000) setTimeout(function(){ refreshRates(false); }, 3000); }
let s=current();var _mt=meta[page]||[page,''];$('pageTitle').textContent=_mt[0];$('pageSub').textContent=_mt[1];try{document.querySelectorAll('[data-bnav]').forEach(function(b){b.classList.toggle('active',b.dataset.bnav===page);});}catch(e){}
  try{ var _fs=$('fontSizeSelect'); if(_fs && !_fs.dataset.wired){ _fs.dataset.wired='1'; _fs.value=db.settings.fontSize||''; _fs.onchange=function(){ db.settings.fontSize=_fs.value; persist(); }; } }catch(e){}
  try{var _pp=$('sideProfilePhoto'),_pn=$('sideProfileName'),_pe=$('sideProfileEmail');if(_pn)_pn.textContent=db.profile.name||'مستخدم';if(_pe)_pe.textContent=db.profile.email||'';var _ps=$('sideProfileStatus');if(_ps)_ps.textContent=db.profile.status||'👋 أهلاً بيك';if(_pp){if(db.profile.photo){_pp.src=db.profile.photo;_pp.style.display='block';}else _pp.style.display='none';}}catch(e){}try{var _tp=$('topProfilePhoto'),_tf=$('topProfileFallback'),_tn=$('topProfileName'),_te=$('topProfileEmail'),_ts=$('topProfileStatus');if(_tn)_tn.textContent=db.profile.name||'مستخدم';if(_te)_te.textContent=db.profile.email||'';if(_ts)_ts.textContent=db.profile.status||'👋 أهلاً بيك';if(_tp){if(db.profile.photo){_tp.src=db.profile.photo;_tp.style.display='block';if(_tf)_tf.style.display='none';}else{_tp.style.display='none';if(_tf)_tf.style.display='grid';}}}catch(e){}
$('spaceSelect').innerHTML=db.spaces.map(x=>`<option value="${x.id}" ${x.id===s.id?'selected':''}>${x.type==='family' ? (x.status==='pending' ? '⏳ عائلية (مستني موافقة): ' : '👨‍👩‍👧 عائلية: ') : '👤 شخصية: '}${esc(x.name)}</option>`).join('');document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));document.querySelectorAll('[data-page]').forEach(b=>{ if(b.dataset.page) b.style.display = canViewPage(b.dataset.page)?'':'none'; });var _qa=$('quickAdd');if(_qa)_qa.style.display = canViewPage('transactions')?'':'none';let v=$('view');if(!canViewPage(page)){v.innerHTML=lockedPageHTML(page);}else{if(page==='dashboard')v.innerHTML=dashboard(s);if(page==='transactions')v.innerHTML=transactions(s);if(page==='wallets')v.innerHTML=wallets(s);if(page==='budgets')v.innerHTML=budgets(s);if(page==='bills')v.innerHTML=bills(s);if(page==='goals')v.innerHTML=goals(s);if(page==='assets')v.innerHTML=assets(s);if(page==='reports')v.innerHTML=reports(s);if(page==='planner')v.innerHTML=planner(s);if(page==='assistant')v.innerHTML=assistant(s);if(page==='family')v.innerHTML=family(s);if(page==='prices')v.innerHTML=pricesPage();if(page==='settings')v.innerHTML=settings();}wireView()}
function stat(label,value,foot='',cls=''){return `<div class="card"><div class="stat-label">${label}</div><div class="stat-value ${cls}">${value}</div><div class="stat-foot">${foot}</div></div>`}
function empty(t){return `<div class="empty">${t}</div>`}
function showSearch(q){let res=globalSearch(q);let box=$('searchResults');if(!box)return;if(!q||q.trim().length<2){box.innerHTML='<small class="muted">اكتب حرفين على الأقل للبحث.</small>';return}box.innerHTML=res.length?res.map(r=>`<div class="item"><span class="pill">${esc(r.type)}</span><span>${esc(r.text)}</span></div>`).join(''):'<small class="muted">مفيش نتائج لـ "'+esc(q)+'"</small>'}
window.__mfaAskOpening=function(walletId, cb){
  try{
    var s=current();
    s.wallets=s.wallets||[];
    var ws=s.wallets.filter(function(w){ return !w.isSavings; });
    var w=walletId?ws.filter(function(x){ return x.id===walletId; })[0]:ws[0];
    if(!w){ w={id:'main-wallet',name:'المحفظة النقدية',kind:'cash',currency:(db.settings&&db.settings.baseCurrency)||'EGP',opening:0}; s.wallets.push(w); }
    var html='<p class="muted" style="line-height:1.9">المحفظة «'+esc(w.name||'')+'» رصيدها المسجل '+money(walletBalance(s,w))+'. حط رصيد البداية — الفلوس اللي معاك دلوقتي في الخزنة أو الحساب — وابدأ تسجل عادي.</p>'
      +'<div class="row" style="gap:8px;align-items:center"><input id="opBal" type="number" inputmode="decimal" class="field" placeholder="مثلاً 5000" style="flex:1;min-width:0" value="'+(Number(w.opening)||'')+'">'
      +'<button class="btn primary" id="opBalSave" style="flex:0 0 auto;white-space:nowrap">احفظ الرصيد</button></div>'
      +'<div class="src">الرصيد ده نقطة البداية بس. أي دخل أو مصروف بتسجله بعد كده بيتحسب عليه.</div>';
    window.__mfaSheet('حط فلوسك الأول', html);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    d.querySelector('#opBalSave').onclick=function(){
      var v=Number(d.querySelector('#opBal').value);
      if(!isFinite(v)||v<0) return toast('اكتب رقم صحيح');
      w.opening=v; persist(); d.remove();
      try{ toast('تم ✅ رصيد البداية بقى '+money(v)); }catch(e){}
      if(cb){ try{ cb(); }catch(e){} }
    };
  }catch(e){ try{ toast('مش قادر أفتح الرصيد دلوقتي'); }catch(e2){} }
};
window.__mfaAcctKey=function(){try{var u=(window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid());if(u)return String(u);}catch(e){}try{var em=String((db&&db.profile&&db.profile.email)||'').toLowerCase();if(em)return em;}catch(e){}return 'guest';};
function numv(id){var el=document.getElementById(id);var v=el?el.value:'';v=String(v==null?'':v).replace(/[,،٬\u066c\u00a0\s]/g,'').replace(/[^\d.\-]/g,'');var x=parseFloat(v);return isFinite(x)?x:0;}
function quickExpense(){let s=current();let amt=numv('qAmt'),cat=($('qCat').value||'عام').trim(),walletId=$('qWallet').value;if(!amt||amt<=0)return toast('مبلغ المصروف مش مقروء — اكتب رقم زي 1500');let w=s.wallets.find(x=>x.id===walletId)||s.wallets[0];if(!w){s.wallets.push({id:'main-wallet',name:'المحفظة النقدية',kind:'cash',currency:'EGP',opening:0});w=s.wallets[0];}if(walletBalance(s,w)<amt){ try{ toast('المحفظة فيها '+money(walletBalance(s,w))+' بس. حط رصيد البداية الأول.'); }catch(e){} window.__mfaAskOpening(w.id,function(){ try{ var _a=document.getElementById('qAmt'); if(_a)_a.value=String(amt); var _c=document.getElementById('qCat'); if(_c)_c.value=cat; var _w=document.getElementById('qWallet'); if(_w)_w.value=w.id; }catch(e){} }); return; }s.transactions.push({id:uid(),type:'expense',title:cat,category:cat,amount:amt,currency:w.currency||db.settings.baseCurrency||'EGP',walletId:w.id,date:today(),note:'مصروف سريع'});persist();toast('تم ✅ سجلت مصروف '+money(amt)+' - '+cat);try{var _cw=window.__mfaCatLimitWarn&&window.__mfaCatLimitWarn(cat);if(_cw)setTimeout(function(){toast(_cw)},1000);}catch(e){}}

function getAlerts(s){let alerts=[];let m=txTotals(s,'month');let month=monthKey();
 // Budget alerts
 s.budgets.forEach(b=>{let used=window.MfaFinance.budgetSpent(s,b.category,month,_rates(),db?.settings?.baseCurrency||'EGP');let pct=b.limit?used/b.limit*100:0;if(pct>=100)alerts.push({type:'danger',text:`🚨 ميزانية ${b.category} خلصت! صرفت ${money(used)} من ${money(b.limit)} (${pct.toFixed(0)}%)`});else if(pct>=80)alerts.push({type:'warn',text:`⚠️ قربت تخلص ميزانية ${b.category} - صرفت ${pct.toFixed(0)}% (${money(used)} / ${money(b.limit)}) - فاضل ${money(Math.max(0,b.limit-used))}`})});
 // Overspend
 if(m.expense>m.income&&m.income>0)alerts.push({type:'danger',text:`🚨 مصروفك (${money(m.expense)}) أكبر من دخلك (${money(m.income)}) الشهر ده - الفرق ${money(m.expense-m.income)} - خلي بالك!`});
 else if(m.income>0&&m.expense/m.income>0.9)alerts.push({type:'warn',text:`⚠️ مصروفك وصل ${(m.expense/m.income*100).toFixed(0)}% من دخلك - قربت تتخطاه.`});
 // Bills due soon
 let todayDay=new Date().getDate();s.bills.forEach(b=>{if(b.paidMonth===month)return;let diff=b.day-todayDay;if(diff>=0&&diff<=3)alerts.push({type:'warn',text:`⏰ فاتورة ${b.name} هتستحق بعد ${diff} يوم (يوم ${b.day}) - ${money(b.amount)}`});else if(diff<0)alerts.push({type:'danger',text:`⏰ فاتورة ${b.name} متأخرة - كان ميعادها يوم ${b.day} - ${money(b.amount)}`})});
 // Goals close
 s.goals.forEach(g=>{let pct=g.target?(g.saved/g.target*100):0;if(pct>=90&&pct<100)alerts.push({type:'good',text:`🎉 قربت تحقق هدف ${g.name} - وصلت ${pct.toFixed(0)}% - فاضل ${money(g.target-g.saved)}`})});
 // Anomaly: category spend > 2x its 3-month average
 try{
   var byCat={}; (s.transactions||[]).forEach(function(t){
     if(!t||t.type!=='expense'||t.transfer) return;
     var m=String(t.date||'').slice(0,7); if(!m) return;
     byCat[t.category||'أخرى']=byCat[t.category||'أخرى']||{};
     byCat[t.category||'أخرى'][m]=(byCat[t.category||'أخرى'][m]||0)+toBase(t.amount,t.currency);
   });
   var curMonth=month;
   Object.keys(byCat).forEach(function(c){
     var months=Object.keys(byCat[c]).filter(function(m){ return m!==curMonth; }).sort().slice(-3);
     if(!months.length) return;
     var avg=months.reduce(function(a,m){ return a+byCat[c][m]; },0)/months.length;
     var now=byCat[c][curMonth]||0;
     if(avg>0 && now > avg*2) alerts.push({type:'warn',text:'📈 مصروف غير معتاد في '+c+': '+money(now)+' (المعدل '+money(avg)+')'});
   });
 }catch(e){}
 return alerts}
function globalSearch(q){if(!q||q.trim().length<2)return [];let s=current(),lq=q.toLowerCase();let out=[];s.transactions.forEach(x=>{if((x.title||'').toLowerCase().includes(lq)||(x.category||'').toLowerCase().includes(lq)||(x.note||'').toLowerCase().includes(lq))out.push({type:'حركة',text:`${x.type==='income'?'دخل':x.type==='expense'?'مصروف':'تحويل'} - ${x.title} - ${money(x.amount)} - ${x.date}`})});s.assets.forEach(a=>{if(a.name.toLowerCase().includes(lq))out.push({type:'أصل',text:`${a.name} - ${money(a.value)}`})});s.goals.forEach(g=>{if(g.name.toLowerCase().includes(lq))out.push({type:'هدف',text:`${g.name} - ${money(g.saved)} / ${money(g.target)}`})});s.bills.forEach(b=>{if(b.name.toLowerCase().includes(lq))out.push({type:'فاتورة',text:`${b.name} - ${money(b.amount)} - يوم ${b.day}`})});s.wallets.forEach(w=>{if(w.name.toLowerCase().includes(lq))out.push({type:'محفظة',text:`${w.name} - ${money(walletBalance(s,w))}`})});return out.slice(0,12)}
function healthScore(s){
  try{
    let m=txTotals(s,'month'); let income=Number(m.income)||0, expense=Number(m.expense)||0;
    let savingsRate = income>0 ? (income-expense)/income : 0;
    let bal=totalBase(s); let assetsV=sum(s.assets,a=>a.value); let debts=sum(s.liabilities,a=>a.balance);
    let wealth=bal+assetsV; let debtRatio = wealth>0 ? debts/wealth : 0;
    let budgets=s.budgets||[]; let over=0;
    budgets.forEach(function(b){ if(b.limit>0){ let spent=0; try{ spent=budgetSpent(s,b.category,monthKey(),rates(),'EGP'); }catch(e){ spent=0; } if(spent>b.limit) over++; } });
    let budgetScore = budgets.length ? (budgets.length-over)/budgets.length : 1;
    let score = Math.round(100*(0.4*Math.min(1,Math.max(0,savingsRate*2))+0.3*(1-Math.min(1,Math.max(0,debtRatio)))+0.3*budgetScore));
    return Math.max(0,Math.min(100,score));
  }catch(e){ return 0; }
}
function dashboard(s){let m=txTotals(s,'month'),all=txTotals(s),bal=totalBase(s),assetsV=sum(s.assets,a=>a.value),debts=sum(s.liabilities,a=>a.balance),net=bal+assetsV-debts;let recent=[...s.transactions].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6);let expCats={};s.transactions.filter(t=>t.type==='expense'&&t.date?.startsWith(monthKey())).forEach(t=>expCats[t.category||'أخرى']=(expCats[t.category||'أخرى']||0)+toBase(t.amount,t.currency));let max=Math.max(1,...Object.values(expCats));let alerts=getAlerts(s);let meMine=0;try{var _em=String((db.profile&&db.profile.email)||'').toLowerCase();var _mm=(s.members||[]).filter(function(x){return _em&&String(x.email||'').toLowerCase()===_em;})[0];var _nm=_mm?String(_mm.name||'').trim():'';meMine=(s.transactions||[]).filter(function(t){if(!t||t.type!=='expense'||t.transfer||String(t.date||'').slice(0,7)!==monthKey())return false;var by=String(t.by||'').toLowerCase();if(_em&&by===_em)return true;if(!by&&_nm&&String(t.byName||'').trim()===_nm)return true;return false;}).reduce(function(a,t){return a+toBase(t.amount,t.currency);},0);}catch(e){};return `${window.__mfaDailyCard?window.__mfaDailyCard(s):''}${window.__mfaCatLimitsCard?window.__mfaCatLimitsCard(s):''}${bal<=0?'<div class="card section" style="border-color:#f5c76a"><h3>👋 حط فلوسك الأول</h3><p class="muted tiny" style="line-height:1.9">محافظك لسه على ٠ ج.م. حدد رصيد البداية مرة واحدة، وبعد كده أي مصروف أو دخل بتسجله بيتحسب على الرصيد ده.</p><button class="btn primary" onclick="__mfaAskOpening()">💰 حدد رصيد البداية</button></div>':''}<div class="grid" style="margin-top:14px">${stat('مصروف النهاردة',money((function(){try{var k=(typeof today==='function')?today():new Date().toISOString().slice(0,10);var tot=0;var em=String((db.profile&&db.profile.email)||'').toLowerCase();(s.transactions||[]).forEach(function(t){if(!t||t.type!=='expense'||t.transfer)return;if(String(t.date||'')!==k)return;tot+=(Number(t.amount)||0);});return tot;}catch(e){return 0;}})()),'إجمالي اللي اتصرف النهاردة · كل الحركات','negative')}${stat('إجمالي أرصدة المحافظ',money(bal),'بعد تحويل العملات إلى العملة الأساسية')}${stat('دخل هذا الشهر',money(m.income),'كل مصادر الدخل','positive')}${stat('مصروف هذا الشهر',money(m.expense),'البيت كله · إنت لوحدك '+money(meMine),'negative')}${stat('صافي الثروة',money(net),'المحافظ + الأصول − الالتزامات')}</div><div class="card section" style="border-color:#263750"><div class="row wrap"><span style="font-size:20px">🔍</span><input id="globalSearchInput" class="field" placeholder="ابحث في كل حاجة... جرب: ذهب / أكل / إيجار / سيارة" style="flex:1;min-width:220px" oninput="showSearch(this.value)"><button class="btn" onclick="showSearch($('globalSearchInput').value)">بحث</button></div><div id="searchResults" style="margin-top:10px"></div></div>${alerts.length?`<div class="card section" style="border-color:#f5c76a"><h3>🔔 تنبيهاتك (${alerts.length})</h3><div class="list">${alerts.map(a=>`<div class="item" style="border-color:${a.type==='danger'?'#ff7185':a.type==='warn'?'#f5c76a':'#48d6a0'}"><span>${esc(a.text)}</span></div>`).join('')}</div></div>`:`<div class="card section" style="border-color:#48d6a0"><span>✅ مفيش تنبيهات - ميزانياتك مظبوطة، وفواتيرك مش متأخرة.</span></div>`}<div class="card section"><h3>❤️ صحة مالية: ${healthScore(s)}/100</h3><p class="muted tiny">مؤشر بسيط من الادخار والديون والالتزام بالميزانيات. 80+ ممتاز، 50-79 جيد، أقل من 50 يحتاج تحسين.</p></div><div class="card section" style="border-color:#f5c76a;cursor:pointer" onclick="go('assets')"><div class="row wrap"><span style="font-size:26px">💰</span><div style="flex:1"><h3 style="margin:0">ثروتي وممتلكاتي</h3><small class="muted">دهب، أراضي، عقارات، أصول، ديون، وصافي ثروتك - دوس هنا عشان تشوفها وتضيف عليها</small></div><button class="btn primary" onclick="event.stopPropagation();go('assets')">افتح ثروتي ←</button></div></div>
<div class="card section" style="border-color:#397df0"><h3>⚡ مصروف سريع - سجّل في ثانية</h3><div class="row wrap"><input id="qAmt" type="number" class="field" placeholder="المبلغ - مثال: 200" style="max-width:160px"><input id="qCat" class="field" placeholder="البند: أكل / مواصلات" style="max-width:220px"><select id="qWallet" class="select" aria-label="المحفظة" style="max-width:220px">${s.wallets.map(w=>`<option value="${w.id}">${esc(w.name)} - ${money(walletBalance(s,w))}</option>`).join('')}</select><button class="btn primary" onclick="quickExpense()">حفظ سريع</button></div><div id="qCatNote" class="tiny muted"></div><small class="muted">أو اكتب في المساعد: "صرفت 200 أكل" وهيتسجل لوحده.</small></div><div class="grid two section"><div class="card"><div class="section-head" style="margin:0 0 12px"><h3>ملخص الشهر</h3><span class="pill">${monthKey()}</span></div><div class="row between"><span class="muted">الدخل</span><b class="positive">${money(m.income)}</b></div><div class="progress"><i style="width:${m.income?100:0}%"></i></div><div class="row between"><span class="muted">المصروف</span><b class="negative">${money(m.expense)}</b></div><div class="progress"><i style="width:${m.income?Math.min(100,m.expense/m.income*100):0}%;background:var(--red)"></i></div><div class="row between"><span class="muted">صافي التدفق</span><b>${money(m.income-m.expense)}</b></div></div><div class="card"><div class="section-head" style="margin:0 0 12px"><h3>توزيع المصروفات</h3><span class="muted tiny">الشهر الحالي</span></div>${Object.keys(expCats).length?Object.entries(expCats).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,val])=>`<div class="row between"><span>${esc(k)}</span><b>${money(val)}</b></div><div class="progress"><i style="width:${val/max*100}%"></i></div>`).join(''):empty('لا توجد مصروفات مسجلة هذا الشهر')}</div></div>
<div class="section-head"><h2>آخر الحركات</h2><button class="btn small" data-go="transactions">عرض الكل</button></div><div class="card">${recent.length?`<div class="list">${recent.map(t=>txItem(t,s)).join('')}</div>`:empty('ابدأ بإضافة أول حركة مالية')}</div>
<div class="section-head"><h2>أهداف الادخار</h2><button class="btn small" data-go="goals">إدارة الأهداف</button></div><div class="grid two">${s.goals.slice(0,2).map(g=>goalCard(g)).join('')||empty('لم تضف أهدافًا بعد')}</div>`}
function txItem(t,s){let sign=t.type==='income'?'+':t.type==='expense'?'−':'⇄';let cls=t.type==='income'?'positive':t.type==='expense'?'negative':'';let wallet=s.wallets.find(w=>w.id===t.walletId);return `<div class="item"><div class="item-main"><b>${esc(t.title||t.category||'حركة مالية')}</b><small>${fmtDate(t.date)} · ${esc(t.category||'عام')} · ${esc(wallet?.name||'محفظة محذوفة')}</small>${t.split?`<small class="mfa-split-line">${esc(t.split)}</small>`:''}</div><div class="row"><span class="amount ${cls}">${sign} ${money(t.amount,t.currency)}</span><button class="btn small danger" data-delete-tx="${t.id}">حذف</button></div></div>`}
function dailyCards(list){
  var byDay={};
  list.forEach(function(x){ var d=x.date||today(); (byDay[d]=byDay[d]||[]).push(x); });
  var days=Object.keys(byDay).sort().reverse();
  if(!days.length) return empty('لا توجد حركات مطابقة للفلاتر');
  return days.map(function(d){
    var items=byDay[d];
    var exp=items.filter(function(x){return x.type==='expense';}).reduce(function(a,x){return a+Number(x.amount||0);},0);
    var inc=items.filter(function(x){return x.type==='income';}).reduce(function(a,x){return a+Number(x.amount||0);},0);
    return '<div class="card section"><div class="row between wrap"><b>📅 '+esc(fmtDate(d))+'</b><span class="muted tiny">'+items.length+' حركة</span></div><div class="row wrap section"><span>مصاريف: <b class="negative">'+money(exp)+'</b></span><span>دخل: <b class="positive">'+money(inc)+'</b></span><span>الصافي: <b>'+money(inc-exp)+'</b></span></div><div class="list">'+items.map(function(x){
      return '<div class="item"><div class="item-main"><b>'+esc(x.title||'')+'</b><small>'+esc(x.category||'—')+' · '+(x.type==='income'?'دخل':x.type==='expense'?'مصروف':'تحويل')+'</small></div><b class="'+(x.type==='income'?'positive':x.type==='expense'?'negative':'')+'">'+money(x.amount,x.currency)+'</b><div class="row wrap"><button class="btn small" data-edit-tx="'+x.id+'">تعديل</button><button class="btn small danger" data-delete-tx="'+x.id+'">حذف</button></div></div>';
    }).join('')+'</div></div>';
  }).join('');
}
function transactions(s){let cats=[...new Set(s.transactions.map(t=>t.category||'أخرى'))].sort();let list=[...s.transactions].filter(t=>(txFilters.type==='all'||t.type===txFilters.type)&&(txFilters.wallet==='all'||t.walletId===txFilters.wallet)&&(txFilters.category==='all'||(t.category||'أخرى')===txFilters.category)&&(!txFilters.from||t.date>=txFilters.from)&&(!txFilters.to||t.date<=txFilters.to)&&(!txFilters.query||(t.title||'').toLowerCase().includes(txFilters.query.toLowerCase())||(t.note||'').toLowerCase().includes(txFilters.query.toLowerCase()))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));let todayExp=list.filter(x=>x.type==='expense'&&(x.date||'')===today()).reduce((a,x)=>a+Number(x.amount||0),0);let todayInc=list.filter(x=>x.type==='income'&&(x.date||'')===today()).reduce((a,x)=>a+Number(x.amount||0),0);return `<div class="row between wrap"><div class="muted">عرض ${list.length} من ${s.transactions.length} حركة</div><button class="btn primary" data-action="new-tx">＋ إضافة حركة</button></div><div class="card section"><div class="row between wrap"><b>📅 مصاريف النهارده (${fmtDate(today())})</b><span>مصاريف: <b class="negative">${money(todayExp)}</b> · دخل: <b class="positive">${money(todayInc)}</b></span></div></div><div class="row wrap section"><button class="btn ${txView==='list'?'primary':''}" id="txViewListBtn">📋 عرض قايمة</button><button class="btn ${txView==='daily'?'primary':''}" id="txViewDailyBtn">📅 عرض يومي</button></div><details class="card section" id="txFilterBox"><summary style="cursor:pointer;font-weight:800;padding:6px 0;list-style:none">🔎 فلتر الحركات <span class="muted tiny">— دوس تفتح</span></summary><div class="form-grid"><label>بحث<input id="txFilterQuery" class="field" placeholder="ابحث في البيان أو الملاحظات" value="${esc(txFilters.query)}"></label><label>نوع الحركة<select id="txFilterType" class="field">${[['all','كل الأنواع'],['income','دخل'],['expense','مصروف'],['transfer','تحويل']].map(x=>`<option value="${x[0]}" ${txFilters.type===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label><label>المحفظة<select id="txFilterWallet" class="field"><option value="all">كل المحافظ</option>${s.wallets.map(w=>`<option value="${w.id}" ${txFilters.wallet===w.id?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label><label>التصنيف<select id="txFilterCategory" class="field"><option value="all">كل التصنيفات</option>${cats.map(c=>`<option value="${esc(c)}" ${txFilters.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>من تاريخ<input id="txFilterFrom" class="field" type="date" value="${txFilters.from}"></label><label>إلى تاريخ<input id="txFilterTo" class="field" type="date" value="${txFilters.to}"></label></div><div class="row wrap section"><button class="btn" id="clearTxFilters">مسح الفلاتر</button><button class="btn" id="exportFilteredCSV">تصدير النتائج CSV</button></div></details><div class="card section" style="${txView==='daily'?'display:none':''}"><div class="tx-cards">${list.length?list.map(t=>`<div class="tx-card"><div class="row between"><b class="${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${money(t.amount,t.currency)}</b><span class="tx-date">${fmtDate(t.date)}</span></div><div class="row between" style="margin-top:6px;gap:8px"><span class="tx-title">${esc(t.title||t.category||'—')}</span><span class="pill">${t.type==='income'?'دخل':t.type==='expense'?'مصروف':'تحويل'} · ${esc(t.category||'—')}</span></div><div class="row" style="gap:6px;margin-top:8px"><button class="btn small" data-edit-tx="${t.id}">تعديل</button><button class="btn small danger" data-delete-tx="${t.id}">حذف</button></div></div>`).join(''):empty('لا توجد حركات مطابقة للفلاتر')}</div><div class="table-wrap tx-wide">${list.length?`<table><thead><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>التصنيف</th><th>المبلغ</th><th></th></tr></thead><tbody>${list.map(t=>`<tr><td>${fmtDate(t.date)}</td><td>${esc(t.title)}${t.split?`<small class="mfa-split-line">${esc(t.split)}</small>`:''}</td><td>${t.type==='income'?'دخل':t.type==='expense'?'مصروف':'تحويل'}</td><td>${esc(t.category||'—')}</td><td class="${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${money(t.amount,t.currency)}</td><td><div class="row wrap"><button class="btn small" data-edit-tx="${t.id}">تعديل</button><button class="btn small danger" data-delete-tx="${t.id}">حذف</button></div></td></tr>`).join('')}</tbody></table>`:empty('لا توجد حركات مطابقة للفلاتر')}</div></div>${txView==='daily'?dailyCards(list):''}`}
function arFreq(v){ var x=String(v||'').trim().toLowerCase();
  if(x==='monthly'||x==='شهري') return 'شهري';
  if(x==='weekly'||x==='أسبوعي') return 'أسبوعي';
  if(x==='daily'||x==='يومي') return 'يومي';
  if(x==='yearly'||x==='annual'||x==='سنوي') return 'سنوي';
  if(x==='quarterly'||x==='ربع سنوي') return 'ربع سنوي';
  return String(v||'شهري'); }
function arKind(v){ var x=String(v||'').trim().toLowerCase();
  if(x==='cash'||x==='نقدي'||x==='') return 'نقدي';
  if(x==='bank'||x==='بنك') return 'حساب بنكي';
  if(x==='savings'||x==='توفير') return 'توفير';
  if(x==='card'||x==='بطاقة') return 'بطاقة';
  if(x==='wallet'||x==='محفظة') return 'محفظة إلكترونية';
  return String(v||'حساب'); }
function wallets(s){return `<div class="row between wrap"><span class="muted">الرصيد الإجمالي: ${money(totalBase(s))}</span><button class="btn primary" data-action="new-wallet">＋ إضافة محفظة</button></div><div class="grid section">${s.wallets.map(w=>`<div class="card"><div class="row between"><b>${esc(w.name)}</b><span class="pill">${esc(w.currency)}</span></div><div class="stat-value">${money(walletBalance(s,w),w.currency)}</div><div class="muted tiny">${esc(arKind(w.kind))}</div><div class="row wrap" style="margin-top:12px"><button class="btn small" data-edit-wallet="${w.id}">تعديل</button><button class="btn small" data-transfer="${w.id}">تحويل</button><button class="btn small danger" data-delete-wallet="${w.id}">حذف</button></div></div>`).join('')}</div>${loansCard(s)}<div class="card section"><h3>ملاحظة عن العملات</h3><p class="muted">كل محفظة تحتفظ برصيدها بعملتها. أسعار التحويل الحالية تُدخل يدويًا من الإعدادات، ولا يتم جلب أسعار حية في ملف HTML المستقل.</p></div>`}
function loansCard(s){
  var L=(s.loans||[]).filter(function(x){ return x && !x.settled; });
  var tot=L.reduce(function(a,x){ return a+(Number(x.amount)||0); },0);
  var rows=L.length?L.map(function(x){
    var due=x.due?(' · مستحقة '+esc(String(x.due))):'';
    return '<div class="item"><div class="item-main"><b>'+esc(x.person||'حد')+'</b>'
      +'<small>'+money(x.amount,x.currency||'EGP')+due+(x.note?(' · '+esc(String(x.note))):'')+'</small></div>'
      +'<div class="row"><button class="btn small primary" data-loan-settle="'+x.id+'" onclick="__mfaLoanSettle(\''+x.id+'\')">استلمتها</button>'
      +'<button class="btn small danger" onclick="__mfaLoanDel(\''+x.id+'\')">×</button></div></div>';
  }).join(''):'<div class="muted tiny" style="padding:8px 0">مفيش حد عليك فلوس ليه لحد دلوقتي.</div>';
  return '<div class="card section" style="border-color:#f5c76a"><div class="row between wrap"><h3 style="margin:0">فلوس عند الناس</h3>'
    +'<span class="pill gold">'+money(tot)+'</span></div>'
    +'<p class="muted tiny" style="margin:6px 0 8px">اللي انت سلفته لحد ولسه مرجعش. لما تستلمه، اضغط «استلمتها» وهي تتسجل دخل في المحفظة.</p>'
    +'<div class="list">'+rows+'</div>'
    +'<button class="btn small primary" style="margin-top:8px" onclick="__mfaLoanNew()">＋ سلفة جديدة</button></div>';
}
window.__mfaLoanNew=function(){
  var s=current();
  window.__mfaLoanNonce='loan'+Date.now()+Math.random().toString(36).slice(2,7);
  simpleModal('سلفة جديدة','<div class="form-grid">'
    +field('اسم الشخص','loanPerson','مثال: محمد')
    +field('المبلغ','loanAmount','0','number')
    +field('التاريخ','loanDate',(typeof today==='function'?today():new Date().toISOString().slice(0,10)),'date')
    +field('مفروض ترجع امتى (اختياري)','loanDue','','date')
    +field('ملاحظة (اختياري)','loanNote','مثال: سلفة شهر')
    +'</div><button id="saveSimple" class="btn primary section">حفظ</button>',function(){
      /* ضغطة واحدة = سلفة واحدة: بنقفل الشيت الأول وبعدين بنكتب، ومفتاح ثابت بيمنع التكرار */
      if(window.__mfaLoanBusy) return;
      var person=document.getElementById('loanPerson').value.trim();
      var amount=numv('loanAmount');
      if(!person||!(amount>0)) return toast('اكتب اسم الشخص ومبلغ السلفة (رقم زي 1500)');
      window.__mfaLoanBusy=true;
      try{ closeModal(); }catch(e){}
      s.loans=s.loans||[];
      if(!s.loans.some(function(l){ return l&&l.id===window.__mfaLoanNonce; })){
        s.loans.push({id:window.__mfaLoanNonce||uid(),person:person,amount:amount,currency:'EGP',
          date:document.getElementById('loanDate')?document.getElementById('loanDate').value||'':(typeof today==='function'?today():''),
          due:document.getElementById('loanDue')?document.getElementById('loanDue').value||'':'',
          note:document.getElementById('loanNote')?document.getElementById('loanNote').value.trim():'',settled:false});
      }
      persist(); render(); toast('اتسجلت السلفة ✅');
      setTimeout(function(){ window.__mfaLoanBusy=false; window.__mfaLoanNonce=null; },600);
    });
};
window.__mfaLoanSettle=function(id){
  var s=current(); var x=(s.loans||[]).filter(function(y){ return y.id===id; })[0]; if(!x) return;
  /* ضغطة تانية على نفس الزرار مش بتسجل دخل تاني: القفل ده بيتحط قبل أي كتابة */
  if(x.settled) return toast('السلفة دي متسجلة خلاص ✅');
  var lockKey='__mfaLoanLock_'+id;
  if(window[lockKey]) return;
  var w=(s.wallets||[])[0]; if(!w) return toast('ضيف محفظة الأول');
  window[lockKey]=true;
  var btns=document.querySelectorAll('[data-loan-settle="'+id+'"]');
  [].forEach.call(btns,function(b){ b.disabled=true; b.style.pointerEvents='none'; b.textContent='بتتسجل…'; });
  var txId='loansettle-'+id;
  x.settled=true; x.settledAt=(typeof today==='function'?today():'');
  x.settleTxId=txId;
  s.transactions=s.transactions||[];
  if(!s.transactions.some(function(t){ return t&&t.id===txId; })){
    s.transactions.push({id:txId,type:'income',amount:Number(x.amount)||0,walletId:w.id,
      date:(typeof today==='function'?today():new Date().toISOString().slice(0,10)),
      title:'استرداد سلفة من '+(x.person||''),category:'سلف',byName:(db.profile&&db.profile.name)||''});
  }
  try{ persist(); }catch(e){}
  try{ render(); }catch(e){}
  toast('اتسجلت دخل في '+w.name+' ✅');
};
window.__mfaLoanDel=function(id){
  var s=current(); s.loans=(s.loans||[]).filter(function(y){ return y.id!==id; });
  persist(); render();
};
function budgets(s){
 const month=budgetMonth||monthKey();
 const expenseFor=(category,key)=>window.MfaFinance.budgetSpent(s,category,key,_rates(),db?.settings?.baseCurrency||'EGP');
 const shiftMonth=(key,delta)=>{let [y,m]=key.split('-').map(Number),d=new Date(y,m-1+delta,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
 let totalLimit=0,totalUsed=0,alerts=0;
 const cards=s.budgets.filter(b=>{const _st=String(b.startMonth||'').slice(0,7);return !_st||_st<=month;}).map(b=>{
  let used=expenseFor(b.category,month),carry=0;
  if(b.carryForward){let first=b.startMonth||monthKey();for(let k=first;k<month;k=shiftMonth(k,1)){carry+=Number(b.limit||0)-expenseFor(b.category,k);if(k===shiftMonth(month,-1))break;} }
  let available=Math.max(0,Number(b.limit||0)+carry),pct=available?used/available*100:(used?100:0),remaining=available-used;
  totalLimit+=available;totalUsed+=used;if(pct>=80)alerts++;
  let status=pct>=100?'تم تجاوز الميزانية':pct>=80?'اقتربت من الحد':'ضمن الميزانية';
  return `<div class="card"><div class="row between"><b>${esc(b.category)}</b><span class="pill ${pct>=100?'red':pct>=80?'gold':'green'}">${pct.toFixed(0)}%</span></div><div class="stat-value">${money(used)} <small class="muted">/ ${money(available)}</small></div><div class="progress"><i style="width:${Math.min(100,pct)}%;${pct>=80?'background:var(--red)':''}"></i></div><div class="row between wrap"><small class="${remaining<0?'negative':'muted'}">${remaining>=0?'المتاح '+money(remaining):'تجاوز '+money(-remaining)}</small><span class="tiny ${pct>=80?'negative':'muted'}">${status}</span></div><div class="row between wrap section"><small class="muted">الحد الأصلي ${money(b.limit)}${b.carryForward?' · رصيد مرحّل '+money(carry):''}</small><div class="row"><button class="btn small" data-edit-budget="${b.id}">تعديل</button><button class="btn small danger" data-delete-budget="${b.id}">حذف</button></div></div></div>`;
 }).join('');
 return `<div class="row between wrap"><span class="muted">حدود التصنيفات الشهرية — كل تصنيف لوحده، غير حدود البيت اللي فوق</span><button class="btn primary" data-action="new-budget">＋ ميزانية</button></div><div class="card section"><div class="form-grid"><label>الشهر المراد مراجعته<input class="field" id="budgetMonth" type="month" value="${esc(month)}"></label><div class="muted tiny" style="align-self:end">يتم احتساب المصروفات المسجلة فقط، وتحويل العملات إلى العملة الأساسية.</div></div></div><div class="grid three section">${stat('إجمالي الحدود المتاحة',money(totalLimit),month)}${stat('إجمالي المصروف',money(totalUsed),'في التصنيفات التي لها ميزانيات','negative')}${stat('تنبيهات الميزانية',String(alerts), 'عند استهلاك 80% أو أكثر',alerts?'negative':'')}</div>${alerts?`<div class="card section"><b class="negative">تنبيه:</b> لديك ${alerts} ميزانية وصلت إلى 80% أو تجاوزتها. راجع المصروفات قبل إتمام مشتريات إضافية.</div>`:''}<div class="grid two section">${cards||empty('أضف ميزانية لتحديد حد الإنفاق لكل تصنيف')}</div><p class="muted tiny section">ترحيل الرصيد اختياري لكل ميزانية: يُضاف فائض الشهر السابق إلى حد الشهر التالي، ويُخصم منه التجاوز السابق. لا يتم إنشاء حركات مالية تلقائيًا.</p>`
}
function bills(s){return `<div class="row between wrap"><span class="muted">التزاماتك ومواعيد السداد - لو فاتورة متسددتش، هتلاقي تنبيه في الرئيسية قبل ميعادها بـ 3 أيام.</span><button class="btn primary" data-action="new-bill">＋ التزام جديد</button></div><div class="card section"><div class="list">${s.bills.map(b=>`<div class="item"><div class="item-main"><b>${esc(b.name)}</b><small>استحقاق: يوم ${b.day} من الشهر · ${esc(arFreq(b.frequency))}</small><small>${b.paidMonth===monthKey()?'تم السداد هذا الشهر':'لم يسدد هذا الشهر'}</small></div><div class="row"><b>${money(b.amount,b.currency)}</b><button class="btn small ${b.paidMonth===monthKey()?'':'primary'}" data-pay-bill="${b.id}">${b.paidMonth===monthKey()?'تم':'تسجيل السداد'}</button><button class="btn small" onclick="downloadICS('${b.id}')">📅 تقويم</button><button class="btn small ${((db.alarms||[]).indexOf(b.id)>=0)?'primary':''}" onclick="toggleBillAlarm('${b.id}')">${((db.alarms||[]).indexOf(b.id)>=0)?'⏰ المنبه شغال':'⏰ منبه'}</button><button class="btn small danger" data-delete-bill="${b.id}">×</button></div></div>`).join('')||empty('لا توجد التزامات مسجلة')}</div></div>${recurringSection(s)}`}
function goalCard(g){let s=current(),target=Number(g.target)||0,saved=Number(g.saved)||0,p=target>0?Math.min(100,100*saved/target):0,remaining=Math.max(0,target-saved);let savW=s.wallets.find(w=>w.id===g.savingsWalletId);let savBal=savW?walletBalance(s,savW):saved;let srcW=s.wallets.find(w=>w.id===g.sourceWalletId);return `<div class="card"><div class="row between"><b>${esc(g.name)}</b><span class="pill">${p.toFixed(0)}%</span></div><div class="progress"><i style="width:${p}%"></i></div><div class="row between"><small class="muted">${money(saved)} من ${money(target)}</small><b>${remaining?`متبقي ${money(remaining)}`:'تم تحقيق الهدف 🎉'}</b></div>${g.date?`<small class="muted">التاريخ المستهدف: ${fmtDate(g.date)}</small>`:''}<div class="muted tiny section" style="line-height:1.8">💰 محفظة الادخار: <b>${esc(savW?.name||'لم تنشأ بعد')}</b> - الرصيد: ${money(savBal)}<br>🏦 المصدر: ${esc(srcW?.name||'غير محدد')}</div><div class="row wrap section"><button class="btn small primary" data-add-goal="${g.id}" ${remaining<=0?'disabled':''}>＋ ادخار</button><button class="btn small" style="background:#f5c76a20;color:var(--gold);border-color:#f5c76a55" data-withdraw-goal="${g.id}" ${saved<=0?'disabled':''}>↩ سحب من الهدف</button><button class="btn small" data-edit-goal="${g.id}">تعديل</button><button class="btn small danger" data-delete-goal="${g.id}">حذف</button></div><small class="muted tiny">السحب يرجع الفلوس لمحفظتك كتحويل عكسي، وينقص من الهدف، ولا يُحتسب دخلاً.</small></div>`}

function emergencyFundData(s){ return window.MfaInsights.emergencyTarget(s,db.settings.rates||{},db.settings.baseCurrency||'EGP'); }
function emergencyFundCard(s){ var d=emergencyFundData(s); var p=d.target>0?Math.min(100,100*d.saved/d.target):0; return `<div class="card section" style="border:2px solid #f5c76a"><div class="row between wrap"><div><h3 style="margin:0">🛟 صندوق الطوارئ</h3><p class="muted tiny" style="margin:4px 0 0">هدفك = متوسط مصروف الشهر × ${d.months} شهور — ${d.avg>0?('متوسط مصروف الشهر: '+money(d.avg)):'سجّل مصاريف عشان نحسب هدفك تلقائي'}</p></div><span class="pill gold">${p.toFixed(0)}%</span></div><div class="progress" style="margin:12px 0"><i style="width:${p}%"></i></div><div class="row between"><small class="muted">${money(d.saved)} من ${money(d.target)}</small><b>${d.target-d.saved>0?('متبقي '+money(d.target-d.saved)):'مكتمل 🎉'}</b></div><div class="row wrap section"><label style="flex:1">عدد شهور التغطية: <b>${d.months}</b><input type="range" min="3" max="6" step="1" value="${d.months}" oninput="setEmergencyMonths(this.value)" style="width:100%"></label></div><div class="row wrap"><button class="btn primary" onclick="addEmergencyAmount()">＋ أضف مبلغ</button><button class="btn" onclick="withdrawEmergencyAmount()">↩ اسحب مبلغ</button></div></div>`; }
function setEmergencyMonths(v){ var s=current(); s.emergencyFund=s.emergencyFund||{months:6,saved:0}; s.emergencyFund.months=Number(v)||6; persist(); render(); }
function addEmergencyAmount(){ var s=current(); var savWallet=ensureSavingsWallet(s,'صندوق الطوارئ'); var walletOpts=s.wallets.filter(function(w){return !w.isSavings;}).map(function(w){return [w.id, w.name+' - الرصيد: '+money(walletBalance(s,w),w.currency)];}); if(!walletOpts.length) return toast('أضف محفظة أولاً'); simpleModal('إضافة لصندوق الطوارئ', `<p class="muted">المدخر حالياً: <b>${money((s.emergencyFund&&s.emergencyFund.saved)||0)}</b><br>محفظة الادخار: <b>${esc(savWallet.name)}</b></p><label>من محفظة المصدر${selectField('','emFromWallet',walletOpts)}</label><label class="section">المبلغ${field('','emAdd','0','number')}</label><p class="muted tiny">سيتم خصم المبلغ من محفظة المصدر وإضافته لمحفظة ادخار الطوارئ كتحويل داخلي — مش مصروف.</p><button id="saveSimple" class="btn primary section">تأكيد</button>`, function(){ var v=numv('emAdd')||0; var fromId=$('emFromWallet').value; var fromW=s.wallets.find(function(w){return w.id===fromId;}); if(!fromW||v<=0) return toast('اكتب مبلغ صحيح'); if(walletBalance(s,fromW)<v) return toast('رصيد المحفظة غير كافٍ'); s.emergencyFund=s.emergencyFund||{months:6,saved:0}; s.emergencyFund.saved=(Number(s.emergencyFund.saved)||0)+v; s.transactions.push({id:uid(),type:'transfer',title:'ادخار لصندوق الطوارئ',category:'ادخار - طوارئ',amount:v,currency:fromW.currency||'EGP',walletId:fromW.id,toWalletId:savWallet.id,date:today(),note:'تحويل داخلي لصندوق الطوارئ'}); closeModal(); persist(); toast('تم ✅ أضفت '+money(v)+' لصندوق الطوارئ'); }); }
function withdrawEmergencyAmount(){ var s=current(); var savWallet=ensureSavingsWallet(s,'صندوق الطوارئ'); var saved=Number((s.emergencyFund&&s.emergencyFund.saved)||0); var savBal=walletBalance(s,savWallet); var maxW=Math.min(saved,savBal); if(maxW<=0) return toast('لا يوجد رصيد قابل للسحب في صندوق الطوارئ'); var destOpts=s.wallets.filter(function(w){return !w.isSavings;}).map(function(w){return [w.id, w.name+' - الرصيد: '+money(walletBalance(s,w),w.currency)];}); simpleModal('سحب من صندوق الطوارئ', `<p class="muted">المدخر: <b>${money(saved)}</b> — أقصى سحب: <b>${money(maxW)}</b></p><label>إلى محفظة${selectField('','emToWallet',destOpts)}</label><label class="section">المبلغ${field('','emWithdraw','0','number')}</label><label class="section">السبب (اختياري)${field('','emReason','مثال: طوارئ / مصاريف مستعجلة')}</label><p class="muted tiny">تحويل عكسي — مش دخل، وصافي ثروتك مش هيتغير.</p><button id="saveSimple" class="btn primary section">تأكيد السحب</button>`, function(){ var v=numv('emWithdraw')||0; var toId=$('emToWallet').value; var toW=s.wallets.find(function(w){return w.id===toId;}); if(!toW||v<=0||v>maxW) return toast('اكتب مبلغ صحيح (أقصى '+money(maxW)+')'); s.emergencyFund.saved=Math.max(0,saved-v); s.transactions.push({id:uid(),type:'transfer',title:'سحب من صندوق الطوارئ',category:'سحب - طوارئ',amount:v,currency:toW.currency||'EGP',walletId:savWallet.id,toWalletId:toW.id,date:today(),note:'سحب طوارئ: '+($('emReason').value||'')}); closeModal(); persist(); toast('تم ✅ سحبت '+money(v)+' من صندوق الطوارئ'); }); }
function goals(s){/* 3.2: Goals are linked to wallets via transfer transactions */return emergencyFundCard(s)+`<div class="row between wrap"><span class="muted">خططك وأهدافك المستقبلية</span><button class="btn primary" data-action="new-goal">＋ هدف جديد</button></div><div class="grid two section">${s.goals.map(goalCard).join('')||empty('أضف هدفًا مثل شراء سيارة أو عقار أو صندوق طوارئ')}</div>`}
function assetKindOf(a){let k=(a&&a.kind)||'';if(k)return k;let n=String((a&&a.name)||'')+' '+String((a&&a.note)||'');if(Number(a&&a.grams)>0||/ذهب|جرام|عيار|gold/i.test(n))return 'gold';if(Number(a&&a.area)>0||/عقار|أرض|ارض|شقة|فيلا|أرضي|property|land/i.test(n))return 'property';if(/سيارة|عربية|موتوسيكل|لوحة|plate|car|vehicle/i.test(n))return 'vehicle';if(/سهم|أسهم|اسهم|استثمار|صندوق|investment|stock/i.test(n))return 'investment';return 'other';}
function assets(s){let av=sum(s.assets,a=>a.value),cost=sum(s.assets,a=>a.cost),lv=sum(s.liabilities,a=>a.balance),bal=totalBase(s),net=bal+av-lv;let gold=s.assets.filter(a=>assetKindOf(a)==='gold');let prop=s.assets.filter(a=>assetKindOf(a)==='property');let veh=s.assets.filter(a=>assetKindOf(a)==='vehicle');let inv=s.assets.filter(a=>assetKindOf(a)==='investment');let oth=s.assets.filter(a=>assetKindOf(a)==='other');let savingsWallets=s.wallets.filter(w=>w.isSavings||w.type==='savings');let savingsBal=sum(savingsWallets,w=>walletBalance(s,w));let cashWallets=s.wallets.filter(w=>!(w.isSavings||w.type==='savings'));let cashBal=sum(cashWallets,w=>walletBalance(s,w));let goldVal=sum(gold,a=>a.value);return `<div class="card section" style="border-color:#f5c76a;background:linear-gradient(135deg,#121d30,#1a2a1a)"><div class="row between wrap"><div><h2 style="margin:0">💰 ثروتي = ${money(net)}</h2><p class="muted" style="margin:6px 0 0">صافي ثروتك = كل اللي ليك - كل اللي عليك</p></div><span class="pill gold" style="font-size:13px;padding:8px 14px">صافي الثروة</span></div><div class="grid" style="margin-top:16px">${stat('💵 فلوسي في المحافظ',money(bal),'كاش + ادخار - ' + money(cashBal) + ' كاش + ' + money(savingsBal) + ' ادخار')}${stat('🏠 ممتلكاتي',money(av),'ذهب + عقارات + سيارة + استثمار')}${stat('💳 اللي عليا (ديون)',money(lv),'لازم تتسدد','negative')}${stat('📈 مكسب الممتلكات',money(av-cost),'القيمة الحالية - سعر الشراء', av-cost>=0?'positive':'negative')}</div><div style="background:var(--panel2);border-radius:12px;padding:14px;margin-top:14px"><div class="row between"><b>المعادلة:</b><span class="muted tiny">${money(bal)} محافظ + ${money(av)} ممتلكات - ${money(lv)} ديون = <b style="color:var(--green)">${money(net)}</b></span></div><div class="progress" style="margin-top:10px"><i style="width:${net>0?Math.min(100, bal/Math.max(1,bal+av)*100):0}%"></i></div><small class="muted">كل ما تسدد دين أو تدخر لهدف أو تشتري أصل سعره بيزيد، ثروتك بتزيد. كل ما تصرف مصروف، ثروتك بتقل.</small></div></div>
<div class="grid two section"><div class="card"><div class="section-head" style="margin:0 0 12px"><h3>🏠 ممتلكاتي - بالتفصيل</h3><button class="btn small primary" data-action="new-asset">＋ أصل جديد</button></div>
<div class="muted tiny" style="margin-bottom:10px">💛 ذهب: ${money(sum(gold,a=>a.value))} - عدد: ${gold.length} | 🏠 عقارات / أراضي: ${money(sum(prop,a=>a.value))} | 🚗 سيارات: ${money(sum(veh,a=>a.value))} | 📈 استثمار: ${money(sum(inv,a=>a.value))} | 📦 أخرى: ${money(sum(oth,a=>a.value))}</div>
<div class="list">${s.assets.map(a=>{let diff=Number(a.value||0)-Number(a.cost||0);let pct=a.cost?((diff/a.cost*100).toFixed(1))+'%':'';let _k=assetKindOf(a);let icon=_k==='gold'?'💛':_k==='property'?'🏠':_k==='vehicle'?'🚗':_k==='investment'?'📈':'📦';return `<div class="item"><div class="item-main"><b>${icon} ${esc(a.name)}</b><small>شراء: ${money(a.cost)} · حالي: ${money(a.value)} · <span class="${diff>=0?'positive':'negative'}">${diff>=0?'ربح':'خسارة'} ${money(diff)} (${pct})</span></small>${_k==='gold'?`<small class="muted">سعر جرام الذهب 21 اليوم (من الإعدادات): ${money(db.settings.gold21)} / جرام</small>`:''}</div><div class="row"><b>${money(a.value)}</b><button class="btn small danger" data-delete-asset="${a.id}">×</button></div></div>`}).join('')||empty('لا توجد ممتلكات بعد - ضيف ذهب / عقار / أرض / سيارة')}</div>
<div class="card section"><h3>⚡ أضف بسرعة</h3><div class="row wrap"><button class="btn" data-action="new-asset">💛 ذهب</button><button class="btn" data-action="new-asset">🏠 عقار / أرض</button><button class="btn" data-action="new-asset">🚗 سيارة</button></div><p class="muted tiny">لما تضيف أصل، اكتب سعر الشراء والسعر الحالي، والتطبيق هيحسبلك الربح / الخسارة لوحده.</p></div></div>
<div class="card"><div class="section-head" style="margin:0 0 12px"><h3>💳 الديون والالتزامات - اللي عليا</h3><button class="btn small primary" data-action="new-liability">＋ دين جديد</button></div><div class="list">${s.liabilities.map(a=>{let paid=sum(s.transactions.filter(t=>t.liabilityId===a.id),t=>t.amount);return `<div class="item"><div class="item-main"><b>${esc(a.name)}</b><small>${esc(a.kind||'دين')} · إجمالي ما تم سداده: ${money(paid)}</small>${a.dueDate?'<small>📅 ميعاد السداد: '+esc(a.dueDate)+'</small>':''}<small>الرصيد المتبقي: ${money(a.balance)} - لما تسدد، بيتخصم من محفظتك ويقل الدين</small></div><div class="row wrap"><b class="negative">${money(a.balance)}</b><button class="btn small primary" data-pay-liability="${a.id}">سداد جزئي</button><button class="btn small danger" data-delete-liability="${a.id}">×</button></div></div>`}).join('')||empty('لا توجد ديون - الحمد لله 🎉')}</div><div class="card section" style="background:var(--panel2)"><h3>💰 محافظ الادخار - جزء من ثروتك</h3><div class="list">${savingsWallets.map(w=>`<div class="item"><div class="item-main"><b>${esc(w.name)}</b><small>محفظة ادخار مربوطة بهدف - فلوسك لسه بتاعتك، مش مصروف</small></div><b>${money(walletBalance(s,w))}</b></div>`).join('')||empty('لا توجد محافظ ادخار - اعمل هدف وهتتعمل لوحدها')}</div><p class="muted tiny">محافظ الادخار محسوبة جوه "فلوسي في المحافظ" فوق، فصافي ثروتك مظبوط.</p></div></div></div>`}
function reports(s){
 const now=new Date(),year=now.getFullYear(),cur=monthKey();
 const monthStats=key=>{let ts=s.transactions.filter(t=>t.date?.startsWith(key)&&!t.transfer);return {income:sum(ts.filter(t=>t.type==='income'),t=>toBase(t.amount,t.currency)),expense:sum(ts.filter(t=>t.type==='expense'),t=>toBase(t.amount,t.currency))}};
 let months=[];for(let i=11;i>=0;i--){let d=new Date(year,now.getMonth()-i,1),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');months.push({key,...monthStats(key)})}
 let max=Math.max(1,...months.flatMap(x=>[x.income,x.expense]));let all=txTotals(s),currentMonth=monthStats(cur),prevDate=new Date(now.getFullYear(),now.getMonth()-1,1),prevKey=prevDate.getFullYear()+'-'+String(prevDate.getMonth()+1).padStart(2,'0'),prev=monthStats(prevKey);
 let ytd=s.transactions.filter(t=>t.date?.startsWith(String(year))&&!t.transfer),ytdIncome=sum(ytd.filter(t=>t.type==='income'),t=>toBase(t.amount,t.currency)),ytdExpense=sum(ytd.filter(t=>t.type==='expense'),t=>toBase(t.amount,t.currency));
 let cats={};s.transactions.filter(t=>t.type==='expense'&&!t.transfer&&t.date?.startsWith(cur)).forEach(t=>{let k=t.category||'أخرى';cats[k]=(cats[k]||0)+toBase(t.amount,t.currency)});
 let top=Object.entries(cats).sort((a,b)=>b[1]-a[1]),catTotal=sum(top,x=>x[1]),topMax=Math.max(1,...top.map(x=>x[1]));
 const delta=(a,b)=>b===0?(a===0?'—':'جديد'):((a-b)/b*100).toFixed(1)+'%';
 return `<div class="grid">${stat('إجمالي الدخل المسجل',money(all.income),'كل الفترات','positive')}${stat('إجمالي المصروفات',money(all.expense),'كل الفترات','negative')}${stat('صافي التدفق',money(all.income-all.expense),'الدخل − المصروف')}${stat('معدل الادخار',all.income?((all.income-all.expense)/all.income*100).toFixed(1)+'%':'—','تقريبي بناءً على الحركات')}</div>
 ${whoPaidCard(s)}
 <div class="card section"><div class="row between wrap"><div><h3>📄 التقرير السنوي</h3><p class="muted tiny">تقرير كامل للسنة - دخل / مصروف / ثروة / ممتلكات / ديون - جاهز للطباعة أو الحفظ PDF</p></div><button class="btn primary" onclick="printAnnualReport()">📄 فتح التقرير السنوي + طباعة</button></div></div><div class="section-head"><h2>مقارنة الشهر الحالي بالسابق</h2><span class="pill">${cur}</span></div><div class="grid two"><div class="card"><h3>الدخل</h3><div class="row between"><b class="positive">${money(currentMonth.income)}</b><span class="muted tiny">السابق: ${money(prev.income)}</span></div><div class="progress"><i style="width:${Math.min(100,currentMonth.income/Math.max(1,currentMonth.income,prev.income)*100)}%"></i></div><small class="muted">التغير: ${delta(currentMonth.income,prev.income)}</small></div><div class="card"><h3>المصروفات</h3><div class="row between"><b class="negative">${money(currentMonth.expense)}</b><span class="muted tiny">السابق: ${money(prev.expense)}</span></div><div class="progress"><i style="width:${Math.min(100,currentMonth.expense/Math.max(1,currentMonth.expense,prev.expense)*100)}%;background:var(--red)"></i></div><small class="muted">التغير: ${delta(currentMonth.expense,prev.expense)} ${currentMonth.expense>prev.expense?' – المصروفات زادت':currentMonth.expense<prev.expense?' – المصروفات انخفضت':''}</small></div></div>
 <div class="grid section">${stat('دخل منذ بداية السنة',money(ytdIncome),String(year),'positive')}${stat('مصروف منذ بداية السنة',money(ytdExpense),String(year),'negative')}${stat('صافي السنة حتى الآن',money(ytdIncome-ytdExpense),'دخل السنة − مصروفها')}${stat('إجمالي مصروف الشهر',money(currentMonth.expense),'الحركات المسجلة فقط')}</div>
 <div class="card section"><div class="row between wrap"><h3>الدخل والمصروفات – آخر 12 شهرًا</h3><button class="btn" id="exportReportCSV">تصدير التقرير السنوي CSV</button></div><div class="chart">${months.map(m=>`<div class="bar-col"><div style="display:flex;align-items:end;justify-content:center;gap:3px;height:125px"><i title="دخل ${m.income}" style="height:${m.income/max*100}%;width:35%;background:var(--green)"></i><i title="مصروف ${m.expense}" style="height:${m.expense/max*100}%;width:35%;background:var(--red)"></i></div><small>${m.key.slice(5)}</small></div>`).join('')}</div><div class="row wrap tiny muted"><span>🟩 الدخل</span><span>🟥 المصروف</span></div></div>
 <div class="grid two section"><div class="card"><h3>أكبر بنود الإنفاق – الشهر الحالي</h3>${top.length?top.slice(0,8).map(([k,v])=>`<div style="padding:7px 0"><div class="row between"><span>${esc(k)}</span><b>${money(v)}</b></div><div class="progress"><i style="width:${v/topMax*100}%;background:var(--red)"></i></div><small class="muted">${catTotal?(v/catTotal*100).toFixed(1):0}% من مصروف الشهر</small></div>`).join(''):empty('لا توجد مصروفات مسجلة هذا الشهر')}</div><div class="card"><h3>ملخص التدفق النقدي</h3><div class="list"><div class="item"><span>دخل الشهر</span><b class="positive">${money(currentMonth.income)}</b></div><div class="item"><span>مصروف الشهر</span><b class="negative">${money(currentMonth.expense)}</b></div><div class="item"><span>صافي التدفق</span><b>${money(currentMonth.income-currentMonth.expense)}</b></div><div class="item"><span>نسبة الادخار</span><b>${currentMonth.income?((currentMonth.income-currentMonth.expense)/currentMonth.income*100).toFixed(1)+'%':'—'}</b></div></div><p class="tiny muted">النسب محسوبة من الحركات المسجلة فقط، ولا تشمل أي دخل أو مصروف لم يتم إدخاله.</p></div></div>`;
}
function planner(s){let m=txTotals(s,'month'),income=Number(m.income),expense=Number(m.expense);let _r=window.MfaInsights.rule502030(income);return `<div class="grid two"><div class="card"><h3>📅 خطة السنة - هتحوش كام؟</h3><div class="form-grid"><label>دخلك الشهري المتوقع<input class="field" type="number" id="yearIncome" value="15000"></label><label>مصروفك الشهري المتوقع<input class="field" type="number" id="yearExpense" value="10000"></label><label>مصاريف سنوية (مدارس / اشتراكات)<input class="field" type="number" id="yearAnnual" value="36000"></label><label>توقع السنة<input class="field" id="yearResult" readonly></label></div><button class="btn primary section" onclick="calcYear()">احسب خطة السنة</button><small class="muted">المعادلة: (دخل - مصروف) × 12 - سنوي = اللي هتحوشه في السنة.</small></div><div class="card"><h3>💛 حاسبة الذهب</h3><div class="form-grid"><label>عدد الجرامات<input class="field" type="number" id="goldGrams" value="10"></label><label>سعر الجرام (من الإعدادات)<input class="field" type="number" id="goldPrice" value="${db.settings.gold21}"></label><label>القيمة الكلية<input class="field" id="goldTotal" readonly></label><label>عيار<input class="field" value="21" readonly></label></div><button class="btn primary section" onclick="calcGold()">احسب قيمة الذهب</button><small class="muted">غيّر سعر الجرام من الإعدادات، أو من هنا للحساب السريع.</small></div><div class="card"><h3>حاسبة الادخار لهدف</h3><div class="form-grid"><label>قيمة الهدف<input class="field" type="number" id="calcTarget" value="100000"></label><label>المدخر حاليًا<input class="field" type="number" id="calcSaved" value="0"></label><label>المدة بالشهور<input class="field" type="number" id="calcMonths" value="24"></label><label>ادخار شهري مطلوب<input class="field" id="calcResult" readonly></label></div><button class="btn primary section" id="calcBtn">احسب</button></div><div class="card"><h3>قاعدة توزيع الدخل 50/30/20</h3><p class="muted">توزيع إرشادي قابل للتعديل، وليس قاعدة إلزامية.</p><div class="list"><div class="item"><span>الاحتياجات الأساسية 50%</span><b>${money(_r.needs)}</b></div><div class="item"><span>الرغبات 30%</span><b>${money(_r.wants)}</b></div><div class="item"><span>الادخار وسداد الديون 20%</span><b>${money(_r.savings)}</b></div></div><p class="tiny muted">دخل الشهر المسجل: ${money(income)} · المصروف: ${money(expense)}</p></div></div><div class="card section"><h3>تقييم القدرة على القسط</h3><p class="muted">كمؤشر تخطيطي فقط، يفضل ألا يتجاوز مجموع الأقساط نسبة تحددها وفق دخلك والتزاماتك.</p><label style="max-width:300px">نسبة القسط من الدخل %<input id="installmentRate" class="field" type="number" value="30"></label><p id="installmentOutput" class="positive"></p></div><div class="card section"><h3>✉️ تخصيص تلقائي (envelope)</h3><div class="form-grid"><label>الدخل<input class="field" type="number" id="envIncome" value="15000"></label><label>احتياجات 50%<input class="field" id="envNeeds" readonly></label><label>رغبات 30%<input class="field" id="envWants" readonly></label><label>ادخار 20%<input class="field" id="envSave" readonly></label></div><button class="btn primary section" onclick="calcEnvelope()">احسب التخصيص</button></div><div class="card section"><h3>🔮 ماذا لو؟ (محاكاة)</h3><div class="form-grid"><label>تغيير الدخل %<input class="field" type="number" id="whatifIncome" value="0"></label><label>تغيير المصروف %<input class="field" type="number" id="whatifExpense" value="0"></label><label>النتيجة (سنوياً)<input class="field" id="whatifResult" readonly></label></div><button class="btn primary section" onclick="calcWhatIf()">احسب</button></div>`}
function assistant(s){let t=txTotals(s,'month'),bal=totalBase(s),net=bal+sum(s.assets,a=>a.value)-sum(s.liabilities,a=>a.balance);return `<div class="grid two"><div class="card"><h3>ملخص سريع</h3><div class="list"><div class="item"><span>دخل الشهر</span><b class="positive">${money(t.income)}</b></div><div class="item"><span>مصروف الشهر</span><b class="negative">${money(t.expense)}</b></div><div class="item"><span>رصيد المحافظ</span><b>${money(bal)}</b></div><div class="item"><span>صافي الثروة</span><b>${money(net)}</b></div></div></div><div class="card"><h3>اسأل المساعد المحلي</h3><p class="muted">جرّب: صرفت كام الشهر ده؟ / دخلي كام؟ / صافي ثروتي كام؟</p><div id="chatLog" class="list" style="max-height:260px;overflow:auto">${(s.chat||[]).slice(-10).map(c=>`<div class="item"><div class="item-main"><b>${esc(c.role)}</b><small>${esc(c.text)}</small></div></div>`).join('')||empty('ابدأ بسؤال عن بياناتك المسجلة')}</div><div class="row section"><input id="ask" class="field" placeholder="اكتب سؤالك"><button class="btn primary" id="askBtn">إرسال</button></div></div></div>`}

function applyBg(){var img=db.settings&&db.settings.bgImage;if(img){document.body.classList.add('has-bg');document.body.style.setProperty('--bg-img','url("'+img+'")');}else{document.body.classList.remove('has-bg');document.body.style.removeProperty('--bg-img');}}
function sendFamilyMsg(){let s=current();let inp=$('famInput');let txt=inp.value.trim();if(!txt)return;let who=db.profile.name||'أنت';s.familyChat=s.familyChat||[];s.familyChat.push({id:uid(),who,whoEmail:db.profile.email||'',photo:db.profile.photo||'',text:txt,time:new Date().toLocaleString('en-GB'),type:'text'});inp.value='';persist();let box=$('famBox');if(box)box.scrollTop=box.scrollHeight}
async function clearFamilyChat(){ let s=current(); if(!isOwner(s)){ toast('رب الأسرة بس اللي يقدر يمسح الشات'); return; } if(!(s.familyChat||[]).length){ toast('الشات فاضي أصلاً'); return; } if(!(await mfaConfirm('تمسح كل رسائل شات العائلة نهائيًا؟ مش هينفع ترجعها.',{title:'مسح شات العائلة',ok:'امسح',danger:true}))) return; pushUndo('شات العائلة قبل المسح'); s.familyChat=[]; persist(); render(); toast('تم مسح شات العائلة 🗑️'); } /* v1 - مسح الرسائل زي الواتس: امسح عندي / امسح للطرفين / امسح الشات كله */
function sendFamilyQuick(text){let s=current();s.familyChat=s.familyChat||[];s.familyChat.push({id:uid(),who:db.profile.name||'أنت',whoEmail:db.profile.email||'',text,time:new Date().toLocaleString('en-GB'),type:'text'});persist()}

function pruneStatuses(s){ var now=Date.now(); s.statuses=(s.statuses||[]).filter(function(st){ return now-(st.time||0) < 24*60*60*1000; }); }
function postStatus(){ var s=current(); simpleModal('📸 حالتك (24 ساعة)', `<label>اكتب حالتك${field('','statusText','مثال: ادخرنا 1000 جنيه الشهر ده 🎉')}</label><label class="section">إيموجي${selectField('','statusEmoji',[['💰','💰'],['🎉','🎉'],['🏠','🏠'],['📈','📈'],['❤️','❤️'],['🙏','🙏']])}</label><p class="muted tiny">حالتك هتظهر لأعضاء العائلة لمدة 24 ساعة.</p><button id="saveSimple" class="btn primary section">نشر الحالة</button>`, function(){ var txt=$('statusText').value.trim(); if(!txt) return toast('اكتب حالتك الأول'); pruneStatuses(s); s.statuses.push({id:uid(), email:db.profile.email||'', name:db.profile.name||'عضو', photo:db.profile.photo||'', text:txt, emoji:$('statusEmoji').value||'💰', time:Date.now()}); closeModal(); persist(); toast('تم نشر حالتك ✅'); }); }
function statusesStrip(s){ pruneStatuses(s); var list=s.statuses||[]; return `<div class="card section"><div class="row between"><h3 style="margin:0">📸 حالات العائلة</h3><button class="btn primary" onclick="postStatus()">＋ حالتك</button></div><div class="row wrap section">${list.length? list.map(function(st){ return `<button class="btn" onclick="viewStatus('${st.id}')" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 10px;min-width:70px"><img src="${esc(st.photo||'')}" onerror="this.style.display='none'" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:3px solid #f5c76a"><span style="font-size:20px">${esc(st.emoji||'💰')}</span><small style="max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.name||'عضو')}</small></button>`; }).join('') : '<p class="muted">لسه مفيش حالات — كون أول حالة 🎉</p>'}</div></div>`; }
function viewStatus(id){ var s=current(); var st=(s.statuses||[]).find(function(x){return x.id===id;}); if(!st) return; var mine=(st.email||'').toLowerCase()===(db.profile.email||'').toLowerCase(); simpleModal('حالة '+esc(st.name||'عضو'), `<div style="text-align:center"><div style="font-size:44px">${esc(st.emoji||'💰')}</div><p style="font-size:17px;margin:12px 0">${esc(st.text||'')}</p><small class="muted">${new Date(st.time||Date.now()).toLocaleString('en-GB')}</small></div>${mine?'<button id="saveSimple" class="btn danger section">حذف الحالة</button>':''}`, function(){ if(!mine) return closeModal(); s.statuses=(s.statuses||[]).filter(function(x){return x.id!==id;}); closeModal(); persist(); toast('تم حذف الحالة'); }); }
function createGroup(){ var s=current(); simpleModal('👥 جروب جديد', `<label>اسم الجروب${field('','groupName','مثال: شات البيت')}</label><p class="muted tiny">الجروب بيظهر لكل أعضاء مساحة العائلة دي.</p><button id="saveSimple" class="btn primary section">إنشاء</button>`, function(){ var nm=$('groupName').value.trim(); if(!nm) return toast('اكتب اسم الجروب'); s.groups=s.groups||[]; s.groups.push({id:uid(), name:nm, msgs:[]}); closeModal(); persist(); toast('تم إنشاء جروب '+nm+' ✅'); }); }
function openGroupChat(gid){ var s=current(); var g=(s.groups||[]).find(function(x){return x.id===gid;}); if(!g) return; simpleModal('👥 '+esc(g.name), `<div id="groupChatLog" style="max-height:280px;overflow:auto;display:flex;flex-direction:column;gap:8px">${(g.msgs||[]).slice(-50).map(function(m){ return `<div style="max-width:88%;padding:8px 12px;border-radius:12px;${(m.email||'')===(db.profile.email||'')?'align-self:flex-end;background:var(--blue);color:#fff':'align-self:flex-start;background:var(--panel2)'}"><b style="font-size:12px">${esc(m.who||'عضو')}</b><div>${esc(m.text||'')}</div><small style="opacity:.7">${esc(m.time||'')}</small></div>`; }).join('')||'<p class="muted">ابدأ أول رسالة في الجروب 👋</p>'}</div><div class="row section"><input id="groupMsgInput" class="field" placeholder="اكتب رسالة..." style="flex:1" onkeydown="if(event.key==='Enter')sendGroupMsg('${g.id}')"><button class="btn primary" onclick="sendGroupMsg('${g.id}')">إرسال</button></div>`, function(){ closeModal(); }); setTimeout(function(){ var log=document.getElementById('groupChatLog'); if(log) log.scrollTop=log.scrollHeight; }, 50); }
function sendGroupMsg(gid){ var s=current(); var g=(s.groups||[]).find(function(x){return x.id===gid;}); if(!g) return; var inp=document.getElementById('groupMsgInput'); var txt=(inp.value||'').trim(); if(!txt) return; g.msgs=g.msgs||[]; g.msgs.push({id:uid(), who:db.profile.name||'عضو', email:db.profile.email||'', photo:db.profile.photo||'', text:txt, time:new Date().toLocaleString('en-GB')}); persist(); openGroupChat(gid); }
function groupsCard(s){ var gs=s.groups||[]; return `<div class="card section"><div class="row between"><h3 style="margin:0">👥 جروبات العائلة</h3><button class="btn primary" onclick="createGroup()">＋ جروب جديد</button></div><div class="list section">${gs.length? gs.map(function(g){ return `<div class="item" onclick="openGroupChat('${g.id}')" style="cursor:pointer"><div class="item-main"><b>👥 ${esc(g.name)}</b><small>${(g.msgs||[]).length? esc((g.msgs[g.msgs.length-1]||{}).text||'') : 'لسه مفيش رسائل'}</small></div><span>›</span></div>`; }).join('') : '<p class="muted">مفيش جروبات لسه — اعمل جروب لموضوع معين (البيت، المصاريف، المدارس...)</p>'}</div></div>`; }
function family(s){if(window.firebaseWatchJoinRequests && s.type==='family' && s.joinCode) window.firebaseWatchJoinRequests(s.joinCode);if(window.firebaseWatchCalls && s.type==='family' && s.joinCode) window.firebaseWatchCalls(s.joinCode);let chat=s.familyChat||[];let members=s.members||[];return `${(window.__mfaDailyFamilyCard&&s.type==='family')?window.__mfaDailyFamilyCard(s):''}${s.type!=='family' ? (db.spaces.find(x=>x.type==='family') ? `<div class="card section" style="text-align:center;padding:22px;border:2px solid var(--blue)"><h2 style="margin:0">👨‍👩‍👧 عندك مساحة عائلة جاهزة</h2><p class="muted">انت دلوقتي في مساحتك الشخصية. مساحة العائلة <b>${esc(db.spaces.find(x=>x.type==='family').name)}</b> موجودة وجاهزة.</p><button class="btn primary" onclick="switchToFamilySpace()" style="font-size:17px;padding:13px 26px">👨‍👩‍👧 افتح مساحة العائلة</button></div>` : `<div class="card section" style="text-align:center;padding:22px"><h2 style="margin:0">👨‍👩‍👧 كوّن عائلة</h2><p class="muted">اعمل مساحة عائلة، ابعت الكود لعيلتك، وهم يبعتولك طلبات انضمام تقبلها أو ترفضها.</p><button class="btn primary" onclick="createFamilySpace()" style="font-size:17px;padding:13px 26px">＋ كوّن عائلتي</button></div>`) : ''}${s.type==='family'?`<div class="card section" style="background:linear-gradient(135deg,var(--blue),var(--cyan));color:#fff;text-align:center;padding:18px"><div style="font-size:15px;opacity:.9">🔑 كود دعوة عيلتك - ابعته لعيلتك بس</div><div style="font-size:38px;font-weight:800;letter-spacing:6px;margin:8px 0">${esc(s.joinCode||'')}</div><button class="btn" onclick="copyJoinCode()" style="background:#fff;color:#0f1b2e;font-weight:700">📋 نسخ الكود</button><div style="font-size:12px;opacity:.85;margin-top:8px">اللي معاه الكود ده يقدر ينضم لمساحة العائلة دي من أي جهاز</div></div>`:''}${familyTreeCard(s)}${spaceMembersCard(s)}${approvalsCard(s)}${spaceManageCard(s)}${iouCard(s)}${statusesStrip(s)}${groupsCard(s)}<div class="grid two"><div class="card"><div class="row between wrap"><div><h3>💬 شات العائلة</h3><p class="muted tiny">مساحة ${esc(s.name)} - ${members.length} أعضاء - شات زي الواتس - نص وصور وفويس ومكالمات</p></div><span class="pill green">● متصل - ${esc(db.profile.name||'أنت')}</span><button class="btn small" onclick="clearFamilyChat()" title="مسح كل رسائل شات العائلة">🗑️ مسح الشات</button></div><div id="famBox" style="height:380px;overflow:auto;display:grid;gap:8px;padding:12px;background:var(--panel2);border-radius:12px;margin:12px 0">${chat.map(c=>chatBubble(c)).join('')||`<div class="empty">لا توجد رسائل بعد - ابدأ بأول رسالة للعائلة 👋</div>`}</div><div class="row"><input id="famInput" class="field" placeholder="اكتب رسالة للعائلة..."><label class="btn" style="cursor:pointer" title="صور من الموبايل">🖼️<input id="famPhotoInput" type="file" accept="image/*" hidden></label><label class="btn" style="cursor:pointer" title="الكاميرا">📷<input data-cam="famPhotoInput" type="file" accept="image/*" capture="environment" hidden></label><button class="btn" id="famVoiceBtn" onclick="toggleVoiceNote()">🎤</button><button class="btn" onclick="startVoiceCall()" title="مكالمة صوتية">📞</button><button class="btn" onclick="startVideoCall()" title="مكالمة فيديو">📹</button><button class="btn primary" onclick="sendFamilyMsg()">إرسال ➤</button></div><div class="row wrap section"><button class="btn small" onclick="sendFamilyQuick('💰 صرفت كام النهاردة؟ حد سجل مصاريفه؟')">💰 صرفتوا كام؟</button><button class="btn small" onclick="sendFamilyQuick('📊 فاضل كام للإيجار الشهر ده؟')">🏠 الإيجار</button><button class="btn small" onclick="sendFamilyQuick('🎯 مين وصل لهدفه؟')">🎯 الأهداف</button><button class="btn small" onclick="sendFamilyQuick('🛒 محتاجين نشتري إيه من السوبر ماركت؟')">🛒 السوبر ماركت</button></div><p class="muted tiny" style="margin-top:10px">💡 🖼️ من الموبايل، 📷 بتفتح الكاميرا على طول. المكالمة بترن عند الطرف التاني لو التطبيق مفتوح عنده، والشاشة بتقول بصراحة لو الصوت مش واصل.</p></div><div class="card"><div class="row between wrap"><div><h3>أعضاء ${esc(s.name)}</h3><p class="muted tiny">صلاحيات كل عضو - مين يقدر يشوف إيه ويعدل إيه</p></div>${(isOwner(s)||myPerms(s).members)?`<button class="btn primary" data-action="new-member">＋ إضافة عضو</button>`:``}</div><div class="list" style="margin-top:12px">${members.map(m=>`<div class="item"><div class="item-main"><b>${esc(m.name)}</b><small>${esc(m.email||(m.noAccount||!m.email?'من غير حساب':'بدون بريد'))} · ${m.role==='owner'?'مالك':m.role==='admin'?'مدير':'عضو'}</small><small>الصلاحيات: ${Object.entries(m.permissions||{}).filter(x=>x[1]).map(x=>x[0]).join('، ')||'لا توجد'}</small></div><button class="btn small" onclick="openDM('${esc(m.email||'')}','${esc(m.name)}')">💬 كلمه لوحده</button>${(isOwner(s)||myPerms(s).members)?`<button class="btn small" data-edit-member="${m.id}">الصلاحيات</button>`:``}${(isOwner(s)&&m.role!=='owner')?`<button class="btn small danger" onclick="window.__mfaRemoveMember('${esc(m.email||m.id||'')}','${esc(m.name||'')}')" title="حذف العضو">🗑️ حذف</button>`:``}</div>`).join('')}</div>${s.type==='family'?`<div class="card section" style="background:var(--panel2);border:1px dashed var(--blue)"><h3>🔑 دعوة العائلة - كود الانضمام</h3><p class="muted tiny">الكود ده تبعته <b>انت بنفسك</b> لعيلتك بس. اللي معهوش الكود مش هيعرف يدخل المساحة دي.</p><div class="row wrap" style="margin:10px 0"><span data-invitecode="1" style="font-size:26px;font-weight:800;letter-spacing:4px;background:var(--panel);padding:8px 18px;border-radius:12px;border:1px solid var(--line)">${esc(s.joinCode||'')}</span><button class="btn" onclick="copyJoinCode()">📋 نسخ الكود</button><button class="btn" onclick="regenJoinCode()">🔄 كود جديد</button></div><p class="muted tiny">⚠️ لو غيّرت الكود، الكود القديم بيقف، ولازم تبعت الجديد لعيلتك.</p><div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><h4 style="margin:0 0 8px">انضم لعائلة بكود</h4><div class="row"><input id="joinCodeInput" class="field" placeholder="اكتب كود الدعوة اللي وصلك" style="text-transform:uppercase"><button class="btn primary" onclick="joinFamilyByCode()">انضم ✅</button></div></div></div>`:''}${s.type==='family'?`<div class="card section" style="background:var(--panel2);border:1px solid var(--blue)"><h3>📩 رسالة دعوة جاهزة - ابعتها لأي حد عايز ينضم</h3><p class="muted tiny">انسخ النص ده وابعتهوله على الواتس، وبعدين ابعتله لينك التطبيق من زرار المشاركة اللي في صفحة التطبيق.</p><div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px;line-height:2;margin-top:10px">أنا عملت عيلتنا على تطبيق <b>My Finance Assistant</b> 👨‍👩‍👧<br>حمّل التطبيق من اللينك اللي هبعتهولك، واعمل حساب ببريدك وكلمة مرور من اختيارك،<br>بعدين افتح <b>(كوّن عائلة)</b> واكتب كود الدعوة: <b style="font-size:20px;letter-spacing:3px">${esc(s.joinCode||'')}</b><br>بعدين ابعتلي <b>طلب انضمام</b>، وأنا هقبلك وتدخل معانا في <b>شات العائلة</b> وتشوف <b>مساحة العائلة كلها</b>.</div></div>`:''}<div class="card section" style="background:var(--panel2)"><h3>📩 طلبات الانضمام</h3>${(s.joinRequests||[]).filter(r=>r.status==='pending').length ? (s.joinRequests||[]).filter(r=>r.status==='pending').map(r=>`<div class="item"><div class="item-main"><b>${esc(r.name||'عضو جديد')}</b><small>${esc(r.email||'')}</small><small>${esc(r.time||'')}</small></div><button class="btn primary small" onclick="answerJoinRequest('${r.id}',true)">✅ قبول</button><button class="btn danger small" onclick="answerJoinRequest('${r.id}',false)">❌ رفض</button></div>`).join('') : `<p class="muted tiny">مفيش طلبات معلقة دلوقتي.</p>`}${s.status==='pending' ? `<div class="card" style="background:#fef3c7;color:#92400e;margin-top:12px"><b>⏳ طلبك مستني موافقة رب الأسرة</b><p style="margin:6px 0">أول ما يقبلك هتشوف مساحة العائلة والشات.</p><button class="btn" onclick="checkJoinStatus()">🔄 تحديث حالة الطلب</button></div>` : ''}</div><div class="card section" style="background:var(--panel2)"><h3>المساحات</h3><div class="row wrap"><button class="btn" data-action="new-space">＋ إنشاء مساحة شخصية أو عائلية</button><span class="muted tiny">كل مساحة لها بيانات ومحافظ مستقلة.</span></div><p class="muted tiny">المساحة الحالية: <b>${esc(s.name)}</b> - لو عملت مساحة عائلية، الشات والأعضاء بتوعها مستقلين عن مساحتك الشخصية.</p></div></div></div>`}
function settings(){return `<div class="grid two"><div class="card"><h3>التفضيلات</h3><div class="form-grid"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><img id="profilePhotoPreview" src="${esc(db.profile.photo||'')}" style="width:72px;height:72px;border-radius:50%;object-fit:cover;background:var(--panel2);border:2px solid var(--line)" onerror="this.style.display='none'"><div><label class="btn" style="cursor:pointer">🖼️ اختار صورتك<input id="profilePhotoInput" type="file" accept="image/*" hidden></label><label class="btn" style="cursor:pointer">📷 صورة بالكاميرا<input data-cam="profilePhotoInput" type="file" accept="image/*" capture="user" hidden></label><small class="muted" style="display:block;margin-top:6px">صورتك بتتصغّر أوتوماتيك وبتتحفظ مع بياناتك — هتظهر في الشات جنب اسمك</small></div></div><label>الاسم<input id="profileName" class="field" value="${esc(db.profile.name)}"></label><label>الحالة 💬 (زي واتساب)<input id="profileStatus" class="field" placeholder="مثال: متاح، مشغول، في الشغل..." value="${esc(db.profile.status||'')}"></label><div class="row wrap" style="gap:6px;margin:-4px 0 10px">${['🟢 متاح','🔴 مشغول','💼 في الشغل','😴 نايم','✈️ مسافر','🏠 في البيت'].map(function(t){return `<button type="button" class="btn small" onclick="document.getElementById('profileStatus').value='${t}'">${t}</button>`}).join('')}</div><label>البريد الإلكتروني (مش بيتغير)<input id="profileEmail" class="field" value="${esc(db.profile.email)}" disabled style="opacity:.6"></label><label>العملة الأساسية<select id="baseCurrency" class="field">${['EGP','USD','EUR','SAR','AED','GBP'].map(c=>`<option ${db.settings.baseCurrency===c?'selected':''}>${c}</option>`).join('')}</select></label><label>سعر الدولار بالجنيه<input id="rateUSD" class="field" type="number" value="${db.settings.rates.USD}"></label><label>سعر اليورو بالجنيه<input id="rateEUR" class="field" type="number" value="${db.settings.rates.EUR}"></label><label>سعر الريال بالجنيه<input id="rateSAR" class="field" type="number" value="${db.settings.rates.SAR}"></label><label>سعر الدرهم بالجنيه<input id="rateAED" class="field" type="number" value="${db.settings.rates.AED}"></label><label>سعر الإسترليني بالجنيه<input id="rateGBP" class="field" type="number" value="${db.settings.rates.GBP}"></label><label>سعر الذهب عيار 21/جرام<input id="goldRate" class="field" type="number" value="${db.settings.gold21}"></label><label>سعر جرام الفضة<input id="silverRate" class="field" type="number" value="${db.settings.silverGram||55}"></label><div class="row wrap" style="margin-top:8px"><button class="btn primary" id="refreshRatesBtn">🔄 تحديث أسعار العملات والذهب تلقائياً</button><small class="muted" id="ratesUpdatedAt"></small></div><div class="row wrap" style="margin-top:8px"><button class="btn" id="enableNotifBtn">🔔 فعّل إشعارات المتصفح</button><small class="muted">للتنبيهات والفواتير حتى لو التبويب مفتوح</small></div><label>مفتاح VAPID للإشعارات (اختياري - من Firebase Console > Cloud Messaging)<input id="vapidKey" class="field" type="password" placeholder="الصقه هنا لو فعّلت FCM"></label><p class="muted tiny">المصدر الأساسي: <a href="https://getdaleelak.com" target="_blank">Daleelak</a> - أسعار السوق المصري المرخص (بنوك + تجار دهب) لحظياً، مجاني وبدون مفتاح، وبيعرض سعر البيع والشراء. لو المصدر المصري مش متاح، التطبيق بيرجع تلقائياً لأسعار العملات من Frankfurter وسعر الذهب العالمي من goldprice.org. سعر الذهب هنا بدون مصنعية أو دمغة — عدّله يدوياً لو عايز سعر محلّك.</p></div><div class="card"><h3>🖼️ صورة خلفية التطبيق</h3><p class="muted">اختار صورة تفضل ورا التطبيق كله.</p><label class="btn section" style="cursor:pointer">📷 اختار صورة<input id="bgImageInput" type="file" accept="image/*" hidden></label><button class="btn section" id="bgRemoveBtn">🗑️ إزالة الخلفية</button><p class="muted tiny">الصورة بتتضغط أوتوماتيك وبتتخزن مع بياناتك.</p></div><div class="card"><h3>🔠 حجم الخط</h3><p class="muted">كبّر الخط لو بتحب القراءة المريحة.</p><select id="fontSizeSelect" class="field" aria-label="حجم الخط"><option value="">عادي</option><option value="lg">كبير</option><option value="xl">كبير جدًا</option></select></div><button class="btn primary section" id="saveSettings">حفظ الإعدادات</button><button class="btn section" style="margin-top:8px" id="changePassBtn" onclick="window.__MFA_changePassModal&&window.__MFA_changePassModal()">🔑 تغيير كلمة المرور</button><button class="btn section" style="margin-top:8px" onclick="window.__MFA_showPrivacy&&window.__MFA_showPrivacy()">🔒 سياسة الخصوصية والبيانات</button><button class="btn danger section" style="margin-top:8px" onclick="window.__MFA_logoutAsk&&window.__MFA_logoutAsk()">🚪 تسجيل خروج</button><p class="muted tiny">لو خرجت، التطبيق هيرجع لشاشة الدخول وهتدخل تاني بالبريد وكلمة المرور.</p><button class="btn danger section" style="margin-top:8px" id="deleteAccountBtn">🗑️ حذف الحساب نهائيًا</button><p class="muted tiny">بيمسح حسابك من Firebase وكل بياناتك السحابية وبيانات المتصفح. الإجراء ده مش بيرجع.</p><button class="btn danger section" style="margin-top:8px" onclick="window.__MFA_resetCloudAsk&&window.__MFA_resetCloudAsk()">🧹 امسح بياناتي السحابية وابدأ نضيف</button><p class="muted tiny">بيمسح بياناتك من السحابة بس، وحساب الدخول بيفضل موجود. استخدمه لو حسابك لسه شايف بيانات حساب تاني.</p><button class="btn section" id="notifPermBtn">🔔 إشعارات المتصفح (والتطبيق مفتوح)</button><label class="row between" style="margin-top:10px"><span>🔊 المؤثرات الصوتية - أصوات قصيرة للتنبيهات والتأكيدات</span><input id="soundEffectsChk" type="checkbox" style="width:22px;height:22px"></label><button class="btn small" id="soundTestBtn">🔊 جرّب الصوت</button></div><div class="card"><h3>🏷️ الفئات المخصصة</h3><p class="muted">ضيف فئات بتاعتك، وهتظهر في قايمة التصنيف وانت بتسجل حركة.</p><div class="row"><input id="newCatInput" class="field" placeholder="مثال: مصاريف المدرسة"><button class="btn primary" id="addCatBtn">＋ إضافة</button></div><div class="list" id="customCatsList">${((db.settings&&db.settings.customCats)||[]).map(function(c){return '<div class="item"><span>'+esc(c)+'</span><button class="btn small" data-del-cat="'+esc(c)+'">حذف</button></div>';}).join('')||'<p class="muted tiny">مفيش فئات مخصصة لسه.</p>'}</div></div><div class="card"><h3>النسخ الاحتياطي والاستعادة</h3><p class="muted">احتفظ بنسخة JSON دورية. الاستعادة تستبدل بيانات هذا التطبيق في المتصفح.</p><p class="tiny muted">تنبيه: التخزين المحلي مرتبط ببيانات المتصفح والجهاز؛ مسح بيانات الموقع أو حذف ملف المتصفح قد يؤدي لفقدها.</p><div class="list"><button class="btn" id="exportBackup">⬇ تصدير نسخة احتياطية JSON</button>
<button class="btn" id="exportEncBackup">🔐 تصدير نسخة مشفرة</button>
<button class="btn" id="importEncBackup">🔓 استعادة نسخة مشفرة</button>
<input id="encBackupFile" type="file" accept="application/json" aria-label="ملف النسخة المشفرة" hidden><button class="btn" id="importBackup">⬆ استعادة نسخة JSON</button><input id="backupFile" type="file" accept="application/json" aria-label="ملف النسخة الاحتياطية" hidden><button class="btn" id="exportCSV">تصدير الحركات CSV</button><button class="btn danger" id="resetData">إعادة ضبط بيانات التطبيق</button></div></div></div><div class="card section"><h3>حالة النسخة</h3><p>My Finance Assistant — الإصدار ${window.__MFA_VERSION||''} (${window.__MFA_BUILD_ID||''}) · دخول بالبريد + دعوات + شجرة عائلة</p><p class="muted">شغال على GitHub Pages + Firebase. الدخول بالبريد وكلمة المرور، والبيانات بتتزامن في السحابة، وشات العائلة بنظام عضوية (المالك والأعضاء بس). المكالمات الصوتية والفيديو بتربط الجهازين مباشرة عبر WebRTC، والاتنين لازم يكون التطبيق مفتوح عندهم وقت المكالمة. مفيش سيرفر تحويل مدفوع، فلو الشبكتين منعو الاتصال المباشر المكالمة ممكن ما توصلش، والشاشة هتقولك ده بنفسها بدل ما تفضل ساكتة.</p></div>`}
function modal(title,html){$('modalTitle').textContent=title;$('modalBody').innerHTML=html;$('modal').classList.add('show')}
function closeModal(){$('modal').classList.remove('show')}
function field(label,id,placeholder='',type='text',value=''){return `<label>${label}<input class="field" id="${id}" type="${type}" placeholder="${placeholder}" value="${esc(value)}"></label>`}
function selectField(label,id,opts,def){return `<label>${label}<select class="field" id="${id}">${opts.map(o=>`<option value="${o[0]}"${def&&String(o[0])===String(def)?' selected':''}>${o[1]}</option>`).join('')}</select></label>`}
function newTx(){let s=current();modal('إضافة حركة مالية',`<div class="form-grid">${selectField('نوع الحركة','txType',[['expense','مصروف'],['income','دخل'],['transfer','تحويل بين محافظ']])}${field('البيان','txTitle','مثال: مشتريات المنزل')}${field('المبلغ','txAmount','0','number')}<div id="txCatNote" class="tiny muted"></div>${selectField('العملة','txCurrency',[['EGP','جنيه مصري'],['USD','دولار'],['EUR','يورو'],['SAR','ريال سعودي'],['AED','درهم'],['GBP','جنيه إسترليني']])}${selectField('المحفظة','txWallet',s.wallets.map(w=>[w.id,w.name+' ('+w.currency+')']))}${selectField('إلى محفظة','txToWallet',s.wallets.map(w=>[w.id,w.name]))}${selectField('التصنيف','txCategory',categoryList().map(function(c){return [c,c];}))+field('أو فئة جديدة','txCategoryNew','اكتب فئة جديدة لو مش موجودة')}${field('التاريخ','txDate','', 'date',today())}<label class="full">ملاحظات<textarea id="txNote" rows="2"></textarea></label></div><div class="row between section"><span class="muted tiny">التحويل لا يُحسب دخلًا أو مصروفًا.</span><button class="btn primary" id="saveTx">حفظ الحركة</button></div>`);$('txType').onchange=()=>{$('txCategory').disabled=$('txType').value==='transfer';$('txToWallet').parentElement.style.display=$('txType').value==='transfer'?'grid':'none'};$('txToWallet').parentElement.style.display='none';$('txWallet').onchange=()=>{let selected=s.wallets.find(w=>w.id===$('txWallet').value);if(selected)$('txCurrency').value=selected.currency};$('txWallet').onchange();$('saveTx').onclick=()=>{let type=$('txType').value,amount=numv('txAmount'),walletId=$('txWallet').value,toWalletId=$('txToWallet').value;if(!(amount>0))return toast('اكتب المبلغ');if(!walletId)return toast('اختار المحفظة');if(type==='transfer'&&(!toWalletId||toWalletId===walletId))return toast('اختر محفظة أخرى للتحويل');let wallet=s.wallets.find(w=>w.id===walletId);let currency=$('txCurrency').value;if(type!=='transfer'&&wallet.currency!==currency)return toast('عملة الحركة يجب أن تطابق عملة المحفظة المختارة');if(type==='transfer'&&s.wallets.find(w=>w.id===toWalletId)?.currency!==currency)return toast('في هذه النسخة يجب أن تتطابق عملتا محفظتي التحويل');var _newCat=($('txCategoryNew')&&$('txCategoryNew').value.trim())||'';if(_newCat&&categoryList().indexOf(_newCat)<0){db.settings=db.settings||{};db.settings.customCats=db.settings.customCats||[];db.settings.customCats.push(_newCat);}var _author = window.__MFA_txAuthor ? window.__MFA_txAuthor() : {email: db.profile.email||'', name: db.profile.name||'أنت'};
var _txCat = type==='transfer'?'تحويل':((($('txCategoryNew')&&$('txCategoryNew').value.trim())||$('txCategory').value||'أخرى'));
if(s.type==='family' && type==='expense' && (Number(s.approvalThreshold)||0)>0 && amount>=Number(s.approvalThreshold) && !isOwner(s)){ s.pendingApprovals=s.pendingApprovals||[]; s.pendingApprovals.push({id:uid(),title:$('txTitle').value||'حركة مالية',amount:amount,currency:currency,walletId:walletId,category:_txCat,date:$('txDate').value||today(),note:$('txNote').value,by:_author.email,byName:_author.name,status:'pending',createdAt:Date.now()}); closeModal(); persist(); toast('⏳ المصروف فوق حد الموافقة - تم إرسال طلب موافقة لرب الأسرة'); return; }
s.transactions.push({id:uid(),by:_author.email,byName:_author.name,type,transfer:type==='transfer',title:($('txTitle').value||'').trim()||((type==='income')?'دخل':(type==='transfer')?'تحويل':(_txCat||'مصروف')),amount,currency,walletId,toWalletId:type==='transfer'?toWalletId:null,category:type==='transfer'?'تحويل':((($('txCategoryNew')&&$('txCategoryNew').value.trim())||$('txCategory').value||'أخرى')),date:$('txDate').value||today(),note:$('txNote').value});closeModal();persist();toast('تم حفظ الحركة');try{if(type==='expense'){var _cw2=window.__mfaCatLimitWarn&&window.__mfaCatLimitWarn(_txCat);if(_cw2)setTimeout(function(){toast(_cw2)},1000);}}catch(e){}}}
function editTx(id){let s=current(),t=s.transactions.find(x=>x.id===id);if(!t)return;if(t.billId||t.liabilityId)return toast('هذه الحركة مرتبطة بسداد التزام أو دين؛ لا تعدلها مباشرة حتى لا يختل الرصيد. احذفها ثم أعد تسجيل السداد من القسم المرتبط.');let wallets=s.wallets.filter(w=>w.currency===t.currency);if(!wallets.length)return toast('لا توجد محفظة مناسبة بعملة الحركة');modal('تعديل الحركة المالية',`<div class="form-grid">${field('البيان','editTxTitle','', 'text',t.title||'')}${field('المبلغ','editTxAmount','0','number',t.amount)}${selectField('المحفظة','editTxWallet',wallets.map(w=>[w.id,w.name]))}${field('التصنيف','editTxCategory','', 'text',t.category||'')}${field('التاريخ','editTxDate','','date',t.date||today())}<label>النوع<input class="field" value="${t.type==='income'?'دخل':t.type==='expense'?'مصروف':'تحويل'}" disabled></label></div><p class="muted tiny">نوع الحركة وعملتها لا يتغيران أثناء التعديل؛ التحويلات تحتفظ بمحفظة الاستلام كما هي.</p><button class="btn primary section" id="saveEditTx">حفظ التعديلات</button>`);$('editTxWallet').value=t.walletId;$('saveEditTx').onclick=()=>{let amount=numv('editTxAmount'),walletId=$('editTxWallet').value,w=s.wallets.find(x=>x.id===walletId);if(!(amount>0)||!w)return toast('أدخل مبلغًا ومحفظة صحيحين');if(t.type==='transfer'&&t.toWalletId===walletId)return toast('لا يمكن أن تكون محفظة التحويل والاستلام واحدة');t.title=$('editTxTitle').value.trim()||'حركة مالية';t.amount=amount;t.walletId=walletId;t.category=t.type==='transfer'?'تحويل':$('editTxCategory').value.trim()||'أخرى';t.date=$('editTxDate').value||today();closeModal();persist();toast('تم تحديث الحركة') }}
function newWallet(editId){let s=current(),w=s.wallets.find(x=>x.id===editId);modal(w?'تعديل المحفظة':'إضافة محفظة',`<div class="form-grid">${field('اسم المحفظة','wName','مثال: حساب بنكي','text',w?.name||'')}${selectField('نوع الحساب','wKind',[['cash','نقدي'],['bank','حساب بنكي'],['mobile','محفظة إلكترونية'],['savings','ادخار'],['credit','بطاقة ائتمان']])}${selectField('العملة','wCurrency',[['EGP','EGP – جنيه مصري'],['USD','USD – دولار'],['EUR','EUR – يورو'],['SAR','SAR – ريال'],['AED','AED – درهم'],['GBP','GBP – إسترليني']])}${field('الرصيد الافتتاحي','wOpening','0','number',w?.opening??0)}</div><button class="btn primary section" id="saveWallet">حفظ</button>`);if(w){$('wKind').value=w.kind;$('wCurrency').value=w.currency}$('saveWallet').onclick=()=>{let data={name:$('wName').value.trim(),kind:$('wKind').value,currency:$('wCurrency').value,opening:numv('wOpening')||0};if(!data.name||!Number.isFinite(data.opening))return toast('أدخل اسمًا ورصيدًا صحيحًا للمحفظة');if(w){if(w.currency!==data.currency&&s.transactions.some(t=>t.walletId===w.id||t.toWalletId===w.id))return toast('لا يمكن تغيير عملة محفظة لها حركات سابقة؛ أنشئ محفظة جديدة بنفس الرصيد إذا لزم');Object.assign(w,data)}else s.wallets.push({id:uid(),...data});closeModal();persist()}}
function simpleModal(title,html,saveFn){modal(title,html);$('saveSimple').onclick=saveFn}
function newBudget(editId){let s=current(),b=s.budgets.find(x=>x.id===editId);simpleModal(b?'تعديل الميزانية':'إنشاء ميزانية',`<div class="form-grid">${field('التصنيف','bCat','مثال: طعام','text',b?.category||'')}${field('الحد الشهري','bLimit','0','number',b?.limit??'')}<label>تبدأ من شهر<input class="field" id="bStartMonth" type="month" value="${esc(b?.startMonth||monthKey())}"></label><label class="item"><span>ترحيل فائض أو عجز الشهر التالي</span><input id="bCarry" type="checkbox" ${b?.carryForward?'checked':''}></label></div><p class="muted tiny">عند تفعيل الترحيل، يضاف المتبقي من كل شهر إلى ميزانية الشهر التالي، ويؤثر التجاوز السابق على المتاح. لا تُنشأ حركة مالية عند الترحيل.</p><button id="saveSimple" class="btn primary section">حفظ الميزانية</button>`,()=>{let category=$('bCat').value.trim(),limit=numv('bLimit'),startMonth=$('bStartMonth').value;if(!category||!Number.isFinite(limit)||limit<=0||!/^\d{4}-\d{2}$/.test(startMonth))return toast('أدخل التصنيف والحد والشهر بشكل صحيح');if(b)Object.assign(b,{category,limit,startMonth,carryForward:$('bCarry').checked});else s.budgets.push({id:uid(),category,limit,startMonth,carryForward:$('bCarry').checked});closeModal();persist()})}
function newBill(){simpleModal('إضافة التزام',`<div class="form-grid">${field('اسم الالتزام','billName','إيجار / إنترنت')}${field('المبلغ','billAmount','0','number')}${field('يوم الاستحقاق','billDay','1','number')}${selectField('التكرار','billFreq',[['monthly','شهري'],['yearly','سنوي'],['weekly','أسبوعي']])}${selectField('العملة','billCurrency',[['EGP','EGP'],['USD','USD'],['EUR','EUR'],['SAR','SAR'],['AED','AED'],['GBP','GBP']])}</div><button id="saveSimple" class="btn primary section">حفظ الالتزام</button>`,()=>{let name=$('billName').value.trim(),amount=numv('billAmount'),day=Math.max(1,Math.min(31,numv('billDay')||1));if(!name||amount<=0)return toast('أكمل البيانات');current().bills.push({id:uid(),name,amount,day,frequency:$('billFreq').value,currency:$('billCurrency').value,paidMonth:''});closeModal();persist()})}
function ensureSavingsWallet(s,goalName){let w=s.wallets.find(x=>x.isSavings&&x.goalName===goalName);if(w)return w;w={id:uid(),name:'💰 ادخار: '+goalName,opening:0,currency:db.settings.baseCurrency||'EGP',isSavings:true,goalName};s.wallets.push(w);return w}
function newGoal(editId){let s=current(),g=s.goals.find(x=>x.id===editId);let walletOpts=s.wallets.filter(w=>!w.isSavings).map(w=>[w.id,w.name]);if(!walletOpts.length)walletOpts=[['','لا توجد محفظة']];simpleModal(g?'تعديل هدف الادخار':'إنشاء هدف ادخار',`<div class="form-grid">${field('اسم الهدف','goalName','مثال: سيارة','text',g?.name||'')}${field('المبلغ المستهدف','goalTarget','0','number',g?.target??0)}${field('المدخر حاليًا','goalSaved','0','number',g?.saved??0)}${field('التاريخ المستهدف','goalDate','','date',g?.date||'')}</div><label class="section">محفظة المصدر - يُخصم منها الادخار${selectField('','goalSourceWallet',walletOpts)}</label><p class="muted tiny">عند إنشاء الهدف سيتم إنشاء محفظة ادخار خاصة به تلقائياً: "💰 ادخار: اسم الهدف". أي مبلغ تدخره بعد ذلك يتحول كـ <b>تحويل داخلي</b> من محفظة المصدر إلى محفظة الادخار، ولا يُحتسب مصروفاً.</p><button id="saveSimple" class="btn primary section">حفظ الهدف</button>`,()=>{let name=$('goalName').value.trim(),target=numv('goalTarget'),saved=numv('goalSaved'),src=$('goalSourceWallet').value;if(!name||!Number.isFinite(target)||target<=0||!Number.isFinite(saved)||saved<0)return toast('أدخل اسمًا ومبلغًا مستهدفًا صحيحًا، والمدخر لا يقل عن صفر');if(g){Object.assign(g,{name,target,saved,date:$('goalDate').value,sourceWalletId:src||g.sourceWalletId});ensureSavingsWallet(s,g.name)}else{let gg={id:uid(),name,target,saved,date:$('goalDate').value,sourceWalletId:src};s.goals.push(gg);let sw=ensureSavingsWallet(s,gg.name);gg.savingsWalletId=sw.id}closeModal();persist();toast('تم حفظ الهدف + إنشاء محفظة الادخار الخاصة به')})}
function newAsset(){simpleModal('إضافة أصل',`<div class="form-grid">${field('اسم الأصل','assetName','ذهب / سيارة / عقار')}${field('تكلفة الشراء','assetCost','0','number')}${field('القيمة الحالية','assetValue','0','number')}${selectField('النوع','assetKind',[['gold','ذهب'],['property','عقار / أرض'],['vehicle','سيارة'],['investment','استثمار'],['other','أخرى']])}</div><button id="saveSimple" class="btn primary section">حفظ الأصل</button>`,()=>{let name=$('assetName').value.trim();if(!name)return toast('اكتب اسم الأصل');current().assets.push({id:uid(),name,cost:numv('assetCost')||0,value:numv('assetValue')||0,kind:$('assetKind').value});closeModal();persist()})}
function newLiability(){simpleModal('إضافة دين أو التزام',`<div class="form-grid">${field('اسم الدين','liabName','قرض / سلفة')}${field('الرصيد المستحق','liabBalance','0','number')}${selectField('النوع','liabKind',[['loan','قرض'],['personal','دين شخصي'],['installment','قسط'],['other','أخرى']])+field('ميعاد السداد (اختياري)','liabDueDate','','date')}</div><button id="saveSimple" class="btn primary section">حفظ</button>`,()=>{let name=$('liabName').value.trim(),balance=numv('liabBalance');if(!name||balance<=0)return toast('أدخل البيانات');current().liabilities.push({id:uid(),name,balance,kind:$('liabKind').value,dueDate:$('liabDueDate').value||''});closeModal();persist()})}
function payBill(id){let s=current(),bill=s.bills.find(x=>x.id===id);if(!bill)return;if(bill.paidMonth===monthKey())return toast('تم تسجيل السداد لهذا الشهر بالفعل');let compatible=s.wallets.filter(w=>w.currency===bill.currency);if(!compatible.length)return toast('لا توجد محفظة بعملة الالتزام. أضف محفظة بنفس العملة أولًا.');modal('تسجيل سداد الالتزام',`<div class="card"><b>${esc(bill.name)}</b><p class="muted">المبلغ: ${money(bill.amount,bill.currency)}</p></div><div class="section">${selectField('الخصم من محفظة','billWallet',compatible.map(w=>[w.id,w.name+' ('+w.currency+')']))}</div><p class="muted tiny">سيتم تسجيل السداد كحركة مصروف فعلية وخصم المبلغ من رصيد المحفظة.</p><button class="btn primary section" id="confirmBillPay">تأكيد السداد</button>`);$('confirmBillPay').onclick=async()=>{let walletId=$('billWallet').value,w=compatible.find(x=>x.id===walletId);if(!w)return toast('اختر المحفظة');if(walletBalance(s,w)<bill.amount&&!(await mfaConfirm('رصيد المحفظة أقل من مبلغ الالتزام. هل تريد تسجيل السداد رغم ذلك؟',{title:'الرصيد أقل من المبلغ',ok:'كمّل السداد'})))return;s.transactions.push({id:uid(),type:'expense',transfer:false,title:'سداد: '+bill.name,amount:Number(bill.amount),currency:bill.currency,walletId,toWalletId:null,category:'فواتير والتزامات',date:today(),note:'تم إنشاؤها من سجل الالتزامات',billId:bill.id});bill.paidMonth=monthKey();closeModal();persist();toast('تم تسجيل السداد وخصمه من المحفظة')}}
function payLiability(id){let s=current(),debt=s.liabilities.find(x=>x.id===id);if(!debt)return;let compatible=s.wallets.filter(w=>w.currency==='EGP');if(!compatible.length)return toast('أضف محفظة بالجنيه المصري أولًا؛ الديون في هذه النسخة تسجل بالجنيه المصري.');modal('سداد جزء من الدين',`<div class="card"><b>${esc(debt.name)}</b><p class="muted">الرصيد المتبقي: ${money(debt.balance)}</p></div><div class="form-grid section">${field('مبلغ السداد','debtPayAmount','0','number')}${selectField('الخصم من محفظة - سيتم خصم السداد من رصيدها وتقليل الدين','debtPayWallet',compatible.map(w=>[w.id,w.name+' - الرصيد: '+money(walletBalance(s,w))+' ('+w.currency+')']))}${field('تاريخ السداد','debtPayDate','','date',today())}</div><button class="btn primary section" id="confirmDebtPay">تأكيد السداد</button>`);$('confirmDebtPay').onclick=async()=>{let amount=numv('debtPayAmount'),w=s.wallets.find(x=>x.id===$('debtPayWallet').value);if(!(amount>0)||amount>Number(debt.balance)||!w||w.currency!=='EGP')return toast('تحقق من مبلغ السداد والمحفظة؛ لا يمكن تجاوز الرصيد المتبقي');if(walletBalance(s,w)<amount&&!(await mfaConfirm('رصيد المحفظة أقل من مبلغ السداد. هل تريد المتابعة؟',{title:'الرصيد أقل من المبلغ',ok:'كمّل السداد'})))return;debt.balance=Math.max(0,Number(debt.balance)-amount);s.transactions.push({id:uid(),type:'expense',transfer:false,title:'سداد دين: '+debt.name,amount,currency:'EGP',walletId:w.id,toWalletId:null,category:'سداد ديون',date:$('debtPayDate').value||today(),note:'سداد جزئي مسجل من قسم الديون',liabilityId:debt.id});closeModal();persist();toast('تم تسجيل السداد وتحديث الرصيد المتبقي')}}
function addGoalAmount(id){let s=current(),g=s.goals.find(x=>x.id===id);if(!g)return;let remaining=Math.max(0,Number(g.target)-Number(g.saved||0));let srcWallet=s.wallets.find(w=>w.id===g.sourceWalletId)||s.wallets.find(w=>!w.isSavings);let savWallet=s.wallets.find(w=>w.id===g.savingsWalletId)||ensureSavingsWallet(s,g.name);g.savingsWalletId=savWallet.id;let walletOpts=s.wallets.filter(w=>!w.isSavings).map(w=>[w.id,w.name+' - الرصيد: '+money(walletBalance(s,w),w.currency)]);simpleModal('إضافة ادخار للهدف - تحويل حقيقي',`<p class="muted">المتبقي للهدف: <b>${money(remaining)}</b><br>محفظة الادخار: <b>${esc(savWallet.name)}</b> - رصيدها: ${money(walletBalance(s,savWallet))}</p><label>من محفظة المصدر${selectField('','goalFromWallet',walletOpts)}</label><label class="section">المبلغ المضاف${field('','goalAdd','0','number')}</label><p class="muted tiny">⚡ سيتم خصم المبلغ من محفظة المصدر وإضافته لمحفظة الادخار كـ <b>تحويل داخلي (Transfer)</b> - لن يُحتسب مصروفاً في التقارير، وصافي ثروتك لن يتغير، فقط توزيع الفلوس سيتغير.</p><button id="saveSimple" class="btn primary section">تأكيد الادخار - خصم وتحويل</button>`,()=>{let v=numv('goalAdd'),fromId=$('goalFromWallet').value;let fromW=s.wallets.find(w=>w.id===fromId);if(!fromW)return toast('اختر محفظة المصدر');if(!Number.isFinite(v)||v<=0)return toast('أدخل مبلغًا صحيحًا');if(v>remaining)return toast('المبلغ أكبر من المتبقي لتحقيق الهدف');let bal=walletBalance(s,fromW);if(v>bal)return toast('رصيد محفظة المصدر غير كافٍ: '+money(bal));g.saved=(Number(g.saved)||0)+v;g.sourceWalletId=fromId;s.transactions.push({id:uid(),type:'transfer',title:'ادخار للهدف: '+g.name,category:'ادخار - '+g.name,amount:v,currency:fromW.currency||db.settings.baseCurrency||'EGP',walletId:fromId,toWalletId:savWallet.id,date:today(),note:'تحويل داخلي لهدف ادخاري - لا يُحتسب مصروف',goalId:g.id});closeModal();persist();toast('تم ✅ خصم '+money(v)+' من '+fromW.name+' وإضافته لمحفظة '+savWallet.name)})}

function withdrawGoalAmount(id){let s=current(),g=s.goals.find(x=>x.id===id);if(!g)return;let savWallet=s.wallets.find(w=>w.id===g.savingsWalletId)||ensureSavingsWallet(s,g.name);let savBal=walletBalance(s,savWallet);let saved=Number(g.saved)||0;let maxWithdraw=Math.min(saved,savBal);if(maxWithdraw<=0)return toast('لا يوجد رصيد قابل للسحب في هذا الهدف');let destOpts=s.wallets.filter(w=>!w.isSavings).map(w=>[w.id,w.name+' - الرصيد: '+money(walletBalance(s,w),w.currency)]);simpleModal('سحب من الهدف - تحويل عكسي',`<p class="muted">الهدف: <b>${esc(g.name)}</b><br>المدخر حالياً: <b>${money(saved)}</b><br>رصيد محفظة الادخار: <b>${money(savBal)}</b><br>أقصى سحب: <b>${money(maxWithdraw)}</b></p><label>إلى محفظة${selectField('','withdrawToWallet',destOpts)}</label><label class="section">مبلغ السحب${field('','withdrawAmount','0','number')}</label><label class="section">السبب (اختياري)${field('','withdrawReason','مثال: طوارئ / مصاريف مستعجلة')}</label><p class="muted tiny">↩ سيتم خصم المبلغ من محفظة الادخار وإضافته للمحفظة اللي اخترتها كـ <b>تحويل داخلي عكسي</b> - لن يُحتسب دخلاً، وصافي ثروتك لن يتغير.</p><button id="saveSimple" class="btn primary section">تأكيد السحب</button>`,()=>{let v=numv('withdrawAmount'),toId=$('withdrawToWallet').value,reason=$('withdrawReason').value.trim()||'سحب من هدف ادخاري';let toW=s.wallets.find(w=>w.id===toId);if(!toW)return toast('اختر المحفظة المستلمة');if(!Number.isFinite(v)||v<=0)return toast('أدخل مبلغًا صحيحًا');if(v>maxWithdraw)return toast('المبلغ أكبر من المتاح للسحب: '+money(maxWithdraw));g.saved=Math.max(0,saved-v);s.transactions.push({id:uid(),type:'transfer',title:'سحب من الهدف: '+g.name,category:'سحب - '+g.name,amount:v,currency:savWallet.currency||db.settings.baseCurrency||'EGP',walletId:savWallet.id,toWalletId:toId,date:today(),note:'تحويل عكسي من هدف ادخاري: '+reason+' - لا يُحتسب دخلاً',goalId:g.id,isWithdrawal:true});closeModal();persist();toast('تم ✅ سحب '+money(v)+' من '+g.name+' إلى '+toW.name)})}
function addMember(){ // دعوة حقيقية: كود + رابط دعوة — العضو ينضم بالكود ورب الأسرة يقبل الطلب
  var s=current(); if(s.type!=='family'){ toast('ادخل مساحة العائلة الأول'); go('family'); return; }
  if(!isOwner(s) && !myPerms(s).members){ toast('إضافة الأعضاء لرب الأسرة بس 🔒'); return; }
  var code=s.joinCode||''; var link=location.href.split('?')[0].split('#')[0]+'?join='+encodeURIComponent(code);
  simpleModal('📩 دعوة عضو جديد', `<p class="muted">ابعت الكود أو الرابط للي عايز ينضم — هيدخل بالكود، ويوصلك طلب انضمام تقبله أو ترفضه.</p><div style="text-align:center;padding:14px"><div style="font-size:34px;font-weight:800;letter-spacing:6px">${esc(code)}</div><small class="muted">كود دعوة عيلتك</small></div><label>رابط الدعوة<input class="field" id="inviteLinkInput" readonly value="${esc(link)}"></label><div class="row wrap section"><button class="btn primary" onclick="copyJoinCode()">📋 نسخ الكود</button><button class="btn primary" onclick="copyInviteLink()">🔗 نسخ رابط الدعوة</button><button class="btn" onclick="shareInviteLink()">📤 مشاركة</button></div><p class="muted tiny">اللي معاه الرابط يدوس عليه، يسجل دخول بالبريد وكلمة المرور، ويبعت طلب انضمام — وانت تقبله من صفحة العائلة.</p><button id="saveSimple" class="btn section">تمام</button>`, function(){closeModal();});
}
function copyInviteLink(){ var inp=document.getElementById('inviteLinkInput'); if(!inp) return; var v=inp.value; if(navigator.clipboard){ navigator.clipboard.writeText(v).then(function(){toast('تم نسخ رابط الدعوة ✅');}).catch(function(){ inp.select(); document.execCommand('copy'); toast('تم نسخ رابط الدعوة ✅'); }); } else { inp.select(); document.execCommand('copy'); toast('تم نسخ رابط الدعوة ✅'); } }
function shareInviteLink(){ var inp=document.getElementById('inviteLinkInput'); var s=current(); if(!s||s.type!=='family'){ try{ toast('الدعوة بتتبعت من مساحة العيلة بس.'); }catch(e){} return; } var txt='انضم لعائلتي في My Finance Assistant — الكود: '+(s.joinCode||'')+' — الرابط: '+(inp?inp.value:''); if(navigator.share){ navigator.share({title:'دعوة عائلة', text:txt}).catch(function(){}); } else { copyInviteLink(); } }
function handleJoinParam(){ if(window.__mfaJoinHandled) return; window.__mfaJoinHandled=true; try{ var code=new URLSearchParams(location.search).get('join'); if(!code) return; var tries=0; var done=false; var iv=setInterval(function(){ tries++; if(done) return; var inp=document.getElementById('joinCodeInput'); if(inp && !inp.value){ clearInterval(iv); done=true; page='family'; render(); setTimeout(function(){ var i2=document.getElementById('joinCodeInput'); if(i2){ i2.value=code; i2.focus(); } toast('دوس انضمام عشان تبعت طلبك لرب الأسرة'); }, 400); } else if(tries>90){ clearInterval(iv); } }, 1000); }catch(e){} }
function editMember(id){if(current().type==='family' && !isOwner(current()) && !myPerms(current()).members){ toast('تعديل الصلاحيات لرب الأسرة بس 🔒'); return; }let m=current().members.find(x=>x.id===id);if(!m)return;let keys={accounts:'الحسابات',transactions:'الحركات',budgets:'الميزانيات',goals:'الأهداف',assets:'الأصول',liabilities:'الالتزامات',reports:'التقارير',members:'إدارة الأعضاء'};modal('صلاحيات '+m.name,`<div class="list">${Object.entries(keys).map(([k,v])=>`<label class="item"><span>${v}</span><input type="checkbox" data-perm="${k}" ${m.permissions?.[k]?'checked':''}></label>`).join('')}</div><button class="btn primary section" id="savePerm">حفظ الصلاحيات</button>`);$('savePerm').onclick=()=>{m.permissions=m.permissions||{};document.querySelectorAll('[data-perm]').forEach(c=>m.permissions[c.dataset.perm]=c.checked);closeModal();persist()}}
function newSpace(){simpleModal('إنشاء مساحة',`${field('اسم المساحة','spaceName','مثال: أسرتي')}${selectField('نوع المساحة','spaceType',[['personal','شخصية'],['family','عائلية']])}<button id="saveSimple" class="btn primary section">إنشاء</button>`,()=>{let name=$('spaceName').value.trim();if(!name)return toast('اكتب اسم المساحة');let s=freshSpace(name,$('spaceType').value);db.spaces.push(s);db.activeSpace=s.id;closeModal();persist()})}
function parseAmount(text){let m=text.match(/(\d[\d,\.]*)/);return m?Number(m[1].replace(/,/g,'')):0}
function advanceRecurring(dateStr, freq, day){
  var d = new Date(dateStr + 'T00:00:00');
  if(freq === 'daily'){ d.setDate(d.getDate()+1); }
  else if(freq === 'weekly'){ d.setDate(d.getDate()+7); }
  else { var y = d.getFullYear(), m = d.getMonth()+1; m++; if(m > 12){ m = 1; y++; } var dd = Math.min(day || d.getDate(), new Date(y, m, 0).getDate()); d = new Date(y, m-1, dd); }
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function checkRecurring(){
  var s = current(); if(!s) return;
  s.recurring = s.recurring || [];
  var todayStr = today(); var added = 0, addedInc = 0;
  s.recurring.forEach(function(r){
    if(r.active === false) return;
    var next = r.nextDate || r.startDate || todayStr; var guard = 0;
    while(next <= todayStr && guard < 90){
      guard++;
      var wallet = (s.wallets||[]).find(function(w){ return w.id === r.walletId; });
      if(wallet && Number(r.amount) > 0){
        var _inc=(r.kind==='income');
        var _me=(db&&db.profile)||{};
        s.transactions.push({id:uid(),type:_inc?'income':'expense',transfer:false,title:r.title||(_inc?'دخل متكرر':'مصروف متكرر'),amount:Number(r.amount),currency:r.currency||wallet.currency,walletId:r.walletId,toWalletId:null,category:r.category||(_inc?'راتب':'أخرى'),date:next,note:(_inc?'دخل متكرر تلقائي':'مصروف متكرر تلقائي'),recurringId:r.id,by:String(_me.email||''),byName:String(_me.name||'')});
        if(_inc) addedInc++; else added++;
      }
      next = advanceRecurring(next, r.freq, r.day);
      if(!next) break;
    }
    r.nextDate = next;
  });
  if(added > 0 || addedInc > 0){ persist();
    var _bits=[]; if(addedInc>0) _bits.push(addedInc+' دخل متكرر'); if(added>0) _bits.push(added+' مصروف متكرر');
    notifyUser('🔁 حركات متكررة', 'تم تسجيل '+_bits.join(' و')+' تلقائيًا');
    toast('تم تسجيل '+_bits.join(' و')+' ✅'); }
}
function recurringSection(s){
  var list = (s.recurring||[]);
  return '<div class="row between wrap section"><span class="muted">🔁 المتكرر التلقائي - الدخل والمصاريف بتتسجل لوحدها كل ما ييجي ميعادها، من غير ما تدوس حاجة.</span><span class="row wrap" style="gap:6px"><button class="btn primary" data-action="new-recurring">＋ مصروف متكرر</button><button class="btn" data-action="new-income">＋ دخل متكرر</button></span></div><div class="card section"><div class="list">'+(list.map(function(r){
    var w=(s.wallets||[]).find(function(x){return x.id===r.walletId;});
    var freqLabel=r.freq==='daily'?'يومي':r.freq==='weekly'?'أسبوعي':'شهري';
    var _isInc=(r.kind==='income');
    return '<div class="item"><div class="item-main"><b>'+( _isInc?'💰 ':'')+esc(r.title||'')+'</b><small>'+( _isInc?'دخل متكرر':'مصروف متكرر')+' · '+freqLabel+(r.freq==='monthly'?' · يوم '+(r.day||1):'')+' · من محفظة '+(w?w.name:'—')+' · التصنيف: '+esc(r.category||'أخرى')+'</small><small>المرة الجاية: '+(r.nextDate?esc(fmtDate(r.nextDate)):'—')+' · '+(r.active===false?'متوقف ⏸️':'شغال ✅')+'</small></div><div class="row"><b>'+money(r.amount,r.currency)+'</b><button class="btn small" data-toggle-recurring="'+r.id+'">'+(r.active===false?'▶ تشغيل':'⏸ إيقاف')+'</button><button class="btn small danger" data-delete-recurring="'+r.id+'">×</button></div></div>';
  }).join('')||empty('لا توجد مصاريف متكررة'))+'</div></div>';
}
function newRecurring(kind){ kind=(kind==='income')?'income':'expense'; let s=current(); simpleModal(kind==='income'?'دخل متكرر تلقائي':'مصروف متكرر تلقائي',`<div class="form-grid">${field(kind==='income'?'اسم الدخل':'اسم المصروف','recTitle',kind==='income'?'المرتب / دخل ثابت':'إيجار / اشتراك / نت')}${field('المبلغ','recAmount','0','number')}${selectField('المحفظة','recWallet',s.wallets.map(w=>[w.id,w.name]))}${selectField('التصنيف','recCategory',categoryList().map(function(c){return [c,c];}),kind==='income'?'راتب':'أخرى')}${selectField('التكرار','recFreq',[['monthly','شهري'],['weekly','أسبوعي'],['daily','يومي']])}${field('يوم الاستحقاق (للشهري 1-28)','recDay','1','number')}${field('أول مرة امتى','recStart','', 'date', today())}</div><button id="saveSimple" class="btn primary section">حفظ</button>`,()=>{ let title=$('recTitle').value.trim(),amount=numv('recAmount'),walletId=$('recWallet').value,day=Math.max(1,Math.min(28,numv('recDay')||1)); if(!title||!(amount>0)||!walletId)return toast('أكمل البيانات'); let wallet=s.wallets.find(w=>w.id===walletId); s.recurring=s.recurring||[]; s.recurring.push({id:uid(),kind:kind,title,amount,currency:wallet.currency,walletId,category:$('recCategory').value||(kind==='income'?'راتب':'أخرى'),freq:$('recFreq').value,day,nextDate:$('recStart').value||today(),active:true}); closeModal(); persist(); checkRecurring(); }); }
function categoryList(){ var base=['طعام','مواصلات','راتب','إيجار','فواتير','تسوق','ترفيه','صحة','تعليم','خضار','فاكهة','بنزين','كهربا','مياه','ملابس','جبن','أخرى']; var custom=(db.settings&&db.settings.customCats)||[]; var all=base.concat(custom); return all.filter(function(c,i){ return all.indexOf(c)===i; }); }



function smartAssistant(text){let s=current(),q=text.toLowerCase();let amt=parseAmount(text);
 // صرفت 200 أكل / صرفت 200 مواصلات
 if((q.includes('صرفت')||q.includes('صرف'))&&amt>0){let cat=window.MfaInsights.classifyExpense(text).category;let w=s.wallets.find(x=>!x.isSavings)||s.wallets[0];if(!w)return 'أضف محفظة أولاً عشان أسجل المصروف.';var __negWarn=(walletBalance(s,w)<amt)?` ⚠️ رصيد ${w.name} بقى سالب - سجّلته عادي، راجع المحفظة لما تقدر.`:'';s.transactions.push({id:uid(),type:'expense',title:cat,category:cat,amount:amt,currency:w.currency||db.settings.baseCurrency||'EGP',walletId:w.id,date:today(),note:'مسجل من المساعد: '+text});persist();return `تم ✅ سجلت مصروف ${money(amt)} - ${cat} من محفظة ${w.name}. رصيدها دلوقتي ${money(walletBalance(s,w))}.${__negWarn}`}
 // قبضت 5000
 if((q.includes('قبض')||q.includes('دخل')||q.includes('مرتب'))&&amt>0&&!q.includes('كام')){let w=s.wallets.find(x=>!x.isSavings)||s.wallets[0];if(!w)return 'أضف محفظة أولاً.';s.transactions.push({id:uid(),type:'income',title:'دخل',category:'دخل',amount:amt,currency:w.currency||'EGP',walletId:w.id,date:today(),note:'مسجل من المساعد: '+text});persist();return `تم ✅ سجلت دخل ${money(amt)} في محفظة ${w.name}.`}
 // ادخرت 1000 لهدف
 if((q.includes('ادخر')||q.includes('حوشت')||q.includes('ادخار'))&&amt>0){let g=s.goals[0];if(!g)return 'اعمل هدف ادخار الأول من صفحة الأهداف.';let w=s.wallets.find(x=>!x.isSavings);let sav=s.wallets.find(x=>x.id===g.savingsWalletId)||ensureSavingsWallet(s,g.name);if(walletBalance(s,w)<amt)return 'رصيد المحفظة غير كافٍ للادخار.';g.saved=(Number(g.saved)||0)+amt;s.transactions.push({id:uid(),type:'transfer',title:'ادخار للهدف: '+g.name,category:'ادخار - '+g.name,amount:amt,currency:w.currency||'EGP',walletId:w.id,toWalletId:sav.id,date:today(),note:'من المساعد - تحويل داخلي لا يُحتسب مصروف',goalId:g.id});persist();return `تم ✅ ادخرت ${money(amt)} لهدف "${g.name}" - اتخصم من ${w.name} وراح لمحفظة الادخار. تقدم الهدف: ${money(g.saved)} / ${money(g.target)}.`}
 return answer(text)}
function answer(text){let s=current(),t=txTotals(s,'month'),all=txTotals(s),bal=totalBase(s),net=bal+sum(s.assets,a=>a.value)-sum(s.liabilities,a=>a.balance);let q=text.toLowerCase();if(q.includes('صرفت كام')||q.includes('صرفت')){let td=s.transactions.filter(x=>x.type==='expense'&&x.date===today());return `صرفت النهاردة ${money(sum(td,x=>toBase(x.amount,x.currency)))} - وطول الشهر ${money(t.expense)}.`}if(q.includes('مصروف'))return `مصروفات الشهر المسجلة: ${money(t.expense)}.`;if(q.includes('دخل')||q.includes('قبض'))return `الدخل المسجل هذا الشهر: ${money(t.income)}.`;if(q.includes('ثرو')||q.includes('صافي'))return `صافي الثروة التقريبي: ${money(net)}.`;if(q.includes('محفظ')||q.includes('رصيد'))return `إجمالي أرصدة المحافظ بعد التحويل للعملة الأساسية: ${money(bal)}.`;if(q.includes('ادخار'))return `صافي التدفق هذا الشهر ${money(t.income-t.expense)}. راجع الميزانيات وأهداف الادخار.`;if(q.includes('ديون')||q.includes('دين')||q.includes('عليا'))return `إجمالي الديون المتبقية: ${money(sum(s.liabilities,a=>a.balance))} - عدد الديون: ${s.liabilities.length}.`;
if(q.includes('ميزاني')||q.includes('ميزانية')){if(!s.budgets.length)return 'لسه معملتش ميزانيات — اعملها من صفحة الميزانيات وأنا أتابعها معاك.';var lines=window.MfaInsights.budgetLines(s,monthKey(),_rates(),db?.settings?.baseCurrency||'EGP').map(function(b){var flag=b.pct>=100?'🔴 خلصت!':b.pct>=80?'🟠 قربت تخلص':b.pct>=50?'🟡 في النص':'🟢 تمام';return b.category+': '+money(b.spent)+' من '+money(b.limit)+' ('+b.pct+'%) '+flag;});return 'ميزانيات الشهر:\n'+lines.join('\n');}
if(q.includes('هدف')||q.includes('أهداف')||q.includes('اهداف')){if(!s.goals.length)return 'لسه مفيش أهداف ادخار — اعمل هدف من صفحة الأهداف.';var gl=window.MfaInsights.goalLines(s.goals).map(function(g){return g.name+': '+money(g.saved)+' من '+money(g.target)+' ('+g.pct+'%)';});return 'أهداف الادخار:\n'+gl.join('\n');}
if(q.includes('قارن')||q.includes('الشهر اللي فات')||q.includes('الشهر اللى فات')){var _c=window.MfaInsights.compareMonths(s.transactions,monthKey(),_rates(),db?.settings?.baseCurrency||'EGP');var dExp=_c.expenseDelta,dInc=_c.incomeDelta;return 'مقارنة بالشهر اللي فات:\nمصروف الشهر ده '+money(_c.current.expense)+' — اللي فات '+money(_c.prev.expense)+' ('+(dExp>=0?'زيادة ':'نقصان ')+money(Math.abs(dExp))+')\nدخل الشهر ده '+money(_c.current.income)+' — اللي فات '+money(_c.prev.income)+' ('+(dInc>=0?'زيادة ':'نقصان ')+money(Math.abs(dInc))+')';}
if(q.includes('فواتير')||q.includes('التزام')||q.includes('التزامات')){if(!s.bills.length)return 'مفيش التزامات مسجلة — ضيفها من صفحة الالتزامات.';var bl=s.bills.map(function(b){return b.name+': '+money(Number(b.amount))+' — يوم '+b.day+' ('+(b.frequency==='yearly'?'سنوي':'شهري')+')';});return 'التزاماتك:\n'+bl.join('\n')+'\nالإجمالي: '+money(sum(s.bills,function(b){return Number(b.amount);}));}
if(q.includes('ملخص')||q.includes('تقرير')){var _su=window.MfaInsights.summary(s,monthKey(),_rates(),db?.settings?.baseCurrency||'EGP');return 'ملخص الشهر:\nدخل: '+money(_su.income)+'\nمصروف: '+money(_su.expense)+'\nصافي: '+money(_su.net)+'\nرصيد المحافظ: '+money(_su.wallets)+'\nصافي الثروة: '+money(_su.wealth)+'\nديون: '+money(_su.debts)+'\nاسألني: "ميزانيتي" أو "أهدافي" أو "قارن بالشهر اللي فات" للتفاصيل.';}
if(q.includes('نصيح')||q.includes('نصايح')){var tips=window.MfaInsights.tips(s,monthKey(),_rates(),db?.settings?.baseCurrency||'EGP').map(function(x){if(x.type==='top')return 'أكتر حاجة صرفت عليها الشهر ده: '+x.category+' ('+money(x.amount)+') — راجعها الأول لو عايز توفر.';if(x.type==='budget')return 'ميزانية '+x.category+' قربت تخلص ('+x.pct+'%) — هدّي فيها باقي الشهر.';if(x.type==='deficit')return 'الشهر ده مصروفك أكتر من دخلك بـ '+money(x.diff)+' — حاول تأجل أي مصروف مش ضروري.';if(x.type==='surplus')return 'وفرت '+money(x.diff)+' الشهر ده 🎉 — حوّل جزء منهم لهدف ادخار وقولي "ادخرت 500 لهدف".';return 'الوضع مستقر — سجل مصاريفك أول بأول وقولي "ملخص الشهر" في أي وقت.';});return 'نصايح من بياناتك:\n'+tips.join('\n');}return `أقدر أساعدك في: تسجيل مصروف ("صرفت 200 أكل")، تسجيل دخل ("قبضت 5000")، ادخار ("ادخرت 500 لهدف")، وأسئلة: "ملخص الشهر" / "ميزانيتي" / "أهدافي" / "فواتيري" / "قارن بالشهر اللي فات" / "نصيحة" / "صرفت كام؟" / "دخلي كام؟" / "صافي ثروتي كام؟"`}
function calcEnvelope(){let inc=numv("envIncome")||0;let r=window.MfaInsights.rule502030(inc);$('envNeeds').value=money(r.needs);$('envWants').value=money(r.wants);$('envSave').value=money(r.savings);toast('تم التخصيص ✅')}
function calcYear(){let inc=numv('yearIncome')||0,exp=numv('yearExpense')||0,ann=numv('yearAnnual')||0;let _p=window.MfaInsights.yearPlan(inc,exp,ann);let monthly=_p.monthly,yearly=_p.yearly;$('yearResult').value=money(yearly)+' في السنة ('+money(monthly)+' شهرياً)';toast(yearly>=0?'خطة السنة: هتحوش '+money(yearly):'خطة السنة: هتصرف زيادة '+money(-yearly)+' - راجع مصاريفك')}

function calcWhatIf(){let baseInc=numv('yearIncome')||0,baseExp=numv('yearExpense')||0,ann=numv('yearAnnual')||0;let ip=(numv('whatifIncome')||0)/100;let ep=(numv('whatifExpense')||0)/100;let ni=baseInc*(1+ip);let ne=baseExp*(1+ep);let _p=window.MfaInsights.yearPlan(ni,ne,ann);$('whatifResult').value=money(_p.yearly)+' في السنة ('+money(_p.monthly)+' شهرياً)';toast('النتيجة: '+money(_p.yearly)+' سنوياً')}
function calcGold(){let g=numv('goldGrams')||0,p=numv('goldPrice')||0;let _v=window.MfaInsights.goldValue(g,p);$('goldTotal').value=money(_v);toast('قيمة '+g+' جرام = '+money(_v))}
/* v1 - «مين دفع كام»: تجميع الشهر لكل واحد - دفع كام ودخل كام والصافي */
function whoPaidCard(s){
  try{
    var mk=monthKey();
    var list=(s.transactions||[]).filter(function(t){ return t && !t.transfer && String(t.date||'').slice(0,7)===mk; });
    var people={}, order=[];
    function add(k,name,email){ if(!people[k]){ people[k]={name:name||k,email:email||'',out:0,inc:0}; order.push(k); } }
    (s.members||[]).forEach(function(m){
      if(!m) return;
      var em=String(m.email||'').toLowerCase(), nm=String(m.name||'').trim();
      if(!em) return;                       /* عضو من غير بريد = مكان فاضي، مش شخص */
      add(em, nm||em, em);
    });
    list.forEach(function(t){
      var by=String(t.by||'').toLowerCase(), bn=String(t.byName||'').trim();
      var k=by||(bn?('n:'+bn):'none');
      add(k, bn||'بدون اسم', by);
      var amt=toBase(t.amount,t.currency);
      if(t.type==='income') people[k].inc+=amt; else people[k].out+=amt;
    });
    if(!order.length) return '';
    var totOut=0, totIn=0;
    order.forEach(function(k){ totOut+=people[k].out; totIn+=people[k].inc; });
    var rows=order.map(function(k){
      var p=people[k], net=p.inc-p.out;
      return '<div class="item"><div class="item-main"><b>'+esc(p.name)+'</b><small>دفع من جيبه '+money(p.out)+' · دخل '+money(p.inc)+'</small></div><b class="'+(net>=0?'positive':'negative')+'">'+((net>=0?'+':'')+money(net))+'</b></div>';
    }).join('');
    var netTot=totIn-totOut;
    return '<div class="card section"><h3>🧾 مين دفع كام - الشهر ده</h3>'
      +'<p class="muted tiny">كل واحد دفع كام من جيبه، ودخله كام، والصافي ليه أو عليه. الحساب على الحركات المسجلة بالاسم أو البريد.</p>'
      +'<div class="list">'+rows
      +'<div class="item" style="border-top:1px solid var(--line)"><div class="item-main"><b>الإجمالي</b><small>البيت كله دفع '+money(totOut)+' · دخل '+money(totIn)+'</small></div><b class="'+(netTot>=0?'positive':'negative')+'">'+((netTot>=0?'+':'')+money(netTot))+'</b></div>'
      +'</div></div>';
  }catch(e){ return ''; }
}
function printAnnualReport(){let s=current();let y=new Date().getFullYear();let ytd=s.transactions.filter(x=>x.date?.startsWith(String(y))&&!x.transfer);let inc=sum(ytd.filter(x=>x.type==='income'),x=>toBase(x.amount,x.currency)),exp=sum(ytd.filter(x=>x.type==='expense'),x=>toBase(x.amount,x.currency));let net=totalBase(s)+sum(s.assets,a=>a.value)-sum(s.liabilities,a=>a.balance);let w=window.open('','_blank');w.document.write('<html dir=rtl><head><title>تقرير '+y+'</title><style>body{font-family:Tahoma;padding:30px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:10px;text-align:right}h1{color:#1a3c6e}</style></head><body><h1>💰 تقرير My Finance Assistant السنوي - '+y+'</h1><p>الاسم: '+esc(db.profile.name)+' - البريد: '+esc(db.profile.email)+'</p><table><tr><th>البند</th><th>المبلغ</th></tr><tr><td>دخل السنة</td><td>'+money(inc)+'</td></tr><tr><td>مصروف السنة</td><td>'+money(exp)+'</td></tr><tr><td>صافي التدفق</td><td>'+money(inc-exp)+'</td></tr><tr><td>صافي الثروة</td><td>'+money(net)+'</td></tr></table><h3>الممتلكات</h3><ul>'+s.assets.map(a=>'<li>'+esc(a.name)+' - '+money(a.value)+'</li>').join('')+'</ul><h3>الديون</h3><ul>'+s.liabilities.map(a=>'<li>'+esc(a.name)+' - '+money(a.balance)+'</li>').join('')+'</ul><p>تم إنشاء التقرير من My Finance Assistant — الإصدار \'+((window.__MFA_BUILD_ID)||\'\')+\' - Developed by Dr. Ahmed Abdullah Said</p><button onclick="window.print()">🖨 طباعة / حفظ PDF</button></body></html>');w.document.close()}
function wireView(){const applyTxFilters=()=>{if(!$('txFilterType'))return;txFilters.query=$('txFilterQuery').value;txFilters.type=$('txFilterType').value;txFilters.wallet=$('txFilterWallet').value;txFilters.category=$('txFilterCategory').value;txFilters.from=$('txFilterFrom').value;txFilters.to=$('txFilterTo').value;render()};['txFilterType','txFilterWallet','txFilterCategory','txFilterFrom','txFilterTo'].forEach(id=>{if($(id))$(id).onchange=applyTxFilters});if($('txFilterQuery'))$('txFilterQuery').oninput=()=>{txFilters.query=$('txFilterQuery').value;let pos=$('txFilterQuery').selectionStart;render();if($('txFilterQuery')){$('txFilterQuery').focus();$('txFilterQuery').setSelectionRange(pos,pos)}};if($('clearTxFilters'))$('clearTxFilters').onclick=()=>{Object.assign(txFilters,{from:'',to:'',type:'all',wallet:'all',category:'all',query:''});render()};if($('txViewListBtn'))$('txViewListBtn').onclick=()=>{txView='list';render();};if($('txViewDailyBtn'))$('txViewDailyBtn').onclick=()=>{txView='daily';render();};if($('exportFilteredCSV'))$('exportFilteredCSV').onclick=()=>exportCSV(true);if($('exportReportCSV'))$('exportReportCSV').onclick=exportReportCSV;document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>({ 'new-tx':newTx,'new-wallet':()=>newWallet(),'new-budget':newBudget,'new-bill':newBill,'new-recurring':function(){newRecurring('expense');},'new-income':function(){newRecurring('income');},'new-goal':newGoal,'new-asset':newAsset,'new-liability':newLiability,'new-member':addMember,'new-space':newSpace}[b.dataset.action]||(()=>{}))());document.querySelectorAll('[data-delete-recurring]').forEach(b=>b.onclick=async()=>{if(await mfaConfirm('حذف المصروف المتكرر؟',{title:'حذف المصروف المتكرر',ok:'احذف',danger:true})){let s=current();s.recurring=(s.recurring||[]).filter(r=>r.id!==b.dataset.deleteRecurring);persist();}});document.querySelectorAll('[data-toggle-recurring]').forEach(b=>b.onclick=()=>{let s=current();let r=(s.recurring||[]).find(x=>x.id===b.dataset.toggleRecurring);if(r){r.active=r.active===false;persist();}});document.querySelectorAll('[data-edit-tx]').forEach(b=>b.onclick=()=>editTx(b.dataset.editTx));document.querySelectorAll('[data-delete-tx]').forEach(b=>b.onclick=async()=>{if(await mfaConfirm('حذف الحركة؟',{title:'حذف الحركة',ok:'احذف',danger:true})){pushUndo('الحركة');let s=current();let removed=s.transactions.find(t=>t.id===b.dataset.deleteTx);s.transactions=s.transactions.filter(t=>t.id!==b.dataset.deleteTx);if(removed?.billId){let linked=s.bills.find(x=>x.id===removed.billId);if(linked)linked.paidMonth=''}if(removed?.liabilityId){let linked=s.liabilities.find(x=>x.id===removed.liabilityId);if(linked)linked.balance=Number(linked.balance||0)+Number(removed.amount||0)}if(removed?.goalId){let gg=s.goals.find(x=>x.id===removed.goalId);if(gg){if(removed.isWithdrawal)gg.saved=Number(gg.saved||0)+Number(removed.amount||0);else gg.saved=Math.max(0,Number(gg.saved||0)-Number(removed.amount||0))}}persist()}});document.querySelectorAll('[data-edit-wallet]').forEach(b=>b.onclick=()=>newWallet(b.dataset.editWallet));document.querySelectorAll('[data-delete-wallet]').forEach(b=>b.onclick=async()=>{let s=current(),id=b.dataset.deleteWallet;if(s.transactions.some(t=>t.walletId===id||t.toWalletId===id))return toast('لا يمكن حذف محفظة مرتبطة بحركات مالية');if(await mfaConfirm('حذف المحفظة؟',{title:'حذف المحفظة',ok:'احذف',danger:true})){pushUndo('المحفظة');s.wallets=s.wallets.filter(w=>w.id!==id);persist()}});document.querySelectorAll('[data-transfer]').forEach(b=>b.onclick=()=>{newTx();$('txType').value='transfer';$('txType').dispatchEvent(new Event('change'));$('txWallet').value=b.dataset.transfer;let w=current().wallets.find(x=>x.id===b.dataset.transfer);if(w)$('txCurrency').value=w.currency});document.querySelectorAll('[data-delete-budget]').forEach(b=>b.onclick=()=>{pushUndo('الميزانية');current().budgets=current().budgets.filter(x=>x.id!==b.dataset.deleteBudget);persist()});document.querySelectorAll('[data-edit-budget]').forEach(b=>b.onclick=()=>newBudget(b.dataset.editBudget));if($('budgetMonth'))$('budgetMonth').onchange=()=>{budgetMonth=$('budgetMonth').value||monthKey();render()};document.querySelectorAll('[data-pay-bill]').forEach(b=>b.onclick=()=>payBill(b.dataset.payBill));document.querySelectorAll('[data-delete-bill]').forEach(b=>b.onclick=()=>{pushUndo('الالتزام / الفاتورة');current().bills=current().bills.filter(x=>x.id!==b.dataset.deleteBill);persist()});document.querySelectorAll('[data-add-goal]').forEach(b=>b.onclick=()=>addGoalAmount(b.dataset.addGoal));document.querySelectorAll('[data-withdraw-goal]').forEach(b=>b.onclick=()=>withdrawGoalAmount(b.dataset.withdrawGoal));document.querySelectorAll('[data-edit-goal]').forEach(b=>b.onclick=()=>newGoal(b.dataset.editGoal));document.querySelectorAll('[data-delete-goal]').forEach(b=>b.onclick=async()=>{let s=current(),g=s.goals.find(x=>x.id===b.dataset.deleteGoal);if(!g)return;let sav=s.wallets.find(w=>w.id===g.savingsWalletId);let bal=sav?walletBalance(s,sav):0;let msg='حذف هدف الادخار؟';if(sav&&bal>0)msg+='\nمحفظة الادخار فيها '+money(bal)+' - هتفضل موجودة كمحفظة عادية ومش هتتمسح، عشان فلوسك متضيعش.';if(await mfaConfirm(msg,{title:'حذف هدف الادخار',ok:'احذف',danger:true})){pushUndo('هدف الادخار');s.goals=s.goals.filter(x=>x.id!==b.dataset.deleteGoal);if(sav){sav.isSavings=false;sav.goalName='';sav.name=sav.name.replace('💰 ادخار: ','💰 كان هدف: ')}persist();toast('تم حذف الهدف - محفظة الادخار فضلت موجودة عشان فلوسك')}});document.querySelectorAll('[data-delete-asset]').forEach(b=>b.onclick=()=>{pushUndo('الأصل');current().assets=current().assets.filter(x=>x.id!==b.dataset.deleteAsset);persist()});document.querySelectorAll('[data-pay-liability]').forEach(b=>b.onclick=()=>payLiability(b.dataset.payLiability));document.querySelectorAll('[data-delete-liability]').forEach(b=>b.onclick=async()=>{let s=current(),id=b.dataset.deleteLiability;if(s.transactions.some(t=>t.liabilityId===id)&&!(await mfaConfirm('يوجد سجل سداد لهذا الدين. حذفه سيحذف بيانات الدين فقط مع الاحتفاظ بالحركات المالية. هل تريد المتابعة؟',{title:'حذف الدين',ok:'احذف',danger:true})))return;pushUndo('الدين');s.liabilities=s.liabilities.filter(x=>x.id!==id);persist()});document.querySelectorAll('[data-edit-member]').forEach(b=>b.onclick=()=>editMember(b.dataset.editMember));if($('calcBtn'))$('calcBtn').onclick=()=>{let _spm=window.MfaInsights.savingsPerMonth(numv('calcTarget'),numv('calcSaved'),numv('calcMonths'));$('calcResult').value=_spm===null?'أدخل مدة صحيحة':money(_spm)};if($('installmentRate')){let t=txTotals(current(),'month');$('installmentOutput').textContent=`بناءً على الدخل المسجل (${money(t.income)}): الحد التقديري عند النسبة المدخلة = ${money(window.MfaInsights.installmentCap(t.income,numv('installmentRate')))}.`;$('installmentRate').oninput=()=>{$('installmentOutput').textContent=`بناءً على الدخل المسجل (${money(t.income)}): الحد التقديري = ${money(window.MfaInsights.installmentCap(t.income,numv('installmentRate')))}.`}}if($('askBtn'))$('askBtn').onclick=()=>{let input=$('ask'),text=input.value.trim();if(!text)return;let s=current();if(current().type==='family' && !canViewPage('transactions') && /(صرفت|صرف|دفعت|اشتريت)/.test(text) && /\d/.test(text)){ s.chat.push({role:'أنت',text},{role:'المساعد',text:'ماعندكش صلاحية تسجيل مصاريف في مساحة العائلة دي 🔒 اطلب من رب الأسرة يفعّل صلاحية الحركات.'}); } else { s.chat.push({role:'أنت',text},{role:'المساعد',text:smartAssistant(text)}); }persist()};if($('famInput')){$('famInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendFamilyMsg()});let fb=$('famBox');if(fb)fb.scrollTop=fb.scrollHeight}if($('famPhotoInput'))$('famPhotoInput').onchange=()=>{let f=$('famPhotoInput').files[0];sendChatPhoto(f);$('famPhotoInput').value='';};
if($('floatPhotoInput'))$('floatPhotoInput').onchange=()=>{let f=$('floatPhotoInput').files[0];sendChatPhoto(f);$('floatPhotoInput').value='';};
if($('profilePhotoInput'))$('profilePhotoInput').onchange=()=>{let f=$('profilePhotoInput').files[0];if(!f)return;let rd=new FileReader();rd.onload=()=>{let img=new Image();img.onload=()=>{try{let max=200,sc=Math.min(1,max/Math.max(img.width,img.height));let cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.width*sc));cv.height=Math.max(1,Math.round(img.height*sc));let cx=cv.getContext('2d');cx.drawImage(img,0,0,cv.width,cv.height);let url=cv.toDataURL('image/jpeg',0.6);db.profile.photo=url;let p=$('profilePhotoPreview');if(p){p.src=url;p.style.display='block';}persist();toast('تم حفظ صورتك ✅');}catch(e){toast('تعذر حفظ الصورة - جرب صورة أصغر');}};img.onerror=()=>toast('تعذر قراءة الصورة');img.src=rd.result;};rd.readAsDataURL(f);$('profilePhotoInput').value='';};
if($('soundEffectsChk')){ $('soundEffectsChk').checked = db.settings.soundEffects!==false; $('soundEffectsChk').onchange=()=>{ db.settings.soundEffects=$('soundEffectsChk').checked; persist(); toast(db.settings.soundEffects?'تم تفعيل المؤثرات الصوتية 🔊':'تم إيقاف المؤثرات الصوتية 🔇'); }; }if($('soundTestBtn'))$('soundTestBtn').onclick=()=>beepAlarm(true);
if($('refreshRatesBtn'))$('refreshRatesBtn').onclick=()=>refreshRates(true);if($('notifPermBtn'))$('notifPermBtn').onclick=()=>{ if(window.Notification){ Notification.requestPermission().then(function(p){ toast(p==='granted'?'تم تفعيل إشعارات المتصفح ✅ (بتظهر والتطبيق مفتوح)':'لم يتم تفعيل الإشعارات'); }); } else toast('المتصفح ده مش بيدعم الإشعارات'); };try{ var _ru=$('ratesUpdatedAt'); if(_ru) _ru.textContent=db.settings.ratesUpdatedAt?'آخر تحديث: '+new Date(db.settings.ratesUpdatedAt).toLocaleString('en-GB'):'لسه متحدثتش - دوس تحديث'; }catch(e){}
if($('saveSettings'))$('saveSettings').onclick=()=>{db.profile.name=$('profileName').value.trim()||db.profile.name;var _fe=window.__MFA_getFirebaseEmail&&window.__MFA_getFirebaseEmail();if(_fe)db.profile.email=_fe;if($('profileStatus'))db.profile.status=$('profileStatus').value.trim();db.settings.baseCurrency=$('baseCurrency').value;if($('language'))db.settings.language=$('language').value;let badRate=false;for(const [code,id] of [['USD','rateUSD'],['EUR','rateEUR'],['SAR','rateSAR'],['AED','rateAED'],['GBP','rateGBP']]){const value=Number($(id).value);if(!Number.isFinite(value)||value<=0){badRate=true;continue;}db.settings.rates[code]=value;}db.settings.gold21=numv('goldRate')||0;db.settings.silverGram=numv('silverRate')||55;db.settings.pin='';try{ if($('vapidKey')&&$('vapidKey').value) localStorage.setItem('mfa_fcm_vapid',$('vapidKey').value.trim()); }catch(e){}persist();toast(badRate?'تم حفظ اسمك وبروفايلك ✅ (في سعر عملة غلط، اتساب زي ما هو)':'تم حفظ الإعدادات ✅')};if($('enableNotifBtn'))$('enableNotifBtn').onclick=()=>{ requestPushNotifications(); };if($('vapidKey')){ try{ $('vapidKey').value=localStorage.getItem('mfa_fcm_vapid')||''; }catch(e){} }if($('deleteAccountBtn'))$('deleteAccountBtn').onclick=async()=>{ if(!(await mfaConfirm('⚠️ هتحذف حسابك نهائيًا؟\nكل بياناتك في السحابة هتتمسح ومش هترجع.',{title:'حذف الحساب نهائيًا',ok:'متابعة',danger:true})))return; var word=await mfaPrompt('اكتب كلمة "حذف" للتأكيد:', '', {title:'تأكيد حذف الحساب',ok:'تأكيد',danger:true}); if(word!=='حذف')return toast('اتلغى'); if(window.__MFA_deleteAccount){ window.__MFA_deleteAccount().then(function(res){ if(res==='deleted'){ try{localStorage.removeItem(KEY);}catch(e){} try{localStorage.removeItem(USER_KEY);}catch(e){} toast('تم حذف حسابك ✅'); location.reload(); } else if(res==='reauth'){ toast('لأمان Firebase لازم تسجل دخول تاني الأول — سجل خروج وادخل بالبريد وكلمة المرور تاني، وبعدين حاول حذف الحساب.'); } else { toast('تعذر حذف الحساب. حاول تاني.'); } }); } else { if(await mfaConfirm('مفيش اتصال بـ Firebase دلوقتي. امسح بيانات المتصفح بس؟',{title:'مسح بيانات المتصفح',ok:'امسح',danger:true})){ try{localStorage.removeItem(KEY);}catch(e){} try{localStorage.removeItem(USER_KEY);}catch(e){} location.reload(); } } };if($('addCatBtn'))$('addCatBtn').onclick=()=>{var v=$('newCatInput');var name=v.value.trim();if(!name)return toast('اكتب اسم الفئة');db.settings=db.settings||{};db.settings.customCats=db.settings.customCats||[];if(categoryList().indexOf(name)>=0)return toast('الفئة دي موجودة');db.settings.customCats.push(name);persist();toast('تمت إضافة الفئة ✅');};document.querySelectorAll('[data-del-cat]').forEach(function(b){b.onclick=()=>{var name=b.dataset.delCat;db.settings.customCats=(db.settings.customCats||[]).filter(function(c){return c!==name;});persist();};});if($('exportBackup'))$('exportBackup').onclick=exportBackup;if($('importBackup'))$('importBackup').onclick=()=>$('backupFile').click();if($('exportEncBackup'))$('exportEncBackup').onclick=exportEncryptedBackup;if($('importEncBackup'))$('importEncBackup').onclick=()=>$('encBackupFile').click();if($('encBackupFile'))$('encBackupFile').onchange=function(e){importEncryptedBackup(e.target.files[0]);e.target.value='';};if($('backupFile'))$('backupFile').onchange=importBackup;if($('exportCSV'))$('exportCSV').onclick=exportCSV;if($('resetData'))$('resetData').onclick=async()=>{if(await mfaConfirm('سيتم حذف بيانات هذا التطبيق من هذا المتصفح. هل أنت متأكد؟',{title:'إعادة ضبط البيانات',ok:'أعد الضبط',danger:true})){pushUndo('كل البيانات');db=seed();persist();toast('تمت إعادة الضبط')}}}
function exportBackup(){let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});download(blob,'my-finance-assistant.2-backup.json')}
async function exportEncryptedBackup(){
  try{
    let pass=await mfaPrompt('كلمة مرور للنسخة المشفرة (احفظها — بدونها ما تقدر تستعيد):', '', {title:'نسخة مشفرة',ok:'تشفير'}); if(!pass) return;
    let enc=new TextEncoder();
    let salt=crypto.getRandomValues(new Uint8Array(16));
    let km=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
    let key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:100000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt']);
    let iv=crypto.getRandomValues(new Uint8Array(12));
    let ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,enc.encode(JSON.stringify(db)));
    let payload={v:1,salt:Array.from(salt),iv:Array.from(iv),ct:Array.from(new Uint8Array(ct))};
    let blob=new Blob([JSON.stringify(payload)],{type:'application/json'});
    download(blob,'my-finance-assistant.encrypted-backup.json');
    toast('تم تصدير نسخة مشفرة ✅');
  }catch(e){ toast('تعذر التشفير'); }
}
async function importEncryptedBackup(file){
  if(!file) return;
  let pass=await mfaPrompt('كلمة مرور النسخة المشفرة:', '', {title:'فتح النسخة المشفرة',ok:'فتح'}); if(!pass) return;
  let r=new FileReader();
  r.onload=async function(){
    try{
      let obj=JSON.parse(r.result);
      let salt=new Uint8Array(obj.salt), iv=new Uint8Array(obj.iv), ct=new Uint8Array(obj.ct);
      let km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
      let key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:100000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
      let pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct);
      let d=JSON.parse(new TextDecoder().decode(pt));
      if(!d||!Array.isArray(d.spaces)||!d.spaces.length) throw new Error('invalid');
      d.settings=d.settings&&typeof d.settings==='object'?d.settings:{};
      d.settings.rates={USD:50,EUR:54,SAR:13.3,AED:13.6,GBP:64,...(d.settings.rates&&typeof d.settings.rates==='object'?d.settings.rates:{})};
      for(const c of ['USD','EUR','SAR','AED','GBP']) if(!(Number(d.settings.rates[c])>0)) d.settings.rates[c]=({USD:50,EUR:54,SAR:13.3,AED:13.6,GBP:64})[c];
      d.settings.baseCurrency=['EGP','USD','EUR','SAR','AED','GBP'].includes(d.settings.baseCurrency)?d.settings.baseCurrency:'EGP';
      d.profile=d.profile||{name:'مستخدم',email:''};
      d.spaces.forEach(x=>{for(let k of ['members','wallets','transactions','budgets','bills','goals','assets','liabilities','chat']) if(!Array.isArray(x[k])) x[k]=[];});
      if(await mfaConfirm('استبدال البيانات الحالية بالنسخة المختارة؟',{title:'استعادة النسخة',ok:'استبدل',danger:true})){ pushUndo('البيانات الحالية قبل الاستعادة'); db=d; db.activeSpace=db.spaces.some(x=>x.id===db.activeSpace)?db.activeSpace:db.spaces[0].id; persist(); toast('تمت الاستعادة ✅'); }
    }catch(e){ toast('كلمة المرور غلط أو ملف غير صالح'); }
  };
  r.readAsText(file);
}
function exportReportCSV(){let s=current(),now=new Date(),year=now.getFullYear(),rows=[['الشهر','الدخل','المصروفات','صافي التدفق','العملة الأساسية']];for(let i=11;i>=0;i--){let d=new Date(year,now.getMonth()-i,1),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),ts=s.transactions.filter(t=>t.date?.startsWith(key)&&!t.transfer),inc=sum(ts.filter(t=>t.type==='income'),t=>toBase(t.amount,t.currency)),exp=sum(ts.filter(t=>t.type==='expense'),t=>toBase(t.amount,t.currency));rows.push([key,inc.toFixed(2),exp.toFixed(2),(inc-exp).toFixed(2),db.settings.baseCurrency||'EGP'])}let csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'my-finance-annual-report.csv')}
function exportCSV(filtered=false){let rows=[['date','type','title','category','amount','currency','wallet']];let items=current().transactions;if(filtered)items=items.filter(t=>(txFilters.type==='all'||t.type===txFilters.type)&&(txFilters.wallet==='all'||t.walletId===txFilters.wallet)&&(txFilters.category==='all'||(t.category||'أخرى')===txFilters.category)&&(!txFilters.from||t.date>=txFilters.from)&&(!txFilters.to||t.date<=txFilters.to)&&(!txFilters.query||(t.title||'').toLowerCase().includes(txFilters.query.toLowerCase())||(t.note||'').toLowerCase().includes(txFilters.query.toLowerCase())));items.forEach(t=>rows.push([t.date,t.type,t.title,t.category,t.amount,t.currency,current().wallets.find(w=>w.id===t.walletId)?.name||'']));let csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'my-finance-transactions.csv')}
function download(blob,name){try{let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);try{a.remove();}catch(e){}},1000);try{toast('اتنزل الملف: '+name+' ✅');}catch(e){}}catch(e){console.warn(e);try{toast('مش قادر أنزّل الملف — جرّب تاني');}catch(_e){}}}
function importBackup(e){let file=e.target.files[0];if(!file)return;let r=new FileReader();r.onload=async()=>{try{let d=JSON.parse(r.result);if(!d||!Array.isArray(d.spaces)||!d.spaces.length||!d.settings||!d.spaces.every(x=>x&&typeof x.id==='string'&&Array.isArray(x.wallets)&&Array.isArray(x.transactions)))throw Error();d.settings=d.settings&&typeof d.settings==='object'?d.settings:{};d.settings.rates={USD:50,EUR:54,SAR:13.3,AED:13.6,GBP:64,...(d.settings.rates&&typeof d.settings.rates==='object'?d.settings.rates:{})};for(const c of ['USD','EUR','SAR','AED','GBP'])if(!(Number(d.settings.rates[c])>0))d.settings.rates[c]=({USD:50,EUR:54,SAR:13.3,AED:13.6,GBP:64})[c];d.settings.baseCurrency=['EGP','USD','EUR','SAR','AED','GBP'].includes(d.settings.baseCurrency)?d.settings.baseCurrency:'EGP';d.profile=d.profile||{name:'مستخدم',email:''};d.spaces.forEach(x=>{for(let k of ['members','wallets','transactions','budgets','bills','goals','assets','liabilities','chat'])if(!Array.isArray(x[k]))x[k]=[]});if(await mfaConfirm('استبدال البيانات الحالية بالنسخة المختارة؟',{title:'استعادة النسخة',ok:'استبدل',danger:true})){pushUndo('البيانات الحالية قبل الاستعادة');db=d;db.activeSpace=db.spaces.some(x=>x.id===db.activeSpace)?db.activeSpace:db.spaces[0].id;persist();toast('تمت الاستعادة')}}catch(err){toast('ملف النسخة الاحتياطية غير صالح')}e.target.value=''};r.readAsText(file)}
$('sideNav').onclick=e=>{let b=e.target.closest('[data-page]');if(b){document.body.classList.remove('menu-open');go(b.dataset.page)}};if($('menuBtn'))$('menuBtn').onclick=()=>toggleTopMenu();$('spaceSelect').onchange=e=>{try{var _sp=(db.spaces||[]).filter(function(x){return x.id===e.target.value;})[0];if(_sp)_sp.keep=1;}catch(_e){}db.activeSpace=e.target.value;db.activeSpaceByUser=true;persist()};$('quickAdd').onclick=newTx;$('closeModal').onclick=closeModal;$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};function theme(){try{var isLight=!document.body.classList.contains('light');document.body.classList.toggle('light',isLight);document.documentElement.classList.toggle('light',isLight);if(typeof db!=='undefined'&&db&&db.settings){db.settings.theme=isLight?'light':'dark';try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}} }catch(e){console.warn(e)} syncThemeColor();}['themeBtn','themeBtn2'].forEach(id=>$(id).onclick=theme);if(!db.settings.themeMigrated){db.settings.theme='light';db.settings.themeMigrated=1;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}if(db.settings.theme!=='dark'){document.body.classList.add('light');document.documentElement.classList.add('light');db.settings.theme='light';}else{document.body.classList.remove('light');document.documentElement.classList.remove('light');}syncThemeColor();

// --- PWA INSTALL (real) ---
(function(){
  if('serviceWorker' in navigator){
    var _reloadedOnce=false;
    navigator.serviceWorker.addEventListener('controllerchange',function(){
      if(_reloadedOnce) return; _reloadedOnce=true;
      try{ toast('نزّلنا آخر نسخة ✅'); }catch(e){}
      setTimeout(function(){ try{ location.reload(); }catch(e){} },500);
    });
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(function(reg){
      /* مفيش reg.update() هنا: التسجيل نفسه بيعمل فحص للتحديث، والنداء اليدوي في نفس اللحظة
         بيرمي «Failed to update a ServiceWorker» في الكونسول. الفحص الدوري تحت كفاية. */
      setInterval(function(){ try{ reg.update(); }catch(e){} }, 60*1000);
      document.addEventListener('visibilitychange',function(){ if(!document.hidden){ try{ reg.update(); }catch(e){} } });
    }).catch(function(){});
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; var b = document.getElementById('installBtn'); if(b) b.style.display = ''; });
  window.addEventListener('appinstalled', function(){ var b = document.getElementById('installBtn'); if(b) b.style.display = 'none'; });
  window.__MFA_install = function(){
    if(deferred){ deferred.prompt(); deferred.userChoice.then(function(r){ if(r.outcome==='accepted'){ var b=document.getElementById('installBtn'); if(b)b.style.display='none'; } deferred = null; }); }
    else { modal('التثبيت', '<p>للتثبيت على الموبايل:</p><p><b>أندرويد (Chrome):</b> دوس ⋮ فوق ← Add to Home screen / تثبيت التطبيق</p><p><b>iPhone (Safari):</b> دوس زر المشاركة ← Add to Home Screen</p><p class=muted>لو زرار التثبيت ظهر فوق، دوس عليه للتثبيت على طول.</p>'); }
  };
  var ib = document.getElementById('installBtn'); if(ib) ib.onclick = function(){ window.__MFA_install(); };
})();


setInterval(function(){ try{ if(typeof refreshRates==='function') refreshRates(false); }catch(e){} }, 30*60*1000);
  handleJoinParam(); window.addEventListener('load', handleJoinParam);
  window.__MFA_getDB=()=>db;
window.__MFA_seedDB=()=>seed();
window.__MFA_setDB=(next)=>{if(!next||!Array.isArray(next.spaces)||!next.spaces.length)throw new Error('Invalid finance data');db=next;db.settings=db.settings||seed().settings;db.settings.rates={...seed().settings.rates,...(db.settings.rates||{})};db.profile=db.profile||{name:'مستخدم',email:''};db.spaces.forEach(s=>{for(const k of ['members','wallets','transactions','budgets','bills','goals','assets','liabilities','chat','familyChat','ioUs'])if(!Array.isArray(s[k]))s[k]=[]});try{if(!db.activeSpaceByUser){var _cs=(db.spaces||[]).filter(function(x){return x&&x.id===db.activeSpace;})[0];if(_cs&&_cs.type==='family'){var _ps=(db.spaces||[]).filter(function(x){return x&&x.type==='personal';})[0];if(_ps){db.activeSpace=_ps.id;}}}}catch(e){}localStorage.setItem(KEY,JSON.stringify(db));render()};
window.switchToFamilySpace=()=>{let f=db.spaces.find(x=>x.type==='family');if(!f){createFamilySpace();return;}f.keep=1;db.activeSpace=f.id;db.activeSpaceByUser=true;persist();goPage('family');};

// ---- Notifications ----
function notifyUser(title, body){
  db.notifications = db.notifications||[];
  db.notifications.unshift({id:uid(), title:title, body:body||'', time:new Date().toLocaleString('en-GB'), read:false});
  db.notifications = db.notifications.slice(0,50);
  try{ localStorage.setItem(KEY, JSON.stringify(db)); }catch(e){}
  try{ if(window.Notification && Notification.permission==='granted' && document.hidden) new Notification(title, {body:body||''}); }catch(e){}
  render();
}
function openNotifPanel(){
  var list = (db.notifications||[]);
  var html = list.length ? list.map(function(n){ return '<div class="card" style="margin-bottom:8px;opacity:'+(n.read?'0.6':'1')+'"><b>'+esc(n.title)+'</b><div class="muted">'+esc(n.body||'')+'</div><small class="muted">'+esc(n.time||'')+'</small></div>'; }).join('') : '<p class="muted">مفيش إشعارات لسه</p>';
  modal('🔔 الإشعارات', html + '<button class="btn section" onclick="markAllNotifRead()">تعليم الكل كمقروء</button>');
}
function markAllNotifRead(){ (db.notifications||[]).forEach(function(n){ n.read=true; }); persist(); closeModal(); render(); }
// ---- Live rates: Frankfurter (currencies) + goldprice.org (gold), both free, no key ----
var __mfaRatesBusy=false;
function refreshRates(manual){
  if(__mfaRatesBusy) return; __mfaRatesBusy=true;
  var done = function(msg){ __mfaRatesBusy=false; if(manual) toast(msg); try{ checkPriceAlerts(); }catch(e){} render(); };
  var applyRates = function(rates, gold21, source){
    db.settings.rates = rates; db.settings.gold21 = gold21; db.settings.ratesUpdatedAt = Date.now(); db.settings.ratesSource = source; if(window.__mfaLastFeed && window.__mfaLastFeed.assets){ try{ db.livePrices={updatedAt:Date.now(), source:source, assets:window.__mfaLastFeed.assets.map(function(a){ var d=a.directions||{}; var sb=(d.sell&&d.sell.best)||{}; var bb=(d.buy&&d.buy.best)||{}; return {slug:a.slug||'', category:a.category||'', unit:a.unit||'', sell:sb.value||0, buy:bb.value||0, seller:sb.sellerAr||sb.seller||'', verdict:(d.sell&&d.sell.verdict)||''}; })}; }catch(e){} }
    try{ var hist=JSON.parse(localStorage.getItem('mfa_price_history')||'[]'); hist.push({t:Date.now(),usd:rates.USD,gold21:gold21,source:source}); if(hist.length>60) hist=hist.slice(-60); localStorage.setItem('mfa_price_history',JSON.stringify(hist)); }catch(e){}
    persist();
    done('تم تحديث الأسعار ✅ (' + source + ') — دهب 21: ' + gold21.toLocaleString('en-GB') + ' ج/جرام');
  };
  var fallbackGlobal = function(){
    fetch('https://api.frankfurter.app/latest?from=USD&to=EGP,EUR,SAR,AED,GBP').then(function(r){ return r.json(); }).then(function(fx){
      var usdEgp = fx.rates && fx.rates.EGP; if(!usdEgp) throw new Error('fx');
      var conv = function(v){ return Math.round((usdEgp / v)*100)/100; };
      return fetch('https://data-asg.goldprice.org/dbXRates/USD').then(function(r){ return r.json(); }).then(function(g){
        var ounce = g.items && g.items[0] && g.items[0].xauPrice; if(!ounce) throw new Error('gold');
        var gold21 = Math.round(ounce / 31.1035 * (21/24) * usdEgp);
        applyRates({USD: Math.round(usdEgp*100)/100, EUR: conv(fx.rates.EUR), SAR: conv(fx.rates.SAR), AED: conv(fx.rates.AED), GBP: conv(fx.rates.GBP)}, gold21, 'عالمي');
      });
    }).catch(function(e){ done('تعذر تحديث الأسعار - اتأكد إن عندك إنترنت'); });
  };
  // المصدر الأساسي: Daleelak - أسعار السوق المصري المرخص (بنوك + تجار دهب)، مجاني وبدون مفتاح
  fetch('https://getdaleelak.com/api/v1/feed.json', {headers:{'X-Contact':'My Finance Assistant app'}}).then(function(r){ if(!r.ok) throw new Error('daleelak'); return r.json(); }).then(function(data){
    window.__mfaLastFeed = data;
    var assets = data.assets || [];
    var bySlug = function(){ for(var i=0;i<arguments.length;i++){ var s=arguments[i]; var a=assets.find(function(x){ return x.slug===s; }); if(a) return a; } return null; };
    var byKeys = function(keys){ return assets.find(function(a){ var hay=((a.slug||'')+' '+(a.id||'')+' '+(a.unit||'')).toLowerCase(); return keys.some(function(k){ return hay.indexOf(k)>=0; }); }); };
    var priceOf = function(a){ if(!a) return 0; if(a.benchmark && a.benchmark.sell) return a.benchmark.sell; if(a.directions && a.directions.sell && a.directions.sell.best) return a.directions.sell.best.value; if(a.directions && a.directions.buy && a.directions.buy.best) return a.directions.buy.best.value; return 0; };
    var usd = bySlug('us-dollar') || byKeys(['us-dollar']);
    var eur = bySlug('euro') || byKeys(['euro']);
    var sar = bySlug('saudi-riyal','saudi-arabian-riyal') || byKeys(['saudi','riyal']);
    var aed = bySlug('uae-dirham','emirati-dirham') || byKeys(['emirates','dirham']);
    var gbp = bySlug('british-pound','pound-sterling') || byKeys(['pound','sterling']);
    var gold = bySlug('gold-21k') || byKeys(['gold-21','21k']);
    var rates = { USD: priceOf(usd), EUR: priceOf(eur), SAR: priceOf(sar), AED: priceOf(aed), GBP: priceOf(gbp) };
    var gold21 = Math.round(priceOf(gold));
    if(!(rates.USD > 0) || !(gold21 > 0)) throw new Error('incomplete');
    applyRates(rates, gold21, 'Daleelak - السوق المصري');
  }).catch(function(e){ fallbackGlobal(); });
}
// ---- Live prices page (Lahzy-style: gold / silver / currencies / ingots + price alerts) ----
var __priceTab = 'gold';
function priceVerdictLabel(v){ if(v==='favorable') return '✅ وقت مناسب'; if(v==='unfavorable') return '⚠️ مش مناسب'; if(v==='ordinary') return '➖ عادي'; return ''; }
function livePriceOf(slug){
  var lp = db.livePrices||null;
  if(lp && lp.assets){ var a = lp.assets.find(function(x){ return x.slug===slug; }); if(a) return a; }
  return null;
}
function priceRowHTML(name, sell, buy, seller, verdict, hideSeller){
  var f = function(n){ return n ? Math.round(n).toLocaleString('en-GB') : '—'; };
  var who = hideSeller ? 'أفضل سعر في السوق المصري' : ('أفضل سعر: ' + esc(seller||'السوق'));
  return '<div class="item"><div class="item-main"><b>' + esc(name) + '</b><small class="muted">' + who + '</small><small>' + priceVerdictLabel(verdict) + '</small></div><div style="text-align:left"><div><small class="muted">تشتري بـ </small><b>' + f(sell) + ' ج</b></div><div><small class="muted">تبيع بـ </small><b>' + f(buy) + ' ج</b></div></div></div>';
}
function priceTabHTML(tab){
  var lp = db.livePrices||null;
  var assets = (lp && lp.assets) || [];
  if(tab === 'gold'){
    var golds = assets.filter(function(a){ return a.category==='metals' && a.slug.indexOf('gold')>=0; });
    if(golds.length){
      golds.sort(function(a,b){ var ka=parseInt(a.slug.replace(/[^0-9]/g,''))||0, kb=parseInt(b.slug.replace(/[^0-9]/g,''))||0; return kb-ka; });
      return '<div class="card section"><div class="list">' + golds.map(function(a){ var k=a.slug.replace(/[^0-9]/g,''); return priceRowHTML('ذهب عيار ' + k, a.sell, a.buy, a.seller, a.verdict, true); }).join('') + '</div><p class="muted tiny">الأسعار دي من تجار ذهب مرخصين في السوق المصري. المصدر بيسمّي التاجر بأسماء زي BTC أو iSagha — دي أسماء محلات وشركات ذهب، مش عملات رقمية.</p></div>';
    }
    var g21 = db.settings.gold21||0;
    if(g21 > 0){ return '<div class="card section"><div class="list">' + [[24,24/21],[22,22/21],[21,1],[18,18/21],[14,14/21]].map(function(p){ return priceRowHTML('ذهب عيار ' + p[0] + ' (محسوب)', g21*p[1], g21*p[1], 'عالمي', ''); }).join('') + '</div><p class="muted tiny">أسعار محسوبة من الذهب العالمي - حدّث الأسعار عشان تشوف أسعار السوق المصري بيع وشراء.</p></div>'; }
    return '<p class="muted">لسه مفيش أسعار - دوس تحديث الأسعار.</p>';
  }
  if(tab === 'silver'){
    var sil = assets.filter(function(a){ return a.category==='metals' && a.slug.indexOf('silver')>=0; });
    if(sil.length) return '<div class="card section"><div class="list">' + sil.map(function(a){ return priceRowHTML('فضة ' + (a.slug.replace('silver-','').replace('-',' ')||'فضة'), a.sell, a.buy, a.seller, a.verdict, true); }).join('') + '</div><p class="muted tiny">الأسعار من تجار فضة مرخصين في السوق المصري.</p></div>';
    var sg=Number(db.settings.silverGram)||55; return '<div class="card section"><div class="list">'+priceRowHTML('فضة 999 (جرام)', sg, Math.round(sg*0.97), 'سعر يدوي من الإعدادات', '')+'</div><p class="muted tiny">المصدر مش بيعرض فضة — السعر ده من إعداداتك. عدّله من الإعدادات أو حدّث الأسعار لو المصدر أضافها.</p></div>';
  }
  if(tab === 'currencies'){
    var cur = assets.filter(function(a){ return a.category==='currencies'; });
    if(cur.length) return '<div class="card section"><div class="list">' + cur.map(function(a){ return priceRowHTML(a.slug.replace(/-/g,' ') + ' (' + (a.unit||'') + ')', a.sell, a.buy, a.seller, a.verdict); }).join('') + '</div></div>';
    var r = db.settings.rates||{};
    var rows = [['الدولار الأمريكي', r.USD],['اليورو', r.EUR],['الريال السعودي', r.SAR],['الدرهم الإماراتي', r.AED],['الجنيه الإسترليني', r.GBP]];
    return '<div class="card section"><div class="list">' + rows.map(function(x){ return priceRowHTML(x[0], x[1], x[1], 'عالمي', ''); }).join('') + '</div><p class="muted tiny">أسعار العملات من Frankfurter - حدّث الأسعار عشان تشوف أسعار البنوك المصرية.</p></div>';
  }
  if(tab === 'ingots'){
    var g24 = livePriceOf('gold-24k');
    var p24 = g24 ? g24.sell : (db.settings.gold21||0) * 24/21;
    var g21a = livePriceOf('gold-21k');
    var p21 = g21a ? g21a.sell : (db.settings.gold21||0);
    if(!(p24 > 0)) return '<p class="muted">لسه مفيش أسعار - دوس تحديث الأسعار.</p>';
    var items = [['جنيه ذهب (8 جم عيار 21)', p21*8],['سبيكة 1 جم عيار 24', p24*1],['سبيكة 5 جم عيار 24', p24*5],['سبيكة 10 جم عيار 24', p24*10],['سبيكة 20 جم عيار 24', p24*20],['سبيكة 50 جم عيار 24', p24*50],['سبيكة 100 جم عيار 24', p24*100]];
    return '<div class="card section"><div class="list">' + items.map(function(x){ return priceRowHTML(x[0], x[1], x[1], 'محسوب من سعر السوق', ''); }).join('') + '</div><p class="muted tiny">السبائك محسوبة من سعر الجرام بدون مصنعية - المصنعية بتختلف من محل للتاني.</p></div>';
  }
  return '';
}
function addPriceAlert(){
  var asset = $('paAsset').value, dir = $('paDir').value, val = numv('paValue');
  if(!val || val <= 0){ toast('اكتب سعر صحيح'); return; }
  db.priceAlerts = db.priceAlerts || [];
  db.priceAlerts.push({id:uid(), asset:asset, dir:dir, value:val, createdAt:Date.now()});
  persist(); go('prices'); toast('تم إضافة تنبيه السعر ✅');
}
function deletePriceAlert(id){ db.priceAlerts = (db.priceAlerts||[]).filter(function(a){ return a.id!==id; }); persist(); go('prices'); }
function currentAssetPrice(asset){
  var a = livePriceOf(asset); if(a && a.sell) return a.sell;
  if(asset && asset.indexOf('silver')>=0) return Number(db.settings.silverGram)||0;
  if(asset === 'gold-21k') return db.settings.gold21||0;
  if(asset === 'gold-24k') return (db.settings.gold21||0)*24/21;
  if(asset === 'us-dollar') return (db.settings.rates||{}).USD||0;
  return 0;
}

function notifyUser(title, body){ try{ db.notifications=db.notifications||[]; db.notifications.unshift({id:uid(),title:title,body:body||'',time:new Date().toLocaleString('en-GB'),read:false}); if(db.notifications.length>50) db.notifications.length=50; }catch(e){} try{ if('Notification' in window && Notification.permission==='granted'){ new Notification(title, {body: body}); } }catch(e){} }
function requestPushNotifications(){ try{ if(/iPad|iPhone|iPod/.test(navigator.userAgent||'') && !(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true)){ if(window.__mfaIosInstall) window.__mfaIosInstall(); return; } }catch(e){} if(!('Notification' in window)){ toast('المتصفح مش بيدعم الإشعارات'); return; } Notification.requestPermission().then(function(p){ if(p==='granted'){ toast('تم تفعيل الإشعارات ✅'); if(window.firebaseRequestPush) window.firebaseRequestPush(); } else { toast('الإشعارات مش مفعّلة'); } }); }
function checkPriceAlerts(){ var alerts=db.priceAlerts||[]; if(!alerts.length) return; db.settings.notifiedAlerts=db.settings.notifiedAlerts||[]; var hit=false; alerts.forEach(function(a){ if(db.settings.notifiedAlerts.indexOf(a.id)>=0) return; var cur=currentAssetPrice(a.asset); if(!cur) return; var reached=(a.dir==='above'&&cur>=Number(a.value))||(a.dir==='below'&&cur<=Number(a.value)); if(reached){ db.settings.notifiedAlerts.push(a.id); hit=true; var msg='سعر '+a.asset+' وصل '+Number(cur).toLocaleString('en-GB')+' (هدفك: '+Number(a.value).toLocaleString('en-GB')+')'; toast('🔔 تنبيه سعر: '+msg); notifyUser('🔔 تنبيه سعر', msg); } }); if(hit) persist(); }
function pricesPage(){
  var lp = db.livePrices||null;
  var alerts = db.priceAlerts||[];
  return '<div class="row between wrap"><span class="muted">أسعار السوق المصري المرخص - بيع وشراء، بتتحدث مع زرار التحديث.</span><button class="btn primary" onclick="refreshRates(true)">🔄 تحديث الأسعار</button></div>'
  + '<small class="muted">آخر تحديث: ' + (lp && lp.updatedAt ? new Date(lp.updatedAt).toLocaleString('en-GB') : 'لسه متحدثتش') + ' · المصدر: <a href="https://getdaleelak.com" target="_blank">Daleelak</a></small>'
  + '<div class="row wrap section"><button class="btn ' + (__priceTab==='gold'?'primary':'') + '" onclick="showPriceTab(\'gold\')">🥇 الذهب</button><button class="btn ' + (__priceTab==='silver'?'primary':'') + '" onclick="showPriceTab(\'silver\')">🥈 الفضة</button><button class="btn ' + (__priceTab==='currencies'?'primary':'') + '" onclick="showPriceTab(\'currencies\')">💵 العملات</button><button class="btn ' + (__priceTab==='ingots'?'primary':'') + '" onclick="showPriceTab(\'ingots\')">🏆 السبائك والجنيه</button></div>'
  + '<div id="priceTabContent">' + priceTabHTML(__priceTab) + '</div>'
  + '<div class="card section"><h3>🔔 تنبيهات الأسعار (زي اللحظي)</h3><p class="muted tiny">نبّهني لما السعر يوصل لرقم معين - التنبيه بيوصلك في الجرس حتى لو مش فاتح صفحة الأسعار.</p>'
  + '<div class="row wrap"><select id="paAsset" class="field" aria-label="الأصل" style="width:auto"><option value="gold-21k">ذهب 21</option><option value="gold-24k">ذهب 24</option><option value="gold-18k">ذهب 18</option><option value="us-dollar">الدولار</option></select><select id="paDir" class="field" aria-label="اتجاه التنبيه" style="width:auto"><option value="below">ينزل عن</option><option value="above">يطلع فوق</option></select><input id="paValue" class="field" type="number" placeholder="السعر بالجنيه" style="width:150px"><button class="btn primary" onclick="addPriceAlert()">＋ أضف تنبيه</button></div>'
  + (alerts.length ? '<div class="list section">' + alerts.map(function(a){ return '<div class="item"><div class="item-main"><b>' + esc(a.asset) + '</b><small>' + (a.dir==='below'?'ينزل عن':'يطلع فوق') + ' ' + a.value.toLocaleString('en-GB') + ' ج</small><small class="muted">السعر الحالي: ' + Math.round(currentAssetPrice(a.asset)).toLocaleString('en-GB') + ' ج</small></div><button class="btn small danger" onclick="deletePriceAlert(\'' + a.id + '\')">×</button></div>'; }).join('') + '</div>' : '<p class="muted tiny section">مفيش تنبيهات أسعار لسه.</p>')
  + '</div>'
  + (function(){ try{ var h=JSON.parse(localStorage.getItem('mfa_price_history')||'[]'); if(!h.length) return ''; return '<div class="card section"><h3>📈 سجل الأسعار (آخر '+h.length+')</h3><div class="list">'+h.slice(-8).reverse().map(function(x){ return '<div class="item"><span class="muted tiny">'+new Date(x.t).toLocaleString('en-GB')+'</span><b>دهب 21: '+Math.round(x.gold21).toLocaleString('en-GB')+' · USD: '+x.usd+'</b><small class="muted">'+esc(x.source||'')+'</small></div>'; }).join('')+'</div></div>'; }catch(e){ return ''; } })()
  + '</div>';
}
function showPriceTab(tab){ __priceTab = tab; var el = $('priceTabContent'); if(el) el.innerHTML = priceTabHTML(tab); document.querySelectorAll('[data-price-tab]').forEach(function(b){ b.classList.toggle('primary', b.dataset.priceTab===tab); }); }
// ---- Alarm + Calendar for bills ----
function billDueDate(b){
  var now = new Date(); var d = new Date(now.getFullYear(), now.getMonth(), Math.min(b.day||1, 28), 9, 0, 0); return d;
}
function downloadICS(billId){
  var s = current(); var b = (s.bills||[]).find(function(x){ return x.id===billId; }); if(!b) return;
  var d = billDueDate(b);
  var f = function(n){ return String(n).padStart(2,'0'); };
  var stamp = d.getFullYear() + f(d.getMonth()+1) + f(d.getDate()) + 'T090000';
  var monthly = (b.frequency||'').indexOf('شهري')>=0;
  var ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//My Finance Assistant//Bills//AR','BEGIN:VEVENT','UID:' + b.id + '@myfinance','DTSTAMP:' + stamp,'DTSTART:' + stamp,'SUMMARY:سداد فاتورة ' + (b.name||'فاتورة'),'DESCRIPTION:فاتورة ' + (b.name||'') + ' - المبلغ: ' + (b.amount||'') + ' ' + (b.currency||'EGP') + ' - من تطبيق My Finance Assistant','BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:فاتورة ' + (b.name||'') + ' هتستحق بكرة','END:VALARM','BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:فاتورة ' + (b.name||'') + ' هتستحق بعد ساعتين','END:VALARM'];
  if(monthly) ics.push('RRULE:FREQ=MONTHLY');
  ics.push('END:VEVENT','END:VCALENDAR');
  var blob = new Blob([ics.join('\r\n')], {type:'text/calendar;charset=utf-8'});
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bill-' + (b.name||'bill') + '.ics'; a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
  toast('تم تحميل ملف التقويم 📅 - افتحه عشان يضاف لتقويم جوجل أو تقويم موبايلك');
}
function toggleBillAlarm(billId){
  db.alarms = db.alarms || [];
  var i = db.alarms.indexOf(billId);
  if(i >= 0){ db.alarms.splice(i, 1); toast('تم إيقاف منبه الفاتورة'); }
  else { db.alarms.push(billId); toast('تم تفعيل المنبه ⏰ - هيرن يوم الاستحقاق الساعة 9 صباحاً طول ما التطبيق مفتوح'); }
  persist(); render();
}
function beepAlarm(force){ if(db.settings.soundEffects===false && !force) return;
  try{ var ctx = new (window.AudioContext||window.webkitAudioContext)(); [0, 1, 2].forEach(function(k){ var o=ctx.createOscillator(), g=ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value=880; g.gain.value=0.0001; var t0=ctx.currentTime + k*0.5; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0+0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0+0.4); o.start(t0); o.stop(t0+0.45); }); }catch(e){}
}
function checkAlarms(){
  checkRecurring();
  var s = current(); if(!s) return;
  db.sentAlerts = db.sentAlerts || {}; db.firedAlarms = db.firedAlarms || {};
  var mk = monthKey(); var now = new Date();
  (s.bills||[]).forEach(function(b){
    if(b.paidMonth === mk) return;
    var due = billDueDate(b);
    var diffDays = Math.ceil((due - now) / 86400000);
    // تنبيه اقتراب الاستحقاق (مرة واحدة في الشهر لكل فاتورة)
    if(diffDays >= 0 && diffDays <= 3){
      var key = 'due_' + b.id + '_' + mk;
      if(!db.sentAlerts[key]){ db.sentAlerts[key] = true; localStorage.setItem(KEY, JSON.stringify(db)); notifyUser('⏰ فاتورة قرب ميعادها', 'فاتورة ' + (b.name||'') + ' هتستحق بعد ' + diffDays + ' يوم - ' + (b.amount||'') + ' ' + (b.currency||'EGP')); }
    }
    // المنبه: يرن في ميعاد الاستحقاق (لو مفعّل)
    if((db.alarms||[]).indexOf(b.id) >= 0 && now >= due){
      var fkey = 'fired_' + b.id + '_' + mk;
      if(!db.firedAlarms[fkey]){ db.firedAlarms[fkey] = true; localStorage.setItem(KEY, JSON.stringify(db)); beepAlarm(); notifyUser('⏰ منبه فاتورة', 'ميعاد سداد فاتورة ' + (b.name||'') + ' النهارده - ' + (b.amount||'') + ' ' + (b.currency||'EGP')); }
    }
  });
  // تذكير الديون (مرة في الشهر لكل دين)
  (s.liabilities||[]).forEach(function(l){
    if(!l.dueDate||!(l.balance>0)) return;
    var due=new Date(l.dueDate+'T00:00:00'); var diff=Math.ceil((due-now)/86400000);
    if(diff>=0&&diff<=3){ var key='debt_'+l.id+'_'+mk; if(!db.sentAlerts[key]){ db.sentAlerts[key]=true; localStorage.setItem(KEY, JSON.stringify(db)); notifyUser('⏰ دين قرب ميعاده','دين '+(l.name||'')+' هيستحق بعد '+diff+' يوم - '+(l.balance||'')+' جنيه'); } }
    if(diff<0){ var key2='debt_over_'+l.id+'_'+mk; if(!db.sentAlerts[key2]){ db.sentAlerts[key2]=true; localStorage.setItem(KEY, JSON.stringify(db)); notifyUser('⏰ دين متأخر','دين '+(l.name||'')+' ميعاده فات - '+(l.balance||'')+' جنيه'); } }
  });
  // تنبيهات الأسعار (مرة في اليوم لكل تنبيه)
  var todayKey = new Date().toISOString().slice(0,10);
  (db.priceAlerts||[]).forEach(function(pa){
    var cur = currentAssetPrice(pa.asset);
    if(!(cur > 0)) return;
    var hit = (pa.dir === 'below' && cur <= pa.value) || (pa.dir === 'above' && cur >= pa.value);
    if(hit){
      var pkey = 'pa_' + pa.id + '_' + todayKey;
      if(!db.sentAlerts[pkey]){ db.sentAlerts[pkey] = true; localStorage.setItem(KEY, JSON.stringify(db)); beepAlarm(); notifyUser('🔔 تنبيه سعر', pa.asset + ' وصل ' + Math.round(cur).toLocaleString('en-GB') + ' ج (' + (pa.dir==='below'?'نزل عن':'طلع فوق') + ' ' + pa.value.toLocaleString('en-GB') + ' ج)'); }
    }
  });
  // تنبيه ميزانية 100% (مرة في الشهر)
  var alerts = getAlerts(s);
  alerts.forEach(function(a, i){
    if(a.type === 'danger' && a.text.indexOf('ميزانية') >= 0){
      var key = 'budget_' + mk + '_' + i;
      if(!db.sentAlerts[key]){ db.sentAlerts[key] = true; localStorage.setItem(KEY, JSON.stringify(db)); notifyUser('🚨 تنبيه ميزانية', a.text); }
    }
  });
}
// ---- Real voice call (WebRTC via Firestore signaling) ----
var __mfaIncomingCallId=null;
window.__MFA_getProfileName=function(){ return db.profile.name; };
window.__MFA_getProfileEmail=function(){ return db.profile.email; };
window.__MFA_showIncomingCall=function(call){ __mfaIncomingCallId=call.id; var el=document.getElementById('incomingFrom'); if(el) el.textContent=(call.fromName||'عضو من العائلة')+' بيتصل بيك'; var ov=document.getElementById('incomingCallOverlay'); if(ov) ov.style.display='flex'; try{ if(window.Notification && Notification.permission==='granted') new Notification('📞 مكالمة واردة', {body:(call.fromName||'عضو')+' بيتصل بيك'}); }catch(e){} };
function answerIncomingCall(accept){ var id=__mfaIncomingCallId; var ov=document.getElementById('incomingCallOverlay'); if(ov) ov.style.display='none'; __mfaIncomingCallId=null; if(window.firebaseAnswerCall && id) window.firebaseAnswerCall(id, accept); }
window.__MFA_callStatus=function(txt){ var el=document.getElementById('callStatus'); if(el) el.textContent=txt; };
window.__MFA_showCallOverlay=function(show){ var ov=document.getElementById('voiceCallOverlay'); if(ov) ov.style.display = show?'flex':'none'; };
window.__MFA_setJoinRequests=(code,reqs)=>{let sp=db.spaces.find(x=>x.joinCode===code&&x.type==='family');if(!sp)return;var _prev=(sp.joinRequests||[]).filter(function(r){return r.status==='pending';}).length;var _now=(reqs||[]).filter(function(r){return r.status==='pending';}).length;if(_now>_prev) notifyUser('📩 طلب انضمام جديد', 'فيه '+(_now-_prev)+' طلب انضمام جديد للعائلة');sp.joinRequests=(reqs||[]).map(r=>({id:r.uid||r.id,uid:r.uid||r.id,name:r.name||'عضو',email:r.email||'',photo:r.photo||'',time:r.time||'',status:r.status||'pending'}));localStorage.setItem(KEY,JSON.stringify(db));render();
  try{ var _me = (window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid())||''; if(sp.ownerUid && _me && sp.ownerUid===_me){ (sp.joinRequests||[]).filter(function(r){ return r.status==='pending'; }).forEach(function(r){ var inv = (sp.invites||[]).find(function(v){ return v && v.status==='pending' && (v.email||'').toLowerCase() === (r.email||'').toLowerCase(); }); if(inv){ r.familyRole = inv.role||'member'; inv.status = 'accepted'; try{ window.__MFA_autoAcceptInvite && window.__MFA_autoAcceptInvite(sp, r); }catch(e){} } }); } }catch(e){} };
window.__MFA_onJoinAccepted=(code)=>{notifyUser('✅ تم قبولك في العائلة', 'رب الأسرة قبل طلب انضمامك');let sp=db.spaces.find(x=>x.joinCode===code);if(sp){sp.status='active';localStorage.setItem(KEY,JSON.stringify(db));}if(window.firebaseLoadFamily)window.firebaseLoadFamily(code);toast('تم قبولك في العائلة ✅');};
window.__MFA_onJoinRejected=(code)=>{notifyUser('❌ تم رفض طلب انضمامك', 'رب الأسرة رفض طلب انضمامك');toast('تم رفض طلب انضمامك');};
window.__MFA_setProfile=(user)=>{try{ if(window.__MFA_signupIdentity) window.__MFA_signupIdentity.apply(); }catch(e){} let changed=false;if((!db.profile.name||db.profile.name==='مستخدم')&&user.displayName){db.profile.name=user.displayName;changed=true;}try{if((!db.profile.name||db.profile.name==='مستخدم')){var _em=String((user&&user.email)||'').toLowerCase();var _m=null;(db.spaces||[]).forEach(function(sp){(sp.members||[]).forEach(function(mm){if(!_m&&_em&&String(mm.email||'').toLowerCase()===_em&&String(mm.name||'').trim()&&String(mm.name).trim()!=='مستخدم')_m=mm;});});if(_m){db.profile.name=String(_m.name).trim();changed=true;}}}catch(_e){}if(user.email&&db.profile.email!==user.email){db.profile.email=user.email;changed=true;}if(user.photoURL&&!db.profile.photo){db.profile.photo=user.photoURL;changed=true;}if(changed){localStorage.setItem(KEY,JSON.stringify(db));render();}};
window.__MFA_getCurrentSpace=()=>{try{return current();}catch(e){return null;}};
window.__MFA_applyFamilySpace=(space,code)=>{
  if(!space) return;
  window.__MFA_applyingFamily = true;
  let target = db.spaces.find(x=>x.joinCode===code) || db.spaces.find(x=>x.id===db.activeSpace && x.type==='family') || current(); var _oldChatLen=(target.familyChat||[]).length;
  if(target.status==='pending' && !(space.members||[]).some(m=>m.email===db.profile.email)){
    target.joinRequests = space.joinRequests||[];
    localStorage.setItem(KEY,JSON.stringify(db)); render(); return;
  }
  if(target.status==='pending') target.status = 'active';
  var _localBefore={transactions:(target.transactions||[]).slice(),recurring:(target.recurring||[]).slice(),budgets:(target.budgets||[]).slice(),gam3eya:(target.gam3eya||[]).slice()};
  /* مساحة العيلة على الجهاز ممكن تكون أحدث من السحابة (حفظ لسه ماوصلش) — منمسحهاش */
  var _localAt=Number(target.updatedAt||0)||0, _cloudAt=Number(space.cloudUpdatedAt||0)||0;
  var _keepLocal=!!(_localAt && _cloudAt && _localAt>_cloudAt);
  var _dataKeys=['transactions','budgets','bills','goals','assets','liabilities','recurring','gam3eya','periodLimits','houseBudget','shopping','auditLog'];
  /* 7.9.109: دمج تعديلات الأجهزة بالـ id بدل «آخر جهاز يكسب» (MfaMerge) */
  var _mres=null;
  try{
    if(window.MfaMerge && (Array.isArray(space.transactions)||Array.isArray(target.transactions))){
      var _pre={updatedAt:_localAt,_del:target._del};
      _dataKeys.forEach(function(k){ if(Array.isArray(target[k])) _pre[k]=target[k].slice(); });
      _mres=window.MfaMerge.mergeSpace(_pre, space, _cloudAt||0, Date.now());
    }
  }catch(e){ _mres=null; }
  for(const k of ['name','members','wallets','transactions','budgets','bills','goals','assets','liabilities','joinRequests','directMessages','ownerUid','memberUids','recurring','gam3eya','periodLimits','houseBudget','shopping','auditLog','lastMonthlyReport','archiveEnabled','archiveCutoff']){
    if(space[k]===undefined) continue;
    if(_mres && _dataKeys.indexOf(k)>=0 && Array.isArray(space[k]) && Array.isArray(_mres.space[k])){ target[k]=_mres.space[k]; continue; }
    if(_keepLocal && _dataKeys.indexOf(k)>=0) continue;
    target[k]=space[k];
  }
  if(_mres){
    try{ target._del=_mres.space._del; }catch(e){}
    try{ if(_cloudAt && _cloudAt>_localAt && _mres.stats.fromLocal>0 && window.toast) toast('🔄 اتدمجت تعديلات جهازك مع السحابة — مفيش حاجة اتضاعت'); }catch(e){}
  }
  /* 7.9.51: لو عندنا حاجات لسه ما اترفعتش، منسيبش نسخة قديمة من جهاز تاني تمسحها */
  try{
    if((window.__mfaPendingWrites||0)>0){
      ['transactions','recurring','budgets','gam3eya'].forEach(function(k){
        if(!Array.isArray(space[k])) return;
        var local=_localBefore[k]||[], remote=target[k]||[], have={};
        remote.forEach(function(x){ if(x&&x.id) have[x.id]=1; });
        local.forEach(function(x){ if(x&&x.id&&!have[x.id]){ remote.push(x); have[x.id]=1; } });
        target[k]=remote;
      });
    }
  }catch(e){}
  // chat: union by id so a remote copy can never erase messages this device already has
  if(Array.isArray(space.familyChat)){
    var _mine=target.familyChat||[], _have={}; _mine.forEach(function(m){ if(m&&m.id) _have[m.id]=1; });
    space.familyChat.forEach(function(m){ if(m&&m.id&&!_have[m.id]){ _mine.push(m); _have[m.id]=1; } });
    _mine.sort(function(a,b){ return String(a.time||'').localeCompare(String(b.time||'')); });
    target.familyChat=_mine;
  }
  target.joinCode = code; target.type='family'; target.cloudUpdatedAt = space.cloudUpdatedAt||Date.now();
  target.updatedAt = _keepLocal ? Date.now() : (Number(space.cloudUpdatedAt||0)||Date.now()); var _nc=target.familyChat||[]; if(_nc.length>_oldChatLen){ var _lm=_nc[_nc.length-1]; if(_lm && (_lm.sender||_lm.name)!==db.profile.name) notifyUser('💬 رسالة جديدة في شات العائلة', ((_lm.sender||_lm.name||'عضو'))+': '+((_lm.text||_lm.message||'').toString().slice(0,60))); }
  /* 7.9.70: مساحة العيلة ما تخطفش الشاشة من المساحة اللي هو فاتحها بنفسه */
  var _curSp=(db.spaces||[]).filter(function(x){ return x&&x.id===db.activeSpace; })[0];
  if(!_curSp || db.activeSpace===target.id){ db.activeSpace = target.id; }
  localStorage.setItem(KEY,JSON.stringify(db)); render();
  if(_keepLocal){ try{ setTimeout(function(){ if(window.firebaseSyncFamilySpace) window.firebaseSyncFamilySpace(); },300); }catch(e){} }
};
window.__MFA_showApp=()=>{window.__MFA_appShown=true;try{document.body.classList.add('mfa-ready');}catch(e){}try{var el=$('authScreen');if(el){el.style.display='none';el.style.visibility='hidden';}}catch(e){}try{render();}catch(e){}try{if(window.__MFA_renderMembers)window.__MFA_renderMembers();}catch(e){}try{setTimeout(function(){var el2=$('authScreen');if(el2&&window.__MFA_appShown){el2.style.display='none';el2.style.visibility='hidden';}},700);}catch(e){}}; setInterval(function(){try{if(window.__MFA_appShown){var a=$('authScreen');if(a&&(a.style.display!=='none')){a.style.display='none';a.style.visibility='hidden';}}}catch(e){}},1500);
// No auto-show: app stays behind email login until the user signs in.
window.__MFA_setCloudStatus=(message,kind='gold')=>{const el=$('cloudStatus');if(el){el.textContent=message;el.className='pill '+kind;el.title=message}};
window.__MFA_signOut=()=>{ try{ var _d=localStorage.getItem(KEY); var _u=window.__MFA_getFirebaseUid&&window.__MFA_getFirebaseUid(); if(_d && _u) localStorage.setItem(KEY+'_backup_'+_u, _d); localStorage.removeItem(KEY); localStorage.removeItem('mfa_guest'); try{ sessionStorage.removeItem('mfa_member_unlocked'); }catch(e){} try{ sessionStorage.setItem('mfa_just_signed_out','1'); sessionStorage.setItem('mfa_so_ts', String(Date.now())); }catch(e){} }catch(e){} try{ if(window.firebaseSignOut) window.firebaseSignOut(); }catch(e){} setTimeout(function(){ location.reload(); }, 1500); };

render();
;
